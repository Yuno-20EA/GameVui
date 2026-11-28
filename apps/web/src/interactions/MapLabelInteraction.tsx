import type { AnchoredQuestion } from '@ielts-quest/shared';
import { MapPin } from 'lucide-react';
import type { JSX } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type MapLabelQuestion = Extract<AnchoredQuestion, { type: 'map_label' }>;

function MapLabelComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<MapLabelQuestion>): JSX.Element {
  const options = question.options ?? [];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 text-xs text-cyan-300 bg-cyan-950/50 border border-cyan-500/30 rounded-lg px-3 py-1.5">
        <MapPin className="w-3.5 h-3.5 shrink-0" />
        <span>Hotspot Marker: {question.hotspotId}</span>
      </div>
      {options.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={disabled}
              onClick={() => {
                onSubmit(opt);
              }}
              className="px-3 py-2 rounded-lg border border-slate-600/80 bg-slate-800/80 text-slate-100 text-xs sm:text-sm font-medium transition hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-50 cursor-pointer"
            >
              {opt}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export const MapLabelInteraction: QuestionInteraction<MapLabelQuestion, string> = {
  type: 'map_label',
  render: (props) => <MapLabelComponent {...props} />,
  validateInput: (raw) => (typeof raw === 'string' ? raw.trim() : ''),
  isComplete: (ans) => ans.length > 0,
};
