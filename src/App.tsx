import {useCallback, useEffect, useMemo, useState} from 'react';
import {BrowseDeck} from './components/BrowseDeck';
import {QuickQuiz} from './components/QuickQuiz';
import {StudyStage} from './components/StudyStage';
import {TopBar, type AppView} from './components/TopBar';
import {TopicsOverview} from './components/TopicsOverview';
import {TOTAL_CARDS, VOCABULARY} from './data/vocabulary';
import {
  computeStats,
  EMPTY_PROGRESS,
  filterCards,
  parseStoredProgress,
  shuffleArray,
  STORAGE_KEY,
  type CardDirection,
  type CardStatus,
  type DeckFilterOptions,
  type StudyProgress,
} from './utils/deck';

const INITIAL_FILTERS: DeckFilterOptions = {
  search: '',
  theme: 'all',
  topic: 'all',
  specPage: null,
  status: 'all',
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('study');
  const [filters, setFilters] = useState<DeckFilterOptions>(INITIAL_FILTERS);
  const [direction, setDirection] = useState<CardDirection>('en-bn');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [progress, setProgress] = useState<StudyProgress>(() => {
    if (typeof window === 'undefined') return EMPTY_PROGRESS;
    return parseStoredProgress(window.localStorage.getItem(STORAGE_KEY));
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }, [progress]);

  const filteredDeck = useMemo(
    () => filterCards(VOCABULARY, filters, progress),
    [filters, progress]
  );

  const activeDeck = useMemo(
    () => (isShuffled ? shuffleArray(filteredDeck, shuffleSeed) : filteredDeck),
    [filteredDeck, isShuffled, shuffleSeed]
  );

  const safeIndex = activeDeck.length === 0 ? 0 : Math.min(currentIndex, activeDeck.length - 1);

  const deckStats = useMemo(
    () => computeStats(filteredDeck, progress),
    [filteredDeck, progress]
  );

  const globalStats = useMemo(
    () => computeStats(VOCABULARY, progress),
    [progress]
  );

  const handleUpdateFilters = useCallback((patch: Partial<DeckFilterOptions>) => {
    setFilters((prev) => ({...prev, ...patch}));
    setCurrentIndex(0);
    setIsFlipped(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, []);

  const handleFlip = useCallback(() => {
    setIsFlipped((f) => !f);
  }, []);

  const handleNext = useCallback(() => {
    if (activeDeck.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeDeck.length);
    setIsFlipped(false);
  }, [activeDeck.length]);

  const handlePrev = useCallback(() => {
    if (activeDeck.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeDeck.length) % activeDeck.length);
    setIsFlipped(false);
  }, [activeDeck.length]);

  const handleJumpToIndex = useCallback((idx: number) => {
    setCurrentIndex(idx);
    setIsFlipped(false);
  }, []);

  const handleSetStatus = useCallback(
    (cardId: number, status: CardStatus, autoAdvance = false) => {
      setProgress((prev) => ({
        ...prev,
        statuses: {...prev.statuses, [cardId]: status},
      }));
      if (autoAdvance && activeDeck.length > 1) {
        // When filtering by a specific status (e.g. 'unseen'), removing the current card
        // naturally shifts the next card into the same index; otherwise advance index.
        if (filters.status === 'all' || filters.status === 'bookmarked' || filters.status === status) {
          setCurrentIndex((prev) => (prev + 1) % activeDeck.length);
        }
        setIsFlipped(false);
      }
    },
    [activeDeck.length, filters.status]
  );

  const handleToggleBookmark = useCallback((cardId: number) => {
    setProgress((prev) => {
      const nextBookmarks = {...prev.bookmarks};
      if (nextBookmarks[cardId]) {
        delete nextBookmarks[cardId];
      } else {
        nextBookmarks[cardId] = true;
      }
      return {...prev, bookmarks: nextBookmarks};
    });
  }, []);

  const handleToggleShuffle = useCallback(() => {
    setIsShuffled((prev) => {
      const next = !prev;
      if (next) setShuffleSeed((s) => s + 1);
      return next;
    });
    setCurrentIndex(0);
    setIsFlipped(false);
  }, []);

  const handleShuffleStudy = useCallback(() => {
    setIsShuffled(true);
    setShuffleSeed((s) => s + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
    setActiveView('study');
  }, []);

  const handleToggleDirection = useCallback(() => {
    setDirection((d) => (d === 'en-bn' ? 'bn-en' : 'en-bn'));
    setIsFlipped(false);
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(EMPTY_PROGRESS);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, []);

  const handleStudySpecificCard = useCallback(
    (cardId: number) => {
      const idx = activeDeck.findIndex((c) => c.id === cardId);
      if (idx >= 0) {
        setCurrentIndex(idx);
      } else {
        setFilters(INITIAL_FILTERS);
        setIsShuffled(false);
        const fullIdx = VOCABULARY.findIndex((c) => c.id === cardId);
        setCurrentIndex(fullIdx >= 0 ? fullIdx : 0);
      }
      setIsFlipped(false);
      setActiveView('study');
    },
    [activeDeck]
  );

  const handleSelectTopic = useCallback(
    (theme: string, topic: string, mode: 'study' | 'browse') => {
      setFilters({
        search: '',
        theme,
        topic,
        specPage: null,
        status: 'all',
      });
      setCurrentIndex(0);
      setIsFlipped(false);
      setActiveView(mode);
    },
    []
  );

  const handleSelectTheme = useCallback((theme: string) => {
    setFilters({
      search: '',
      theme,
      topic: 'all',
      specPage: null,
      status: 'all',
    });
    setCurrentIndex(0);
    setIsFlipped(false);
    setActiveView('study');
  }, []);

  const activeScopeLabel =
    filters.topic !== 'all'
      ? filters.topic
      : filters.theme !== 'all'
        ? filters.theme
        : filters.specPage !== null
          ? `Spec Page ${filters.specPage}`
          : 'All 39 Topics';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onShuffleStudy={handleShuffleStudy}
      />

      <main className="flex-1">
        {activeView === 'study' && (
          <StudyStage
            deck={activeDeck}
            currentIndex={safeIndex}
            isFlipped={isFlipped}
            isShuffled={isShuffled}
            direction={direction}
            filters={filters}
            progress={progress}
            deckStats={deckStats}
            globalStats={globalStats}
            onFlip={handleFlip}
            onNext={handleNext}
            onPrev={handlePrev}
            onJumpToIndex={handleJumpToIndex}
            onSetStatus={handleSetStatus}
            onToggleBookmark={handleToggleBookmark}
            onToggleShuffle={handleToggleShuffle}
            onToggleDirection={handleToggleDirection}
            onUpdateFilters={handleUpdateFilters}
            onClearFilters={handleClearFilters}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeView === 'browse' && (
          <BrowseDeck
            deck={filteredDeck}
            filters={filters}
            progress={progress}
            onUpdateFilters={handleUpdateFilters}
            onClearFilters={handleClearFilters}
            onStudyCard={handleStudySpecificCard}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {activeView === 'topics' && (
          <TopicsOverview
            progress={progress}
            onSelectTopic={handleSelectTopic}
            onSelectTheme={handleSelectTheme}
          />
        )}

        {activeView === 'quiz' && (
          <QuickQuiz
            deck={filteredDeck}
            direction={direction}
            activeScopeLabel={activeScopeLabel}
            onSetStatus={handleSetStatus}
            onReturnToStudy={() => setActiveView('study')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8 tabular-nums">
          <span>
            Pearson Edexcel International GCSE in Bangla (Issue 3) · All {TOTAL_CARDS.toLocaleString()} words included
          </span>
          <span>
            {globalStats.mastered.toLocaleString()} / {TOTAL_CARDS.toLocaleString()} mastered ({globalStats.masteredPercent}%)
          </span>
        </div>
      </footer>
    </div>
  );
}
