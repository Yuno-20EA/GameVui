import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState, type JSX } from 'react';
import type { LevelSpec } from '@ielts-quest/shared';
import { resolveDimensionProgress } from '../../game/dimensionStory.js';
import {
  classifyTopicContext,
  computeTopicTelemetry,
  type TopicContextProfile,
  type TopicTelemetryReadout,
} from '../../game/topicContext.js';
import { useGameStore, type StoryReaction } from '../../stores/useGameStore.js';

function ShinkansenStageSvg({
  stageId,
  speedKmh,
  playing,
  phaseTick,
}: {
  readonly stageId: string;
  readonly speedKmh: number;
  readonly playing: boolean;
  readonly phaseTick: number;
}): JSX.Element {
  const isMaglev = stageId === 'maglev';
  const levitating = speedKmh >= 150;
  const liftOffsetY = isMaglev && levitating ? -14 : 0;
  const polarityFlip = phaseTick % 2 === 0;

  if (!isMaglev) {
    const airflowDuration = Math.max(0.55, 2.2 - (speedKmh / 500) * 1.5);
    return (
      <svg
        viewBox="0 0 420 148"
        className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
        role="img"
        aria-label="Shinkansen manufacturing and aerodynamic airflow simulation"
      >
        <defs>
          <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.1)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="420" height="148" fill="url(#bpGrid)" />

        <path
          d="M 10 22 L 96 22 L 96 124 L 10 124 Z"
          fill="rgba(15,23,42,0.85)"
          stroke="rgba(148,163,184,0.35)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text x="18" y="37" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          TUNNEL (-40% BOOM)
        </text>

        {[0, 1, 2].map((idx) => (
          <line
            key={idx}
            x1="280"
            y1={48 + idx * 22}
            x2="390"
            y2={48 + idx * 22}
            stroke="#38bdf8"
            strokeWidth="1.8"
            strokeDasharray="18 10"
            className={playing ? 'animate-airflow' : ''}
            style={{
              animationDuration: `${airflowDuration.toFixed(2)}s`,
              animationDelay: `${String(idx * 0.25)}s`,
            }}
          />
        ))}

        <g transform="translate(86, 56)">
          <path
            d="M 10 42 C 26 42, 62 22, 102 10 L 310 10 L 310 52 L 10 52 Z"
            fill="#0f172a"
            stroke="#38bdf8"
            strokeWidth="2"
          />
          <path d="M 42 39 L 306 39 L 306 44 L 30 44 Z" fill="#0ea5e9" />
          <path d="M 88 18 L 118 18 L 118 28 L 76 28 Z" fill="#7dd3fc" opacity="0.85" />
          <rect
            x="148"
            y="16"
            width="138"
            height="19"
            rx="3"
            fill="rgba(251,191,36,0.14)"
            stroke="#fbbf24"
            strokeWidth="1.2"
          />
          <line x1="148" y1="25" x2="286" y2="25" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
          <text x="155" y="29" fill="#fde68a" fontSize="8" fontFamily="JetBrains Mono, monospace">
            ALUMINUM FSW · -30% MASS
          </text>
          <circle cx="32" cy="40" r="3.5" fill="#fbbf24" />
          <text x="12" y="68" fill="#7dd3fc" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            15m Kingfisher Nose
          </text>
        </g>

        <line x1="10" y1="112" x2="410" y2="112" stroke="#475569" strokeWidth="3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 148"
      className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
      role="img"
      aria-label="SCMaglev magnetic levitation and alternating coil propulsion simulation"
    >
      <defs>
        <pattern id="magGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.1)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="420" height="148" fill="url(#magGrid)" />

      <g
        transform={`translate(62, ${String(34 + liftOffsetY)})`}
        className={playing && levitating ? 'animate-maglev-float' : ''}
      >
        <path
          d="M 10 38 C 28 38, 60 12, 102 8 L 288 8 L 288 46 L 10 46 Z"
          fill="#1e293b"
          stroke={levitating ? '#38bdf8' : '#94a3b8'}
          strokeWidth="2"
        />
        <text x="112" y="26" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
          SCMaglev (-269°C Liquid He)
        </text>

        {[
          { x: 112, pole: 'N', fill: '#ef4444' },
          { x: 174, pole: 'S', fill: '#0284c7' },
          { x: 236, pole: 'N', fill: '#ef4444' },
        ].map((m, i) => (
          <g key={i} transform={`translate(${String(m.x)}, 34)`}>
            <rect width="34" height="15" rx="3" fill={m.fill} stroke="#f8fafc" strokeWidth="1" />
            <text
              x="17"
              y="11"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="9"
              fontWeight="bold"
              fontFamily="JetBrains Mono, monospace"
            >
              {m.pole}
            </text>
          </g>
        ))}
      </g>

      {levitating ? (
        <g opacity="0.9">
          {[191, 253, 315].map((cx, i) => (
            <g key={i}>
              <path
                d={`M ${String(cx - 12)} 92 Q ${String(cx)} 74 ${String(cx + 12)} 92`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                className={playing ? 'animate-pulse-ring' : ''}
              />
              <text
                x={cx}
                y="84"
                textAnchor="middle"
                fill="#7dd3fc"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                ↑ LIFT
              </text>
            </g>
          ))}
        </g>
      ) : (
        <text x="210" y="92" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          Rubber Tires Active (&lt; 150 km/h)
        </text>
      )}

      <rect x="20" y="102" width="380" height="24" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
      {[84, 146, 208, 270, 332].map((x, idx) => {
        const isNorth = polarityFlip ? idx % 2 === 0 : idx % 2 !== 0;
        return (
          <g key={x} transform={`translate(${String(x)}, 106)`}>
            <rect
              width="34"
              height="16"
              rx="2.5"
              fill={isNorth ? '#b91c1c' : '#0369a1'}
              stroke="#94a3b8"
              strokeWidth="1"
            />
            <text
              x="17"
              y="11.5"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="8.5"
              fontWeight="bold"
              fontFamily="JetBrains Mono, monospace"
            >
              {isNorth ? 'N' : 'S'}
            </text>
          </g>
        );
      })}
      <text x="210" y="140" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
        Guideway LSM Coils (Alternating N/S Wave · 100mm Levitation Gap)
      </text>
    </svg>
  );
}

function GenericContextStageSvg({
  profile,
  sliderValue,
  playing,
  phaseTick,
}: {
  readonly profile: TopicContextProfile;
  readonly sliderValue: number;
  readonly playing: boolean;
  readonly phaseTick: number;
}): JSX.Element {
  const intensity = Math.max(0.2, sliderValue / Math.max(1, profile.sliderMax));

  if (profile.id === 'urban_ecology') {
    const birdHeight = Math.round(28 + intensity * 38);
    return (
      <svg
        viewBox="0 0 420 148"
        className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
        role="img"
        aria-label="Urban bird acoustic shift and green corridor simulation"
      >
        <rect width="420" height="148" fill="#020617" />
        <rect x="20" y="88" width="84" height="44" rx="6" fill="rgba(16,185,129,0.22)" stroke="#10b981" />
        <text x="62" y="114" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="JetBrains Mono, monospace">
          Park A
        </text>
        <rect
          x="104"
          y="102"
          width="212"
          height="16"
          fill="rgba(52,211,153,0.25)"
          stroke="#34d399"
          strokeDasharray="4 2"
        />
        <text x="210" y="113" textAnchor="middle" fill="#a7f3d0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          GREEN CORRIDOR PATHWAY
        </text>
        <rect x="316" y="88" width="84" height="44" rx="6" fill="rgba(16,185,129,0.22)" stroke="#10b981" />
        <text x="358" y="114" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="JetBrains Mono, monospace">
          Park B
        </text>
        <path
          d={`M 30 72 Q 110 ${String(72 - birdHeight * 0.4)} 210 72 T 390 72`}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
        />
        <path
          d={`M 30 34 Q 80 ${String(34 - birdHeight * 0.55)} 130 34 T 230 34 T 330 34 T 390 34`}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2"
          className={playing ? 'animate-pulse-ring' : ''}
        />
        <text x="24" y="20" fill="#7dd3fc" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          Songbird Pitch (High Hz) vs Traffic Noise (Low Hz)
        </text>
      </svg>
    );
  }

  if (profile.id === 'cognitive_neuro') {
    const spread = Math.round(10 + intensity * 26);
    return (
      <svg
        viewBox="0 0 420 148"
        className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
        role="img"
        aria-label="Cortical local plasticity and cognitive fatigue simulation"
      >
        <rect width="420" height="148" fill="#020617" />
        {[0, 1, 2, 3].map((node) => {
          const x = 68 + node * 94;
          const active = phaseTick % 4 === node;
          const yOffset = node % 2 === 0 ? -spread / 2 : spread / 2;
          return (
            <g key={node}>
              {node < 3 ? (
                <line
                  x1={x}
                  y1={74 + yOffset}
                  x2={x + 94}
                  y2={74 - yOffset}
                  stroke="#a78bfa"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              ) : null}
              <circle
                cx={x}
                cy={74 + yOffset}
                r={active ? 16 : 12}
                fill={active ? 'rgba(167,139,250,0.45)' : 'rgba(30,41,59,0.9)'}
                stroke="#a78bfa"
                strokeWidth="2"
              />
              <text
                x={x}
                y={78 + yOffset}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {`S${String(node + 1)}`}
              </text>
            </g>
          );
        })}
        <text x="210" y="22" textAnchor="middle" fill="#c4b5fd" fontSize="9" fontFamily="JetBrains Mono, monospace">
          Local Synaptic STDP & Choice Variability (±{String(spread)}%)
        </text>
      </svg>
    );
  }

  if (profile.id === 'marine_microplastics') {
    const knots = Math.max(1, Math.min(6, Math.round(sliderValue)));
    return (
      <svg
        viewBox="0 0 420 148"
        className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
        role="img"
        aria-label="Marine microplastics neuston manta net and HDPE sampling simulation"
      >
        <rect width="420" height="148" fill="#020617" />
        <rect x="14" y="34" width="392" height="92" rx="8" fill="rgba(8,51,68,0.65)" stroke="#06b6d4" strokeWidth="1.2" />
        <path
          d="M 54 52 L 156 64 L 156 98 L 54 110 Z"
          fill="rgba(15,23,42,0.9)"
          stroke="#fbbf24"
          strokeWidth="2"
        />
        <text x="105" y="84" textAnchor="middle" fill="#fde68a" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          MANTA NET
        </text>
        {[0, 1, 2, 3, 4].map((i) => {
          const offset = ((phaseTick * 24 + i * 44) % 190);
          return (
            <circle
              key={i}
              cx={370 - offset}
              cy={62 + (i % 3) * 16}
              r={i % 2 === 0 ? 4.5 : 3}
              fill={i % 2 === 0 ? '#f59e0b' : '#22d3ee'}
            />
          );
        })}
        <text x="210" y="22" textAnchor="middle" fill="#67e8f9" fontSize="9" fontFamily="JetBrains Mono, monospace">
          {`Estuarine Trawl (${String(knots)} knots) · >60% HDPE <5mm`}
        </text>
      </svg>
    );
  }

  if (profile.id === 'laser_interferometry') {
    const db = Math.max(0, Math.min(15, Math.round(sliderValue)));
    return (
      <svg
        viewBox="0 0 420 148"
        className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
        role="img"
        aria-label="Cryogenic sapphire mirror suspension and squeezed-light laser interferometry simulation"
      >
        <rect width="420" height="148" fill="#020617" />
        <rect x="28" y="34" width="364" height="88" rx="8" fill="rgba(15,23,42,0.85)" stroke="#818cf8" strokeWidth="1.4" />
        <rect x="46" y="48" width="16" height="60" rx="3" fill="rgba(56,189,248,0.35)" stroke="#38bdf8" strokeWidth="1.8" />
        <rect x="358" y="48" width="16" height="60" rx="3" fill="rgba(56,189,248,0.35)" stroke="#38bdf8" strokeWidth="1.8" />
        <line
          x1="62"
          y1="78"
          x2="358"
          y2="78"
          stroke="#22d3ee"
          strokeWidth={playing ? '3' : '2'}
          className={playing ? 'animate-pulse-ring' : ''}
        />
        <circle cx="210" cy="78" r="14" fill="none" stroke="#fbbf24" strokeWidth="2" />
        <text x="210" y="22" textAnchor="middle" fill="#c7d2fe" fontSize="9" fontFamily="JetBrains Mono, monospace">
          {`Cryogenic Sapphire Mirrors · Squeezed-Light (-${String(db)} dB) · 10⁻²¹`}
        </text>
      </svg>
    );
  }

  const labels =
    profile.id === 'energy_climate'
      ? ['Solar / Wind Input', 'LFP Battery Bank', '20ms Grid Backup']
      : profile.id === 'architecture_archive'
        ? ['Entrance Hall', 'North: Conservation', 'East: Alcove']
        : ['1. Luận điểm Gốc', '2. Bằng chứng Trực diện', '3. Kết luận IELTS'];

  return (
    <svg
      viewBox="0 0 420 148"
      className="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800"
      role="img"
      aria-label={`${profile.domainLabel} interactive flow simulation`}
    >
      <rect width="420" height="148" fill="#020617" />
      {labels.map((label, idx) => {
        const x = 22 + idx * 134;
        const active = phaseTick % 3 === idx;
        return (
          <g key={label}>
            <rect
              x={x}
              y="46"
              width="112"
              height="52"
              rx="8"
              fill={active ? 'rgba(56,189,248,0.2)' : 'rgba(15,23,42,0.9)'}
              stroke={active ? '#38bdf8' : '#334155'}
              strokeWidth="1.6"
            />
            <text
              x={x + 56}
              y="76"
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="9"
              fontWeight="bold"
              fontFamily="JetBrains Mono, monospace"
            >
              {label}
            </text>
            {idx < 2 ? (
              <path
                d={`M ${String(x + 114)} 72 L ${String(x + 132)} 72`}
                stroke="#fbbf24"
                strokeWidth="2.2"
                className={playing ? 'animate-explain-arrow' : ''}
              />
            ) : null}
          </g>
        );
      })}
      <text x="210" y="24" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {profile.arenaBadge}
      </text>
    </svg>
  );
}

function ExpandedSimulationContent({
  spec,
  profile,
  telemetry,
  stageIndex,
  setStageIndex,
  sliderValue,
  setSliderValue,
  playing,
  setPlaying,
  phaseTick,
  onPulse,
}: {
  readonly spec: LevelSpec;
  readonly profile: TopicContextProfile;
  readonly telemetry: TopicTelemetryReadout;
  readonly stageIndex: number;
  readonly setStageIndex: (idx: number) => void;
  readonly sliderValue: number;
  readonly setSliderValue: (val: number) => void;
  readonly playing: boolean;
  readonly setPlaying: (p: boolean) => void;
  readonly phaseTick: number;
  readonly onPulse: () => void;
}): JSX.Element {
  const activeStage = profile.stages[stageIndex] ?? profile.stages[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-lg bg-slate-950/90 border border-slate-800 p-0.5 text-[11px]">
          {profile.stages.map((stage, idx) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => {
                setStageIndex(idx);
              }}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                stageIndex === idx
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {stage.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPulse}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
          >
            <Zap className="w-3 h-3" />
            Kích xung [E]
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(!playing);
            }}
            aria-label={playing ? 'Pause Simulation' : 'Play Simulation'}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-950 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400 cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? 'Tạm dừng' : 'Chạy'}
          </button>
        </div>
      </div>

      {profile.id === 'shinkansen_maglev' ? (
        <ShinkansenStageSvg
          stageId={activeStage?.id ?? 'manufacturing'}
          speedKmh={sliderValue}
          playing={playing}
          phaseTick={phaseTick}
        />
      ) : (
        <GenericContextStageSvg
          profile={profile}
          sliderValue={sliderValue}
          playing={playing}
          phaseTick={phaseTick}
        />
      )}

      <div className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <label
            htmlFor="ctx-slider-expanded"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-200"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            {profile.sliderLabel}
          </label>
          <span className="font-mono font-bold text-amber-300 tabular-nums">
            {`${String(sliderValue)} ${profile.sliderUnit}`}
          </span>
        </div>

        <input
          id="ctx-slider-expanded"
          type="range"
          min={profile.sliderMin}
          max={profile.sliderMax}
          value={sliderValue}
          onChange={(e) => {
            setSliderValue(Number(e.target.value));
          }}
          className="dom-overlay-interactive w-full accent-cyan-400 cursor-pointer"
        />

        <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
          <div className="rounded bg-slate-900/90 border border-slate-800 px-2 py-1">
            <div className="text-slate-400">{telemetry.primaryMetricLabel}</div>
            <div className="font-mono font-bold text-cyan-300 tabular-nums">
              {telemetry.primaryMetricValue}
            </div>
          </div>
          <div className="rounded bg-slate-900/90 border border-slate-800 px-2 py-1">
            <div className="text-slate-400">{telemetry.secondaryMetricLabel}</div>
            <div className="font-mono font-bold text-emerald-300 tabular-nums">
              {telemetry.secondaryMetricValue}
            </div>
          </div>
        </div>
      </div>

      {activeStage ? (
        <div className="text-xs text-slate-300 leading-relaxed space-y-1">
          <p>{activeStage.caption}</p>
          <ul className="space-y-1 text-[11px] text-slate-300 pt-1">
            {activeStage.mechanismNotes.map((note, idx) => (
              <li key={String(idx)} className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span>{note}</span>
              </li>
            ))}
            {profile.dynamicConcepts.length > 0 ? (
              <li className="pt-1 text-slate-400 italic">
                {`Ngữ cảnh bài "${spec.title}": ${profile.summary}`}
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function getStoryBannerClass(reaction: StoryReaction | null): string {
  if (!reaction) {
    return 'border-slate-800 bg-slate-950/75 text-slate-300';
  }
  if (reaction.tone === 'hit') {
    return 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200';
  }
  if (reaction.tone === 'hurt') {
    return 'border-rose-500/40 bg-rose-950/35 text-rose-200';
  }
  return 'border-cyan-500/30 bg-cyan-950/25 text-cyan-100';
}

export function TopicContextSimulator(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const selectedHero = useGameStore((s) => s.selectedHero);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const attempts = useGameStore((s) => s.attempts);
  const contextSimExpanded = useGameStore((s) => s.contextSimExpanded);
  const simStageIndex = useGameStore((s) => s.simStageIndex);
  const activeDimensionPhaseIndex = useGameStore((s) => s.activeDimensionPhaseIndex);
  const simParamValue = useGameStore((s) => s.simParamValue);
  const storyReaction = useGameStore((s) => s.storyReaction);

  const setContextSimExpanded = useGameStore((s) => s.setContextSimExpanded);
  const setSimStageIndex = useGameStore((s) => s.setSimStageIndex);
  const setSimParamValue = useGameStore((s) => s.setSimParamValue);
  const jumpToDimensionPhase = useGameStore((s) => s.jumpToDimensionPhase);
  const triggerSimInteraction = useGameStore((s) => s.triggerSimInteraction);

  const [playing, setPlaying] = useState(true);
  const [phaseTick, setPhaseTick] = useState(0);

  const profile = activeSpec ? classifyTopicContext(activeSpec) : null;

  useEffect(() => {
    if (!playing || !activeSpec || !contextSimExpanded) return;
    const id = window.setInterval(() => {
      setPhaseTick((t) => t + 1);
    }, 950);
    return () => {
      window.clearInterval(id);
    };
  }, [playing, activeSpec, contextSimExpanded]);

  if (!activeSpec || !profile) {
    return null;
  }

  const telemetry = computeTopicTelemetry(profile.id, simParamValue);
  const dim = resolveDimensionProgress(activeSpec, selectedHero, currentQuestionIndex, attempts);
  const currentPhase =
    dim.chapter.phases[activeDimensionPhaseIndex] ?? dim.activePhase;

  return (
    <>
      {/* Slim Dimensional Roleplay Controller synced with Phaser ArenaScene & TopicStageRenderer */}
      <section
        data-testid="topic-context-simulator"
        className="pointer-events-auto w-full rounded-xl bg-slate-900/95 border border-cyan-500/35 shadow-2xl p-3 space-y-2"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 truncate">
              {dim.chapter.towerDimensionTitle}
            </div>
            <h3 className="text-xs font-bold text-slate-100 truncate">
              {`Vai diễn: ${dim.chapter.heroRoleTitle}`}
            </h3>
            <div className="text-[10px] text-rose-300 truncate">
              {`Boss: ${dim.chapter.bossPersonaTitle}`}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerSimInteraction('hud');
              }}
              title="Kích hoạt mô phỏng & giải thích hiện tượng trực tiếp trên sàn đấu (Phím E)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition cursor-pointer"
            >
              <Zap className="w-3 h-3" />
              Kích [E]
            </button>
            <button
              type="button"
              onClick={() => {
                setContextSimExpanded(!contextSimExpanded);
              }}
              aria-label="Expand Context Simulation"
              title="Mở sơ đồ kỹ thuật chi tiết"
              className="p-1.5 rounded-lg border border-slate-700 bg-slate-950 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sequential Phenomenon Phase Stepper ("Giải quyết Từng Mảng") */}
        <div data-testid="dimension-phase-stepper" className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{`Tiến trình hóa giải từng mảng (${String(dim.resolvedPhaseCount)}/${String(dim.chapter.phases.length)})`}</span>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {`${String(simParamValue)} ${profile.sliderUnit}`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {dim.chapter.phases.map((phase) => {
              const isSelected = activeDimensionPhaseIndex === phase.index;
              const isResolved = dim.resolvedPhaseIds.includes(phase.id);
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => {
                    jumpToDimensionPhase(phase.index);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10.5px] font-semibold text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-600/30 text-white'
                      : isResolved
                        ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isResolved ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-current inline-flex items-center justify-center text-[9px] shrink-0">
                      {String(phase.index + 1)}
                    </span>
                  )}
                  <span className="truncate">{phase.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Parameter Slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px] text-slate-300">
            <label htmlFor="ctx-slider-dock" className="inline-flex items-center gap-1 font-medium">
              <SlidersHorizontal className="w-3 h-3 text-cyan-400" />
              {profile.sliderLabel}
            </label>
          </div>
          <input
            id="ctx-slider-dock"
            type="range"
            min={profile.sliderMin}
            max={profile.sliderMax}
            value={simParamValue}
            onChange={(e) => {
              setSimParamValue(Number(e.target.value));
            }}
            className="dom-overlay-interactive w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        {/* Compact Telemetry Strip */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="rounded bg-slate-950/85 border border-slate-800 px-2 py-1">
            <div className="text-[10px] text-slate-400 truncate">{telemetry.primaryMetricLabel}</div>
            <div className="font-mono font-bold text-cyan-300 tabular-nums">
              {telemetry.primaryMetricValue}
            </div>
          </div>
          <div className="rounded bg-slate-950/85 border border-slate-800 px-2 py-1">
            <div className="text-[10px] text-slate-400 truncate">{telemetry.secondaryMetricLabel}</div>
            <div className="font-mono font-bold text-emerald-300 tabular-nums">
              {telemetry.secondaryMetricValue}
            </div>
          </div>
        </div>

        {/* Live Hero Phenomenon Explanation & Roleplay Beat */}
        <div
          data-testid="story-reaction-banner"
          className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${getStoryBannerClass(storyReaction)}`}
        >
          <div className="flex items-center gap-1 font-bold uppercase tracking-wider text-[10px] opacity-90">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{storyReaction?.speaker ?? currentPhase.title}</span>
          </div>
          <p className="mt-0.5 line-clamp-3">
            {storyReaction?.text ?? currentPhase.phenomenonExplanation}
          </p>
        </div>
      </section>

      {/* Detailed Blueprint / Diagram Modal */}
      {contextSimExpanded ? (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-cyan-500/45 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                  {profile.arenaBadge}
                </div>
                <h2 className="font-display text-lg font-bold text-white mt-0.5">
                  {profile.domainLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setContextSimExpanded(false);
                }}
                aria-label="Close Expanded Simulation"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                Thu nhỏ
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <ExpandedSimulationContent
              spec={activeSpec}
              profile={profile}
              telemetry={telemetry}
              stageIndex={simStageIndex}
              setStageIndex={setSimStageIndex}
              sliderValue={simParamValue}
              setSliderValue={setSimParamValue}
              playing={playing}
              setPlaying={setPlaying}
              phaseTick={phaseTick}
              onPulse={() => {
                triggerSimInteraction('hud');
              }}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
