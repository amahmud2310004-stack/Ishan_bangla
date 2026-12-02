import {ArrowRight, Check, RotateCcw, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {VOCABULARY, type VocabCard} from '../data/vocabulary';
import {
  buildQuizQuestion,
  shuffleArray,
  type CardDirection,
  type CardStatus,
} from '../utils/deck';

interface QuickQuizProps {
  deck: VocabCard[];
  direction: CardDirection;
  activeScopeLabel: string;
  onSetStatus: (cardId: number, status: CardStatus, autoAdvance?: boolean) => void;
  onReturnToStudy: () => void;
}

const SESSION_LENGTHS = [10, 25, 50] as const;

export function QuickQuiz({
  deck,
  direction,
  activeScopeLabel,
  onSetStatus,
  onReturnToStudy,
}: QuickQuizProps) {
  const [sessionLength, setSessionLength] = useState<number>(10);
  const [seed, setSeed] = useState<number>(101);
  const [qIndex, setQIndex] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [missedCards, setMissedCards] = useState<VocabCard[]>([]);

  const sourcePool = deck.length >= 4 ? deck : VOCABULARY;

  const questions = useMemo(() => {
    const picked = shuffleArray(sourcePool, seed).slice(
      0,
      Math.min(sessionLength, sourcePool.length)
    );
    return picked.map((card, i) =>
      buildQuizQuestion(card, sourcePool, VOCABULARY, seed + (i + 1) * 31)
    );
  }, [sourcePool, sessionLength, seed]);

  const isComplete = qIndex >= questions.length;
  const currentQuestion = !isComplete ? questions[qIndex] : null;

  const handleSelectOption = (option: VocabCard) => {
    if (!currentQuestion || selectedId !== null) return;
    setSelectedId(option.id);
    const isCorrect = option.id === currentQuestion.card.id;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      onSetStatus(currentQuestion.card.id, 'mastered', false);
    } else {
      setMissedCards((prev) => [...prev, currentQuestion.card]);
      onSetStatus(currentQuestion.card.id, 'learning', false);
    }
  };

  const handleNext = () => {
    setSelectedId(null);
    setQIndex((i) => i + 1);
  };

  const handleRestart = (newLength?: number) => {
    if (newLength !== undefined) setSessionLength(newLength);
    setSeed((s) => s + 17);
    setQIndex(0);
    setSelectedId(null);
    setCorrectCount(0);
    setMissedCards([]);
  };

  const accuracy =
    questions.length === 0 ? 0 : Math.round((correctCount / questions.length) * 100);

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
            Quick Recall Quiz
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {activeScopeLabel} · {direction === 'en-bn' ? 'English → Bangla' : 'Bangla → English'} ·{' '}
            {sourcePool.length.toLocaleString()} words in pool
          </p>
        </div>

        <div
          role="group"
          aria-label="Quiz question count"
          className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {SESSION_LENGTHS.map((len) => (
            <button
              key={len}
              type="button"
              onClick={() => handleRestart(len)}
              aria-pressed={sessionLength === len}
              className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap ${
                sessionLength === len
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {len} cards
            </button>
          ))}
        </div>
      </div>

      {isComplete ? (
        <section
          aria-label="Quiz results"
          className="rounded-2xl border border-slate-200 bg-white p-8"
        >
          <p className="text-xs font-semibold text-emerald-800">Session complete</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-950 tabular-nums">
            {correctCount} of {questions.length} correct ({accuracy}%)
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Correct answers have been marked Mastered; missed words have been added to your Still learning queue.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleRestart()}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>New Quiz Set</span>
            </button>
            <button
              type="button"
              onClick={onReturnToStudy}
              className="inline-flex h-11 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              Back to Study Deck
            </button>
          </div>

          {missedCards.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Words to review ({missedCards.length})
              </h3>
              <ul className="divide-y divide-slate-100">
                {missedCards.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"
                  >
                    <span className="font-medium text-slate-900">{c.english}</span>
                    <span className="font-bangla text-base text-emerald-900">{c.bangla}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : currentQuestion ? (
        <section
          aria-label="Quiz question"
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums mb-5">
            <span>
              Question {qIndex + 1} of {questions.length} · {currentQuestion.card.topic}
            </span>
            <span data-testid="quiz-score" className="font-semibold text-emerald-800">
              Score: {correctCount} / {qIndex + (selectedId !== null ? 1 : 0)}
            </span>
          </div>

          <div className="mb-7 rounded-xl bg-slate-50 px-6 py-8 text-center">
            <p className="text-xs font-medium text-slate-500 mb-2">
              {direction === 'en-bn' ? 'Select the Bangla translation' : 'Select the English translation'}
            </p>
            <p
              data-testid="quiz-prompt"
              className={
                direction === 'en-bn'
                  ? 'font-display text-3xl sm:text-4xl font-semibold text-slate-950'
                  : 'font-bangla text-3xl sm:text-5xl font-semibold text-slate-950'
              }
            >
              {direction === 'en-bn'
                ? currentQuestion.card.english
                : currentQuestion.card.bangla}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isCorrectOption = opt.id === currentQuestion.card.id;
              const answered = selectedId !== null;

              let buttonClasses =
                'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50';
              if (answered && isCorrectOption) {
                buttonClasses = 'border-emerald-700 bg-emerald-50 text-emerald-950';
              } else if (answered && isSelected && !isCorrectOption) {
                buttonClasses = 'border-rose-500 bg-rose-50 text-rose-950';
              } else if (answered) {
                buttonClasses = 'border-slate-200 bg-white text-slate-400';
              }

              const label = direction === 'en-bn' ? opt.bangla : opt.english;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex min-h-[68px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${buttonClasses}`}
                >
                  <span
                    className={
                      direction === 'en-bn'
                        ? 'font-bangla text-xl font-medium leading-snug'
                        : 'text-base font-medium'
                    }
                  >
                    {label}
                  </span>
                  {answered && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 shrink-0">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  )}
                  {answered && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>Incorrect</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedId !== null && (
            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
              <p className="text-sm font-medium text-slate-700">
                {selectedId === currentQuestion.card.id
                  ? 'Correct — marked as Mastered.'
                  : `Answer: ${direction === 'en-bn' ? currentQuestion.card.bangla : currentQuestion.card.english} — added to Still learning.`}
              </p>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <span>{qIndex + 1 === questions.length ? 'View Results' : 'Next Question'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
