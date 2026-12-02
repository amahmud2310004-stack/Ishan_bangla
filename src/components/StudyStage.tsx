import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Bookmark,
  Check,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {SPEC_PAGES, THEMES, TOTAL_CARDS, type VocabCard} from '../data/vocabulary';
import {
  formatShortTheme,
  getCardStatus,
  isBookmarked,
  type CardDirection,
  type CardStatus,
  type DeckFilterOptions,
  type DeckStats,
  type StudyProgress,
  type StatusFilter,
} from '../utils/deck';

interface StudyStageProps {
  deck: VocabCard[];
  currentIndex: number;
  isFlipped: boolean;
  isShuffled: boolean;
  direction: CardDirection;
  filters: DeckFilterOptions;
  progress: StudyProgress;
  deckStats: DeckStats;
  globalStats: DeckStats;
  onFlip: () => void;
  onNext: () => void;
  onPrev: () => void;
  onJumpToIndex: (index: number) => void;
  onSetStatus: (cardId: number, status: CardStatus, autoAdvance?: boolean) => void;
  onToggleBookmark: (cardId: number) => void;
  onToggleShuffle: () => void;
  onToggleDirection: () => void;
  onUpdateFilters: (patch: Partial<DeckFilterOptions>) => void;
  onClearFilters: () => void;
  onResetProgress: () => void;
}

const STATUS_TABS: {id: StatusFilter; label: string}[] = [
  {id: 'all', label: 'All'},
  {id: 'unseen', label: 'Unseen'},
  {id: 'learning', label: 'Learning'},
  {id: 'mastered', label: 'Mastered'},
  {id: 'bookmarked', label: 'Saved'},
];

export function StudyStage({
  deck,
  currentIndex,
  isFlipped,
  isShuffled,
  direction,
  filters,
  progress,
  deckStats,
  globalStats,
  onFlip,
  onNext,
  onPrev,
  onJumpToIndex,
  onSetStatus,
  onToggleBookmark,
  onToggleShuffle,
  onToggleDirection,
  onUpdateFilters,
  onClearFilters,
  onResetProgress,
}: StudyStageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const card = deck[currentIndex] ?? null;
  const currentStatus = card ? getCardStatus(progress, card.id) : 'unseen';
  const currentBookmarked = card ? isBookmarked(progress, card.id) : false;

  const availableTopics =
    filters.theme === 'all'
      ? THEMES.flatMap((t) => t.topics)
      : (THEMES.find((t) => t.theme === filters.theme)?.topics ?? []);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.theme !== 'all' ||
    filters.topic !== 'all' ||
    filters.specPage !== null ||
    filters.status !== 'all';

  // Keyboard shortcuts when focus is not inside an input/select/textarea
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!card) return;

      if (e.code === 'Space') {
        e.preventDefault();
        onFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      } else if (e.key === '1') {
        e.preventDefault();
        onSetStatus(card.id, 'learning', true);
      } else if (e.key === '2') {
        e.preventDefault();
        onSetStatus(card.id, 'mastered', true);
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onToggleBookmark(card.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [card, onFlip, onNext, onPrev, onSetStatus, onToggleBookmark]);

  const speakText = (text: string, lang: 'en-GB' | 'bn-BD') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseInt(jumpInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= deck.length) {
      onJumpToIndex(num - 1);
      setJumpInput('');
    }
  };

  const frontText = card ? (direction === 'en-bn' ? card.english : card.bangla) : '';
  const backText = card ? (direction === 'en-bn' ? card.bangla : card.english) : '';
  const frontLangLabel = direction === 'en-bn' ? 'English · Front' : 'Bangla · Front';
  const backLangLabel = direction === 'en-bn' ? 'Bangla · Back' : 'English · Back';
  const frontIsBangla = direction === 'bn-en';
  const backIsBangla = direction === 'en-bn';

  const statusText =
    currentStatus === 'mastered'
      ? 'Mastered'
      : currentStatus === 'learning'
        ? 'Still learning'
        : 'Unseen';

  const sidebarContent = (
    <div className="space-y-4">
      {/* Search */}
      <div>
        <label
          htmlFor="deck-search-input"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Search vocabulary
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="deck-search-input"
            type="search"
            value={filters.search}
            onChange={(e) => onUpdateFilters({search: e.target.value})}
            placeholder="English or Bangla word..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onUpdateFilters({search: ''})}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Status Filter */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 mb-1.5">
          Study status
        </span>
        <div
          role="group"
          aria-label="Filter cards by study status"
          className="grid grid-cols-5 gap-0.5 rounded-lg bg-slate-100 p-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = filters.status === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onUpdateFilters({status: tab.id})}
                aria-pressed={active}
                className={`rounded-md px-1 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap text-center ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme, Topic, Spec Page selects */}
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div>
          <label
            htmlFor="theme-filter"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Theme
          </label>
          <select
            id="theme-filter"
            value={filters.theme}
            onChange={(e) => onUpdateFilters({theme: e.target.value, topic: 'all'})}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          >
            <option value="all">All themes ({TOTAL_CARDS.toLocaleString()})</option>
            {THEMES.map((t) => (
              <option key={t.theme} value={t.theme}>
                {t.theme} ({t.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="topic-filter"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Topic
          </label>
          <select
            id="topic-filter"
            value={filters.topic}
            onChange={(e) => onUpdateFilters({topic: e.target.value})}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          >
            <option value="all">All topics ({availableTopics.length})</option>
            {availableTopics.map((tp) => (
              <option key={`${tp.theme}::${tp.topic}`} value={tp.topic}>
                {tp.topic} ({tp.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="page-filter"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Specification page
          </label>
          <select
            id="page-filter"
            value={filters.specPage === null ? 'all' : String(filters.specPage)}
            onChange={(e) =>
              onUpdateFilters({
                specPage: e.target.value === 'all' ? null : Number(e.target.value),
              })
            }
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          >
            <option value="all">All 42 pages (pp. 31–72)</option>
            {SPEC_PAGES.map((sp) => (
              <option key={sp.specPage} value={sp.specPage}>
                Page {sp.page} · Spec p. {sp.specPage} ({sp.count} words)
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline underline-offset-4"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Study Options */}
      <div className="space-y-2 border-t border-slate-200 pt-4">
        <span className="block text-xs font-semibold text-slate-700">Card order & sides</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleDirection}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{direction === 'en-bn' ? 'EN → BN' : 'BN → EN'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-pressed={isShuffled}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
              isShuffled
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isShuffled ? 'Shuffled' : 'In Order'}</span>
          </button>
        </div>
      </div>

      {/* Mastery Progress */}
      <div className="border-t border-slate-200 pt-4">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-semibold text-slate-700">
            {hasActiveFilters ? 'Filtered deck progress' : 'Overall mastery'}
          </span>
          <span className="text-xs font-semibold text-emerald-800 tabular-nums">
            {deckStats.masteredPercent}%
          </span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-valuenow={deckStats.masteredPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Mastery progress"
        >
          <div
            className="h-full bg-emerald-700 transition-transform duration-300 origin-left"
            style={{width: `${deckStats.masteredPercent}%`}}
          />
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="text-xs text-slate-500">Mastered</dt>
            <dd
              data-testid="stat-mastered"
              className="mt-0.5 text-sm font-semibold text-emerald-800 tabular-nums"
            >
              {deckStats.mastered.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Learning</dt>
            <dd
              data-testid="stat-learning"
              className="mt-0.5 text-sm font-semibold text-rose-700 tabular-nums"
            >
              {deckStats.learning.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Unseen</dt>
            <dd
              data-testid="stat-unseen"
              className="mt-0.5 text-sm font-semibold text-slate-800 tabular-nums"
            >
              {deckStats.unseen.toLocaleString()}
            </dd>
          </div>
        </dl>

        {globalStats.mastered + globalStats.learning + globalStats.bookmarked > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-slate-500 hover:text-rose-700 underline underline-offset-4"
              >
                Reset saved progress
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700">Clear all progress?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="font-semibold text-rose-700 hover:text-rose-900"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Page Header & Mobile Filter Toggle */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
            International GCSE Bangla Flashcards
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Complete specification vocabulary · {TOTAL_CARDS.toLocaleString()} English–Bangla cards across 39 topics · Showing{' '}
            <strong className="font-semibold text-slate-900">{deck.length.toLocaleString()}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          aria-expanded={mobileFiltersOpen}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters & Search'}</span>
        </button>
      </div>

      {/* Mobile collapsible filters */}
      {mobileFiltersOpen && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 lg:hidden">
          {sidebarContent}
        </div>
      )}

      {/* Main Two-Zone Split Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left/Center Primary Flashcard Stage */}
        <section aria-label="Active flashcard" className="lg:col-span-8">
          {card ? (
            <div>
              {/* Unboxed Metadata Kicker */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium text-slate-800">
                    {formatShortTheme(card.theme)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{card.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Spec p. {card.specPage}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span
                    className={
                      currentStatus === 'mastered'
                        ? 'font-semibold text-emerald-800'
                        : currentStatus === 'learning'
                          ? 'font-semibold text-rose-700'
                          : 'text-slate-500'
                    }
                  >
                    {statusText}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-900">
                    Card {(currentIndex + 1).toLocaleString()} of {deck.length.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* 3D Flip Flashcard Container */}
              <div className="card-perspective relative h-[360px] sm:h-[420px] w-full">
                <button
                  type="button"
                  onClick={onFlip}
                  aria-pressed={isFlipped}
                  aria-label={
                    isFlipped
                      ? `Flashcard back showing ${backText}. Click to flip to front.`
                      : `Flashcard front showing ${frontText}. Click to reveal ${direction === 'en-bn' ? 'Bangla' : 'English'}.`
                  }
                  data-testid="active-flashcard"
                  data-flipped={isFlipped ? 'true' : 'false'}
                  className="block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 rounded-2xl"
                >
                  <div className={`card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* Front Face (English by default) */}
                    <div className="card-face flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{frontLangLabel}</span>
                        <span className="tabular-nums">#{card.id}</span>
                      </div>

                      <div className="my-auto flex flex-col items-center justify-center py-6 text-center">
                        <p
                          data-testid="card-front-text"
                          className={
                            frontIsBangla
                              ? 'font-bangla text-4xl sm:text-5xl font-semibold leading-snug text-slate-950'
                              : 'font-display text-3xl sm:text-5xl font-semibold leading-tight text-slate-950'
                          }
                        >
                          {frontText}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Click card or press Space to reveal {direction === 'en-bn' ? 'Bangla' : 'English'}</span>
                        <span>Tap to flip</span>
                      </div>
                    </div>

                    {/* Back Face (Bangla by default) */}
                    <div className="card-face card-face-back flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 sm:p-10 shadow-sm">
                      <div className="flex items-center justify-between text-xs text-emerald-900/80">
                        <span className="font-semibold text-emerald-900">{backLangLabel}</span>
                        <span className="tabular-nums">#{card.id}</span>
                      </div>

                      <div className="my-auto flex flex-col items-center justify-center py-4 text-center">
                        <p
                          data-testid="card-back-text"
                          className={
                            backIsBangla
                              ? 'font-bangla text-4xl sm:text-6xl font-semibold leading-snug text-slate-950'
                              : 'font-display text-3xl sm:text-5xl font-semibold leading-tight text-slate-950'
                          }
                        >
                          {backText}
                        </p>
                        <p
                          className={`mt-5 text-sm sm:text-base text-slate-600 ${
                            frontIsBangla ? 'font-bangla' : ''
                          }`}
                        >
                          {frontText}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-emerald-900/75">
                        <span>{card.topic}</span>
                        <span>Click to flip back</span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {/* Card Utility & Navigation Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                {/* Prev / Flip / Next */}
                <div className="flex w-full sm:w-auto items-center gap-2">
                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={deck.length <= 1}
                    aria-label="Previous card"
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={onFlip}
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                  >
                    <span>
                      {isFlipped
                        ? direction === 'en-bn'
                          ? 'Show English'
                          : 'Show Bangla'
                        : direction === 'en-bn'
                          ? 'Show Bangla'
                          : 'Show English'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onNext}
                    disabled={deck.length <= 1}
                    aria-label="Next card"
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Audio & Bookmark */}
                <div className="flex w-full sm:w-auto items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakText(card.english, 'en-GB')}
                    aria-label={`Pronounce English word ${card.english}`}
                    title="Listen (English)"
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Volume2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Listen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(card.id)}
                    aria-pressed={currentBookmarked}
                    aria-label={
                      currentBookmarked
                        ? `Remove bookmark from ${card.english}`
                        : `Bookmark ${card.english}`
                    }
                    className={`inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      currentBookmarked
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${currentBookmarked ? 'fill-amber-500 text-amber-600' : 'text-slate-500'}`}
                      aria-hidden="true"
                    />
                    <span>{currentBookmarked ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              {/* Confidence Assessment Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <div className="flex w-full sm:w-auto items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSetStatus(card.id, 'learning', true)}
                    className={`inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                      currentStatus === 'learning'
                        ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-rose-300 hover:bg-rose-50/60'
                    }`}
                  >
                    <RotateCcw className="h-4 w-4 text-rose-700" aria-hidden="true" />
                    <span>Still learning</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetStatus(card.id, 'mastered', true)}
                    className={`inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                      currentStatus === 'mastered'
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-700 hover:text-white'
                    }`}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Mark mastered</span>
                  </button>
                </div>

                {/* Quick Jump to Card Number */}
                <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
                  <label htmlFor="jump-card-input" className="text-xs text-slate-500 whitespace-nowrap">
                    Go to card
                  </label>
                  <input
                    id="jump-card-input"
                    type="number"
                    min={1}
                    max={deck.length}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder={String(currentIndex + 1)}
                    className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Go
                  </button>
                </form>
              </div>

              {/* Quiet Keyboard Shortcut Legend */}
              <p className="mt-4 hidden text-xs text-slate-500 sm:block">
                Shortcuts: Space to flip · Left / Right arrows to navigate · 1 for Still learning · 2 for Mastered · B to bookmark
              </p>
            </div>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                No flashcards match these filters
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-600">
                Try clearing your search query or switching back to all statuses to view all{' '}
                {TOTAL_CARDS.toLocaleString()} words.
              </p>
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800"
              >
                Show all {TOTAL_CARDS.toLocaleString()} flashcards
              </button>
            </div>
          )}
        </section>

        {/* Right Sidebar Controls (Desktop) */}
        <aside
          aria-label="Deck controls and progress"
          className="hidden lg:block lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
        >
          {sidebarContent}
        </aside>
      </div>
    </div>
  );
}
