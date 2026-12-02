import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  List,
  Search,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {SPEC_PAGES, THEMES, TOTAL_CARDS, type VocabCard} from '../data/vocabulary';
import {
  getCardStatus,
  isBookmarked,
  type DeckFilterOptions,
  type StudyProgress,
} from '../utils/deck';

interface BrowseDeckProps {
  deck: VocabCard[];
  filters: DeckFilterOptions;
  progress: StudyProgress;
  onUpdateFilters: (patch: Partial<DeckFilterOptions>) => void;
  onClearFilters: () => void;
  onStudyCard: (cardId: number) => void;
  onToggleBookmark: (cardId: number) => void;
}

const PAGE_SIZE = 60;

export function BrowseDeck({
  deck,
  filters,
  progress,
  onUpdateFilters,
  onClearFilters,
  onStudyCard,
  onToggleBookmark,
}: BrowseDeckProps) {
  const [layout, setLayout] = useState<'grid' | 'table'>('grid');
  const [pageIndex, setPageIndex] = useState(0);
  const [flippedIds, setFlippedIds] = useState<Record<number, boolean>>({});

  const totalPages = Math.max(1, Math.ceil(deck.length / PAGE_SIZE));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  const visibleCards = useMemo(() => {
    const start = safePageIndex * PAGE_SIZE;
    return deck.slice(start, start + PAGE_SIZE);
  }, [deck, safePageIndex]);

  const toggleInlineFlip = (id: number) => {
    setFlippedIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  const flipAllVisible = (revealed: boolean) => {
    const next: Record<number, boolean> = {...flippedIds};
    for (const c of visibleCards) {
      next[c.id] = revealed;
    }
    setFlippedIds(next);
  };

  const availableTopics =
    filters.theme === 'all'
      ? THEMES.flatMap((t) => t.topics)
      : (THEMES.find((t) => t.theme === filters.theme)?.topics ?? []);

  const rangeStart = deck.length === 0 ? 0 : safePageIndex * PAGE_SIZE + 1;
  const rangeEnd = Math.min(deck.length, (safePageIndex + 1) * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
            Complete Vocabulary Index
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Every single word included ({TOTAL_CARDS.toLocaleString()} total across 42 PDF pages) · Showing{' '}
            <strong className="font-semibold text-slate-900">
              {rangeStart.toLocaleString()}–{rangeEnd.toLocaleString()}
            </strong>{' '}
            of {deck.length.toLocaleString()} matching cards
          </p>
        </div>

        <div className="flex items-center gap-2">
          {layout === 'grid' && deck.length > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => flipAllVisible(true)}
                className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                Reveal page
              </button>
              <button
                type="button"
                onClick={() => flipAllVisible(false)}
                className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                Reset flips
              </button>
            </div>
          )}

          <div
            role="group"
            aria-label="Browse display layout"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-pressed={layout === 'grid'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                layout === 'grid'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout('table')}
              aria-pressed={layout === 'table'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                layout === 'table'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <label htmlFor="browse-search" className="sr-only">
            Search English or Bangla
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="browse-search"
            type="search"
            value={filters.search}
            onChange={(e) => {
              onUpdateFilters({search: e.target.value});
              setPageIndex(0);
            }}
            placeholder="Search English or Bangla..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => {
                onUpdateFilters({search: ''});
                setPageIndex(0);
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div>
          <label htmlFor="browse-theme" className="sr-only">
            Filter by theme
          </label>
          <select
            id="browse-theme"
            value={filters.theme}
            onChange={(e) => {
              onUpdateFilters({theme: e.target.value, topic: 'all'});
              setPageIndex(0);
            }}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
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
          <label htmlFor="browse-topic" className="sr-only">
            Filter by topic
          </label>
          <select
            id="browse-topic"
            value={filters.topic}
            onChange={(e) => {
              onUpdateFilters({topic: e.target.value});
              setPageIndex(0);
            }}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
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
          <label htmlFor="browse-page" className="sr-only">
            Filter by PDF page
          </label>
          <select
            id="browse-page"
            value={filters.specPage === null ? 'all' : String(filters.specPage)}
            onChange={(e) => {
              onUpdateFilters({
                specPage: e.target.value === 'all' ? null : Number(e.target.value),
              });
              setPageIndex(0);
            }}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
          >
            <option value="all">All 42 PDF pages (Spec pp. 31–72)</option>
            {SPEC_PAGES.map((sp) => (
              <option key={sp.specPage} value={sp.specPage}>
                PDF Page {sp.page} · Spec p. {sp.specPage} ({sp.count} words)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {deck.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            No matching words found
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Clear your search or filter selections to browse all {TOTAL_CARDS.toLocaleString()}{' '}
            flashcards.
          </p>
          <button
            type="button"
            onClick={() => {
              onClearFilters();
              setPageIndex(0);
            }}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Reset filters
          </button>
        </div>
      ) : layout === 'grid' ? (
        <div
          data-testid="browse-card-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleCards.map((card) => {
            const flipped = Boolean(flippedIds[card.id]);
            const status = getCardStatus(progress, card.id);
            const saved = isBookmarked(progress, card.id);
            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="truncate">
                    #{card.id} · p. {card.specPage} · {card.topic}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {status === 'mastered' && (
                      <span
                        title="Mastered"
                        className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(card.id)}
                      aria-label={
                        saved ? `Remove bookmark for ${card.english}` : `Bookmark ${card.english}`
                      }
                      aria-pressed={saved}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-amber-600"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${saved ? 'fill-amber-500 text-amber-600' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {/* Clickable flip area */}
                <button
                  type="button"
                  onClick={() => toggleInlineFlip(card.id)}
                  aria-pressed={flipped}
                  aria-label={`Flip card #${card.id}: ${card.english}`}
                  className={`my-3 flex min-h-[112px] w-full flex-col items-center justify-center rounded-lg px-3 py-4 text-center transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    flipped
                      ? 'bg-emerald-50/70 border border-emerald-200'
                      : 'bg-slate-50 border border-slate-100 hover:bg-slate-100/70'
                  }`}
                >
                  {flipped ? (
                    <>
                      <span className="font-bangla text-2xl font-semibold leading-snug text-slate-950">
                        {card.bangla}
                      </span>
                      <span className="mt-1.5 text-xs text-slate-600">{card.english}</span>
                    </>
                  ) : (
                    <>
                      <span className="font-display text-xl font-semibold text-slate-950">
                        {card.english}
                      </span>
                      <span className="mt-2 text-xs text-slate-500">Click to reveal Bangla</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{flipped ? 'Bangla back' : 'English front'}</span>
                  <button
                    type="button"
                    onClick={() => onStudyCard(card.id)}
                    className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-900 whitespace-nowrap"
                  >
                    <span>Study</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-3 tabular-nums">#</th>
                <th className="px-3 py-3">English (Front)</th>
                <th className="px-3 py-3">Bangla (Back)</th>
                <th className="hidden md:table-cell px-3 py-3">Topic</th>
                <th className="hidden sm:table-cell px-3 py-3 tabular-nums">Spec p.</th>
                <th className="py-3 pl-3 pr-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleCards.map((card) => (
                <tr key={card.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pl-4 pr-3 text-xs text-slate-500 tabular-nums">
                    {card.id}
                  </td>
                  <td className="px-3 py-3 font-medium text-slate-950">{card.english}</td>
                  <td className="px-3 py-3 font-bangla text-base text-slate-900">
                    {card.bangla}
                  </td>
                  <td className="hidden md:table-cell px-3 py-3 text-xs text-slate-600">
                    {card.topic}
                  </td>
                  <td className="hidden sm:table-cell px-3 py-3 text-xs text-slate-500 tabular-nums">
                    {card.specPage}
                  </td>
                  <td className="py-3 pl-3 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => onStudyCard(card.id)}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-900 whitespace-nowrap"
                    >
                      Open card
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
          <p className="text-xs text-slate-600 tabular-nums">
            Page {safePageIndex + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              disabled={safePageIndex === 0}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePageIndex >= totalPages - 1}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
