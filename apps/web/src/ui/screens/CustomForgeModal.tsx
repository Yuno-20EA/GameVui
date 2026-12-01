import { useState, type JSX, type SyntheticEvent } from 'react';
import { Hammer, X } from 'lucide-react';
import type { Skill } from '@ielts-quest/shared';
import { createDefaultLevelClient } from '../../adapters/LevelApiClient.js';
import { useGameStore } from '../../stores/useGameStore.js';

const levelClient = createDefaultLevelClient();

export function CustomForgeModal(): JSX.Element | null {
  const open = useGameStore((s) => s.customForgeOpen);
  const guestId = useGameStore((s) => s.guestId);
  const apiHealth = useGameStore((s) => s.apiHealth);
  const setCustomForgeOpen = useGameStore((s) => s.setCustomForgeOpen);
  const startQuest = useGameStore((s) => s.startQuest);

  const [title, setTitle] = useState('Custom Academic Passage');
  const [skill, setSkill] = useState<Skill>('reading');
  const [targetBand, setTargetBand] = useState(6.5);
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) {
    return null;
  }

  const displayMode = (apiHealth?.llmMode ?? levelClient.mode).toUpperCase();

  const handleSubmit = async (event: SyntheticEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const forged = await levelClient.createCustomQuest({
        rawText,
        targetBand,
        skill,
        title,
        guestId,
      });
      startQuest(forged.spec, {
        guardianName: targetBand >= 7.5 ? 'Titan of Syntax' : 'Heading Golem',
        realmName: forged.cacheHit ? 'Custom Forge (Cache Hit)' : 'Custom Quest Forge',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to forge quest.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold">
            <Hammer className="w-5 h-5" />
            <span>Custom Quest Forge ({displayMode} MODE)</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomForgeOpen(false);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Skill
              </label>
              <select
                value={skill}
                onChange={(e) => {
                  setSkill(e.target.value as Skill);
                }}
                className="dom-overlay-interactive w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-slate-100"
              >
                <option value="reading">Reading</option>
                <option value="listening">Listening</option>
              </select>
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Target Band (4.5 - 8.5)
              </label>
              <select
                value={targetBand}
                onChange={(e) => {
                  setTargetBand(Number(e.target.value));
                }}
                className="dom-overlay-interactive w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-slate-100"
              >
                {[4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5].map((b) => (
                  <option key={b} value={b}>
                    Band {b.toFixed(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Quest Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                }}
                className="dom-overlay-interactive w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:ring-2 focus:ring-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Paste English Passage or Transcript
            </label>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
              }}
              placeholder="Paste any open-access scientific article, essay, or listening transcript here..."
              className="dom-overlay-interactive w-full rounded-lg bg-slate-800 border border-slate-700 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-cyan-400 focus:outline-none"
            />
          </div>

          {error ? (
            <div className="rounded-lg bg-rose-950/70 border border-rose-500/50 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCustomForgeOpen(false);
              }}
              className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Forging...' : 'Forge Level & Enter Arena'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
