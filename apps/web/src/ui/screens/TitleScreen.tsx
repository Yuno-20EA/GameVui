import {
  Award,
  BookOpen,
  CheckCircle2,
  Hammer,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState, type JSX } from 'react';
import type { Skill } from '@ielts-quest/shared';
import {
  deriveQuestMeta,
  getValidatedBuiltInQuests,
  type ValidatedBuiltInQuest,
} from '../../adapters/FixtureCatalog.js';
import { createDefaultLevelClient } from '../../adapters/LevelApiClient.js';
import {
  filterQuests,
  getGuardianPortraitPath,
  getHeroPortraitPath,
  type BandTierFilter,
} from '../../game/combatUtils.js';
import { buildAnswerExplanation } from '../../game/explanationEngine.js';
import { getDimensionChapter, getDimensionChapterForSpec } from '../../game/dimensionStory.js';
import { BADGE_CATALOG } from '../../game/progressionEngine.js';
import type { TopicContextId } from '../../game/topicContext.js';
import type { HeroId } from '../../managers/EventBus.js';
import { useGameStore, type TitleTabId } from '../../stores/useGameStore.js';
import { ExplanationAnimator } from '../hud/ExplanationAnimator.js';
import { AnimatedTowersBackdrop } from './AnimatedTowersBackdrop.js';

const levelClient = createDefaultLevelClient();

const HEROES: readonly {
  readonly id: HeroId;
  readonly name: string;
  readonly title: string;
  readonly perk: string;
  readonly specialty: string;
}[] = [
  {
    id: 'lexi',
    name: 'Lexi',
    title: 'The Scribe',
    perk: 'Reading Specialist — Highlights lexical & syntactic anchors',
    specialty: 'Phân tích cấu trúc đoạn văn & mô phỏng cơ chế kỹ thuật',
  },
  {
    id: 'veritus',
    name: 'Veritus',
    title: 'The Inquisitor',
    perk: 'Truth Seeker — Bonus focus for TFNG & Inference trials',
    specialty: 'Truy vết mâu thuẫn TRUE / FALSE / NOT GIVEN chính xác',
  },
  {
    id: 'echo',
    name: 'Echo',
    title: 'The Chronicler',
    perk: 'Listening Specialist — Acoustic shield & Map Labeling',
    specialty: 'Định hướng bản đồ không gian & nghe bắt từ khóa số liệu',
  },
];

const DIMENSION_ORDER: readonly TopicContextId[] = [
  'shinkansen_maglev',
  'urban_ecology',
  'cognitive_neuro',
  'energy_climate',
  'architecture_archive',
  'marine_microplastics',
  'laser_interferometry',
  'general_academic',
];

const BAND_FILTERS: readonly { readonly key: BandTierFilter; readonly label: string }[] = [
  { key: 'all', label: 'All Bands' },
  { key: '4.5', label: 'Band 4.5' },
  { key: '5.5', label: 'Band 5.5' },
  { key: '6.5', label: 'Band 6.5' },
  { key: '7.5', label: 'Band 7.5+' },
];

function mergeQuestCatalog(
  builtIn: readonly ValidatedBuiltInQuest[],
  apiQuests: readonly ValidatedBuiltInQuest[]
): readonly ValidatedBuiltInQuest[] {
  const byHash = new Map<string, ValidatedBuiltInQuest>();
  for (const item of builtIn) {
    byHash.set(item.spec.sourceHash, item);
  }
  for (const item of apiQuests) {
    if (!byHash.has(item.spec.sourceHash)) {
      byHash.set(item.spec.sourceHash, item);
    }
  }
  return [...byHash.values()];
}

export function TitleScreen(): JSX.Element | null {
  const screen = useGameStore((s) => s.screen);
  const titleTab = useGameStore((s) => s.titleTab);
  const selectedHero = useGameStore((s) => s.selectedHero);
  const mode = useGameStore((s) => s.mode);
  const focusMode = useGameStore((s) => s.focusMode);
  const customForgeOpen = useGameStore((s) => s.customForgeOpen);
  const completedQuestHashes = useGameStore((s) => s.completedQuestHashes);
  const earnedBadges = useGameStore((s) => s.earnedBadges);
  const bestBand = useGameStore((s) => s.bestBand);
  const mistakeVault = useGameStore((s) => s.mistakeVault);
  const catalog = useGameStore((s) => s.questCatalog);

  const setTitleTab = useGameStore((s) => s.setTitleTab);
  const selectHero = useGameStore((s) => s.selectHero);
  const setMode = useGameStore((s) => s.setMode);
  const toggleFocusMode = useGameStore((s) => s.toggleFocusMode);
  const setApiHealth = useGameStore((s) => s.setApiHealth);
  const setQuestCatalog = useGameStore((s) => s.setQuestCatalog);
  const startQuest = useGameStore((s) => s.startQuest);
  const setCustomForgeOpen = useGameStore((s) => s.setCustomForgeOpen);
  const removeMistakeEntry = useGameStore((s) => s.removeMistakeEntry);

  const [skillFilter, setSkillFilter] = useState<Skill | 'all'>('all');
  const [bandFilter, setBandFilter] = useState<BandTierFilter>('all');
  const [expandedMistakeKey, setExpandedMistakeKey] = useState<string | null>(null);

  useEffect(() => {
    if (levelClient.mode !== 'live') {
      return;
    }

    let cancelled = false;
    levelClient
      .fetchHealth()
      .then((health) => {
        if (!cancelled) {
          setApiHealth(health);
        }
      })
      .catch(() => undefined);

    levelClient
      .fetchPublicSamples()
      .then((samples) => {
        if (cancelled) return;
        const apiQuests: ValidatedBuiltInQuest[] = samples.map((sample) => ({
          meta: deriveQuestMeta(sample.spec, sample.id),
          spec: sample.spec,
        }));
        setQuestCatalog(mergeQuestCatalog(getValidatedBuiltInQuests(), apiQuests));
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unable to reach level catalog API';
        console.warn('Falling back to local fixture quest catalog:', message);
      });

    return () => {
      cancelled = true;
    };
  }, [setApiHealth, setQuestCatalog]);

  const quests = filterQuests(catalog, skillFilter, bandFilter);
  const shinkansenSpotlight = catalog.find((q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV');

  useEffect(() => {
    if (screen !== 'title' || customForgeOpen || titleTab !== 'play') return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Enter') {
        const firstQuest = quests[0];
        if (firstQuest) {
          e.preventDefault();
          startQuest(firstQuest.spec, {
            guardianName: firstQuest.meta.guardianName,
            realmName: firstQuest.meta.realmName,
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [screen, customForgeOpen, titleTab, quests, startQuest]);

  if (screen !== 'title') {
    return null;
  }

  const tabs: readonly { readonly id: TitleTabId; readonly label: string; readonly countText?: string }[] = [
    { id: 'play', label: 'Chọn Màn & Tháp Band', countText: String(quests.length) },
    { id: 'heroes', label: 'Anh Hùng & Cốt Truyện' },
    {
      id: 'vault',
      label: 'Huy Hiệu & Ôn Lỗi Sai',
      countText: `${String(earnedBadges.length)}/${String(BADGE_CATALOG.length)}`,
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 bg-slate-950">
      <AnimatedTowersBackdrop />

      <div className="relative z-10 h-full overflow-y-auto codex-scroll">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-6">
          {/* Compact 3-Zone Top Header */}
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-cyan-500/25 pb-5">
            <div className="space-y-1">
              <div className="text-xs font-semibold tracking-widest uppercase text-cyan-300">
                IELTS QUEST · Interactive Academic RPG
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                Ascend the Band Towers
              </h1>
              <p className="text-sm text-slate-300 max-w-xl">
                Battle Test Guardians from Band 4.5 to 8.0+ inside live topic simulations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex rounded-lg bg-slate-900/90 border border-slate-800 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('exam');
                  }}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'exam' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Exam Mode (HP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('practice');
                  }}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'practice'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Practice (∞)
                </button>
              </div>

              <button
                type="button"
                aria-pressed={focusMode}
                onClick={() => {
                  toggleFocusMode();
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  focusMode
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-emerald-400/60'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                Focus Mode (Check sau)
              </button>

              <button
                type="button"
                onClick={() => {
                  setCustomForgeOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Hammer className="w-4 h-4" />
                Custom Quest Forge
              </button>
            </div>
          </header>

          {/* Clean Primary Workspace Tabs */}
          <nav
            aria-label="Trang chủ"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="inline-flex flex-wrap rounded-xl bg-slate-900/90 border border-slate-800 p-1 gap-1">
              {tabs.map((tab) => {
                const active = titleTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setTitleTab(tab.id);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-cyan-600 text-white shadow'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {tab.id === 'play' ? (
                      <Swords className="w-3.5 h-3.5" />
                    ) : tab.id === 'heroes' ? (
                      <UserCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Trophy className="w-3.5 h-3.5" />
                    )}
                    <span>{tab.label}</span>
                    {tab.countText ? (
                      <span className="text-[11px] font-mono opacity-80 tabular-nums">
                        {tab.countText}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Quiet Lifetime Summary Telemetry */}
            <div className="text-xs text-slate-300 flex items-center gap-3 tabular-nums">
              <span>{`Best Band: ${bestBand > 0 ? bestBand.toFixed(1) : '—'}`}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{`Đã vượt: ${String(completedQuestHashes.length)}`}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{`Kho lỗi: ${String(mistakeVault.length)}`}</span>
            </div>
          </nav>

          {/* TAB 1: Realms & Play */}
          {titleTab === 'play' ? (
            <div className="space-y-5">
              {/* Compact Hero Quick-Switcher Strip */}
              <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl bg-slate-900/85 border border-slate-800 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400 px-1.5">Nhân vật:</span>
                  {HEROES.map((hero) => {
                    const active = selectedHero === hero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => {
                          selectHero(hero.id);
                        }}
                        className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border text-left transition cursor-pointer ${
                          active
                            ? 'border-cyan-400 bg-cyan-950/50 text-white'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <img
                          src={getHeroPortraitPath(hero.id)}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 object-contain pixelated shrink-0"
                        />
                        <span className="text-xs font-bold whitespace-nowrap">{hero.name}</span>
                        <span className="text-[11px] text-cyan-300 hidden sm:inline whitespace-nowrap">
                          {hero.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTitleTab('heroes');
                  }}
                  className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-4 cursor-pointer self-start md:self-center whitespace-nowrap"
                >
                  Xem cốt truyện & kỹ năng nhân vật
                </button>
              </section>

              {/* Featured Interactive Simulation Spotlight */}
              {shinkansenSpotlight &&
              (skillFilter === 'all' || skillFilter === 'reading') &&
              (bandFilter === 'all' || bandFilter === '6.5') ? (
                <section className="rounded-xl bg-slate-900/90 border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={getGuardianPortraitPath(shinkansenSpotlight.meta.guardianName)}
                      alt={shinkansenSpotlight.meta.guardianName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg border border-amber-500/35 bg-slate-950 p-1 object-contain pixelated shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-amber-300 truncate">
                        {`Xuyên không vào ${getDimensionChapterForSpec(shinkansenSpotlight.spec).towerDimensionTitle}`}
                      </div>
                      <h2 className="text-base font-bold text-white truncate">
                        {shinkansenSpotlight.spec.title}
                      </h2>
                      <p className="text-xs text-slate-300 truncate">
                        {`Vai diễn: ${getDimensionChapterForSpec(shinkansenSpotlight.spec).heroRoleTitle} · Giải mã 4 mảng từ hàn FSW đến lực đẩy LSM`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      startQuest(shinkansenSpotlight.spec, {
                        guardianName: shinkansenSpotlight.meta.guardianName,
                        realmName: shinkansenSpotlight.meta.realmName,
                      });
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                    Vào Xưởng Shinkansen
                  </button>
                </section>
              ) : null}

              {/* Streamlined Filters + Quest Grid */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap rounded-lg bg-slate-900/90 border border-slate-800 p-1 text-xs">
                    {BAND_FILTERS.map((band) => (
                      <button
                        key={band.key}
                        type="button"
                        onClick={() => {
                          setBandFilter(band.key);
                        }}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          bandFilter === band.key
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {band.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex flex-wrap rounded-lg bg-slate-900/90 border border-slate-800 p-1 text-xs">
                    {(['all', 'reading', 'listening', 'writing', 'speaking'] as const).map(
                      (filter) => (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => {
                            setSkillFilter(filter);
                          }}
                          className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                            skillFilter === filter
                              ? 'bg-cyan-600 text-white shadow'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {filter}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {quests.length === 0 ? (
                  <div className="p-8 rounded-xl bg-slate-900/85 border border-slate-800 text-center text-sm text-slate-400">
                    No quests match this skill and Band tier combination. Try resetting filters.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {quests.map((q, idx) => {
                      const isCleared = completedQuestHashes.includes(q.spec.sourceHash);
                      const dimChapter = getDimensionChapterForSpec(q.spec);
                      return (
                        <div
                          key={q.meta.id}
                          className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 transition flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-lg border border-slate-700/80 bg-slate-950/90 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                              <img
                                src={getGuardianPortraitPath(q.meta.guardianName)}
                                alt={q.meta.guardianName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain pixelated"
                              />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                                <span className="truncate">
                                  <span className="font-semibold text-cyan-300">{q.meta.bandTierLabel}</span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="uppercase text-amber-300 font-semibold">{q.spec.skill}</span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="tabular-nums">
                                    {`${String(q.spec.questions.length)} ${
                                      q.spec.questions.length === 1 ? 'Trial' : 'Trials'
                                    }`}
                                  </span>
                                </span>
                                {isCleared ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Cleared
                                  </span>
                                ) : null}
                              </div>

                              <h3 className="text-base font-bold text-white truncate">
                                {q.meta.realmName}
                              </h3>
                              <p className="text-xs text-slate-300 line-clamp-2">{q.spec.title}</p>
                              <div className="text-xs text-cyan-200/90 truncate">
                                {`${dimChapter.towerDimensionTitle} · Vai: ${dimChapter.heroRoleTitle}`}
                              </div>
                              <div className="text-xs text-slate-400 truncate">
                                {`Guardian: ${q.meta.guardianName} (${dimChapter.bossPersonaTitle})`}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            data-start={idx === 0 ? 'true' : undefined}
                            onClick={() => {
                              startQuest(q.spec, {
                                guardianName: q.meta.guardianName,
                                realmName: q.meta.realmName,
                              });
                            }}
                            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer transition-colors"
                          >
                            <Swords className="w-4 h-4" />
                            Enter Arena
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {/* TAB 2: Heroes & Lore */}
          {titleTab === 'heroes' ? (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="text-sm font-bold text-cyan-300">
                  Chọn Học Giả Đồng Hành
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {HEROES.map((hero) => {
                    const active = selectedHero === hero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => {
                          selectHero(hero.id);
                        }}
                        className={`flex flex-col gap-3 text-left p-5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'border-cyan-400 bg-slate-900/95 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                            : 'border-slate-800 bg-slate-900/85 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <img
                            src={getHeroPortraitPath(hero.id)}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 rounded-lg border border-cyan-500/30 bg-slate-950 p-1 object-contain pixelated shrink-0"
                          />
                          <div>
                            <div className="text-base font-bold text-white">{hero.name}</div>
                            <div className="text-xs font-semibold text-cyan-300">{hero.title}</div>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{hero.perk}</p>
                        <div className="text-xs text-amber-300 font-medium">{hero.specialty}</div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm font-bold text-cyan-300">
                  Biên Niên Sử Các Chương & Chủ Đề Mô Phỏng
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DIMENSION_ORDER.map((contextId) => {
                    const chapter = getDimensionChapter(contextId);
                    const matchingQuest = catalog.find(
                      (q) => getDimensionChapterForSpec(q.spec).contextId === contextId
                    );
                    const unlocked =
                      matchingQuest !== undefined &&
                      completedQuestHashes.includes(matchingQuest.spec.sourceHash);

                    return (
                      <div
                        key={chapter.contextId}
                        className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-amber-300 truncate">{chapter.eraLabel}</span>
                            <span className={unlocked ? 'text-emerald-400 font-semibold shrink-0' : 'text-slate-500 shrink-0'}>
                              {unlocked ? 'Đã chinh phục' : 'Đang mở thử thách'}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-white">{chapter.towerDimensionTitle}</h3>
                          <div className="text-xs text-cyan-300 font-medium">
                            {`Vai diễn: ${chapter.heroRoleTitle} · Boss: ${chapter.bossPersonaTitle}`}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{chapter.arrivalNarrative}</p>
                          <div className="text-[11px] text-slate-400 pt-1">
                            {`Các mảng hóa giải: ${chapter.phases.map((p) => p.title).join(' → ')}`}
                          </div>
                        </div>
                        {matchingQuest ? (
                          <button
                            type="button"
                            onClick={() => {
                              startQuest(matchingQuest.spec, {
                                guardianName: matchingQuest.meta.guardianName,
                                realmName: matchingQuest.meta.realmName,
                              });
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-cyan-600 text-xs font-bold text-slate-100 transition-colors cursor-pointer self-start"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            Xuyên không vào Chương này
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : null}

          {/* TAB 3: Mastery, Badges & Mistake Review Vault */}
          {titleTab === 'vault' ? (
            <div className="space-y-6">
              {/* Band & Achievement KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Band Cao Nhất Đạt Được</div>
                  <div className="text-2xl font-bold text-cyan-300 mt-1 tabular-nums">
                    {bestBand > 0 ? `Band ${bestBand.toFixed(1)}` : 'Chưa có dữ liệu'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Màn Chơi Đã Hoàn Thành</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {`${String(completedQuestHashes.length)} / ${String(catalog.length)}`}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Huy Hiệu Đã Mở Khóa</div>
                  <div className="text-2xl font-bold text-amber-300 mt-1 tabular-nums">
                    {`${String(earnedBadges.length)} / ${String(BADGE_CATALOG.length)}`}
                  </div>
                </div>
              </div>

              {/* Badges Grid */}
              <section className="space-y-3">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Award className="w-4 h-4" />
                  Hệ Thống Huy Hiệu Thành Tựu
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BADGE_CATALOG.map((badge) => {
                    const unlocked = earnedBadges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        className={`p-4 rounded-xl border space-y-1.5 ${
                          unlocked
                            ? 'border-amber-400/50 bg-amber-950/20'
                            : 'border-slate-800 bg-slate-900/80 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm font-bold ${unlocked ? 'text-amber-200' : 'text-slate-300'}`}>
                            {badge.name}
                          </span>
                          <ShieldCheck
                            className={`w-4 h-4 shrink-0 ${unlocked ? 'text-amber-400' : 'text-slate-600'}`}
                          />
                        </div>
                        <p className="text-xs text-slate-300">{badge.description}</p>
                        <div className="text-[11px] text-slate-400 pt-1">
                          {unlocked ? 'Đã mở khóa' : `Điều kiện: ${badge.criteria}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Mistake Review Vault */}
              <section className="space-y-3">
                <h2 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  Kho Ôn Tập Lỗi Sai ({String(mistakeVault.length)})
                </h2>
                {mistakeVault.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900/85 border border-slate-800 text-xs text-slate-300">
                    Chưa có lỗi sai nào được ghi nhận — hãy vào đấu trường hoặc Focus Mode để luyện tập và hệ thống sẽ tự lưu các câu cần sửa tại đây!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {mistakeVault.map((entry) => {
                      const isExpanded = expandedMistakeKey === entry.key;
                      const syntheticExplanation = buildAnswerExplanation(
                        {
                          id: entry.questionId,
                          type: entry.type,
                          prompt: entry.prompt,
                          answer: entry.expectedAnswer,
                          explanation: entry.explanation,
                          mistakeTip: entry.mistakeTip,
                          evidence: {
                            ref: entry.evidenceRef,
                            exactQuote: entry.exactQuote,
                            start: 0,
                            end: entry.exactQuote.length,
                          },
                        } as unknown as Parameters<typeof buildAnswerExplanation>[0],
                        entry.userAnswer,
                        false
                      );

                      return (
                        <div
                          key={entry.key}
                          className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="text-xs text-slate-400">
                                {`${entry.questTitle} · ${entry.type.toUpperCase()} · ${entry.recordedAt}`}
                              </div>
                              <div className="text-sm font-semibold text-white">{entry.prompt}</div>
                              <div className="text-xs flex flex-wrap gap-4 pt-0.5">
                                <span className="text-rose-300">{`Bạn chọn: ${entry.userAnswer}`}</span>
                                <span className="text-emerald-300 font-semibold">{`Đáp án đúng: ${entry.expectedAnswer}`}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedMistakeKey(isExpanded ? null : entry.key);
                                }}
                                className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-slate-950 text-xs font-semibold text-cyan-200 hover:border-cyan-400 cursor-pointer"
                              >
                                {isExpanded ? 'Ẩn giải thích' : 'Xem Animation sửa lỗi'}
                              </button>
                              <button
                                type="button"
                                aria-label="Đánh dấu đã hiểu lỗi sai"
                                onClick={() => {
                                  removeMistakeEntry(entry.key);
                                }}
                                className="p-1.5 rounded-lg border border-slate-700 bg-slate-950 text-slate-400 hover:text-rose-300 hover:border-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded ? (
                            <ExplanationAnimator explanation={syntheticExplanation} />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}