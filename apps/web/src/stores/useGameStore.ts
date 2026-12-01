import {
  computeHpMax,
  scoreAnswer,
  type HealthResponse,
  type LevelSpec,
  type Skill,
  type SpeakingGradeResult,
  type WritingGradeResult,
} from '@ielts-quest/shared';
import { create } from 'zustand';
import {
  getValidatedBuiltInQuests,
  type ValidatedBuiltInQuest,
} from '../adapters/FixtureCatalog.js';
import { createDefaultLevelClient } from '../adapters/LevelApiClient.js';
import { computeOutcomeAnalytics } from '../game/combatUtils.js';
import {
  gradeFocusBatch,
  type AnimatedExplanation,
} from '../game/explanationEngine.js';
import {
  resolveDimensionProgress,
} from '../game/dimensionStory.js';
import {
  buildReadingStoryScenes,
  evaluateSpeakingTurnCombo,
  getSpeakingDuelProfile,
  resolveWritingTaskType,
} from '../game/classmateEngine.js';
import { buildReadingScenarioPlan } from '../game/readingSituations.js';
import {
  buildTopicStoryBeat,
  evaluateUnlockedBadges,
  mergeMistakeVault,
  type BadgeId,
  type MistakeVaultEntry,
} from '../game/progressionEngine.js';
import { classifyTopicContext } from '../game/topicContext.js';
import type { HeroId } from '../managers/EventBus.js';
import { gameEventBus } from '../managers/EventBus.js';
import { soundFx } from '../managers/SoundFxManager.js';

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

export type TitleTabId = 'play' | 'heroes' | 'vault';

export interface StoryReaction {
  readonly speaker: string;
  readonly text: string;
  readonly tone: 'info' | 'hit' | 'hurt';
}

export type ReadingPhase = 'story' | 'exam';
export type ReadingSimSubState = 'intro' | 'active' | 'solved';
export type ReadingSubtitleMode = 'both' | 'en' | 'vi';
export type WritingPhase = 'warmup' | 'essay';

export interface UnlockedStoryVocab {
  readonly word: string;
  readonly meaningVi: string;
}

interface GameState {
  readonly guestId: string;
  readonly screen: ActiveScreen;
  readonly titleTab: TitleTabId;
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

  readonly readingPhase: ReadingPhase;
  readonly readingSubState: ReadingSimSubState;
  readonly readingSceneReady: boolean;
  readonly readingSubtitleMode: ReadingSubtitleMode;
  readonly storySceneIndex: number;
  readonly storyClearedSceneIds: readonly string[];
  readonly storyUnlockedVocab: readonly UnlockedStoryVocab[];

  readonly listeningActIndex: number;
  readonly listeningSpeakerName: string;
  readonly listeningZoneLabel: string;
  readonly listeningLine: string;

  readonly writingPhase: WritingPhase;
  readonly writingMiniGameScore: number;

  readonly speakingCombo: number;
  readonly speakingExaminerComposure: number;
  readonly speakingClearedParts: readonly ('part1' | 'part2' | 'part3')[];
  readonly speakingMatchedBoosters: readonly string[];

  readonly simStageIndex: number;
  readonly simParamValue: number;
  readonly simPulseCount: number;
  readonly activeDimensionPhaseIndex: number;
  readonly comboCount: number;
  readonly maxCombo: number;
  readonly storyReaction: StoryReaction | null;

  readonly writingGrade: WritingGradeResult | null;
  readonly speakingTurnGrade: SpeakingGradeResult | null;
  readonly speakingDialogue: readonly SpeakingMessage[];
  readonly streamingExaminerReply: string;
  readonly isGrading: boolean;
  readonly gradingError: string | null;

  readonly soundMuted: boolean;
  readonly focusMode: boolean;
  readonly contextSimExpanded: boolean;
  readonly focusDraftAnswers: Readonly<Record<string, string | readonly string[]>>;
  readonly focusSubmitted: boolean;
  readonly focusExplanations: Readonly<Record<string, AnimatedExplanation>>;
  readonly focusSelectedReviewId: string | null;
  readonly completedQuestHashes: readonly string[];
  readonly earnedBadges: readonly BadgeId[];
  readonly newlyUnlockedBadges: readonly BadgeId[];
  readonly clearedSkills: readonly Skill[];
  readonly bestBand: number;
  readonly mistakeVault: readonly MistakeVaultEntry[];
  readonly apiHealth: HealthResponse | null;
  readonly questCatalog: readonly ValidatedBuiltInQuest[];

  setScreen: (screen: ActiveScreen) => void;
  setTitleTab: (tab: TitleTabId) => void;
  selectHero: (hero: HeroId) => void;
  setMode: (mode: PlayMode) => void;
  toggleFocusMode: (enabled?: boolean) => void;
  setContextSimExpanded: (expanded: boolean) => void;
  setSimStageIndex: (stageIndex: number) => void;
  setSimParamValue: (paramValue: number) => void;
  jumpToDimensionPhase: (phaseIndex: number) => void;
  triggerSimInteraction: (source: 'hud' | 'canvas' | 'keyboard') => void;
  solveReadingStoryScene: (sceneIndex: number, chosenOption: string) => boolean;
  jumpToReadingStoryScene: (sceneIndex: number) => void;
  beginReadingSimulation: () => void;
  setReadingSceneReady: (ready: boolean) => void;
  completeReadingStage: (stageId: string, stageIndex: number) => void;
  nextReadingStage: () => void;
  cycleReadingSubtitleMode: () => void;
  unlockReadingExam: () => void;
  syncListeningCue: (cue: {
    readonly actIndex: number;
    readonly speakerName: string;
    readonly speakerSide: 'left' | 'right';
    readonly zoneLabel: string;
    readonly line: string;
  }) => void;
  setWritingPhase: (phase: WritingPhase) => void;
  recordTranslationSuccess: (roundId: string) => void;
  removeMistakeEntry: (key: string) => void;
  setFocusDraftAnswer: (questionId: string, answer: string | readonly string[]) => void;
  submitFocusSheet: () => void;
  selectFocusReviewQuestion: (questionId: string) => void;
  toggleSoundMuted: () => void;
  setApiHealth: (health: HealthResponse) => void;
  setQuestCatalog: (catalog: readonly ValidatedBuiltInQuest[]) => void;
  toggleCodex: (open?: boolean) => void;
  setCustomForgeOpen: (open: boolean) => void;
  startQuest: (spec: LevelSpec, meta: { guardianName: string; realmName: string }) => void;
  advanceToNextStage: () => boolean;
  submitAnswer: (rawAnswer: unknown) => void;
  advanceQuestion: () => void;
  retryCurrentQuest: () => void;
  submitWritingEssay: (essay: string) => Promise<void>;
  sendSpeakingTurn: (transcript: string, part: 'part1' | 'part2' | 'part3') => Promise<void>;
  finishSkillTrial: () => void;
  clearSkillResults: () => void;
}

const GUEST_ID_STORAGE_KEY = 'ielts_quest_guest_id';
const COMPLETED_QUESTS_STORAGE_KEY = 'ielts_quest_completed_hashes';
const EARNED_BADGES_STORAGE_KEY = 'ielts_quest_earned_badges';
const CLEARED_SKILLS_STORAGE_KEY = 'ielts_quest_cleared_skills';
const BEST_BAND_STORAGE_KEY = 'ielts_quest_best_band';
const MISTAKE_VAULT_STORAGE_KEY = 'ielts_quest_mistake_vault';
const defaultClient = createDefaultLevelClient();

function readJsonStorage<T>(key: string, fallback: T, guard: (val: unknown) => val is T): T {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return guard(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function isMistakeArray(val: unknown): val is MistakeVaultEntry[] {
  return (
    Array.isArray(val) &&
    val.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { key?: unknown }).key === 'string' &&
        typeof (item as { prompt?: unknown }).prompt === 'string'
    )
  );
}

function loadBestBand(): number {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return 0;
  }
  try {
    const raw = window.localStorage.getItem(BEST_BAND_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadCompletedHashes(): readonly string[] {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(COMPLETED_QUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

function persistCompletedHashes(hashes: readonly string[]): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return;
  }
  try {
    window.localStorage.setItem(COMPLETED_QUESTS_STORAGE_KEY, JSON.stringify(hashes));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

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
  titleTab: 'play',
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

  readingPhase: 'story',
  readingSubState: 'intro',
  readingSceneReady: false,
  readingSubtitleMode: 'both',
  storySceneIndex: 0,
  storyClearedSceneIds: [],
  storyUnlockedVocab: [],

  listeningActIndex: 0,
  listeningSpeakerName: 'Exhibit Guide',
  listeningZoneLabel: 'STAGE BRIEFING',
  listeningLine: '',

  writingPhase: 'warmup',
  writingMiniGameScore: 0,

  speakingCombo: 0,
  speakingExaminerComposure: 100,
  speakingClearedParts: [],
  speakingMatchedBoosters: [],

  simStageIndex: 0,
  simParamValue: 320,
  simPulseCount: 0,
  activeDimensionPhaseIndex: 0,
  comboCount: 0,
  maxCombo: 0,
  storyReaction: null,

  writingGrade: null,
  speakingTurnGrade: null,
  speakingDialogue: [],
  streamingExaminerReply: '',
  isGrading: false,
  gradingError: null,
  soundMuted: false,
  focusMode: false,
  contextSimExpanded: false,
  focusDraftAnswers: {},
  focusSubmitted: false,
  focusExplanations: {},
  focusSelectedReviewId: null,
  completedQuestHashes: loadCompletedHashes(),
  earnedBadges: readJsonStorage<string[]>(EARNED_BADGES_STORAGE_KEY, [], isStringArray) as BadgeId[],
  newlyUnlockedBadges: [],
  clearedSkills: readJsonStorage<string[]>(CLEARED_SKILLS_STORAGE_KEY, [], isStringArray) as Skill[],
  bestBand: loadBestBand(),
  mistakeVault: readJsonStorage<MistakeVaultEntry[]>(MISTAKE_VAULT_STORAGE_KEY, [], isMistakeArray),
  apiHealth: null,
  questCatalog: getValidatedBuiltInQuests(),

  setScreen: (screen) => {
    set({ screen });
  },

  setTitleTab: (titleTab) => {
    set({ titleTab });
  },

  selectHero: (selectedHero) => {
    set({ selectedHero });
  },

  setMode: (mode) => {
    set({ mode });
  },

  toggleFocusMode: (enabled) => {
    set((state) => ({
      focusMode: enabled ?? !state.focusMode,
      codexOpen: true,
      lastReveal: state.focusSubmitted ? state.lastReveal : null,
    }));
  },

  setContextSimExpanded: (contextSimExpanded) => {
    set({ contextSimExpanded });
  },

  setSimStageIndex: (stageIndex) => {
    const state = get();
    const spec = state.activeSpec;
    const nextIdx = stageIndex === 1 ? 1 : 0;
    if (!spec) {
      set({ simStageIndex: nextIdx });
      return;
    }
    const dim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      state.attempts
    );
    const matchingPhase =
      dim.chapter.phases.find((p) => p.simStageIndex === nextIdx) ?? dim.activePhase;
    const profile = classifyTopicContext(spec);
    const story = buildTopicStoryBeat(profile.id, state.selectedHero, nextIdx);
    set({
      simStageIndex: nextIdx,
      activeDimensionPhaseIndex: matchingPhase.index,
      simParamValue: matchingPhase.recommendedParamValue,
      storyReaction: {
        speaker: `${dim.heroSpeakerName} · ${matchingPhase.title}`,
        text: `${matchingPhase.phenomenonExplanation} (${story.activeStageAction})`,
        tone: 'info',
      },
    });
    gameEventBus.emit('sim:pulse', {
      stageIndex: nextIdx,
      paramValue: matchingPhase.recommendedParamValue,
      source: 'hud',
    });
  },

  setSimParamValue: (simParamValue) => {
    set({ simParamValue });
  },

  jumpToDimensionPhase: (phaseIndex) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;
    const dim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      state.attempts
    );
    const clampedIdx = Math.max(0, Math.min(dim.chapter.phases.length - 1, phaseIndex));
    const phase = dim.chapter.phases[clampedIdx] ?? dim.activePhase;
    soundFx.playSimTrigger();
    set({
      activeDimensionPhaseIndex: phase.index,
      simStageIndex: phase.simStageIndex,
      simParamValue: phase.recommendedParamValue,
      simPulseCount: state.simPulseCount + 1,
      storyReaction: {
        speaker: `${dim.heroSpeakerName} · ${phase.title}`,
        text: `${phase.phenomenonProblem} → ${phase.heroAction}`,
        tone: 'info',
      },
    });
    gameEventBus.emit('sim:pulse', {
      stageIndex: phase.simStageIndex,
      paramValue: phase.recommendedParamValue,
      source: 'hud',
    });
  },

  triggerSimInteraction: (source) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;
    const dim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      state.attempts
    );
    const phase =
      dim.chapter.phases[state.activeDimensionPhaseIndex] ?? dim.activePhase;
    const nextPulse = state.simPulseCount + 1;
    soundFx.playSimTrigger();
    set({
      simPulseCount: nextPulse,
      storyReaction: {
        speaker: `${dim.heroSpeakerName} · ${phase.title}`,
        text: `${phase.heroAction} ${phase.phenomenonExplanation}`,
        tone: 'info',
      },
    });
    gameEventBus.emit('sim:pulse', {
      stageIndex: state.simStageIndex,
      paramValue: state.simParamValue,
      source,
    });
  },

  solveReadingStoryScene: (sceneIndex, chosenOption) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return false;
    const scenes = buildReadingStoryScenes(spec);
    const scene = scenes[sceneIndex];
    if (!scene) return false;

    const isCorrect = chosenOption === scene.correctOption;
    if (!isCorrect) {
      set({
        storyReaction: {
          speaker: state.guardianName,
          text: `Chưa chuẩn xác! Gợi ý từ cơ chế "${scene.title}": ${scene.phenomenonExplanation}`,
          tone: 'hurt',
        },
      });
      return false;
    }

    const nextCleared = state.storyClearedSceneIds.includes(scene.phaseId)
      ? state.storyClearedSceneIds
      : [...state.storyClearedSceneIds, scene.phaseId];
    const nextVocab = state.storyUnlockedVocab.some((v) => v.word === scene.vocabWord)
      ? state.storyUnlockedVocab
      : [...state.storyUnlockedVocab, { word: scene.vocabWord, meaningVi: scene.vocabMeaningVi }];

    const nextSceneIdx = Math.min(scenes.length - 1, sceneIndex + 1);
    const nextScene = scenes[nextSceneIdx] ?? scene;
    const allCleared = nextCleared.length >= scenes.length;
    const nextCombo = state.comboCount + 1;

    soundFx.playComboHit(nextCombo);
    set({
      storyClearedSceneIds: nextCleared,
      storyUnlockedVocab: nextVocab,
      storySceneIndex: allCleared ? sceneIndex : nextSceneIdx,
      activeDimensionPhaseIndex: allCleared ? scene.index : nextScene.index,
      simStageIndex: nextScene.simStageIndex,
      simParamValue: nextScene.recommendedParamValue,
      simPulseCount: state.simPulseCount + 1,
      comboCount: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      storyReaction: {
        speaker: `Mở khóa từ vựng: ${scene.vocabWord}`,
        text: allCleared
          ? 'Tuyệt vời! Toàn bộ bối cảnh & từ khóa cốt truyện đã sáng tỏ — Đề thi IELTS Reading đã mở khóa!'
          : `${scene.phenomenonExplanation} → Tiếp tục ${nextScene.title}`,
        tone: 'hit',
      },
    });
    gameEventBus.emit('combat:hit', {
      heroId: state.selectedHero,
      questionId: `story-${scene.phaseId}`,
      comboCount: nextCombo,
    });
    gameEventBus.emit('sim:pulse', {
      stageIndex: nextScene.simStageIndex,
      paramValue: nextScene.recommendedParamValue,
      source: 'hud',
    });
    return true;
  },

  jumpToReadingStoryScene: (sceneIndex) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;
    const plan = buildReadingScenarioPlan(spec);
    const clamped = Math.max(0, Math.min(plan.stages.length - 1, sceneIndex));
    const stage = plan.stages[clamped];
    if (!stage) return;
    const alreadyCleared = state.storyClearedSceneIds.includes(stage.id);
    soundFx.playSimTrigger();
    set({
      storySceneIndex: clamped,
      readingSubState: alreadyCleared ? 'solved' : 'active',
      activeDimensionPhaseIndex: clamped,
      simPulseCount: state.simPulseCount + 1,
      storyReaction: {
        speaker: stage.titleEn,
        text: stage.introSubtitle.vi,
        tone: 'info',
      },
    });
  },

  beginReadingSimulation: () => {
    soundFx.playSimTrigger();
    set({
      readingSubState: 'active',
      storySceneIndex: 0,
    });
  },

  setReadingSceneReady: (readingSceneReady) => {
    set({ readingSceneReady });
  },

  completeReadingStage: (stageId, stageIndex) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;
    const plan = buildReadingScenarioPlan(spec);
    const stage = plan.stages[stageIndex] ?? plan.stages.find((s) => s.id === stageId);
    if (!stage) return;

    const alreadyCleared = state.storyClearedSceneIds.includes(stage.id);
    const nextCleared = alreadyCleared
      ? state.storyClearedSceneIds
      : [...state.storyClearedSceneIds, stage.id];
    const nextVocab = state.storyUnlockedVocab.some((v) => v.word === stage.vocabUnlocked.word)
      ? state.storyUnlockedVocab
      : [...state.storyUnlockedVocab, stage.vocabUnlocked];
    const nextCombo = alreadyCleared ? state.comboCount : state.comboCount + 1;

    soundFx.playStageClear();
    set({
      storyClearedSceneIds: nextCleared,
      storyUnlockedVocab: nextVocab,
      readingSubState: 'solved',
      comboCount: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      storyReaction: {
        speaker: `Unlocked · ${stage.vocabUnlocked.word}`,
        text: stage.solvedSubtitle.vi,
        tone: 'hit',
      },
    });
    gameEventBus.emit('reading:stageComplete', {
      stageId: stage.id,
      stageIndex: stage.index,
    });
  },

  nextReadingStage: () => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec) return;
    const plan = buildReadingScenarioPlan(spec);
    const nextIdx = state.storySceneIndex + 1;
    if (nextIdx >= plan.stages.length) {
      return;
    }
    const nextStage = plan.stages[nextIdx];
    const alreadyCleared = nextStage ? state.storyClearedSceneIds.includes(nextStage.id) : false;
    soundFx.playSimTrigger();
    set({
      storySceneIndex: nextIdx,
      readingSubState: alreadyCleared ? 'solved' : 'active',
      activeDimensionPhaseIndex: nextIdx,
    });
  },

  cycleReadingSubtitleMode: () => {
    set((state) => ({
      readingSubtitleMode:
        state.readingSubtitleMode === 'both'
          ? 'en'
          : state.readingSubtitleMode === 'en'
            ? 'vi'
            : 'both',
    }));
  },

  unlockReadingExam: () => {
    soundFx.playSimTrigger();
    set({
      readingPhase: 'exam',
      codexOpen: true,
      storyReaction: {
        speaker: 'IELTS Reading Exam Unlocked',
        text: 'Hãy áp dụng bối cảnh và từ vựng vừa khám phá để chinh phục toàn bộ câu hỏi IELTS!',
        tone: 'hit',
      },
    });
  },

  syncListeningCue: (cue) => {
    set({
      listeningActIndex: cue.actIndex,
      listeningSpeakerName: cue.speakerName,
      listeningZoneLabel: cue.zoneLabel,
      listeningLine: cue.line,
      storyReaction: {
        speaker: `${cue.speakerName} · ${cue.zoneLabel}`,
        text: cue.line,
        tone: 'info',
      },
    });
    gameEventBus.emit('listening:cue', cue);
  },

  setWritingPhase: (writingPhase) => {
    set({ writingPhase });
  },

  recordTranslationSuccess: (roundId) => {
    const state = get();
    const nextCombo = state.comboCount + 1;
    soundFx.playComboHit(nextCombo);
    set({
      writingMiniGameScore: state.writingMiniGameScore + 1,
      comboCount: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      storyReaction: {
        speaker: 'Academic Sentence Forge',
        text: `Chuẩn cấu trúc Band 7.5+ (${roundId})! Sức mạnh đòn đánh bài viết đã tăng thêm.`,
        tone: 'hit',
      },
    });
    gameEventBus.emit('combat:hit', {
      heroId: state.selectedHero,
      questionId: `writing-forge-${roundId}`,
      comboCount: nextCombo,
    });
  },

  removeMistakeEntry: (key) => {
    set((state) => {
      const next = state.mistakeVault.filter((entry) => entry.key !== key);
      writeJsonStorage(MISTAKE_VAULT_STORAGE_KEY, next);
      return { mistakeVault: next };
    });
  },

  setFocusDraftAnswer: (questionId, answer) => {
    set((state) => {
      if (state.focusSubmitted) {
        return state;
      }
      return {
        focusDraftAnswers: {
          ...state.focusDraftAnswers,
          [questionId]: answer,
        },
      };
    });
  },

  submitFocusSheet: () => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec || state.focusSubmitted) {
      return;
    }

    const batch = gradeFocusBatch(spec, state.focusDraftAnswers, state.mode, state.hpMax);
    const firstMistake = batch.attempts.find((a) => !a.isCorrect);
    const targetQuestionId = firstMistake?.questionId ?? spec.questions[0]?.id ?? null;
    const targetQuestion = spec.questions.find((q) => q.id === targetQuestionId);
    const targetExplanation = targetQuestionId
      ? batch.explanationsByQuestionId[targetQuestionId]
      : undefined;

    let runningStreak = 0;
    let focusMaxCombo = 0;
    for (const a of batch.attempts) {
      if (a.isCorrect) {
        runningStreak += 1;
        focusMaxCombo = Math.max(focusMaxCombo, runningStreak);
      } else {
        runningStreak = 0;
      }
    }

    const isVictory = batch.hpRemaining > 0;
    const nextCompleted =
      isVictory && !state.completedQuestHashes.includes(spec.sourceHash)
        ? [...state.completedQuestHashes, spec.sourceHash]
        : state.completedQuestHashes;
    if (nextCompleted !== state.completedQuestHashes) {
      persistCompletedHashes(nextCompleted);
    }

    const nextSkills =
      isVictory && !state.clearedSkills.includes(spec.skill)
        ? [...state.clearedSkills, spec.skill]
        : state.clearedSkills;
    if (nextSkills !== state.clearedSkills) {
      writeJsonStorage(CLEARED_SKILLS_STORAGE_KEY, nextSkills);
    }

    const analytics = computeOutcomeAnalytics({
      spec,
      attempts: batch.attempts,
      hpCurrent: batch.hpRemaining,
      hpMax: state.hpMax,
      mode: state.mode,
      writingGrade: null,
      speakingTurnGrade: null,
    });
    const nextBestBand = Math.max(state.bestBand, analytics.estimatedBand);
    if (nextBestBand !== state.bestBand) {
      writeJsonStorage(BEST_BAND_STORAGE_KEY, nextBestBand);
    }

    const badgeEval = evaluateUnlockedBadges({
      existingBadges: state.earnedBadges,
      completedQuestsCount: nextCompleted.length,
      clearedSkills: nextSkills,
      isVictory,
      spec,
      maxCombo: Math.max(state.maxCombo, focusMaxCombo),
      usedFocusMode: true,
      estimatedBand: analytics.estimatedBand,
    });
    if (badgeEval.newlyUnlocked.length > 0) {
      writeJsonStorage(EARNED_BADGES_STORAGE_KEY, badgeEval.allBadges);
    }

    const nextVault = mergeMistakeVault(state.mistakeVault, spec, batch.attempts);
    writeJsonStorage(MISTAKE_VAULT_STORAGE_KEY, nextVault);

    set({
      attempts: batch.attempts,
      hpCurrent: batch.hpRemaining,
      comboCount: runningStreak,
      maxCombo: Math.max(state.maxCombo, focusMaxCombo),
      focusSubmitted: true,
      focusExplanations: batch.explanationsByQuestionId,
      focusSelectedReviewId: targetQuestionId,
      completedQuestHashes: nextCompleted,
      clearedSkills: nextSkills,
      bestBand: nextBestBand,
      earnedBadges: badgeEval.allBadges,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
      mistakeVault: nextVault,
      lastReveal:
        targetQuestion && targetExplanation
          ? {
              questionId: targetQuestion.id,
              isCorrect: targetExplanation.isCorrect,
              start: targetQuestion.evidence.start,
              end: targetQuestion.evidence.end,
              exactQuote: targetQuestion.evidence.exactQuote,
            }
          : null,
    });
  },

  selectFocusReviewQuestion: (questionId) => {
    const state = get();
    const spec = state.activeSpec;
    if (!spec || !state.focusSubmitted) {
      return;
    }
    const q = spec.questions.find((item) => item.id === questionId);
    const exp = state.focusExplanations[questionId];
    if (!q || !exp) {
      return;
    }
    set({
      focusSelectedReviewId: questionId,
      lastReveal: {
        questionId: q.id,
        isCorrect: exp.isCorrect,
        start: q.evidence.start,
        end: q.evidence.end,
        exactQuote: q.evidence.exactQuote,
      },
    });
  },

  toggleSoundMuted: () => {
    const next = !get().soundMuted;
    soundFx.setMuted(next);
    set({ soundMuted: next });
  },

  setApiHealth: (apiHealth) => {
    set({ apiHealth });
  },

  setQuestCatalog: (questCatalog) => {
    set({ questCatalog });
  },

  toggleCodex: (open) => {
    set((state) => ({ codexOpen: open ?? !state.codexOpen }));
  },

  setCustomForgeOpen: (customForgeOpen) => {
    set({ customForgeOpen });
  },

  startQuest: (spec, meta) => {
    const state = get();
    const hpMax =
      spec.skill === 'speaking'
        ? 3
        : spec.skill === 'writing'
          ? 2
          : computeHpMax(spec.questions.length, spec.targetBand);

    const dim = resolveDimensionProgress(spec, state.selectedHero, 0, []);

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
      contextSimExpanded: false,
      readingPhase: spec.skill === 'reading' ? 'story' : 'exam',
      readingSubState: 'intro',
      readingSceneReady: false,
      storySceneIndex: 0,
      storyClearedSceneIds: [],
      storyUnlockedVocab: [],
      listeningActIndex: 0,
      listeningSpeakerName: 'Exhibit Guide',
      listeningZoneLabel: 'STAGE BRIEFING',
      listeningLine: '',
      writingPhase: 'warmup',
      writingMiniGameScore: 0,
      speakingCombo: 0,
      speakingExaminerComposure: 100,
      speakingClearedParts: [],
      speakingMatchedBoosters: [],
      simStageIndex: dim.activePhase.simStageIndex,
      simParamValue: dim.activePhase.recommendedParamValue,
      simPulseCount: 0,
      activeDimensionPhaseIndex: dim.activePhaseIndex,
      comboCount: 0,
      maxCombo: 0,
      newlyUnlockedBadges: [],
      storyReaction: {
        speaker: `${dim.heroSpeakerName} (${dim.chapter.heroRoleTitle})`,
        text: `${dim.chapter.arrivalNarrative} ${dim.activePhase.phenomenonProblem}`,
        tone: 'info',
      },
      focusDraftAnswers: {},
      focusSubmitted: false,
      focusExplanations: {},
      focusSelectedReviewId: null,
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

  advanceToNextStage: () => {
    const state = get();
    const { activeSpec, questCatalog } = state;
    if (!activeSpec || questCatalog.length === 0) {
      return false;
    }
    const currentIdx = questCatalog.findIndex(
      (q) => q.spec.sourceHash === activeSpec.sourceHash
    );
    const nextQuest =
      currentIdx >= 0 && currentIdx + 1 < questCatalog.length
        ? questCatalog[currentIdx + 1]
        : questCatalog[0];
    if (!nextQuest) {
      return false;
    }
    get().startQuest(nextQuest.spec, {
      guardianName: nextQuest.meta.guardianName,
      realmName: nextQuest.meta.realmName,
    });
    return true;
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

    const nextCombo = graded.isCorrect ? state.comboCount + 1 : 0;
    const nextMaxCombo = Math.max(state.maxCombo, nextCombo);

    const reveal: EvidenceReveal = {
      questionId: question.id,
      isCorrect: graded.isCorrect,
      start: question.evidence.start,
      end: question.evidence.end,
      exactQuote: question.evidence.exactQuote,
      ...(graded.reason !== undefined ? { reason: graded.reason } : {}),
    };

    const currentAttempt: AttemptRecord = {
      questionId: question.id,
      isCorrect: graded.isCorrect,
      userAnswer: graded.normalizedUserAnswer,
    };

    const nextAttempts: readonly AttemptRecord[] = [...state.attempts, currentAttempt];
    const nextVault = mergeMistakeVault(state.mistakeVault, spec, [currentAttempt]);
    writeJsonStorage(MISTAKE_VAULT_STORAGE_KEY, nextVault);

    const dim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      nextAttempts
    );
    const nextStageIdx = dim.activePhase.simStageIndex;
    const reactionText = graded.isCorrect
      ? dim.activePhase.phenomenonExplanation
      : `${dim.activePhase.phenomenonProblem} · Gợi ý hóa giải: ${dim.activePhase.phenomenonExplanation}`;

    set({
      hpCurrent: nextHp,
      attempts: nextAttempts,
      lastReveal: reveal,
      comboCount: nextCombo,
      maxCombo: nextMaxCombo,
      activeDimensionPhaseIndex: dim.activePhaseIndex,
      simStageIndex: nextStageIdx,
      simParamValue: graded.isCorrect ? dim.activePhase.recommendedParamValue : state.simParamValue,
      simPulseCount: graded.isCorrect ? state.simPulseCount + 1 : state.simPulseCount,
      mistakeVault: nextVault,
      storyReaction: {
        speaker: graded.isCorrect
          ? `${dim.heroSpeakerName} · ${dim.activePhase.resolutionCallout}`
          : `${dim.chapter.bossPersonaTitle} (${state.guardianName})`,
        text: reactionText,
        tone: graded.isCorrect ? 'hit' : 'hurt',
      },
    });

    if (graded.isCorrect) {
      soundFx.playComboHit(nextCombo);
      gameEventBus.emit('combat:hit', {
        heroId: state.selectedHero,
        questionId: question.id,
        comboCount: nextCombo,
      });
      gameEventBus.emit('sim:pulse', {
        stageIndex: nextStageIdx,
        paramValue: dim.activePhase.recommendedParamValue,
        source: 'answer',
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
      const nextCompleted = state.completedQuestHashes.includes(spec.sourceHash)
        ? state.completedQuestHashes
        : [...state.completedQuestHashes, spec.sourceHash];
      persistCompletedHashes(nextCompleted);

      const nextSkills = state.clearedSkills.includes(spec.skill)
        ? state.clearedSkills
        : [...state.clearedSkills, spec.skill];
      if (nextSkills !== state.clearedSkills) {
        writeJsonStorage(CLEARED_SKILLS_STORAGE_KEY, nextSkills);
      }

      const analytics = computeOutcomeAnalytics({
        spec,
        attempts: state.attempts,
        hpCurrent: state.hpCurrent,
        hpMax: state.hpMax,
        mode: state.mode,
        writingGrade: state.writingGrade,
        speakingTurnGrade: state.speakingTurnGrade,
      });
      const nextBestBand = Math.max(state.bestBand, analytics.estimatedBand);
      if (nextBestBand !== state.bestBand) {
        writeJsonStorage(BEST_BAND_STORAGE_KEY, nextBestBand);
      }

      const badgeEval = evaluateUnlockedBadges({
        existingBadges: state.earnedBadges,
        completedQuestsCount: nextCompleted.length,
        clearedSkills: nextSkills,
        isVictory: true,
        spec,
        maxCombo: state.maxCombo,
        usedFocusMode: state.focusMode,
        estimatedBand: analytics.estimatedBand,
      });
      if (badgeEval.newlyUnlocked.length > 0) {
        writeJsonStorage(EARNED_BADGES_STORAGE_KEY, badgeEval.allBadges);
      }

      set({
        screen: 'outcome',
        lastReveal: null,
        completedQuestHashes: nextCompleted,
        clearedSkills: nextSkills,
        bestBand: nextBestBand,
        earnedBadges: badgeEval.allBadges,
        newlyUnlockedBadges: badgeEval.newlyUnlocked,
      });
      return;
    }

    const prevDim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      state.currentQuestionIndex,
      state.attempts
    );
    const nextDim = resolveDimensionProgress(
      spec,
      state.selectedHero,
      nextIndex,
      state.attempts
    );
    const phaseChanged = nextDim.activePhaseIndex !== prevDim.activePhaseIndex;

    set({
      currentQuestionIndex: nextIndex,
      lastReveal: null,
      activeDimensionPhaseIndex: nextDim.activePhaseIndex,
      ...(phaseChanged
        ? {
            simStageIndex: nextDim.activePhase.simStageIndex,
            simParamValue: nextDim.activePhase.recommendedParamValue,
            storyReaction: {
              speaker: `${nextDim.heroSpeakerName} · ${nextDim.activePhase.title}`,
              text: `${nextDim.activePhase.phenomenonProblem} ${nextDim.activePhase.heroAction}`,
              tone: 'info' as const,
            },
          }
        : {}),
    });

    if (phaseChanged) {
      gameEventBus.emit('sim:pulse', {
        stageIndex: nextDim.activePhase.simStageIndex,
        paramValue: nextDim.activePhase.recommendedParamValue,
        source: 'answer',
      });
    }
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
      const taskType = resolveWritingTaskType(spec);
      const response = await defaultClient.gradeWriting(
        {
          prompt: spec.sourceText,
          essay,
          targetBand: spec.targetBand,
          taskType,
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
          questionId: `writing-${taskType}`,
          comboCount: Math.max(1, state.comboCount),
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

      const duelProfile = getSpeakingDuelProfile(spec);
      const partGuide = duelProfile.parts.find((p) => p.part === part);
      const duelOutcome = evaluateSpeakingTurnCombo({
        transcript,
        currentCombo: state.speakingCombo,
        estimatedBand: response.grade.estimatedBand,
        targetBand: spec.targetBand,
        powerUps: partGuide?.powerUps ?? [],
      });

      const isStrongTurn = duelOutcome.nextCombo > 0;
      const nextHp =
        isStrongTurn || state.mode === 'practice'
          ? state.hpCurrent
          : Math.max(0, state.hpCurrent - 1);
      const nextComposure = Math.max(0, state.speakingExaminerComposure - duelOutcome.damageToComposure);
      const nextClearedParts = state.speakingClearedParts.includes(part)
        ? state.speakingClearedParts
        : [...state.speakingClearedParts, part];
      const nextBoosters = [
        ...new Set([...state.speakingMatchedBoosters, ...duelOutcome.matchedBoosters]),
      ];

      set((s) => ({
        speakingTurnGrade: response.grade,
        speakingDialogue: [
          ...s.speakingDialogue,
          { role: 'examiner', text: response.examinerReply },
        ],
        streamingExaminerReply: '',
        hpCurrent: nextHp,
        speakingCombo: duelOutcome.nextCombo,
        comboCount: duelOutcome.nextCombo,
        maxCombo: Math.max(s.maxCombo, duelOutcome.nextCombo),
        speakingExaminerComposure: nextComposure,
        speakingClearedParts: nextClearedParts,
        speakingMatchedBoosters: nextBoosters,
        storyReaction: {
          speaker: isStrongTurn
            ? `Đòn Phản Biện ${duelOutcome.comboLabel || 'Chuẩn Xác'}`
            : 'Echo Arbiter · Phản Đòn',
          text: isStrongTurn
            ? duelOutcome.matchedBoosters.length > 0
              ? `Dùng trúng từ khóa ăn điểm (${duelOutcome.matchedBoosters.join(', ')})! Gây ${String(duelOutcome.damageToComposure)}% áp lực.`
              : `Trả lời trôi chảy Band ${response.grade.estimatedBand.toFixed(1)}! Duy trì chuỗi Combo.`
            : 'Câu trả lời hơi ngắn — thử thêm ví dụ thực tế hoặc dùng 1 Lexical Power-Up!',
          tone: isStrongTurn ? 'hit' : 'hurt',
        },
        isGrading: false,
      }));

      gameEventBus.emit('speaking:duel', {
        heroId: state.selectedHero,
        comboCount: duelOutcome.nextCombo,
        lexicalHitCount: duelOutcome.matchedBoosters.length,
        composureRatio: nextComposure / 100,
      });

      if (isStrongTurn) {
        soundFx.playComboHit(duelOutcome.nextCombo);
        gameEventBus.emit('combat:hit', {
          heroId: state.selectedHero,
          questionId: `speaking-${part}`,
          comboCount: duelOutcome.nextCombo,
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
    const spec = state.activeSpec;
    if (state.hpCurrent <= 0) {
      gameEventBus.emit('combat:defeat', { heroId: state.selectedHero });
      set({ screen: 'outcome' });
      return;
    }
    gameEventBus.emit('combat:victory', { heroId: state.selectedHero });
    if (!spec) {
      set({ screen: 'outcome' });
      return;
    }
    const nextCompleted = state.completedQuestHashes.includes(spec.sourceHash)
      ? state.completedQuestHashes
      : [...state.completedQuestHashes, spec.sourceHash];
    if (nextCompleted !== state.completedQuestHashes) {
      persistCompletedHashes(nextCompleted);
    }

    const nextSkills = state.clearedSkills.includes(spec.skill)
      ? state.clearedSkills
      : [...state.clearedSkills, spec.skill];
    if (nextSkills !== state.clearedSkills) {
      writeJsonStorage(CLEARED_SKILLS_STORAGE_KEY, nextSkills);
    }

    const analytics = computeOutcomeAnalytics({
      spec,
      attempts: state.attempts,
      hpCurrent: state.hpCurrent,
      hpMax: state.hpMax,
      mode: state.mode,
      writingGrade: state.writingGrade,
      speakingTurnGrade: state.speakingTurnGrade,
    });
    const nextBestBand = Math.max(state.bestBand, analytics.estimatedBand);
    if (nextBestBand !== state.bestBand) {
      writeJsonStorage(BEST_BAND_STORAGE_KEY, nextBestBand);
    }

    const badgeEval = evaluateUnlockedBadges({
      existingBadges: state.earnedBadges,
      completedQuestsCount: nextCompleted.length,
      clearedSkills: nextSkills,
      isVictory: true,
      spec,
      maxCombo: state.maxCombo,
      usedFocusMode: state.focusMode,
      estimatedBand: analytics.estimatedBand,
    });
    if (badgeEval.newlyUnlocked.length > 0) {
      writeJsonStorage(EARNED_BADGES_STORAGE_KEY, badgeEval.allBadges);
    }

    set({
      screen: 'outcome',
      completedQuestHashes: nextCompleted,
      clearedSkills: nextSkills,
      bestBand: nextBestBand,
      earnedBadges: badgeEval.allBadges,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    });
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
