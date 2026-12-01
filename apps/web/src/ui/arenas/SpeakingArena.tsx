import { CheckCircle2, Flame, Mic, MicOff, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { BrowserSpeechOutAdapter, BrowserSttAdapter } from '../../adapters/SpeechAdapters.js';
import { getSpeakingDuelProfile } from '../../game/classmateEngine.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function SpeakingArena(): JSX.Element {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const speakingTurnGrade = useGameStore((s) => s.speakingTurnGrade);
  const speakingDialogue = useGameStore((s) => s.speakingDialogue);
  const streamingExaminerReply = useGameStore((s) => s.streamingExaminerReply);
  const speakingCombo = useGameStore((s) => s.speakingCombo);
  const speakingExaminerComposure = useGameStore((s) => s.speakingExaminerComposure);
  const speakingClearedParts = useGameStore((s) => s.speakingClearedParts);
  const speakingMatchedBoosters = useGameStore((s) => s.speakingMatchedBoosters);
  const isGrading = useGameStore((s) => s.isGrading);
  const gradingError = useGameStore((s) => s.gradingError);
  const sendSpeakingTurn = useGameStore((s) => s.sendSpeakingTurn);
  const finishSkillTrial = useGameStore((s) => s.finishSkillTrial);

  const [part, setPart] = useState<'part1' | 'part2' | 'part3'>('part1');
  const [candidateText, setCandidateText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);

  const sttAdapterRef = useRef<BrowserSttAdapter | null>(null);
  const speechOutRef = useRef<BrowserSpeechOutAdapter | null>(null);
  const dialogueEndRef = useRef<HTMLDivElement | null>(null);
  const lastSpokenIdxRef = useRef<number>(0);

  const duelProfile = useMemo(
    () => (activeSpec ? getSpeakingDuelProfile(activeSpec) : null),
    [activeSpec]
  );

  useEffect(() => {
    sttAdapterRef.current = new BrowserSttAdapter();
    speechOutRef.current = new BrowserSpeechOutAdapter();
    return () => {
      sttAdapterRef.current?.stopListening();
      speechOutRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    const endEl = dialogueEndRef.current;
    if (endEl && typeof endEl.scrollIntoView === 'function') {
      endEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, [speakingDialogue, streamingExaminerReply]);

  useEffect(() => {
    if (!voiceOutputEnabled || speakingDialogue.length <= lastSpokenIdxRef.current) {
      return;
    }
    const latest = speakingDialogue[speakingDialogue.length - 1];
    lastSpokenIdxRef.current = speakingDialogue.length;
    if (latest?.role === 'examiner') {
      speechOutRef.current?.speak(latest.text, 0.95);
    }
  }, [speakingDialogue, voiceOutputEnabled]);

  if (!activeSpec || !duelProfile) {
    return <div />;
  }

  const activePartGuide =
    duelProfile.parts.find((p) => p.part === part) ?? duelProfile.parts[0];

  const handleToggleRecording = (): void => {
    setSttError(null);
    if (isRecording) {
      sttAdapterRef.current?.stopListening();
      setIsRecording(false);
      return;
    }

    if (!sttAdapterRef.current?.isSupported) {
      setSttError('Speech Recognition is not available in this browser. Type your response below.');
      return;
    }

    setIsRecording(true);
    sttAdapterRef.current.startListening(
      (transcript) => {
        setCandidateText(transcript);
      },
      (errorMsg) => {
        setSttError(errorMsg);
        setIsRecording(false);
      }
    );
  };

  const handleSendTurn = async (): Promise<void> => {
    if (candidateText.trim().length < 5 || isGrading) {
      return;
    }
    if (isRecording) {
      sttAdapterRef.current?.stopListening();
      setIsRecording(false);
    }
    const current = candidateText;
    setCandidateText('');
    await sendSpeakingTurn(current, part);
  };

  const handleTextChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setCandidateText(e.target.value);
  };

  const handleInsertBooster = (phrase: string): void => {
    setCandidateText((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed.length === 0 ? `${phrase} ` : `${trimmed} ${phrase} `;
    });
  };

  const comboFillPercent = Math.min(100, speakingCombo * 25);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-3 pointer-events-auto">
      {/* Top RPG Verbal Duel Telemetry & Part Switcher */}
      <div className="bg-slate-950/95 border border-teal-500/45 rounded-xl p-3.5 shadow-xl space-y-3 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/portraits/examiner.png"
              alt="IELTS Examiner"
              className="w-11 h-11 rounded-lg border border-teal-500/40 bg-slate-900 p-0.5 object-contain pixelated shrink-0"
            />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400">
                Oral Chamber Trial · RPG Verbal Duel
              </span>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                {activeSpec.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !voiceOutputEnabled;
                setVoiceOutputEnabled(next);
                if (!next) {
                  speechOutRef.current?.stop();
                }
              }}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                voiceOutputEnabled
                  ? 'bg-teal-950 border-teal-400 text-teal-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {voiceOutputEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {voiceOutputEnabled ? 'Voice On' : 'Voice Off'}
            </button>

            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              {(['part1', 'part2', 'part3'] as const).map((p) => {
                const cleared = speakingClearedParts.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPart(p);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      part === p
                        ? 'bg-teal-500 text-slate-950'
                        : cleared
                          ? 'text-emerald-300 hover:text-emerald-200'
                          : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cleared ? <CheckCircle2 className="w-3 h-3" /> : null}
                    {p === 'part1'
                      ? 'Part 1 (Intro)'
                      : p === 'part2'
                        ? 'Part 2 (Cue)'
                        : 'Part 3 (Discussion)'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Direct RPG Duel Combo Bar & Examiner Composure Gauge */}
        <div
          data-testid="speaking-duel-bar"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-800"
        >
          <div className="rounded-lg border border-amber-500/35 bg-slate-900/90 px-3 py-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                {`Duel Combo Meter: x${String(speakingCombo)}`}
              </span>
              <span className="font-mono text-[11px] text-emerald-300">
                {`Lexical Hits: ${String(speakingMatchedBoosters.length)}`}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${String(comboFillPercent)}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-teal-500/35 bg-slate-900/90 px-3 py-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-teal-300">
                <Shield className="w-3.5 h-3.5 text-teal-400" />
                {`${duelProfile.examinerName} Composure`}
              </span>
              <span className="font-mono text-[11px] text-slate-200">
                {`${String(speakingExaminerComposure)}%`}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${String(speakingExaminerComposure)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Active Part Cue & Lexical Power-Up Chips */}
      {activePartGuide ? (
        <div className="bg-slate-950/95 border border-slate-800 rounded-xl p-3 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-teal-300 uppercase tracking-wider">
              {activePartGuide.title}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
              <Sparkles className="w-3 h-3" />
              Dùng cụm từ bên dưới trong câu trả lời để kích hoạt Critical Combo Hit!
            </span>
          </div>
          <p className="text-slate-200 font-medium leading-relaxed">{activePartGuide.cuePrompt}</p>
          <div className="flex flex-wrap gap-1.5">
            {activePartGuide.powerUps.map((pu) => {
              const hit = speakingMatchedBoosters.includes(pu.phrase);
              return (
                <button
                  key={pu.phrase}
                  type="button"
                  onClick={() => {
                    handleInsertBooster(pu.phrase);
                  }}
                  title={pu.meaningVi}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition cursor-pointer ${
                    hit
                      ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                      : 'border-amber-500/40 bg-slate-900 hover:border-amber-400 text-amber-200'
                  }`}
                >
                  {`${hit ? '✓' : '+'} ${pu.phrase} (${pu.meaningVi})`}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Dialogue Chamber History */}
      <div className="bg-slate-950/92 border border-slate-800 rounded-xl p-3.5 shadow-xl flex flex-col gap-2.5 max-h-52 overflow-y-auto codex-scroll">
        {speakingDialogue.map((msg, idx) => (
          <div
            key={String(idx)}
            className={`flex flex-col max-w-[85%] ${
              msg.role === 'candidate' ? 'self-end items-end' : 'self-start items-start'
            }`}
          >
            <span className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">
              {msg.role === 'candidate' ? 'You (Scholar)' : 'Examiner Guardian'}
            </span>
            <div
              className={`p-2.5 rounded-xl text-xs sm:text-sm leading-relaxed shadow ${
                msg.role === 'candidate'
                  ? 'bg-teal-900/80 border border-teal-500/50 text-teal-100 rounded-br-none'
                  : 'bg-slate-800/90 border border-slate-700 text-slate-100 rounded-bl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {streamingExaminerReply ? (
          <div className="flex flex-col max-w-[85%] self-start items-start">
            <span className="text-[10px] uppercase font-bold text-teal-400 mb-0.5">
              Examiner Guardian (Streaming...)
            </span>
            <div className="p-2.5 rounded-xl rounded-bl-none text-xs sm:text-sm leading-relaxed bg-slate-800/90 border border-teal-500/40 text-slate-100">
              {streamingExaminerReply}
            </div>
          </div>
        ) : null}

        <div ref={dialogueEndRef} />
      </div>

      {/* Real-time Assessment Card */}
      {speakingTurnGrade ? (
        <div className="bg-slate-950/95 border border-teal-500/40 rounded-xl p-3 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
          <div className="space-y-0.5 max-w-xl">
            <span className="text-teal-400 font-bold block">
              {`Estimated Band: ${speakingTurnGrade.estimatedBand.toFixed(1)} (±${speakingTurnGrade.bandUncertainty.toFixed(1)} estimate)`}
            </span>
            <span className="text-slate-300 block">{speakingTurnGrade.feedback}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-1 bg-slate-900 border border-slate-800 rounded text-slate-300">
              {`Fluency: ${speakingTurnGrade.criteria.fluencyAndCoherence.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-900 border border-slate-800 rounded text-slate-300">
              {`Lexical: ${speakingTurnGrade.criteria.lexicalResource.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-900 border border-slate-800 rounded text-slate-300">
              {`Grammar: ${speakingTurnGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-slate-400">
              Pronunciation: Not Evaluated (v1)
            </span>
            <button
              type="button"
              onClick={finishSkillTrial}
              className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded cursor-pointer"
            >
              Finish Trial
            </button>
          </div>
        </div>
      ) : null}

      {/* Input & Mic Controls */}
      <div className="bg-slate-950/95 border border-slate-800 rounded-xl p-3 shadow-xl flex flex-col gap-2">
        {sttError ? (
          <div className="text-xs text-amber-300 bg-amber-950/60 p-2 rounded border border-amber-600/40">
            {sttError}
          </div>
        ) : null}
        {gradingError ? (
          <div className="text-xs text-rose-300 bg-rose-950/60 p-2 rounded border border-rose-600/40">
            {gradingError}
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRecording}
            className={`px-3 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isRecording
                ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                : 'bg-teal-600 hover:bg-teal-500 text-white'
            }`}
            title={isRecording ? 'Click to pause mic' : 'Click to speak'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {isRecording ? 'Listening...' : 'Speak'}
          </button>

          <input
            type="text"
            value={candidateText}
            onChange={handleTextChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void handleSendTurn();
              }
            }}
            placeholder="Speak with microphone or type your response here..."
            className="dom-overlay-interactive flex-1 bg-slate-900 border border-slate-700 focus:border-teal-500 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500"
          />

          <button
            type="button"
            disabled={candidateText.trim().length < 5 || isGrading}
            onClick={() => {
              void handleSendTurn();
            }}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md whitespace-nowrap ${
              candidateText.trim().length < 5 || isGrading
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
            }`}
          >
            {isGrading ? 'Processing...' : 'Strike Turn'}
          </button>
        </div>
      </div>
    </div>
  );
}
