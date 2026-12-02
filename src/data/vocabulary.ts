import rawVocabulary from './vocabulary.json';

export interface VocabCard {
  id: number;
  page: number;
  specPage: number;
  theme: string;
  topic: string;
  english: string;
  bangla: string;
}

export interface TopicMeta {
  theme: string;
  topic: string;
  count: number;
  pages: number[];
}

export interface ThemeMeta {
  theme: string;
  count: number;
  topics: TopicMeta[];
}

export const VOCABULARY: readonly VocabCard[] = rawVocabulary as VocabCard[];

export const TOTAL_CARDS = VOCABULARY.length;

export const THEMES: readonly ThemeMeta[] = (() => {
  const themeOrder: string[] = [];
  const themeMap = new Map<string, Map<string, {count: number; pages: Set<number>}>>();

  for (const card of VOCABULARY) {
    if (!themeMap.has(card.theme)) {
      themeOrder.push(card.theme);
      themeMap.set(card.theme, new Map());
    }
    const topicMap = themeMap.get(card.theme)!;
    if (!topicMap.has(card.topic)) {
      topicMap.set(card.topic, {count: 0, pages: new Set()});
    }
    const bucket = topicMap.get(card.topic)!;
    bucket.count += 1;
    bucket.pages.add(card.specPage);
  }

  return themeOrder.map((theme) => {
    const topicMap = themeMap.get(theme)!;
    const topics: TopicMeta[] = [];
    let count = 0;
    for (const [topic, info] of topicMap.entries()) {
      count += info.count;
      topics.push({
        theme,
        topic,
        count: info.count,
        pages: Array.from(info.pages).sort((a, b) => a - b),
      });
    }
    return {theme, count, topics};
  });
})();

export const SPEC_PAGES: readonly {page: number; specPage: number; count: number}[] = (() => {
  const counts = new Map<number, number>();
  for (const card of VOCABULARY) {
    counts.set(card.page, (counts.get(card.page) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([page, count]) => ({page, specPage: page + 30, count}));
})();
