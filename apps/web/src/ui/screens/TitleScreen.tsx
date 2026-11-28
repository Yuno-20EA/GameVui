import { Hammer, Sparkles, Swords } from 'lucide-react';
import { useEffect, useState, type JSX } from 'react';
import type { Skill } from '@ielts-quest/shared';
import {
  deriveQuestMeta,
  getValidatedBuiltInQuests,
  type ValidatedBuiltInQuest,
} from '../../adapters/FixtureCatalog.js';
import { createDefaultLevelClient } from '../../adapters/LevelApiClient.js';
import type { HeroId } from '../../managers/EventBus.js';
import { useGameStore } from '../../stores/useGameStore.js';

const levelClient = createDefaultLevelClient();

const HEROES: readonly {
  readonly id: HeroId;
  readonly name: string;
  readonly title: string;
  readonly perk: string;
}[] = [
  {
    id: 'lexi',
    name: 'Lexi',
    title: 'The Scribe',
    perk: 'Reading Specialist — Highlights lexical & syntactic anchors',
  },
  {
    id: 'veritus',
    name: 'Veritus',
    title: 'The Inquisitor',
    perk: 'Truth Seeker — Bonus focus for TFNG & Inference trials',
  },
  {
    id: 'echo',
    name: 'Echo',
    title: 'The Chronicler',
    perk: 'Listening Specialist — Acoustic shield & Map Labeling',
  },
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
  const selectedHero = useGameStore((s) => s.selectedHero);
  const mode = useGameStore((s) => s.mode);
  const selectHero = useGameStore((s) => s.selectHero);
  const setMode = useGameStore((s) => s.setMode);
  const startQuest = useGameStore((s) => s.startQuest);
  const setCustomForgeOpen = useGameStore((s) => s.setCustomForgeOpen);

  const [skillFilter, setSkillFilter] = useState<Skill | 'all'>('all');
  const [catalog, setCatalog] = useState<readonly ValidatedBuiltInQuest[]>(() =>
    getValidatedBuiltInQuests()
  );

  useEffect(() => {
    if (levelClient.mode !== 'live') {
      return;
    }

    let cancelled = false;
    levelClient
      .fetchPublicSamples()
      .then((samples) => {
        if (cancelled) return;
        const apiQuests: ValidatedBuiltInQuest[] = samples.map((sample) => ({
          meta: deriveQuestMeta(sample.spec, sample.id),
          spec: sample.spec,
        }));
        setCatalog(mergeQuestCatalog(getValidatedBuiltInQuests(), apiQuests));
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unable to reach level catalog API';
        console.warn('Falling back to local fixture quest catalog:', message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (screen !== 'title') {
    return null;
  }

  const quests =
    skillFilter === 'all'
      ? catalog
      : catalog.filter((q) => q.spec.skill === skillFilter);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto bg-slate-950/90 backdrop-blur-sm">
      <div
        className="fixed inset-0 opacity-20 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: 'url(/assets/concepts/band_towers_map.jpg)' }}
      />

      <div className="relative max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Header Hero Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cyan-500/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/30 text-xs font-bold text-cyan-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              IELTS QUEST • PIXEL RPG ADVENTURE
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Ascend the Band Towers
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Battle Test Guardians from Band 4.5 to 8.0+ across Reading, Listening, Writing, and Speaking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg bg-slate-900 border border-slate-700 p-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('exam');
                }}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  mode === 'exam' ? 'bg-cyan-600 text-white' : 'text-slate-400'
                }`}
              >
                Exam Mode (HP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('practice');
                }}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  mode === 'practice' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Practice (∞)
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setCustomForgeOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
            >
              <Hammer className="w-4 h-4" />
              Custom Quest Forge
            </button>
          </div>
        </div>

        {/* Hero Selection */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300">
            1. Choose Your Scholar Adventurer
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
                  className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'border-cyan-400 bg-cyan-950/50 shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                      : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
                  }`}
                >
                  <div className="font-bold text-slate-100">
                    {hero.name} — <span className="text-cyan-300">{hero.title}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{hero.perk}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Band Towers Quest Selection */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300">
              2. Select Band Realm Trial (4.5 – 8.0+)
            </h2>

            {/* Skill Filter Tabs */}
            <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-1 text-xs">
              {(['all', 'reading', 'listening', 'writing', 'speaking'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => {
                    setSkillFilter(filter);
                  }}
                  className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer transition-colors ${skillFilter === filter
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quests.map((q) => (
              <div
                key={q.meta.id}
                className="p-5 rounded-xl bg-slate-900/85 border border-slate-800 hover:border-cyan-500/50 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-bold">
                      {q.meta.bandTierLabel}
                    </span>
                    <span className="text-amber-300 font-semibold uppercase">
                      {q.spec.skill}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{q.meta.realmName}</h3>
                  <p className="text-xs text-slate-300">{q.spec.title}</p>
                  <div className="text-[11px] text-slate-400">
                    {`Guardian: ${q.meta.guardianName} • ${String(q.spec.questions.length)} Trials`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    startQuest(q.spec, {
                      guardianName: q.meta.guardianName,
                      realmName: q.meta.realmName,
                    });
                  }}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  Enter Arena
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}