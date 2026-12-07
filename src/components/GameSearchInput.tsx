import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { GameEntry } from '../types/game';

interface GameSearchInputProps {
  games: GameEntry[];
  guessedIds: string[];
  disabled: boolean;
  guessCount: number;
  maxGuesses: number;
  onSelectGame: (game: GameEntry) => void;
}

export function GameSearchInput({
  games,
  guessedIds,
  disabled,
  guessCount,
  maxGuesses,
  onSelectGame,
}: GameSearchInputProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const guessedSet = useMemo(() => new Set(guessedIds), [guessedIds]);

  const matches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const available = games.filter((g) => !guessedSet.has(g.id));
    if (!trimmed) {
      return available.slice(0, 8);
    }

    const scored: Array<{ game: GameEntry; score: number; matchedAlias?: string }> = [];
    for (const game of available) {
      const titleLower = game.title.toLowerCase();
      let score = -1;
      let matchedAlias: string | undefined;

      if (titleLower.startsWith(trimmed)) {
        score = 100;
      } else if (titleLower.includes(trimmed)) {
        score = 70;
      } else if (game.aliases) {
        for (const alias of game.aliases) {
          const aliasLower = alias.toLowerCase();
          if (aliasLower === trimmed) {
            score = 95;
            matchedAlias = alias;
            break;
          }
          if (aliasLower.startsWith(trimmed)) {
            score = 80;
            matchedAlias = alias;
            break;
          }
          if (aliasLower.includes(trimmed)) {
            score = 60;
            matchedAlias = alias;
            break;
          }
        }
      }

      if (score > 0) {
        scored.push({ game, score, matchedAlias });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.game.title.localeCompare(b.game.title));
    return scored.slice(0, 10);
  }, [games, guessedSet, query]);

  const normalizedResults = useMemo(() => {
    if (!query.trim()) {
      return (matches as GameEntry[]).map((game) => ({
        game,
        matchedAlias: undefined as string | undefined,
      }));
    }
    return matches as Array<{ game: GameEntry; score: number; matchedAlias?: string }>;
  }, [matches, query]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const submitChoice = (game: GameEntry) => {
    onSelectGame(game);
    setQuery('');
    setIsOpen(false);
    setHighlightIndex(0);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        normalizedResults.length ? (prev + 1) % normalizedResults.length : 0,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        normalizedResults.length
          ? (prev - 1 + normalizedResults.length) % normalizedResults.length
          : 0,
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const picked = normalizedResults[highlightIndex];
      if (picked && !disabled) {
        submitChoice(picked.game);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative z-20">
      <div
        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-all ${
          disabled
            ? 'cursor-not-allowed border-slate-800/70 bg-slate-900/40 opacity-60'
            : isOpen
              ? 'border-emerald-500/60 bg-slate-900/95 shadow-lg shadow-emerald-950/30 ring-2 ring-emerald-500/15'
              : 'border-slate-700/80 bg-slate-900/85 hover:border-slate-600'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          disabled={disabled}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            disabled
              ? 'Round complete — check results below'
              : 'Type any video game title (e.g. Elden Ring, BOTW, Portal 2)...'
          }
          aria-label="Search video game title"
          aria-expanded={isOpen && !disabled}
          aria-autocomplete="list"
          className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none disabled:cursor-not-allowed"
        />
        <span className="font-mono-num shrink-0 rounded-lg border border-slate-700/70 bg-slate-800/80 px-2 py-1 text-xs font-semibold text-slate-300">
          {Math.min(guessCount + (disabled ? 0 : 1), maxGuesses)}/{maxGuesses}
        </span>
      </div>

      {isOpen && !disabled && (
        <ul
          role="listbox"
          className="absolute right-0 left-0 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-700/90 bg-[#0f172a] p-1.5 shadow-2xl shadow-black/70"
        >
          {normalizedResults.length === 0 ? (
            <li className="px-3 py-2.5 text-center text-xs text-slate-400">
              No matching unguessed games found.
            </li>
          ) : (
            normalizedResults.map(({ game, matchedAlias }, idx) => {
              const active = idx === highlightIndex;
              return (
                <li key={game.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => submitChoice(game)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-200'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="truncate font-medium">{game.title}</span>
                      {matchedAlias && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                          {matchedAlias}
                        </span>
                      )}
                    </div>
                    {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
