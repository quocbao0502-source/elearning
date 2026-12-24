import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Info,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { OptionKey, Question, SiteContentConfig } from '../../types/quiz';
import {
  extractUniqueCategoriesAndTags,
  shuffleArray,
} from '../../utils/examGenerator';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';

interface PracticeViewProps {
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onBackHome: () => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function PracticeView({
  questions,
  categories: managedCategories,
  tags: managedTags,
  siteContent,
  onBackHome,
}: PracticeViewProps) {
  const { categories: questionCategories, tags: questionTags } = useMemo(
    () => extractUniqueCategoriesAndTags(questions),
    [questions]
  );

  const categories = useMemo(
    () => Array.from(new Set([...managedCategories, ...questionCategories])),
    [managedCategories, questionCategories]
  );

  const tags = useMemo(
    () => Array.from(new Set([...managedTags, ...questionTags])),
    [managedTags, questionTags]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, OptionKey>
  >({});

  const filteredQuestions = useMemo(() => {
    const base = questions.filter((q) => {
      const catMatch =
        selectedCategory === 'ALL' || q.category === selectedCategory;
      const tagMatch =
        selectedTag === 'ALL' || q.tags.includes(selectedTag);
      return catMatch && tagMatch;
    });
    if (!isShuffled) return base;
    // Use shuffleSeed as a memo trigger when user toggles shuffle or re-shuffles
    void shuffleSeed;
    return shuffleArray(base);
  }, [questions, selectedCategory, selectedTag, isShuffled, shuffleSeed]);

  const safeIndex = Math.min(
    currentIndex,
    Math.max(0, filteredQuestions.length - 1)
  );
  const currentQuestion = filteredQuestions[safeIndex];

  const answeredCount = useMemo(() => {
    return filteredQuestions.filter((q) => selectedAnswers[q.id] !== undefined)
      .length;
  }, [filteredQuestions, selectedAnswers]);

  const correctCount = useMemo(() => {
    return filteredQuestions.filter(
      (q) => selectedAnswers[q.id] === q.correctAnswer
    ).length;
  }, [filteredQuestions, selectedAnswers]);

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setCurrentIndex(0);
  };

  const handleTagChange = (value: string) => {
    setSelectedTag(value);
    setCurrentIndex(0);
  };

  const handleSelectOption = (optionKey: OptionKey) => {
    if (!currentQuestion) return;
    // Once answered in practice mode, lock the selection so user sees instant feedback
    if (selectedAnswers[currentQuestion.id]) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionKey,
    }));
  };

  const handleResetProgress = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
  };

  const handleToggleShuffle = () => {
    setIsShuffled((prev) => !prev);
    setShuffleSeed((s) => s + 1);
    setCurrentIndex(0);
  };

  const progressPercent =
    filteredQuestions.length > 0
      ? Math.round((answeredCount / filteredQuestions.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Trang chủ</span>
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {siteContent.practicePageTitle}
            </h1>
            {siteContent.practicePageSubtitle && (
              <p className="text-xs text-slate-500 sm:text-sm">
                {siteContent.practicePageSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleShuffle}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              isShuffled
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Shuffle className="h-4 w-4" />
            <span>{isShuffled ? 'Đang trộn thứ tự' : 'Trộn câu hỏi'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetProgress}
            disabled={answeredCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Làm lại</span>
          </button>
        </div>
      </div>

      {/* Custom media / announcement blocks */}
      <CustomBlocksRenderer
        blocks={siteContent.customBlocks}
        placement="practice_top"
        className="mt-5"
      />

      {/* Filter & Progress Panel */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              {siteContent.categoryLabel}
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">
                {siteContent.categoryAllLabel} ({questions.length} câu)
              </option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {siteContent.tagLabel}
            </label>
            <select
              value={selectedTag}
              onChange={(e) => handleTagChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">{siteContent.tagAllLabel}</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
              <span>
                Tiến độ:{' '}
                <strong className="text-slate-900">
                  {answeredCount}/{filteredQuestions.length}
                </strong>{' '}
                câu ({progressPercent}%)
              </span>
              <span className="flex items-center gap-3">
                <span className="text-emerald-700">
                  Đúng: <strong>{correctCount}</strong>
                </span>
                <span className="text-rose-600">
                  Sai: <strong>{answeredCount - correctCount}</strong>
                </span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {filteredQuestions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            Không tìm thấy câu hỏi nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedTag('ALL');
              setCurrentIndex(0);
            }}
            className="mt-4 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Xem toàn bộ ngân hàng câu hỏi
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Question Area */}
          <div className="lg:col-span-8">
            {currentQuestion && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
                {/* Question Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                      Câu {safeIndex + 1} / {filteredQuestions.length}
                    </span>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {currentQuestion.category}
                    </span>
                    {currentQuestion.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Question Text */}
                <h2 className="mt-5 text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
                  {currentQuestion.content}
                </h2>

                {currentQuestion.imageUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={currentQuestion.imageUrl}
                      alt="Hình minh họa câu hỏi"
                      className="mx-auto max-h-72 w-auto rounded-lg object-contain"
                    />
                  </div>
                )}

                {/* Options */}
                <div className="mt-6 space-y-3">
                  {OPTION_KEYS.map((key) => {
                    const userChoice = selectedAnswers[currentQuestion.id];
                    const isAnswered = userChoice !== undefined;
                    const isSelected = userChoice === key;
                    const isCorrectOption = currentQuestion.correctAnswer === key;

                    let cardStyle =
                      'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
                    let badgeStyle =
                      'border-slate-300 bg-slate-50 text-slate-700';

                    if (isAnswered) {
                      if (isCorrectOption) {
                        cardStyle =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500';
                        badgeStyle =
                          'border-emerald-600 bg-emerald-600 text-white';
                      } else if (isSelected && !isCorrectOption) {
                        cardStyle =
                          'border-rose-500 bg-rose-50 text-rose-950 ring-1 ring-rose-500';
                        badgeStyle = 'border-rose-600 bg-rose-600 text-white';
                      } else {
                        cardStyle =
                          'border-slate-200 bg-slate-50/60 text-slate-500 opacity-80';
                        badgeStyle =
                          'border-slate-200 bg-slate-100 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(key)}
                        className={`flex w-full items-start gap-3.5 rounded-xl border-2 p-4 text-left transition-all disabled:cursor-default ${cardStyle}`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${badgeStyle}`}
                        >
                          {key}
                        </span>
                        <span className="flex-1 text-base leading-relaxed font-medium">
                          {currentQuestion.options[key]}
                        </span>
                        {isAnswered && isCorrectOption && (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        )}
                        {isAnswered && isSelected && !isCorrectOption && (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Immediate Feedback & Explanation */}
                {selectedAnswers[currentQuestion.id] !== undefined && (
                  <div
                    className={`mt-6 rounded-xl border p-4 sm:p-5 ${
                      selectedAnswers[currentQuestion.id] ===
                      currentQuestion.correctAnswer
                        ? 'border-emerald-200 bg-emerald-50/80'
                        : 'border-rose-200 bg-rose-50/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedAnswers[currentQuestion.id] ===
                      currentQuestion.correctAnswer ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          <span className="font-bold text-emerald-800">
                            Chính xác! Đáp án đúng là {currentQuestion.correctAnswer}.
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5 text-rose-600" />
                          <span className="font-bold text-rose-800">
                            Chưa chính xác. Đáp án đúng là{' '}
                            {currentQuestion.correctAnswer}.
                          </span>
                        </>
                      )}
                    </div>
                    {currentQuestion.explanation && (
                      <div className="mt-2.5 flex items-start gap-2 border-t border-slate-200/70 pt-2.5 text-sm leading-relaxed text-slate-700">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <div>
                          <span className="font-semibold text-slate-900">
                            Giải thích:{' '}
                          </span>
                          {currentQuestion.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Câu trước
                  </button>

                  <span className="text-xs font-medium text-slate-500 sm:text-sm">
                    {safeIndex + 1} / {filteredQuestions.length}
                  </span>

                  <button
                    type="button"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) =>
                        Math.min(filteredQuestions.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Câu tiếp
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Question Navigator Grid */}
          <div className="lg:col-span-4">
            <div className="sticky top-22 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                Danh sách câu hỏi
              </h3>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-500" />
                  <span>Đúng</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-rose-500" />
                  <span>Sai</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-slate-300 bg-slate-100" />
                  <span>Chưa làm</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
                {filteredQuestions.map((q, idx) => {
                  const ans = selectedAnswers[q.id];
                  const isCurrent = idx === safeIndex;

                  let btnClass =
                    'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                  if (ans !== undefined) {
                    btnClass =
                      ans === q.correctAnswer
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-rose-600 bg-rose-600 text-white';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`flex h-10 items-center justify-center rounded-lg border text-sm font-bold transition-all ${btnClass} ${
                        isCurrent ? 'ring-2 ring-blue-600 ring-offset-2' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
