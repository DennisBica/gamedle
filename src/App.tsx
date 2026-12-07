import { useEffect, useMemo, useState } from 'react';
import {
  ALL_GAMES,
  COVER_GAMES,
  DOSSIER_GAMES,
  GAMES_BY_ID,
  QUOTE_GAMES,
} from './data/catalog';
import {
  AllStats,
  DailyProgress,
  GameEntry,
  GameModeId,
  ModeRoundState,
  UnlimitedStats,
} from './types/game';
import {
  MODE_MAX_GUESSES,
  getDailyTargets,
  getLocalDateKey,
  getPuzzleNumber,
  getRandomTarget,
} from './logic/daily';
import { compareGuess } from './logic/compare';
import {
  loadAllDailyMap,
  loadDailyProgress,
  loadStats,
  loadUnlimitedStats,
  recordDailyOutcome,
  saveDailyProgress,
  saveUnlimitedStats,
} from './logic/storage';
import { Header } from './components/Header';
import { ModeTabs } from './components/ModeTabs';
import { GameSearchInput } from './components/GameSearchInput';
import { ClassicBoard } from './components/ClassicBoard';
import { CoverBoard } from './components/CoverBoard';
import { QuoteBoard } from './components/QuoteBoard';
import { DossierBoard } from './components/DossierBoard';
import { ResultCard } from './components/ResultCard';
import { ArchiveModal, HelpModal, StatsModal } from './components/Modals';
import { ConfettiCanvas } from './components/ConfettiCanvas';

const MODE_POOLS: Record<GameModeId, GameEntry[]> = {
  classic: ALL_GAMES,
  cover: COVER_GAMES,
  quote: QUOTE_GAMES,
  dossier: DOSSIER_GAMES,
};

function createInitialUnlimitedRounds(): Record<GameModeId, ModeRoundState> {
  return {
    classic: { guesses: [], status: 'playing' },
    cover: { guesses: [], status: 'playing' },
    quote: { guesses: [], status: 'playing' },
    dossier: { guesses: [], status: 'playing' },
  };
}

function createInitialUnlimitedTargets(): Record<GameModeId, GameEntry> {
  const classic = getRandomTarget(ALL_GAMES);
  const cover = getRandomTarget(COVER_GAMES, classic.id);
  const quote = getRandomTarget(QUOTE_GAMES, cover.id);
  const dossier = getRandomTarget(DOSSIER_GAMES, quote.id);
  return { classic, cover, quote, dossier };
}

export function App() {
  const todayKey = getLocalDateKey();
  const [activeDateKey, setActiveDateKey] = useState<string>(todayKey);
  const [activeMode, setActiveMode] = useState<GameModeId>('classic');
  const [isUnlimited, setIsUnlimited] = useState(false);

  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(() =>
    loadDailyProgress(todayKey),
  );
  const [stats, setStats] = useState<AllStats>(() => loadStats());
  const [unlimitedStats, setUnlimitedStats] = useState<UnlimitedStats>(() =>
    loadUnlimitedStats(),
  );

  const [unlimitedRounds, setUnlimitedRounds] = useState<
    Record<GameModeId, ModeRoundState>
  >(createInitialUnlimitedRounds);
  const [unlimitedTargets, setUnlimitedTargets] = useState<
    Record<GameModeId, GameEntry>
  >(createInitialUnlimitedTargets);

  const [lastAnimatedGuessId, setLastAnimatedGuessId] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [activeModal, setActiveModal] = useState<'help' | 'stats' | 'archive' | null>(
    null,
  );

  useEffect(() => {
    setDailyProgress(loadDailyProgress(activeDateKey));
    setLastAnimatedGuessId(null);
    setShowConfetti(false);
  }, [activeDateKey]);

  const dailyTargets = useMemo(
    () =>
      getDailyTargets(activeDateKey, {
        all: ALL_GAMES,
        cover: COVER_GAMES,
        quote: QUOTE_GAMES,
        dossier: DOSSIER_GAMES,
      }),
    [activeDateKey],
  );

  const roundStates = isUnlimited ? unlimitedRounds : dailyProgress.modes;
  const currentRound = roundStates[activeMode];
  const target = isUnlimited
    ? unlimitedTargets[activeMode]
    : dailyTargets[activeMode];
  const maxGuesses = MODE_MAX_GUESSES[activeMode];
  const puzzleNumber = getPuzzleNumber(activeDateKey);
  const searchPool = MODE_POOLS[activeMode];

  const guessedGames = useMemo(
    () =>
      currentRound.guesses
        .map((id) => GAMES_BY_ID.get(id))
        .filter((g): g is GameEntry => Boolean(g)),
    [currentRound.guesses],
  );

  const comparisons = useMemo(
    () => guessedGames.map((g) => compareGuess(g, target)),
    [guessedGames, target],
  );

  const nextUnfinishedMode = useMemo(() => {
    if (isUnlimited) return null;
    const order: GameModeId[] = ['classic', 'cover', 'quote', 'dossier'];
    return (
      order.find((m) => m !== activeMode && dailyProgress.modes[m].status === 'playing') ??
      null
    );
  }, [activeMode, dailyProgress.modes, isUnlimited]);

  const handleSelectGame = (game: GameEntry) => {
    if (currentRound.status !== 'playing') return;
    if (currentRound.guesses.includes(game.id)) return;

    const nextGuesses = [...currentRound.guesses, game.id];
    const isWin = game.id === target.id;
    const isLoss = !isWin && nextGuesses.length >= maxGuesses;
    const nextStatus = isWin ? 'won' : isLoss ? 'lost' : 'playing';

    setLastAnimatedGuessId(game.id);

    if (isWin) {
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 3000);
    }

    const updatedRound: ModeRoundState = {
      guesses: nextGuesses,
      status: nextStatus,
    };

    if (isUnlimited) {
      setUnlimitedRounds((prev) => ({ ...prev, [activeMode]: updatedRound }));
      if (nextStatus !== 'playing') {
        const nextStreak = isWin ? unlimitedStats.streak + 1 : 0;
        const nextUStats: UnlimitedStats = {
          played: unlimitedStats.played + 1,
          won: unlimitedStats.won + (isWin ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(unlimitedStats.bestStreak, nextStreak),
        };
        setUnlimitedStats(nextUStats);
        saveUnlimitedStats(nextUStats);
      }
    } else {
      const nextProgress: DailyProgress = {
        ...dailyProgress,
        modes: {
          ...dailyProgress.modes,
          [activeMode]: updatedRound,
        },
      };
      setDailyProgress(nextProgress);
      saveDailyProgress(nextProgress);

      if (nextStatus !== 'playing') {
        const nextStats = recordDailyOutcome(
          stats,
          activeMode,
          isWin,
          nextGuesses.length,
          activeDateKey,
        );
        setStats(nextStats);
      }
    }
  };

  const handleNextRandom = () => {
    const nextTarget = getRandomTarget(MODE_POOLS[activeMode], target.id);
    setUnlimitedTargets((prev) => ({ ...prev, [activeMode]: nextTarget }));
    setUnlimitedRounds((prev) => ({
      ...prev,
      [activeMode]: { guesses: [], status: 'playing' },
    }));
    setLastAnimatedGuessId(null);
    setShowConfetti(false);
  };

  const handleSwitchMode = (mode: GameModeId) => {
    setActiveMode(mode);
    setLastAnimatedGuessId(null);
    setShowConfetti(false);
  };

  const dailyMap = useMemo(
    () => (activeModal === 'archive' ? loadAllDailyMap() : {}),
    [activeModal],
  );

  return (
    <div className="min-h-screen pb-14">
      <ConfettiCanvas active={showConfetti} />

      <Header
        isUnlimited={isUnlimited}
        isArchive={activeDateKey !== todayKey}
        activeDateKey={activeDateKey}
        puzzleNumber={puzzleNumber}
        unlimitedStreak={unlimitedStats.streak}
        onToggleUnlimited={() => {
          setIsUnlimited((v) => !v);
          setLastAnimatedGuessId(null);
          setShowConfetti(false);
        }}
        onBackToToday={() => {
          setIsUnlimited(false);
          setActiveDateKey(todayKey);
        }}
        onOpenArchive={() => setActiveModal('archive')}
        onOpenStats={() => setActiveModal('stats')}
        onOpenHelp={() => setActiveModal('help')}
      />

      <main className="mx-auto max-w-4xl space-y-5 px-4 pt-5 sm:px-6">
        <ModeTabs
          activeMode={activeMode}
          onSelectMode={handleSwitchMode}
          roundStates={roundStates}
        />

        <GameSearchInput
          games={searchPool}
          guessedIds={currentRound.guesses}
          disabled={currentRound.status !== 'playing'}
          guessCount={currentRound.guesses.length}
          maxGuesses={maxGuesses}
          onSelectGame={handleSelectGame}
        />

        {currentRound.status !== 'playing' && (
          <ResultCard
            mode={activeMode}
            status={currentRound.status}
            target={target}
            guesses={guessedGames}
            maxGuesses={maxGuesses}
            puzzleNumber={isUnlimited ? null : puzzleNumber}
            isUnlimited={isUnlimited}
            nextUnfinishedMode={nextUnfinishedMode}
            onNextMode={handleSwitchMode}
            onNextRandom={handleNextRandom}
          />
        )}

        {activeMode === 'classic' && (
          <ClassicBoard
            guesses={guessedGames}
            comparisons={comparisons}
            target={target}
            status={currentRound.status}
            lastAnimatedGuessId={lastAnimatedGuessId}
          />
        )}

        {activeMode === 'cover' && (
          <CoverBoard
            guesses={guessedGames}
            target={target}
            status={currentRound.status}
          />
        )}

        {activeMode === 'quote' && (
          <QuoteBoard
            guesses={guessedGames}
            target={target}
            status={currentRound.status}
          />
        )}

        {activeMode === 'dossier' && (
          <DossierBoard
            guesses={guessedGames}
            target={target}
            status={currentRound.status}
          />
        )}
      </main>

      {activeModal === 'help' && <HelpModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'stats' && (
        <StatsModal
          stats={stats}
          initialMode={activeMode}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'archive' && (
        <ArchiveModal
          todayKey={todayKey}
          activeDateKey={activeDateKey}
          dailyMap={dailyMap}
          onSelectDate={(dateKey) => {
            setIsUnlimited(false);
            setActiveDateKey(dateKey);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}

export default App;
