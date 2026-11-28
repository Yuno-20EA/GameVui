// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ClientApiError,
  FixtureLevelClient,
  getValidatedBuiltInQuests,
} from '../../adapters/LevelApiClient.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { SpeakingArena } from '../../ui/arenas/SpeakingArena.js';
import { WritingArena } from '../../ui/arenas/WritingArena.js';
import { ListeningAudioPlayer } from '../../ui/hud/ListeningAudioPlayer.js';
import { PassageCodex } from '../../ui/hud/PassageCodex.js';
import { CustomForgeModal } from '../../ui/screens/CustomForgeModal.js';
import { OutcomeModal } from '../../ui/screens/OutcomeModal.js';
import { TitleScreen } from '../../ui/screens/TitleScreen.js';
import { renderQuestionInteraction } from '../QuestionRegistry.js';

afterEach(() => {
  cleanup();
});

describe('Frontend Fixtures, Store & Question Interactions', () => {
  it('validates all built-in Band 4.5 to 8.0+ quests across all skills with deterministic evidence spans', () => {
    const quests = getValidatedBuiltInQuests();
    expect(quests.length).toBeGreaterThanOrEqual(6);

    for (const item of quests) {
      for (const q of item.spec.questions) {
        const sliced = item.spec.sourceText.slice(q.evidence.start, q.evidence.end);
        expect(sliced).toBe(q.evidence.exactQuote);
      }
    }
  });

  it('forges valid custom quests offline in fixture mode and rejects short inputs', async () => {
    const client = new FixtureLevelClient();
    await expect(
      client.createCustomQuest({
        rawText: 'Too short',
        targetBand: 6.5,
        skill: 'reading',
        title: 'Short',
        guestId: 'guest-1',
      })
    ).rejects.toThrow(ClientApiError);

    const forged = await client.createCustomQuest({
      rawText:
        'Scientific collaboration across borders accelerates climate modeling accuracy. Researchers routinely share open-access datasets for reproducibility.',
      targetBand: 7.0,
      skill: 'reading',
      title: 'Climate Collaboration',
      guestId: 'guest-1',
    });

    expect(forged.spec.questions.length).toBe(2);
    expect(forged.spec.targetBand).toBe(7.0);
    expect(forged.tier).toBe('fixture');
  });

  it('executes Exam Mode HP combat loop and highlights evidence in PassageCodex', () => {
    const firstQuest = getValidatedBuiltInQuests('reading')[0];
    expect(firstQuest).toBeDefined();
    if (!firstQuest) return;

    useGameStore.getState().setMode('exam');
    useGameStore.getState().startQuest(firstQuest.spec, {
      guardianName: firstQuest.meta.guardianName,
      realmName: firstQuest.meta.realmName,
    });

    const initialHp = useGameStore.getState().hpCurrent;
    expect(initialHp).toBeGreaterThanOrEqual(1);

    // Wrong answer reduces HP by 1 and sets lastReveal
    useGameStore.getState().submitAnswer('TRUE');
    const afterWrong = useGameStore.getState();
    expect(afterWrong.hpCurrent).toBe(initialHp - 1);
    expect(afterWrong.lastReveal?.isCorrect).toBe(false);

    render(<PassageCodex />);
    const mark = document.querySelector('mark');
    expect(mark?.textContent).toBe(afterWrong.lastReveal?.exactQuote);
  });

  it('renders GapFillInteraction with .dom-overlay-interactive and enforces word limit', () => {
    const onSubmit = vi.fn<(ans: unknown) => void>();
    const quests = getValidatedBuiltInQuests('reading');
    const firstQuest = quests[0];
    const gapQ = firstQuest?.spec.questions.find((q) => q.type === 'gap_fill');
    expect(gapQ).toBeDefined();
    if (!gapQ) return;

    render(renderQuestionInteraction(gapQ, false, onSubmit));
    const input = screen.getByPlaceholderText('Type missing word(s)...');
    expect(input.className).toContain('dom-overlay-interactive');

    // Exceeding word limit disables submit
    fireEvent.change(input, { target: { value: 'two words' } });
    const submitBtn = screen.getByRole('button', { name: 'Cast' });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);

    // Valid single word enables submit
    fireEvent.change(input, { target: { value: 'nighttime' } });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledWith('nighttime');
  });

  it('renders WritingArena with .dom-overlay-interactive, word counter, and submits essay for rubric grading', async () => {
    const quests = getValidatedBuiltInQuests('writing');
    const writingQuest = quests[0];
    expect(writingQuest).toBeDefined();
    if (!writingQuest) return;

    useGameStore.getState().startQuest(writingQuest.spec, {
      guardianName: writingQuest.meta.guardianName,
      realmName: writingQuest.meta.realmName,
    });

    render(<WritingArena />);
    const textarea = screen.getByPlaceholderText(/Type your essay response here/i);
    expect(textarea.className).toContain('dom-overlay-interactive');

    const sampleEssay =
      'Artificial intelligence is transforming society significantly. Many sectors have replaced human labor with automated systems, while other industries create new opportunities for engineers and software architects worldwide.';
    fireEvent.change(textarea, { target: { value: sampleEssay } });

    const counter = screen.getByTestId('writing-word-counter');
    expect(counter.textContent).toBe('27 / 250 Words');

    const submitBtn = screen.getByRole('button', { name: /Strike Boss \(Submit Essay\)/i });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(submitBtn);

    await waitFor(() => {
      const state = useGameStore.getState();
      expect(state.writingGrade).not.toBeNull();
    });

    const gradedState = useGameStore.getState().writingGrade;
    expect(gradedState?.criteria.taskResponse).toBeGreaterThanOrEqual(4.5);
    expect(screen.getByText(/Examiner AI Assessment/i)).toBeDefined();
  });

  it('renders SpeakingArena with part selection, candidate input, and v1 pronunciation invariant', async () => {
    const quests = getValidatedBuiltInQuests('speaking');
    const speakingQuest = quests[0];
    expect(speakingQuest).toBeDefined();
    if (!speakingQuest) return;

    useGameStore.getState().startQuest(speakingQuest.spec, {
      guardianName: speakingQuest.meta.guardianName,
      realmName: speakingQuest.meta.realmName,
    });

    render(<SpeakingArena />);
    expect(screen.getByText(/Oral Chamber Trial/i)).toBeDefined();

    const input = screen.getByPlaceholderText(/Speak with microphone or type your response here/i);
    expect(input.className).toContain('dom-overlay-interactive');

    fireEvent.change(input, {
      target: {
        value:
          'In my community, local residents have organized volunteer tree planting programs in municipal parks to enhance urban biodiversity and improve neighborhood air quality.',
      },
    });

    const sendBtn = screen.getByRole('button', { name: /Send Turn/i });
    expect((sendBtn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(useGameStore.getState().speakingTurnGrade).not.toBeNull();
    });

    expect(useGameStore.getState().speakingDialogue.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/Pronunciation: Not Evaluated \(v1\)/i)).toBeDefined();
  });

  it('renders ListeningAudioPlayer with accessible controls, scrubber, and speed options', () => {
    render(
      <ListeningAudioPlayer
        title="Test Audio Broadcast"
        transcript="Welcome students to the library. The desk is on your right."
      />
    );

    expect(screen.getByText('Test Audio Broadcast')).toBeDefined();
    const playBtn = screen.getByRole('button', { name: /Play Audio Broadcast/i });
    expect(playBtn).toBeDefined();

    fireEvent.click(playBtn);
    expect(screen.getByRole('button', { name: /Pause Audio Broadcast/i })).toBeDefined();

    const speedBtn = screen.getByRole('button', { name: '1.25x' });
    fireEvent.click(speedBtn);
    expect(speedBtn.className).toContain('bg-sky-600');

    const slider = screen.getByRole('slider', { name: /Audio timeline scrubber/i });
    expect(slider.className).toContain('dom-overlay-interactive');
  });

  it('renders TitleScreen, filters by skill, opens CustomForgeModal, and renders OutcomeModal', () => {
    useGameStore.getState().setScreen('title');
    useGameStore.getState().setCustomForgeOpen(false);

    render(
      <>
        <TitleScreen />
        <CustomForgeModal />
      </>
    );

    expect(screen.getByText('Ascend the Band Towers')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'reading' }));
    expect(screen.getByText('How Birds Survive and Adapt in Modern Cities')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Custom Quest Forge/i }));
    const forgeTextarea = screen.getByPlaceholderText(/Paste any open-access scientific article/i);
    expect(forgeTextarea.className).toContain('dom-overlay-interactive');

    // Verify ShortAnswerInteraction contract & OutcomeModal rendering
    const readingQuest = getValidatedBuiltInQuests('reading')[0];
    const shortQ = readingQuest?.spec.questions.find((q) => q.type === 'short_answer');
    expect(shortQ).toBeDefined();
    if (!shortQ || !readingQuest) return;

    const onShortSubmit = vi.fn<(ans: unknown) => void>();
    render(renderQuestionInteraction(shortQ, false, onShortSubmit));
    const shortInput = screen.getByPlaceholderText('Type short answer...');
    expect(shortInput.className).toContain('dom-overlay-interactive');
    fireEvent.change(shortInput, { target: { value: 'green corridors' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onShortSubmit).toHaveBeenCalledWith('green corridors');

    useGameStore.getState().startQuest(readingQuest.spec, {
      guardianName: readingQuest.meta.guardianName,
      realmName: readingQuest.meta.realmName,
    });
    useGameStore.getState().finishSkillTrial();
    render(<OutcomeModal />);
    expect(screen.getByText('Quest Cleared!')).toBeDefined();
  });
});
