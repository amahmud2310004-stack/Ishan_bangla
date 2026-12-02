import test from 'node:test';
import assert from 'node:assert/strict';
import {VOCABULARY, THEMES, SPEC_PAGES, TOTAL_CARDS} from '../data/vocabulary';
import {
  buildQuizQuestion,
  computeStats,
  EMPTY_PROGRESS,
  filterCards,
  parseStoredProgress,
  shuffleArray,
  type StudyProgress,
} from './deck';

test('vocabulary dataset contains all 2,307 entries across all 42 PDF pages with zero empty or corrupted entries', () => {
  assert.equal(TOTAL_CARDS, 2307);
  assert.equal(VOCABULARY.length, 2307);
  assert.equal(THEMES.length, 6);
  assert.equal(SPEC_PAGES.length, 42);

  const totalTopics = THEMES.reduce((sum, t) => sum + t.topics.length, 0);
  assert.equal(totalTopics, 39);

  const ids = new Set<number>();
  for (const card of VOCABULARY) {
    assert.ok(!ids.has(card.id), `Duplicate id: ${card.id}`);
    ids.add(card.id);
    assert.ok(card.english.trim().length > 0, `Empty english on card ${card.id}`);
    assert.ok(card.bangla.trim().length > 0, `Empty bangla on card ${card.id}`);
    assert.ok(card.page >= 1 && card.page <= 42, `Out-of-range page on card ${card.id}`);
    assert.equal(card.specPage, card.page + 30);
    assert.ok(card.theme.length > 0, `Missing theme on card ${card.id}`);
    assert.ok(card.topic.length > 0, `Missing topic on card ${card.id}`);
    // Ensure zero unconverted Latin Bijoy characters remain in Bangla
    assert.equal(
      /[A-Za-z]/.test(card.bangla),
      false,
      `Latin char leaked into Bangla on card ${card.id}: ${card.bangla}`
    );
  }

  // Spot check first and last entries from page 1 and page 42
  assert.equal(VOCABULARY[0].english, 'poster');
  assert.equal(VOCABULARY[0].bangla, 'বিজ্ঞাপন / পোস্টার');
  assert.equal(VOCABULARY[VOCABULARY.length - 1].english, 'Rangamati');
  assert.equal(VOCABULARY[VOCABULARY.length - 1].bangla, 'রাঙামাটি');
});

test('filterCards searches by English, Bangla, theme, topic, specPage, and progress status', () => {
  const progress: StudyProgress = {
    statuses: {1: 'mastered', 2: 'learning'},
    bookmarks: {2: true, 2304: true},
  };

  const byEnglish = filterCards(
    VOCABULARY,
    {search: 'River Padma', theme: 'all', topic: 'all', specPage: null, status: 'all'},
    progress
  );
  assert.equal(byEnglish.length, 1);
  assert.equal(byEnglish[0].bangla, 'পদ্মা নদী');

  const byBangla = filterCards(
    VOCABULARY,
    {search: 'রাঙামাটি', theme: 'all', topic: 'all', specPage: null, status: 'all'},
    progress
  );
  assert.equal(byBangla.length, 1);
  assert.equal(byBangla[0].english, 'Rangamati');

  const byPage42 = filterCards(
    VOCABULARY,
    {search: '', theme: 'all', topic: 'all', specPage: 72, status: 'all'},
    progress
  );
  assert.equal(byPage42.length, 17);

  const byMastered = filterCards(
    VOCABULARY,
    {search: '', theme: 'all', topic: 'all', specPage: null, status: 'mastered'},
    progress
  );
  assert.equal(byMastered.length, 1);
  assert.equal(byMastered[0].id, 1);

  const byBookmarked = filterCards(
    VOCABULARY,
    {search: '', theme: 'all', topic: 'all', specPage: null, status: 'bookmarked'},
    progress
  );
  assert.equal(byBookmarked.length, 2);
});

test('computeStats calculates accurate counts and mastery percentage', () => {
  const sample = VOCABULARY.slice(0, 10);
  const progress: StudyProgress = {
    statuses: {1: 'mastered', 2: 'mastered', 3: 'mastered', 4: 'learning'},
    bookmarks: {1: true, 5: true},
  };
  const stats = computeStats(sample, progress);
  assert.deepEqual(stats, {
    total: 10,
    mastered: 3,
    learning: 1,
    unseen: 6,
    bookmarked: 2,
    masteredPercent: 30,
  });
});

test('shuffleArray is deterministic and preserves all elements without duplicates', () => {
  const ids = VOCABULARY.slice(0, 50).map((c) => c.id);
  const a = shuffleArray(ids, 42);
  const b = shuffleArray(ids, 42);
  assert.deepEqual(a, b);
  assert.equal(a.length, ids.length);
  assert.deepEqual([...a].sort((x, y) => x - y), ids);
  assert.notDeepEqual(a, ids);
});

test('buildQuizQuestion returns target plus 3 unique distractors', () => {
  const pool = VOCABULARY.slice(0, 20);
  const q = buildQuizQuestion(pool[0], pool, VOCABULARY, 123);
  assert.equal(q.options.length, 4);
  assert.ok(q.options.some((opt) => opt.id === pool[0].id));
  const uniqueBangla = new Set(q.options.map((o) => o.bangla));
  assert.equal(uniqueBangla.size, 4);
});

test('parseStoredProgress safely handles invalid JSON and preserves valid entries', () => {
  assert.deepEqual(parseStoredProgress(null), EMPTY_PROGRESS);
  assert.deepEqual(parseStoredProgress('{bad json'), EMPTY_PROGRESS);
  const valid = parseStoredProgress(
    JSON.stringify({statuses: {'1': 'mastered', '2': 'learning', '3': 'invalid'}, bookmarks: {'5': true}})
  );
  assert.deepEqual(valid, {
    statuses: {1: 'mastered', 2: 'learning'},
    bookmarks: {5: true},
  });
});
