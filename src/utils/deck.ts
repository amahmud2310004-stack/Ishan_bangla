import type {VocabCard} from '../data/vocabulary';

export type CardStatus = 'unseen' | 'learning' | 'mastered';
export type StatusFilter = 'all' | 'unseen' | 'learning' | 'mastered' | 'bookmarked';
export type CardDirection = 'en-bn' | 'bn-en';

export interface StudyProgress {
  statuses: Record<number, CardStatus>;
  bookmarks: Record<number, boolean>;
}

export interface DeckFilterOptions {
  search: string;
  theme: string;
  topic: string;
  specPage: number | null;
  status: StatusFilter;
}

export interface DeckStats {
  total: number;
  mastered: number;
  learning: number;
  unseen: number;
  bookmarked: number;
  masteredPercent: number;
}

export interface QuizQuestion {
  card: VocabCard;
  options: VocabCard[];
}

export const EMPTY_PROGRESS: StudyProgress = {
  statuses: {},
  bookmarks: {},
};

export const STORAGE_KEY = 'gcse_bangla_flashcards_progress_v1';

export function getCardStatus(progress: StudyProgress, cardId: number): CardStatus {
  return progress.statuses[cardId] ?? 'unseen';
}

export function isBookmarked(progress: StudyProgress, cardId: number): boolean {
  return Boolean(progress.bookmarks[cardId]);
}

export function filterCards(
  cards: readonly VocabCard[],
  filters: DeckFilterOptions,
  progress: StudyProgress
): VocabCard[] {
  const q = filters.search.trim().toLowerCase();

  return cards.filter((card) => {
    if (filters.theme !== 'all' && card.theme !== filters.theme) {
      return false;
    }
    if (filters.topic !== 'all' && card.topic !== filters.topic) {
      return false;
    }
    if (filters.specPage !== null && card.specPage !== filters.specPage) {
      return false;
    }
    if (filters.status !== 'all') {
      if (filters.status === 'bookmarked') {
        if (!isBookmarked(progress, card.id)) return false;
      } else if (getCardStatus(progress, card.id) !== filters.status) {
        return false;
      }
    }
    if (q) {
      const matchesEnglish = card.english.toLowerCase().includes(q);
      const matchesBangla = card.bangla.toLowerCase().includes(q);
      const matchesTopic = card.topic.toLowerCase().includes(q);
      if (!matchesEnglish && !matchesBangla && !matchesTopic) {
        return false;
      }
    }
    return true;
  });
}

export function computeStats(
  cards: readonly VocabCard[],
  progress: StudyProgress
): DeckStats {
  const total = cards.length;
  let mastered = 0;
  let learning = 0;
  let bookmarked = 0;

  for (const card of cards) {
    const status = getCardStatus(progress, card.id);
    if (status === 'mastered') mastered += 1;
    else if (status === 'learning') learning += 1;
    if (isBookmarked(progress, card.id)) bookmarked += 1;
  }

  const unseen = total - mastered - learning;
  const masteredPercent = total === 0 ? 0 : Math.round((mastered / total) * 100);

  return {total, mastered, learning, unseen, bookmarked, masteredPercent};
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleArray<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildQuizQuestion(
  target: VocabCard,
  pool: readonly VocabCard[],
  fallbackPool: readonly VocabCard[],
  seed: number
): QuizQuestion {
  const rand = mulberry32(seed);
  const usedBangla = new Set<string>([target.bangla]);
  const usedEnglish = new Set<string>([target.english.toLowerCase()]);
  const distractors: VocabCard[] = [];

  const collectFrom = (source: readonly VocabCard[]) => {
    if (distractors.length >= 3 || source.length === 0) return;
    const candidates = source.filter(
      (c) =>
        c.id !== target.id &&
        !usedBangla.has(c.bangla) &&
        !usedEnglish.has(c.english.toLowerCase())
    );
    const shuffled = shuffleArray(candidates, Math.floor(rand() * 1_000_000) + 1);
    for (const c of shuffled) {
      if (distractors.length >= 3) break;
      if (!usedBangla.has(c.bangla) && !usedEnglish.has(c.english.toLowerCase())) {
        usedBangla.add(c.bangla);
        usedEnglish.add(c.english.toLowerCase());
        distractors.push(c);
      }
    }
  };

  collectFrom(pool);
  collectFrom(fallbackPool);

  const options = shuffleArray([target, ...distractors], seed + 97);
  return {card: target, options};
}

export function parseStoredProgress(raw: string | null): StudyProgress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    const statuses: Record<number, CardStatus> = {};
    const bookmarks: Record<number, boolean> = {};

    if (parsed.statuses && typeof parsed.statuses === 'object') {
      for (const [k, v] of Object.entries(parsed.statuses)) {
        const id = Number(k);
        if (Number.isInteger(id) && (v === 'learning' || v === 'mastered' || v === 'unseen')) {
          if (v !== 'unseen') statuses[id] = v;
        }
      }
    }

    if (parsed.bookmarks && typeof parsed.bookmarks === 'object') {
      for (const [k, v] of Object.entries(parsed.bookmarks)) {
        const id = Number(k);
        if (Number.isInteger(id) && v === true) {
          bookmarks[id] = true;
        }
      }
    }

    return {statuses, bookmarks};
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function formatShortTheme(theme: string): string {
  return theme.replace(/^Theme\s+(\d+):\s*/, 'Theme $1 · ');
}
