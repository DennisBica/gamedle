import { Check, FileSearch, Image as ImageIcon, LayoutGrid, MessageSquareQuote, X } from 'lucide-react';
import { GameModeId, ModeRoundState } from '../types/game';
import { MODE_MAX_GUESSES } from '../logic/daily';

interface ModeTabsProps {
  activeMode: GameModeId;
  onSelectMode: (mode: GameModeId) => void;
  roundStates: Record<GameModeId, ModeRoundState>;
}

const MODES: Array<{
  id: GameModeId;
  label: string;
  sublabel: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'classic', label: 'Classic', sublabel: 'Attribute Grid', icon: LayoutGrid },
  { id: 'cover', label: 'Cover', sublabel: 'Blur Reveal', icon: ImageIcon },
  { id: 'quote', label: 'Quote', sublabel: 'Iconic Line', icon: MessageSquareQuote },
  { id: 'dossier', label: 'Dossier', sublabel: '5 Intel Clues', icon: FileSearch },
];

export function ModeTabs({ activeMode, onSelectMode, roundStates }: ModeTabsProps) {
  return (
    <nav aria-label="Game modes" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {MODES.map(({ id, label, sublabel, icon: Icon }) => {
        const isActive = activeMode === id;
        const state = roundStates[id];
        const max = MODE_MAX_GUESSES[id];

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectMode(id)}
            className={`group relative flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all sm:px-4 sm:py-3 ${
              isActive
                ? 'border-emerald-500/50 bg-slate-900/95 shadow-lg shadow-emerald-950/30 ring-1 ring-emerald-500/20'
                : 'border-slate-800/90 bg-slate-900/45 hover:border-slate-700 hover:bg-slate-900/75'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-slate-800/80 text-slate-400 group-hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-display truncate text-sm font-semibold text-white">
                  {label}
                </div>
                <div className="hidden truncate text-[11px] text-slate-400 sm:block">
                  {sublabel}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {state.status === 'won' && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
              {state.status === 'lost' && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
                  <X className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
              {state.status === 'playing' && (
                <span className="font-mono-num rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
                  {state.guesses.length}/{max}
                </span>
              )}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
