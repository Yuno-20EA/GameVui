// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
import { ReadingSituationOverlay } from '../../ui/hud/ReadingSituationOverlay.js';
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

  it('renders WritingArena Task 2 Translation Mini-Game, transitions to essay editor, and submits for rubric grading', async () => {
    const quests = getValidatedBuiltInQuests('writing');
    const writingTask2 = quests.find((q) => q.spec.writingTaskType !== 'task1') ?? quests[0];
    expect(writingTask2).toBeDefined();
    if (!writingTask2) return;

    useGameStore.getState().startQuest(writingTask2.spec, {
      guardianName: writingTask2.meta.guardianName,
      realmName: writingTask2.meta.realmName,
    });

    render(<WritingArena />);
    expect(screen.getByTestId('writing-translation-minigame')).toBeDefined();

    // Advance from Phase 1 mini-game into Phase 2 essay editor
    fireEvent.click(screen.getByTestId('skip-to-essay-btn'));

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

  it('renders Writing Task 1 with interactive SVG chart, 150-word threshold, and solvable translation mini-game', () => {
    const writingTask1 = getValidatedBuiltInQuests('writing').find(
      (q) => q.spec.writingTaskType === 'task1'
    );
    expect(writingTask1).toBeDefined();
    if (!writingTask1) return;

    useGameStore.getState().startQuest(writingTask1.spec, {
      guardianName: writingTask1.meta.guardianName,
      realmName: writingTask1.meta.realmName,
    });

    render(<WritingArena />);
    expect(screen.getByTestId('writing-task1-chart')).toBeDefined();
    expect(screen.getByText(/Academic Task 1 · Chart Report/i)).toBeDefined();
    expect(screen.getByTestId('writing-word-counter').textContent).toBe('0 / 150 Words');

    // Solve Round 1 of the Academic Sentence Translation Mini-Game
    fireEvent.click(screen.getByRole('button', { name: 'Overall,' }));
    fireEvent.click(screen.getByRole('button', { name: 'the shares of solar and wind power' }));
    fireEvent.click(screen.getByRole('button', { name: 'rose markedly,' }));
    fireEvent.click(screen.getByRole('button', { name: 'whereas hydropower' }));
    fireEvent.click(screen.getByRole('button', { name: 'experienced a slight decline.' }));
    fireEvent.click(screen.getByRole('button', { name: /Kiểm Tra Câu/i }));

    expect(useGameStore.getState().writingMiniGameScore).toBe(1);
    expect(screen.getByText(/Chính xác! \+1 Combo Charge/i)).toBeDefined();
  });

  it('renders SpeakingArena RPG Duel Combo Bar, Lexical Power-Ups, and v1 pronunciation invariant', async () => {
    const quests = getValidatedBuiltInQuests('speaking');
    const speakingQuest = quests[0];
    expect(speakingQuest).toBeDefined();
    if (!speakingQuest) return;

    useGameStore.getState().startQuest(speakingQuest.spec, {
      guardianName: speakingQuest.meta.guardianName,
      realmName: speakingQuest.meta.realmName,
    });

    render(<SpeakingArena />);
    expect(screen.getByText(/Oral Chamber Trial · RPG Verbal Duel/i)).toBeDefined();
    expect(screen.getByTestId('speaking-duel-bar')).toBeDefined();

    // Insert a Lexical Power-Up chip and compose candidate turn
    const boosterBtn = screen.getByRole('button', { name: /\+ grassroots initiative/i });
    fireEvent.click(boosterBtn);

    const input = screen.getByPlaceholderText(/Speak with microphone or type your response here/i);
    expect(input.className).toContain('dom-overlay-interactive');

    fireEvent.change(input, {
      target: {
        value:
          'This grassroots initiative helped local residents raise environmental awareness and organize volunteer tree planting programs in municipal parks.',
      },
    });

    const sendBtn = screen.getByRole('button', { name: /Strike Turn/i });
    expect((sendBtn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(useGameStore.getState().speakingTurnGrade).not.toBeNull();
    });

    expect(useGameStore.getState().speakingDialogue.length).toBeGreaterThanOrEqual(3);
    expect(useGameStore.getState().speakingCombo).toBeGreaterThanOrEqual(1);
    expect(useGameStore.getState().speakingExaminerComposure).toBeLessThan(100);
    expect(screen.getByText(/Pronunciation: Not Evaluated \(v1\)/i)).toBeDefined();
  });

  it('renders ListeningAudioPlayer cinematic stage acts, scrubber, and speed options', () => {
    const listeningQuest = getValidatedBuiltInQuests('listening')[0];
    expect(listeningQuest).toBeDefined();
    if (listeningQuest) {
      useGameStore.getState().startQuest(listeningQuest.spec, {
        guardianName: listeningQuest.meta.guardianName,
        realmName: listeningQuest.meta.realmName,
      });
    }

    render(
      <ListeningAudioPlayer
        title="Test Audio Broadcast"
        transcript="Welcome students to the library. The desk is on your right."
      />
    );

    expect(screen.getByTestId('listening-cinematic-player')).toBeDefined();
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

    const actButtons = screen.getAllByRole('button', { name: /Chặng \d+/i });
    expect(actButtons.length).toBeGreaterThanOrEqual(1);
    const secondAct = actButtons[1];
    if (secondAct) {
      fireEvent.click(secondAct);
      expect(useGameStore.getState().listeningActIndex).toBe(1);
    }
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

  it('validates 10-question Shinkansen IELTS quest, renders TopicContextSimulator, and runs Focus Mode deferred checking', async () => {
    const { TopicContextSimulator } = await import('../../ui/hud/TopicContextSimulator.js');
    const { FocusArenaSheet } = await import('../../ui/hud/FocusArenaSheet.js');

    const quests = getValidatedBuiltInQuests('reading');
    const shinkansen = quests.find((q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV');
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;

    expect(shinkansen.spec.questions.length).toBe(10);

    useGameStore.getState().toggleFocusMode(false);
    useGameStore.getState().startQuest(shinkansen.spec, {
      guardianName: shinkansen.meta.guardianName,
      realmName: shinkansen.meta.realmName,
    });

    render(<TopicContextSimulator />);
    expect(screen.getByTestId('topic-context-simulator')).toBeDefined();
    expect(screen.getByTestId('dimension-phase-stepper')).toBeDefined();
    expect(screen.getByText(/Không gian I · Xưởng Tokaido/i)).toBeDefined();
    expect(screen.getByText(/Vai diễn: Kỹ sư trưởng tập sự/i)).toBeDefined();

    // Switch to Focus Mode and submit deferred batch answers
    useGameStore.getState().toggleFocusMode(true);
    useGameStore.getState().setFocusDraftAnswer('q1', 'FALSE'); // correct
    useGameStore.getState().setFocusDraftAnswer('q2', 'FALSE'); // wrong

    render(<FocusArenaSheet />);
    const submitBtn = screen.getByRole('button', { name: /Nộp bài & Check Đáp Án/i });
    fireEvent.click(submitBtn);

    const stateAfter = useGameStore.getState();
    expect(stateAfter.focusSubmitted).toBe(true);
    expect(stateAfter.focusExplanations['q1']?.isCorrect).toBe(true);
    expect(stateAfter.focusExplanations['q2']?.isCorrect).toBe(false);
    expect(screen.getByTestId('explanation-animator')).toBeDefined();
  });

  it('navigates 3-tab TitleScreen with AnimatedTowersBackdrop, jumps sequential dimension phases, and tracks combo + mistake vault', () => {
    const shinkansen = getValidatedBuiltInQuests('reading').find(
      (q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV'
    );
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;

    useGameStore.getState().setMode('practice');
    useGameStore.getState().startQuest(shinkansen.spec, {
      guardianName: shinkansen.meta.guardianName,
      realmName: shinkansen.meta.realmName,
    });
    expect(useGameStore.getState().activeDimensionPhaseIndex).toBe(0);
    expect(useGameStore.getState().storyReaction?.speaker).toContain('Kỹ sư trưởng tập sự');

    // Jump directly to phase 3 (Mảng 3 · Siêu dẫn -269°C) and trigger simulation pulse
    useGameStore.getState().jumpToDimensionPhase(2);
    useGameStore.getState().triggerSimInteraction('keyboard');
    const afterSim = useGameStore.getState();
    expect(afterSim.activeDimensionPhaseIndex).toBe(2);
    expect(afterSim.simStageIndex).toBe(1);
    expect(afterSim.simPulseCount).toBe(2);
    expect(afterSim.storyReaction?.tone).toBe('info');

    // Submit 2 consecutive correct answers for combo x2, then 1 wrong answer into mistakeVault
    useGameStore.getState().submitAnswer('FALSE');
    useGameStore.getState().advanceQuestion();
    useGameStore.getState().submitAnswer('TRUE');
    expect(useGameStore.getState().comboCount).toBe(2);
    expect(useGameStore.getState().maxCombo).toBe(2);

    useGameStore.getState().advanceQuestion();
    useGameStore.getState().submitAnswer('WRONG ANSWER');
    expect(useGameStore.getState().comboCount).toBe(0);
    expect(useGameStore.getState().mistakeVault.length).toBeGreaterThanOrEqual(1);

    // Render redesigned 3-tab TitleScreen and visit Heroes & Vault tabs
    useGameStore.getState().setScreen('title');
    useGameStore.getState().setTitleTab('play');
    render(<TitleScreen />);

    expect(screen.getByTestId('animated-towers-backdrop')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Anh Hùng & Cốt Truyện/i }));
    expect(screen.getByText(/Biên Niên Sử Các Chương/i)).toBeDefined();
    expect(screen.getByText(/Không gian II · Vòm Cây Đô thị/i)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Huy Hiệu & Ôn Lỗi Sai/i }));
    expect(screen.getByText(/Hệ Thống Huy Hiệu Thành Tựu/i)).toBeDefined();
    expect(screen.getByText(/Kho Ôn Tập Lỗi Sai/i)).toBeDefined();
  });

  it('enforces full-canvas Reading Situation completion before revealing the IELTS Reading Exam button', () => {
    const shinkansen = getValidatedBuiltInQuests('reading').find(
      (q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV'
    );
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;

    useGameStore.getState().toggleFocusMode(false);
    useGameStore.getState().startQuest(shinkansen.spec, {
      guardianName: shinkansen.meta.guardianName,
      realmName: shinkansen.meta.realmName,
    });

    expect(useGameStore.getState().readingPhase).toBe('story');
    expect(useGameStore.getState().readingSubState).toBe('intro');
    render(<ReadingSituationOverlay />);
    expect(screen.getByTestId('reading-situation-hud')).toBeDefined();
    expect(screen.getByTestId('subtitle-en')).toBeDefined();
    expect(screen.getByTestId('subtitle-vi')).toBeDefined();
    expect(screen.queryByTestId('unlock-reading-exam-btn')).toBeNull();

    // Cycle [EN·VI] subtitle toggle
    fireEvent.click(screen.getByTestId('subtitle-mode-btn'));
    expect(screen.queryByTestId('subtitle-vi')).toBeNull();
    fireEvent.click(screen.getByTestId('subtitle-mode-btn'));
    expect(screen.queryByTestId('subtitle-en')).toBeNull();
    fireEvent.click(screen.getByTestId('subtitle-mode-btn'));
    expect(screen.getByTestId('subtitle-en')).toBeDefined();

    // Begin Situation 1
    fireEvent.click(screen.getByTestId('begin-situation-btn'));
    expect(useGameStore.getState().readingSubState).toBe('active');
    expect(screen.queryByTestId('unlock-reading-exam-btn')).toBeNull();

    // Solve all 4 Canvas stages via store signal and ensure exam button only unlocks after the 4th stage
    act(() => {
      useGameStore.getState().completeReadingStage('shinkansen-fsw', 0);
    });
    expect(screen.queryByTestId('unlock-reading-exam-btn')).toBeNull();
    fireEvent.click(screen.getByTestId('next-situation-btn'));

    act(() => {
      useGameStore.getState().completeReadingStage('shinkansen-kingfisher', 1);
    });
    expect(screen.queryByTestId('unlock-reading-exam-btn')).toBeNull();
    fireEvent.click(screen.getByTestId('next-situation-btn'));

    act(() => {
      useGameStore.getState().completeReadingStage('shinkansen-levitation', 2);
    });
    expect(screen.queryByTestId('unlock-reading-exam-btn')).toBeNull();
    fireEvent.click(screen.getByTestId('next-situation-btn'));

    act(() => {
      useGameStore.getState().completeReadingStage('shinkansen-lsm', 3);
    });
    expect(useGameStore.getState().storyClearedSceneIds).toHaveLength(4);
    expect(useGameStore.getState().storyUnlockedVocab[0]?.word).toBe('friction stir welding');

    // Exam CTA is now revealed and unlocks Phase 2
    fireEvent.click(screen.getByTestId('unlock-reading-exam-btn'));
    expect(useGameStore.getState().readingPhase).toBe('exam');
  });
});

