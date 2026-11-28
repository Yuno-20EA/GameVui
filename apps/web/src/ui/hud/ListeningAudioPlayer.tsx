import { useEffect, useMemo, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { BrowserSpeechOutAdapter } from '../../adapters/SpeechAdapters.js';

interface ListeningAudioPlayerProps {
  readonly transcript: string;
  readonly title: string;
}

interface TranscriptCue {
  readonly index: number;
  readonly text: string;
  readonly wordCount: number;
}

export function ListeningAudioPlayer({
  transcript,
  title,
}: ListeningAudioPlayerProps): JSX.Element {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1.0 | 1.25>(1.0);
  const [progress, setProgress] = useState(0);

  const speechOutRef = useRef<BrowserSpeechOutAdapter | null>(null);
  const intervalRef = useRef<number | null>(null);

  const cues = useMemo<readonly TranscriptCue[]>(() => {
    const sentences = transcript
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const list = sentences.length > 0 ? sentences : [transcript];
    return list.map((text, index) => ({
      index,
      text,
      wordCount: Math.max(1, text.split(/\s+/).filter(Boolean).length),
    }));
  }, [transcript]);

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

  const startPlaybackFrom = (startProgress: number, activeSpeed: 0.75 | 1.0 | 1.25): void => {
    clearPlaybackTimer();
    const cueIdx = Math.min(cues.length - 1, Math.floor((startProgress / 100) * cues.length));
    const remainingText = cues
      .slice(Math.max(0, cueIdx))
      .map((c) => c.text)
      .join(' ');

    speechOutRef.current?.speak(remainingText, activeSpeed);
    setIsPlaying(true);

    const totalWords = Math.max(10, transcript.trim().split(/\s+/).filter(Boolean).length);
    const baseDurationSeconds = Math.max(5, (totalWords / 145) * 60);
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

  const activeCueIndex = Math.min(cues.length - 1, Math.floor((progress / 100) * cues.length));
  const activeCue = cues[Math.max(0, activeCueIndex)];

  return (
    <div className="bg-slate-900/95 border border-sky-500/40 rounded-xl p-3 shadow-lg backdrop-blur-md flex flex-col gap-2 text-slate-100 pointer-events-auto">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause Audio Broadcast' : 'Play Audio Broadcast'}
            title={isPlaying ? 'Pause Audio Broadcast' : 'Play Audio Broadcast'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm transition-colors cursor-pointer ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <div className="text-xs">
            <span className="font-semibold text-sky-400 block">Listening Broadcast:</span>
            <span className="text-slate-300 line-clamp-1">{title}</span>
          </div>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
          {([0.75, 1.0, 1.25] as const).map((s) => (
            <button
              key={String(s)}
              type="button"
              onClick={() => {
                handleSpeedChange(s);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                speed === s ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {`${String(s)}x`}
            </button>
          ))}
        </div>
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

      {/* Timestamp / Cue Sync Display */}
      {activeCue ? (
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate">
            {`Cue ${String(activeCue.index + 1)}/${String(cues.length)}: ${activeCue.text}`}
          </span>
          <span className="font-mono text-sky-300 shrink-0">{`${String(Math.round(progress))}%`}</span>
        </div>
      ) : null}
    </div>
  );
}

