import { useEffect, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { BrowserSpeechOutAdapter, BrowserSttAdapter } from '../../adapters/SpeechAdapters.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function SpeakingArena(): JSX.Element {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const speakingTurnGrade = useGameStore((s) => s.speakingTurnGrade);
  const speakingDialogue = useGameStore((s) => s.speakingDialogue);
  const streamingExaminerReply = useGameStore((s) => s.streamingExaminerReply);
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

  if (!activeSpec) {
    return <div />;
  }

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

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 pointer-events-auto">
      {/* Top Speaking Bar */}
      <div className="bg-slate-900/90 border border-teal-500/40 rounded-xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-slate-100">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
            Oral Chamber Trial
          </span>
          <h2 className="text-lg font-bold text-white">{activeSpec.title}</h2>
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
            className={`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              voiceOutputEnabled
                ? 'bg-teal-950 border-teal-400 text-teal-200'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            {voiceOutputEnabled ? '🔊 Voice On' : '🔇 Voice Off'}
          </button>

          {/* Part Selection */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
            {(['part1', 'part2', 'part3'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPart(p);
                }}
                className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer ${
                  part === p
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {p === 'part1' ? 'Part 1 (Intro)' : p === 'part2' ? 'Part 2 (Cue)' : 'Part 3 (Discussion)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dialogue Chamber History */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md flex flex-col gap-3 max-h-72 overflow-y-auto codex-scroll">
        {speakingDialogue.map((msg, idx) => (
          <div
            key={String(idx)}
            className={`flex flex-col max-w-[85%] ${
              msg.role === 'candidate' ? 'self-end items-end' : 'self-start items-start'
            }`}
          >
            <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">
              {msg.role === 'candidate' ? 'You (Scholar)' : 'Examiner Guardian'}
            </span>
            <div
              className={`p-3 rounded-xl text-sm leading-relaxed shadow ${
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
            <span className="text-[10px] uppercase font-bold text-teal-400 mb-1">
              Examiner Guardian (Streaming...)
            </span>
            <div className="p-3 rounded-xl rounded-bl-none text-sm leading-relaxed bg-slate-800/90 border border-teal-500/40 text-slate-100">
              {streamingExaminerReply}
            </div>
          </div>
        ) : null}

        <div ref={dialogueEndRef} />
      </div>

      {/* Real-time Assessment Card */}
      {speakingTurnGrade ? (
        <div className="bg-slate-900/90 border border-teal-500/40 rounded-xl p-3 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
          <div className="space-y-0.5 max-w-xl">
            <span className="text-teal-400 font-bold block">
              {`Estimated Band: ${speakingTurnGrade.estimatedBand.toFixed(1)} (±${speakingTurnGrade.bandUncertainty.toFixed(1)} estimate)`}
            </span>
            <span className="text-slate-300 block">{speakingTurnGrade.feedback}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-1 bg-slate-800 rounded text-slate-300">
              {`Fluency: ${speakingTurnGrade.criteria.fluencyAndCoherence.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-800 rounded text-slate-300">
              {`Lexical: ${speakingTurnGrade.criteria.lexicalResource.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-800 rounded text-slate-300">
              {`Grammar: ${speakingTurnGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}`}
            </span>
            <span className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-400">
              Pronunciation: Not Evaluated (v1)
            </span>
            <button
              type="button"
              onClick={finishSkillTrial}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded cursor-pointer"
            >
              Finish Trial
            </button>
          </div>
        </div>
      ) : null}

      {/* Input & Mic Controls */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 shadow-xl backdrop-blur-md flex flex-col gap-2">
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
            className={`px-3 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md flex items-center gap-2 cursor-pointer ${
              isRecording
                ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse shadow-rose-600/50'
                : 'bg-teal-600 hover:bg-teal-500 text-white'
            }`}
            title={isRecording ? 'Click to pause mic' : 'Click to speak'}
          >
            {isRecording ? '🎙️ Listening...' : '🎤 Speak'}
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
            className="dom-overlay-interactive flex-1 bg-slate-950/90 border border-slate-700 focus:border-teal-500 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500"
          />

          <button
            type="button"
            disabled={candidateText.trim().length < 5 || isGrading}
            onClick={() => {
              void handleSendTurn();
            }}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md ${
              candidateText.trim().length < 5 || isGrading
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-teal-500/20 cursor-pointer'
            }`}
          >
            {isGrading ? 'Processing...' : 'Send Turn'}
          </button>
        </div>
      </div>
    </div>
  );
}

