import {ArrowRight, BookOpen} from 'lucide-react';
import {THEMES, TOTAL_CARDS, VOCABULARY} from '../data/vocabulary';
import {computeStats, type StudyProgress} from '../utils/deck';

interface TopicsOverviewProps {
  progress: StudyProgress;
  onSelectTopic: (theme: string, topic: string, mode: 'study' | 'browse') => void;
  onSelectTheme: (theme: string) => void;
}

export function TopicsOverview({
  progress,
  onSelectTopic,
  onSelectTheme,
}: TopicsOverviewProps) {
  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8 border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
          Themes & Specification Topics
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          All 6 specification sections and 39 topics · {TOTAL_CARDS.toLocaleString()} flashcards in total (Specification pp. 31–72)
        </p>
      </div>

      <div className="space-y-10">
        {THEMES.map((themeGroup) => {
          const themeCards = VOCABULARY.filter((c) => c.theme === themeGroup.theme);
          const themeStats = computeStats(themeCards, progress);

          return (
            <section key={themeGroup.theme} aria-label={themeGroup.theme}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-950">
                    {themeGroup.theme}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {themeGroup.topics.length} topics · {themeGroup.count.toLocaleString()} cards ·{' '}
                    {themeStats.mastered.toLocaleString()} mastered ({themeStats.masteredPercent}%)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTheme(themeGroup.theme)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 whitespace-nowrap"
                >
                  <span>Study entire section</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {themeGroup.topics.map((topicMeta) => {
                  const topicCards = VOCABULARY.filter(
                    (c) => c.theme === topicMeta.theme && c.topic === topicMeta.topic
                  );
                  const stats = computeStats(topicCards, progress);
                  const minP = topicMeta.pages[0];
                  const maxP = topicMeta.pages[topicMeta.pages.length - 1];
                  const pageRange = minP === maxP ? `p. ${minP}` : `pp. ${minP}–${maxP}`;

                  return (
                    <article
                      key={`${topicMeta.theme}::${topicMeta.topic}`}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {topicMeta.count} words · Spec {pageRange}
                        </p>
                        <h3 className="mt-1.5 text-base font-semibold text-slate-950 leading-snug">
                          {topicMeta.topic}
                        </h3>
                      </div>

                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums mb-1.5">
                          <span>
                            {stats.mastered} / {stats.total} mastered
                          </span>
                          <span>{stats.masteredPercent}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full bg-emerald-700"
                            style={{width: `${stats.masteredPercent}%`}}
                          />
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectTopic(topicMeta.theme, topicMeta.topic, 'study')
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
                          >
                            <span>Study topic</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onSelectTopic(topicMeta.theme, topicMeta.topic, 'browse')
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            <span>Browse</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
