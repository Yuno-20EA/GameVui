import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type JSX } from 'react';
import { BrowserSpeechOutAdapter } from '../../adapters/SpeechAdapters.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function PassageCodex(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const codexOpen = useGameStore((s) => s.codexOpen);
  const lastReveal = useGameStore((s) => s.lastReveal);
  const storyUnlockedVocab = useGameStore((s) => s.storyUnlockedVocab);
  const markRef = useRef<HTMLElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const speechRef = useRef<BrowserSpeechOutAdapter | null>(null);

  useEffect(() => {
    speechRef.current = new BrowserSpeechOutAdapter();
    return () => {
      speechRef.current?.stop();
    };
  }, []);

  const focusMode = useGameStore((s) => s.focusMode);
  const focusSubmitted = useGameStore((s) => s.focusSubmitted);
  const isFocusLayout =
    focusMode &&
    activeSpec !== null &&
    (activeSpec.skill === 'reading' || activeSpec.skill === 'listening');
  const effectiveReveal = isFocusLayout && !focusSubmitted ? null : lastReveal;

  useEffect(() => {
    if (effectiveReveal && markRef.current && typeof markRef.current.scrollIntoView === 'function') {
      markRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [effectiveReveal]);

  if (!activeSpec || !codexOpen) {
    return null;
  }

  const toggleSpeech = (): void => {
    const adapter = speechRef.current;
    if (!adapter || !adapter.isSupported) return;
    if (speaking) {
      adapter.stop();
      setSpeaking(false);
    } else {
      adapter.speak(activeSpec.sourceText);
      setSpeaking(true);
    }
  };

  const renderSourceWithHighlight = (): JSX.Element => {
    const text = activeSpec.sourceText;
    if (!effectiveReveal) {
      return <span className="whitespace-pre-wrap">{text}</span>;
    }

    const start = Math.max(0, Math.min(effectiveReveal.start, text.length));
    const end = Math.max(start, Math.min(effectiveReveal.end, text.length));

    const before = text.slice(0, start);
    const quote = text.slice(start, end);
    const after = text.slice(end);

    const highlightClass = effectiveReveal.isCorrect
      ? 'bg-emerald-500/25 text-emerald-100 border-b-2 border-emerald-400 px-1 rounded-sm shadow-[0_0_12px_rgba(16,185,129,0.35)]'
      : 'bg-amber-500/25 text-amber-100 border-b-2 border-amber-400 px-1 rounded-sm shadow-[0_0_12px_rgba(245,158,11,0.35)]';

    return (
      <span className="whitespace-pre-wrap">
        {before}
        <mark ref={markRef} className={highlightClass}>
          {quote}
        </mark>
        {after}
      </span>
    );
  };



  return (
    <aside
      className={`pointer-events-auto flex flex-col rounded-xl bg-slate-900/95 border border-cyan-500/30 shadow-2xl overflow-hidden ${
        isFocusLayout
          ? 'w-full flex-1 max-h-[calc(100vh-112px)]'
          : 'w-full md:w-[370px] lg:w-[395px] max-h-[42vh] md:max-h-[calc(100vh-310px)] min-h-[210px]'
      }`}
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-700/80 bg-slate-950/60">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-400">
            Passage Codex • {activeSpec.skill}
          </div>
          <h2 className="text-sm font-semibold text-slate-100 line-clamp-1">
            {activeSpec.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={toggleSpeech}
          title="Read passage aloud"
          className="p-2 rounded-lg border border-slate-700 bg-slate-900/80 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 transition cursor-pointer"
        >
          {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {storyUnlockedVocab.length > 0 ? (
        <div className="px-3.5 py-2 border-b border-slate-800 bg-slate-950/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mr-1">
            Story Vocab:
          </span>
          {storyUnlockedVocab.map((v) => (
            <span
              key={v.word}
              title={v.meaningVi}
              className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[10.5px] font-semibold text-amber-200"
            >
              {v.word}
            </span>
          ))}
        </div>
      ) : null}

      <div className="p-4 overflow-y-auto codex-scroll text-xs sm:text-sm leading-relaxed text-slate-200">
        {renderSourceWithHighlight()}
      </div>
    </aside>
  );
}
