import { Captions, MapPin, Pause, Play, Radio, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { BrowserSpeechOutAdapter } from '../../adapters/SpeechAdapters.js';
import {
  buildListeningCinematicCues,
  findCinematicCueAtProgress,
  type ListeningCinematicCue,
} from '../../game/classmateEngine.js';
import { useGameStore } from '../../stores/useGameStore.js';

interface ListeningAudioPlayerProps {
  readonly transcript: string;
  readonly title: string;
}

export function ListeningAudioPlayer({
  transcript,
  title,
}: ListeningAudioPlayerProps): JSX.Element {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const syncListeningCue = useGameStore((s) => s.syncListeningCue);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1.0 | 1.25>(1.0);
  const [progress, setProgress] = useState(0);
  const [showCaptions, setShowCaptions] = useState(true);

  const speechOutRef = useRef<BrowserSpeechOutAdapter | null>(null);
  const intervalRef = useRef<number | null>(null);
  const lastSyncedCueIndexRef = useRef<number>(-1);

  const cues = useMemo<readonly ListeningCinematicCue[]>(() => {
    if (activeSpec && activeSpec.skill === 'listening') {
      return buildListeningCinematicCues(activeSpec);
    }
    return buildListeningCinematicCues({
      schemaVersion: 1,
      skill: 'listening',
      targetBand: 6.0,
      title,
      sourceText: transcript,
      sourceHash: '0'.repeat(64),
      questions: [],
    });
  }, [activeSpec, title, transcript]);

  const acts = useMemo(() => {
    const map = new Map<number, ListeningCinematicCue>();
    for (const cue of cues) {
      if (!map.has(cue.actIndex)) {
        map.set(cue.actIndex, cue);
      }
    }
    return [...map.values()];
  }, [cues]);

  const activeCue = findCinematicCueAtProgress(cues, progress) ?? cues[0] ?? null;

  const clearPlaybackTimer = (): void => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    speechOutRef.current = new BrowserSpeechOutAdapter();
    return () => {
      clearPlaybackTimer();
      speechOutRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!activeCue || lastSyncedCueIndexRef.current === activeCue.index) {
      return;
    }
    lastSyncedCueIndexRef.current = activeCue.index;
    syncListeningCue({
      actIndex: activeCue.actIndex,
      speakerName: activeCue.speakerName,
      speakerSide: activeCue.speakerSide,
      zoneLabel: activeCue.zoneLabel,
      line: activeCue.line,
    });
    if (isPlaying) {
      speechOutRef.current?.speak(activeCue.line, speed, activeCue.pitch);
    }
  }, [activeCue, isPlaying, speed, syncListeningCue]);

  const startPlaybackFrom = (startProgress: number, activeSpeed: 0.75 | 1.0 | 1.25): void => {
    clearPlaybackTimer();
    const cue = findCinematicCueAtProgress(cues, startProgress) ?? cues[0];
    if (cue) {
      lastSyncedCueIndexRef.current = cue.index;
      syncListeningCue({
        actIndex: cue.actIndex,
        speakerName: cue.speakerName,
        speakerSide: cue.speakerSide,
        zoneLabel: cue.zoneLabel,
        line: cue.line,
      });
      speechOutRef.current?.speak(cue.line, activeSpeed, cue.pitch);
    }
    setIsPlaying(true);

    const totalWords = Math.max(12, transcript.trim().split(/\s+/).filter(Boolean).length);
    const baseDurationSeconds = Math.max(6, (totalWords / 145) * 60);
    let current = startProgress >= 100 ? 0 : startProgress;
    setProgress(current);

    intervalRef.current = window.setInterval(() => {
      const increment = ((0.25 * activeSpeed) / baseDurationSeconds) * 100;
      current = Math.min(100, current + increment);
      setProgress(current);
      if (current >= 100) {
        clearPlaybackTimer();
        setIsPlaying(false);
      }
    }, 250);
  };

  const handleTogglePlay = (): void => {
    if (isPlaying) {
      clearPlaybackTimer();
      speechOutRef.current?.stop();
      setIsPlaying(false);
      return;
    }
    const resumeFrom = progress >= 100 ? 0 : progress;
    startPlaybackFrom(resumeFrom, speed);
  };

  const handleSpeedChange = (newSpeed: 0.75 | 1.0 | 1.25): void => {
    setSpeed(newSpeed);
    if (isPlaying) {
      startPlaybackFrom(progress, newSpeed);
    }
  };

  const handleScrub = (e: ChangeEvent<HTMLInputElement>): void => {
    const nextProgress = Number(e.target.value);
    setProgress(nextProgress);
    if (isPlaying) {
      startPlaybackFrom(nextProgress, speed);
    }
  };

  const handleJumpAct = (actCue: ListeningCinematicCue): void => {
    const targetProgress = Math.min(99, actCue.startPercent + 1);
    setProgress(targetProgress);
    if (isPlaying) {
      startPlaybackFrom(targetProgress, speed);
    } else {
      lastSyncedCueIndexRef.current = actCue.index;
      syncListeningCue({
        actIndex: actCue.actIndex,
        speakerName: actCue.speakerName,
        speakerSide: actCue.speakerSide,
        zoneLabel: actCue.zoneLabel,
        line: actCue.line,
      });
    }
  };

  return (
    <div
      data-testid="listening-cinematic-player"
      className="bg-slate-950/95 border border-sky-500/45 rounded-xl p-3 shadow-xl flex flex-col gap-2.5 text-slate-100 pointer-events-auto"
    >
      {/* Top Broadcast Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause Audio Broadcast' : 'Play Audio Broadcast'}
            title={isPlaying ? 'Pause Audio Broadcast' : 'Play Audio Broadcast'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm transition-colors cursor-pointer shrink-0 ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <div className="min-w-0 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-sky-400">
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>Cinematic Stage Audio</span>
            </div>
            <div className="text-slate-300 truncate">{title}</div>
          </div>
        </div>

        {/* Speed & Captions Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowCaptions((v) => !v);
            }}
            aria-pressed={showCaptions}
            title="Bật/Tắt phụ đề hội thoại"
            className={`px-2 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              showCaptions
                ? 'border-sky-400/60 bg-sky-950/60 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            <Captions className="w-3 h-3" />
            {showCaptions ? 'Sub On' : 'Sub Off'}
          </button>

          <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
            {([0.75, 1.0, 1.25] as const).map((s) => (
              <button
                key={String(s)}
                type="button"
                onClick={() => {
                  handleSpeedChange(s);
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  speed === s ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {`${String(s)}x`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stage Act Chapters */}
      <div className="flex flex-wrap items-center gap-1.5">
        {acts.map((actCue) => {
          const isCurrentAct = activeCue?.actIndex === actCue.actIndex;
          return (
            <button
              key={actCue.actIndex}
              type="button"
              onClick={() => {
                handleJumpAct(actCue);
              }}
              className={`px-2 py-1 rounded-md border text-[10.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                isCurrentAct
                  ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600'
              }`}
            >
              {`Chặng ${String(actCue.actIndex + 1)} · ${actCue.zoneLabel}`}
            </button>
          );
        })}
      </div>

      {/* Interactive Scrub Slider */}
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(progress)}
        onChange={handleScrub}
        aria-label="Audio timeline scrubber"
        className="dom-overlay-interactive w-full accent-sky-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
      />

      {/* Cinematic Speaker Card & Dialogue Subtitle */}
      {activeCue ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-amber-300">
              <Users className="w-3 h-3" />
              {`${activeCue.speakerName} (${activeCue.speakerRole})`}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-sky-300">
              <MapPin className="w-3 h-3" />
              {`${activeCue.zoneLabel} · ${String(Math.round(progress))}%`}
            </span>
          </div>
          {showCaptions ? (
            <p className="text-xs text-slate-200 leading-relaxed">{`"${activeCue.line}"`}</p>
          ) : (
            <p className="text-[11px] text-slate-400 italic">
              Chế độ nghe không phụ đề đang bật — hãy tập trung nghe và trả lời câu hỏi!
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
