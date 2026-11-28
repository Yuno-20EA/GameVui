import {
  computeHpMax,
  scoreAnswer,
  type LevelSpec,
  type SpeakingGradeResult,
  type WritingGradeResult,
} from '@ielts-quest/shared';
import { create } from 'zustand';
import { createDefaultLevelClient } from '../adapters/LevelApiClient.js';
import type { HeroId } from '../managers/EventBus.js';
import { gameEventBus } from '../managers/EventBus.js';

export type ActiveScreen = 'title' | 'world_map' | 'arena' | 'outcome';
export type PlayMode = 'practice' | 'exam';

export interface EvidenceReveal {
  readonly questionId: string;
  readonly isCorrect: boolean;
  readonly start: number;
  readonly end: number;
  readonly exactQuote: string;
  readonly reason?: string;
}

export interface AttemptRecord {
  readonly questionId: string;
  readonly isCorrect: boolean;
  readonly userAnswer: string | readonly string[];
}

export interface SpeakingMessage {
  readonly role: 'examiner' | 'candidate';
  readonly text: string;
}

interface GameState {
  readonly guestId: string;
  readonly screen: ActiveScreen;
  readonly selectedHero: HeroId;
  readonly mode: PlayMode;
  readonly guardianName: string;
  readonly realmName: string;
  readonly activeSpec: LevelSpec | null;
  readonly hpMax: number;
  readonly hpCurrent: number;
  readonly currentQuestionIndex: number;
  readonly attempts: readonly AttemptRecord[];
  readonly lastReveal: EvidenceReveal | null;
  readonly codexOpen: boolean;
  readonly customForgeOpen: boolean;

  readonly writingGrade: WritingGradeResult | null;
  readonly speakingTurnGrade: SpeakingGradeResult | null;
  readonly speakingDialogue: readonly SpeakingMessage[];
  readonly streamingExaminerReply: string;
  readonly isGrading: boolean;
  readonly gradingError: string | null;

  setScreen: (screen: ActiveScreen) => void;
  selectHero: (hero: HeroId) => void;
  setMode: (mode: PlayMode) => void;
  toggleCodex: (open?: boolean) => void;
  setCustomForgeOpen: (open: boolean) => void;
  startQuest: (spec: LevelSpec, meta: { guardianName: string; realmName: string }) => void;
  submitAnswer: (rawAnswer: unknown) => void;
  advanceQuestion: () => void;
  retryCurrentQuest: () => void;
  submitWritingEssay: (essay: string) => Promise<void>;
  sendSpeakingTurn: (transcript: string, part: 'part1' | 'part2' | 'part3') => Promise<void>;
  finishSkillTrial: () => void;
  clearSkillResults: () => void;
}

const GUEST_ID_STORAGE_KEY = 'ielts_quest_guest_id';
const defaultClient = createDefaultLevelClient();

function loadOrCreateGuestId(): string {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return '00000000-0000-4000-8000-000000000001';
  }
  try {
    const existing = window.localStorage.getItem(GUEST_ID_STORAGE_KEY);
    if (existing && existing.length > 0) {
      return existing;
    }
    const generated =
      typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : '00000000-0000-4000-8000-000000000001';
    window.localStorage.setItem(GUEST_ID_STORAGE_KEY, generated);
    return generated;
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.warn('localStorage unavailable for guest_id persistence:', err.message);
    }
    return '00000000-0000-4000-8000-000000000001';
  }
}

export const useGameStore = create<GameState>((set, get) => ({
  guestId: loadOrCreateGuestId(),
  screen: 'title',
  selectedHero: 'lexi',
  mode: 'exam',
  guardianName: 'Heading Golem',
  realmName: 'Adept Sanctuary',
  activeSpec: null,
  hpMax: 1,
  hpCurrent: 1,
  currentQuestionIndex: 0,
  attempts: [],
  lastReveal: null,
  codexOpen: true,
  customForgeOpen: false,

  writingGrade: null,
  speakingTurnGrade: null,
  speakingDialogue: [],
  streamingExaminerReply: '',
  isGrading: false,
  gradingError: null,

  setScreen: (screen) => {
    set({ screen });
  },

  selectHero: (selectedHero) => {
    set({ selectedHero });
  },

  setMode: (mode) => {
    set({ mode });
  },

  toggleCodex: (open) => {
    set((state) => ({ codexOpen: open ?? !state.codexOpen }));
  },

  setCustomForgeOpen: (customForgeOpen) => {
    set({ customForgeOpen });
  },

  startQuest: (spec, meta) => {
    const hpMax =
      spec.skill === 'speaking'
        ? 3
        : spec.skill === 'writing'
          ? 2
          : computeHpMax(spec.questions.length, spec.targetBand);

    set({
      screen: 'arena',
      activeSpec: spec,
      guardianName: meta.guardianName,
      realmName: meta.realmName,
      hpMax,
      hpCurrent: hpMax,
      currentQuestionIndex: 0,
      attempts: [],
      lastReveal: null,
      codexOpen: true,
      customForgeOpen: false,
      writingGrade: null,
      speakingTurnGrade: null,
      speakingDialogue:
        spec.skill === 'speaking'
          ? [
              {
                role: 'examiner',
                text: `Welcome to the Oral Chamber. Today's topic: "${spec.title}". ${spec.sourceText}`,
              },
            ]
          : [],
      streamingExaminerReply: '',
      isGrading: false,
      gradingError: null,
    });
  },

  submitAnswer: (rawAnswer) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec || state.lastReveal !== null) {
      return;
    }

    const question = spec.questions[state.currentQuestionIndex];
    if (!question) {
      return;
    }

    const graded = scoreAnswer(question, rawAnswer);
    const nextHp =
      graded.isCorrect || state.mode === 'practice'
        ? state.hpCurrent
        : Math.max(0, state.hpCurrent - 1);

    const reveal: EvidenceReveal = {
      questionId: question.id,
      isCorrect: graded.isCorrect,
      start: question.evidence.start,
      end: question.evidence.end,
      exactQuote: question.evidence.exactQuote,
      ...(graded.reason !== undefined ? { reason: graded.reason } : {}),
    };

    const nextAttempts: readonly AttemptRecord[] = [
      ...state.attempts,
      {
        questionId: question.id,
        isCorrect: graded.isCorrect,
        userAnswer: graded.normalizedUserAnswer,
      },
    ];

    set({
      hpCurrent: nextHp,
      attempts: nextAttempts,
      lastReveal: reveal,
    });

    if (graded.isCorrect) {
      gameEventBus.emit('combat:hit', {
        heroId: state.selectedHero,
        questionId: question.id,
      });
    } else {
      gameEventBus.emit('combat:hurt', {
        heroId: state.selectedHero,
        hpRemaining: nextHp,
      });
    }
  },

  advanceQuestion: () => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) {
      return;
    }

    if (state.hpCurrent <= 0) {
      gameEventBus.emit('combat:defeat', { heroId: state.selectedHero });
      set({ screen: 'outcome', lastReveal: null });
      return;
    }

    const nextIndex = state.currentQuestionIndex + 1;
    if (nextIndex >= spec.questions.length) {
      gameEventBus.emit('combat:victory', { heroId: state.selectedHero });
      set({ screen: 'outcome', lastReveal: null });
      return;
    }

    set({
      currentQuestionIndex: nextIndex,
      lastReveal: null,
    });
  },

  retryCurrentQuest: () => {
    const state = get();
    if (!state.activeSpec) return;
    get().startQuest(state.activeSpec, {
      guardianName: state.guardianName,
      realmName: state.realmName,
    });
  },

  submitWritingEssay: async (essay: string) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;

    set({ isGrading: true, gradingError: null });
    try {
      const response = await defaultClient.gradeWriting(
        {
          prompt: spec.sourceText,
          essay,
          targetBand: spec.targetBand,
        },
        state.guestId
      );

      const isBandAchieved = response.grade.estimatedBand >= spec.targetBand;
      const nextHp =
        isBandAchieved || state.mode === 'practice'
          ? state.hpCurrent
          : Math.max(0, state.hpCurrent - 1);

      set({
        writingGrade: response.grade,
        hpCurrent: nextHp,
        isGrading: false,
      });

      if (isBandAchieved) {
        gameEventBus.emit('combat:hit', {
          heroId: state.selectedHero,
          questionId: 'writing-task2',
        });
      } else {
        gameEventBus.emit('combat:hurt', {
          heroId: state.selectedHero,
          hpRemaining: nextHp,
        });
        if (nextHp <= 0) {
          gameEventBus.emit('combat:defeat', { heroId: state.selectedHero });
        }
      }
    } catch (err: unknown) {
      set({
        isGrading: false,
        gradingError: err instanceof Error ? err.message : 'Writing evaluation failed.',
      });
    }
  },

  sendSpeakingTurn: async (transcript: string, part: 'part1' | 'part2' | 'part3') => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;

    set((s) => ({
      isGrading: true,
      gradingError: null,
      streamingExaminerReply: '',
      speakingDialogue: [...s.speakingDialogue, { role: 'candidate', text: transcript }],
    }));

    try {
      const response = await defaultClient.speakingTurn(
        {
          part,
          topic: spec.title,
          transcript,
          targetBand: spec.targetBand,
        },
        state.guestId,
        {
          onSentence: (sentence: string) => {
            set((s) => ({
              streamingExaminerReply: s.streamingExaminerReply
                ? `${s.streamingExaminerReply} ${sentence}`
                : sentence,
            }));
          },
        }
      );

      const isStrongTurn = response.grade.estimatedBand >= spec.targetBand;
      const nextHp =
        isStrongTurn || state.mode === 'practice'
          ? state.hpCurrent
          : Math.max(0, state.hpCurrent - 1);

      set((s) => ({
        speakingTurnGrade: response.grade,
        speakingDialogue: [
          ...s.speakingDialogue,
          { role: 'examiner', text: response.examinerReply },
        ],
        streamingExaminerReply: '',
        hpCurrent: nextHp,
        isGrading: false,
      }));

      if (isStrongTurn) {
        gameEventBus.emit('combat:hit', {
          heroId: state.selectedHero,
          questionId: `speaking-${part}`,
        });
      } else {
        gameEventBus.emit('combat:hurt', {
          heroId: state.selectedHero,
          hpRemaining: nextHp,
        });
        if (nextHp <= 0) {
          gameEventBus.emit('combat:defeat', { heroId: state.selectedHero });
        }
      }
    } catch (err: unknown) {
      set({
        isGrading: false,
        streamingExaminerReply: '',
        gradingError: err instanceof Error ? err.message : 'Speaking turn evaluation failed.',
      });
    }
  },

  finishSkillTrial: () => {
    const state = get();
    if (state.hpCurrent <= 0) {
      gameEventBus.emit('combat:defeat', { heroId: state.selectedHero });
    } else {
      gameEventBus.emit('combat:victory', { heroId: state.selectedHero });
    }
    set({ screen: 'outcome' });
  },

  clearSkillResults: () => {
    set({
      writingGrade: null,
      speakingTurnGrade: null,
      streamingExaminerReply: '',
      isGrading: false,
      gradingError: null,
    });
  },
}));
