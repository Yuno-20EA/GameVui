import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type JSX } from 'react';
import { BrowserSpeechOutAdapter } from '../../adapters/SpeechAdapters.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function PassageCodex(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const codexOpen = useGameStore((s) => s.codexOpen);
  const lastReveal = useGameStore((s) => s.lastReveal);
  const markRef = useRef<HTMLElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const speechRef = useRef<BrowserSpeechOutAdapter | null>(null);

  useEffect(() => {
    speechRef.current = new BrowserSpeechOutAdapter();
    return () => {
      speechRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (lastReveal && markRef.current && typeof markRef.current.scrollIntoView === 'function') {
      markRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [lastReveal]);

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
    if (!lastReveal) {
      return <span className="whitespace-pre-wrap">{text}</span>;
    }

    const start = Math.max(0, Math.min(lastReveal.start, text.length));
    const end = Math.max(start, Math.min(lastReveal.end, text.length));

    const before = text.slice(0, start);
    const quote = text.slice(start, end);
    const after = text.slice(end);

    const highlightClass = lastReveal.isCorrect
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
    <aside className="pointer-events-auto w-full md:w-[400px] lg:w-[440px] max-h-[60vh] md:max-h-[calc(100vh-140px)] flex flex-col rounded-xl bg-slate-900/85 backdrop-blur-md border border-cyan-500/30 shadow-2xl overflow-hidden">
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

      <div className="p-4 overflow-y-auto codex-scroll text-xs sm:text-sm leading-relaxed text-slate-200">
        {renderSourceWithHighlight()}
      </div>
    </aside>
  );
}
