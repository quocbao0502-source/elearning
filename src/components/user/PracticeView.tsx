import { Fragment, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Info,
  RotateCcw,
  Search,
  Shuffle,
  X,
  XCircle,
} from 'lucide-react';
import type { OptionKey, Question, SiteContentConfig } from '../../types/quiz';
import {
  extractUniqueCategoriesAndTags,
  getQuestionCategories,
  shuffleArray,
  type TagMatchMode,
} from '../../utils/examGenerator';
import {
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from '../../utils/levelExpander';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';

interface PracticeViewProps {
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onBackHome: () => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function stripVietnameseDiacritics(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function buildNormalizedSearchQuery(rawQuery: string): {
  trimmed: string;
  normalized: string;
  stripDiacritics: boolean;
} {
  const trimmed = rawQuery.trim().normalize('NFC');
  if (!trimmed) {
    return { trimmed: '', normalized: '', stripDiacritics: false };
  }
  const lower = trimmed.toLowerCase();
  const stripped = stripVietnameseDiacritics(lower);
  // If user typed without diacritics, match Vietnamese text accent-insensitively;
  // if user typed explicit diacritics, require exact accented characters.
  const stripDiacritics = stripped === lower;
  return {
    trimmed,
    normalized: stripDiacritics ? stripped : lower,
    stripDiacritics,
  };
}

function textMatchesNormalizedQuery(
  text: string | undefined,
  normalizedQuery: string,
  stripDiacritics: boolean
): boolean {
  if (!text || !normalizedQuery) return false;
  const nfcLower = text.normalize('NFC').toLowerCase();
  if (nfcLower.includes(normalizedQuery)) return true;
  if (!stripDiacritics) return false;
  return stripVietnameseDiacritics(nfcLower).includes(normalizedQuery);
}

function questionMatchesSearch(question: Question, rawQuery: string): boolean {
  const { normalized, stripDiacritics } = buildNormalizedSearchQuery(rawQuery);
  if (!normalized) return true;

  if (
    textMatchesNormalizedQuery(question.content, normalized, stripDiacritics) ||
    getQuestionCategories(question).some((cat) =>
      textMatchesNormalizedQuery(cat, normalized, stripDiacritics)
    ) ||
    textMatchesNormalizedQuery(question.explanation, normalized, stripDiacritics)
  ) {
    return true;
  }

  if (
    OPTION_KEYS.some((key) =>
      textMatchesNormalizedQuery(question.options[key], normalized, stripDiacritics)
    )
  ) {
    return true;
  }

  return question.tags.some((tag) =>
    textMatchesNormalizedQuery(tag, normalized, stripDiacritics)
  );
}

function findMatchingFieldSnippet(
  question: Question,
  rawQuery: string
): { label: string; text: string } | null {
  const { normalized, stripDiacritics } = buildNormalizedSearchQuery(rawQuery);
  if (!normalized) return null;

  if (textMatchesNormalizedQuery(question.content, normalized, stripDiacritics)) {
    return null;
  }

  for (const key of OPTION_KEYS) {
    if (
      textMatchesNormalizedQuery(question.options[key], normalized, stripDiacritics)
    ) {
      return { label: `Đáp án ${key}`, text: question.options[key] };
    }
  }

  if (
    question.explanation &&
    textMatchesNormalizedQuery(question.explanation, normalized, stripDiacritics)
  ) {
    return { label: 'Giải thích', text: question.explanation };
  }

  return null;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const { normalized, stripDiacritics } = buildNormalizedSearchQuery(query);
  if (!normalized || !text) {
    return <>{text}</>;
  }

  const safeText = text.normalize('NFC');
  let normStr = '';
  const starts: number[] = [];
  const ends: number[] = [];

  for (let i = 0; i < safeText.length; ) {
    const cp = safeText.codePointAt(i) ?? 0;
    const charLen = cp > 0xffff ? 2 : 1;
    const ch = safeText.slice(i, i + charLen);
    const normCh = stripDiacritics
      ? stripVietnameseDiacritics(ch).toLowerCase()
      : ch.toLowerCase();

    if (normCh.length === 0 && ends.length > 0) {
      ends[ends.length - 1] = i + charLen;
    } else {
      for (let k = 0; k < normCh.length; k++) {
        normStr += normCh[k];
        starts.push(i);
        ends.push(i + charLen);
      }
    }
    i += charLen;
  }

  const ranges: Array<[number, number]> = [];
  let cursor = 0;
  while (cursor <= normStr.length - normalized.length) {
    const matchIdx = normStr.indexOf(normalized, cursor);
    if (matchIdx === -1) break;
    const origStart = starts[matchIdx];
    const origEnd = ends[matchIdx + normalized.length - 1];
    ranges.push([origStart, origEnd]);
    cursor = matchIdx + normalized.length;
  }

  if (ranges.length === 0) {
    return <>{safeText}</>;
  }

  const parts: Array<{ text: string; highlight: boolean }> = [];
  let lastIdx = 0;
  for (const [start, end] of ranges) {
    if (start > lastIdx) {
      parts.push({ text: safeText.slice(lastIdx, start), highlight: false });
    }
    parts.push({ text: safeText.slice(start, end), highlight: true });
    lastIdx = end;
  }
  if (lastIdx < safeText.length) {
    parts.push({ text: safeText.slice(lastIdx), highlight: false });
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.highlight ? (
          <mark
            key={idx}
            className="rounded bg-amber-200/85 px-0.5 text-slate-950"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={idx}>{part.text}</Fragment>
        )
      )}
    </>
  );
}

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

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [categoryMatchMode, setCategoryMatchMode] =
    useState<TagMatchMode>('any');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [manualNavPage, setManualNavPage] = useState<number | null>(null);
  const [isFilterExpanded, setIsFilterExpanded] = useState<boolean>(false);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, OptionKey>
  >({});

  const hasSearchQuery = searchQuery.trim().length > 0;

  const cumulativeCategoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of categories) {
      let total = 0;
      for (const q of questions) {
        if (
          matchesSelectedCategoriesCumulative(
            getQuestionCategories(q),
            [cat],
            'any'
          )
        ) {
          total += 1;
        }
      }
      map.set(cat, total);
    }
    return map;
  }, [categories, questions]);

  const cumulativeTagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tag of tags) {
      let total = 0;
      for (const q of questions) {
        if (matchesSelectedTagsCumulative(q, [tag], 'any')) {
          total += 1;
        }
      }
      map.set(tag, total);
    }
    return map;
  }, [tags, questions]);

  const filteredQuestions = useMemo(() => {
    const base = questions.filter((q) => {
      const catMatch = matchesSelectedCategoriesCumulative(
        getQuestionCategories(q),
        selectedCategories,
        categoryMatchMode
      );
      const tagMatch = matchesSelectedTagsCumulative(
        q,
        selectedTags,
        tagMatchMode
      );
      if (!catMatch || !tagMatch) return false;
      return questionMatchesSearch(q, searchQuery);
    });
    if (!isShuffled) return base;
    // Use shuffleSeed as a memo trigger when user toggles shuffle or re-shuffles
    void shuffleSeed;
    return shuffleArray(base);
  }, [
    questions,
    selectedCategories,
    categoryMatchMode,
    selectedTags,
    tagMatchMode,
    searchQuery,
    isShuffled,
    shuffleSeed,
  ]);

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

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentIndex(0);
    setManualNavPage(null);
  };

  const handleToggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setCurrentIndex(0);
    setManualNavPage(null);
  };

  const handleClearCategories = () => {
    setSelectedCategories([]);
    setCurrentIndex(0);
    setManualNavPage(null);
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setCurrentIndex(0);
    setManualNavPage(null);
  };

  const handleClearTags = () => {
    setSelectedTags([]);
    setCurrentIndex(0);
    setManualNavPage(null);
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

  const showScenicBg = shouldRenderScenicBackground(siteContent);
  const activeFilterCount = selectedCategories.length + selectedTags.length;

  return (
    <div className="relative flex-1 overflow-x-clip">
      {showScenicBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-bottom bg-no-repeat"
          style={{ backgroundImage: 'url("/images/bg-practice.jpg")' }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 sm:pb-32">
        {/* Illustrated Top Banner + Search & Progress */}
        <div
          className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/90 shadow-[0_16px_42px_-16px_rgba(30,64,175,0.18)] backdrop-blur-md"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{
              backgroundImage: 'url("/images/bg-practice-banner.jpg")',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/88 via-white/65 to-white/10 lg:via-white/55 lg:to-transparent"
          />

          <div className="relative z-10 grid items-end gap-4 p-4 sm:p-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {/* Header Title & Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Trang chủ</span>
                  </button>
                  <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                      {siteContent.practicePageTitle}
                    </h1>
                    {siteContent.practicePageSubtitle && (
                      <p className="text-xs font-medium text-slate-600 sm:text-sm">
                        {siteContent.practicePageSubtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleShuffle}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-2xs transition-colors sm:text-sm ${
                      isShuffled
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-slate-200/90 bg-white/95 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>
                      {isShuffled ? 'Đang trộn thứ tự' : 'Trộn câu hỏi'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetProgress}
                    disabled={answeredCount === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span className="hidden sm:inline">Làm lại</span>
                  </button>
                </div>
              </div>

              {/* Search, Progress & Filter Bar */}
              <div className="rounded-2xl border border-white/90 bg-white/90 p-3.5 shadow-sm backdrop-blur-md sm:p-4">
                <div className="grid gap-3 sm:grid-cols-12 sm:items-center">
                  {/* Search Input */}
                  <div className="sm:col-span-6">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="practice-search-input"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder="Tìm nhanh câu hỏi, đáp án..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2.5 pl-10 pr-9 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => handleSearchChange('')}
                          aria-label="Xóa từ khóa tìm kiếm"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress & Collapsible Filter Toggle */}
                  <div className="flex items-center gap-3 sm:col-span-6">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-600 sm:text-xs">
                        <span>
                          Tiến độ:{' '}
                          <strong className="text-slate-900">
                            {answeredCount}/{filteredQuestions.length}
                          </strong>{' '}
                          ({progressPercent}%)
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-emerald-700">
                            Đúng: <strong>{correctCount}</strong>
                          </span>
                          <span className="text-rose-600">
                            Sai: <strong>{answeredCount - correctCount}</strong>
                          </span>
                        </span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        {filteredQuestions.length > 0 && correctCount > 0 && (
                          <div
                            className="h-full bg-emerald-500 transition-all duration-300"
                            style={{
                              width: `${Math.round((correctCount / filteredQuestions.length) * 100)}%`,
                            }}
                          />
                        )}
                        {filteredQuestions.length > 0 &&
                          answeredCount - correctCount > 0 && (
                            <div
                              className="h-full bg-rose-500 transition-all duration-300"
                              style={{
                                width: `${Math.round(((answeredCount - correctCount) / filteredQuestions.length) * 100)}%`,
                              }}
                            />
                          )}
                      </div>
                    </div>

                    {(categories.length > 0 || tags.length > 0) && (
                      <button
                        type="button"
                        onClick={() => setIsFilterExpanded((v) => !v)}
                        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                          isFilterExpanded || activeFilterCount > 0
                            ? 'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100/80'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Filter className="h-4 w-4" />
                        <span>
                          Bộ lọc{' '}
                          {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                        </span>
                        {isFilterExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {hasSearchQuery && (
                  <div className="mt-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        filteredQuestions.length > 0
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {filteredQuestions.length > 0
                        ? `Tìm thấy ${filteredQuestions.length} câu phù hợp`
                        : 'Không có câu phù hợp'}
                    </span>
                  </div>
                )}

                {/* Active filter summary pills when collapsed */}
                {!isFilterExpanded && activeFilterCount > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Đang lọc:
                    </span>
                    {selectedCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleToggleCategory(cat)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <span>{cat}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                    {selectedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleTag(tag)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                      >
                        <span>{tag}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategories([]);
                        setSelectedTags([]);
                        setCurrentIndex(0);
                      }}
                      className="ml-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Xóa tất cả
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right scenic space in banner showing "SÁNG KIẾN / THẢO LUẬN" team */}
            <div className="hidden lg:block lg:col-span-4 lg:min-h-[165px]" />
          </div>

          {/* Expandable Multi-Category & Multi-Tag Filter Rows */}
          {isFilterExpanded && (
            <div className="relative z-10 space-y-4 border-t border-slate-200/80 bg-white/95 p-4 backdrop-blur-md sm:p-5">
              {/* Multi-Category Filter Row */}
              {categories.length > 0 && (
                <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                {siteContent.categoryLabel}{' '}
                <span className="font-normal normal-case text-slate-400">
                  (có thể chọn nhiều mục)
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedCategories.length >= 2 && (
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryMatchMode('any');
                        setCurrentIndex(0);
                      }}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        categoryMatchMode === 'any'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp 1 mục
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryMatchMode('all');
                        setCurrentIndex(0);
                      }}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        categoryMatchMode === 'all'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp đủ {selectedCategories.length} mục
                    </button>
                  </div>
                )}

                {selectedCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCategories}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    Bỏ chọn ({selectedCategories.length})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClearCategories}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategories.length === 0
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {siteContent.categoryAllLabel} ({questions.length} câu)
              </button>

              {categories.map((cat) => {
                const isActive = selectedCategories.includes(cat);
                const count = cumulativeCategoryCounts.get(cat) ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleToggleCategory(cat)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                    }`}
                  >
                    {isActive ? `✓ ${cat}` : cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Multi-Tag Filter Row */}
        {tags.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {siteContent.tagLabel}{' '}
                <span className="font-normal normal-case text-slate-400">
                  (có thể chọn nhiều thẻ)
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedTags.length >= 2 && (
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setTagMatchMode('any');
                        setCurrentIndex(0);
                      }}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        tagMatchMode === 'any'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp 1 thẻ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTagMatchMode('all');
                        setCurrentIndex(0);
                      }}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        tagMatchMode === 'all'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp đủ {selectedTags.length} thẻ
                    </button>
                  </div>
                )}

                {selectedTags.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearTags}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    Bỏ chọn ({selectedTags.length})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClearTags}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedTags.length === 0
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {siteContent.tagAllLabel}
              </button>

              {tags.map((tag) => {
                const isActive = selectedTags.includes(tag);
                const count = cumulativeTagCounts.get(tag) ?? 0;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-amber-500 bg-amber-500 text-white shadow-2xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60'
                    }`}
                  >
                    {isActive ? `✓ ${tag}` : tag} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}
            </div>
          )}
          {/* Expandable Multi-Category & Multi-Tag Filter Rows closed */}
        </div>

        {/* Custom media / announcement blocks */}
        <CustomBlocksRenderer
          blocks={siteContent.customBlocks}
          placement="practice_top"
          className="mt-4"
        />

      {/* Main Content */}
      {filteredQuestions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white/90 p-12 text-center backdrop-blur-md">
          <p className="text-base font-semibold text-slate-700">
            {hasSearchQuery
              ? `Không tìm thấy câu hỏi nào chứa từ khóa "${searchQuery.trim()}".`
              : 'Không tìm thấy câu hỏi nào khớp với bộ lọc hiện tại.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {hasSearchQuery &&
              (selectedCategories.length > 0 || selectedTags.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategories([]);
                    setSelectedTags([]);
                    setCurrentIndex(0);
                  }}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Tìm trong tất cả nhóm kiến thức
                </button>
              )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategories([]);
                setSelectedTags([]);
                setCurrentIndex(0);
              }}
              className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              {hasSearchQuery
                ? 'Xóa tìm kiếm & xem toàn bộ'
                : 'Xem toàn bộ ngân hàng câu hỏi'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Question Area */}
          <div className="lg:col-span-8">
            {currentQuestion && (
              <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/94 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-7">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600" />
                {/* Question Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                      Câu {safeIndex + 1} / {filteredQuestions.length}
                    </span>
                    {getQuestionCategories(currentQuestion).map((cat) => (
                      <span
                        key={cat}
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
                      >
                        {cat}
                      </span>
                    ))}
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
                  <HighlightText
                    text={currentQuestion.content}
                    query={searchQuery}
                  />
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
                          <HighlightText
                            text={currentQuestion.options[key]}
                            query={searchQuery}
                          />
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
                          <HighlightText
                            text={currentQuestion.explanation}
                            query={searchQuery}
                          />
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
                    onClick={() => {
                      setCurrentIndex((i) => Math.max(0, i - 1));
                      setManualNavPage(null);
                    }}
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
                    onClick={() => {
                      setCurrentIndex((i) =>
                        Math.min(filteredQuestions.length - 1, i + 1)
                      );
                      setManualNavPage(null);
                    }}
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
            <div className="sticky top-22 rounded-3xl border border-white/90 bg-white/92 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                {hasSearchQuery
                  ? `Kết quả tìm kiếm (${filteredQuestions.length})`
                  : 'Danh sách câu hỏi'}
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

              {hasSearchQuery ? (
                (() => {
                  const SEARCH_PAGE_SIZE = 50;
                  const totalNavPages = Math.max(
                    1,
                    Math.ceil(filteredQuestions.length / SEARCH_PAGE_SIZE)
                  );
                  const activeNavPage = Math.min(
                    manualNavPage ?? Math.floor(safeIndex / SEARCH_PAGE_SIZE),
                    totalNavPages - 1
                  );
                  const navStart = activeNavPage * SEARCH_PAGE_SIZE;
                  const visibleResults = filteredQuestions.slice(
                    navStart,
                    navStart + SEARCH_PAGE_SIZE
                  );

                  return (
                    <>
                      <div className="mt-4 max-h-[460px] space-y-2 overflow-y-auto pr-1">
                        {visibleResults.map((q, localIdx) => {
                          const idx = navStart + localIdx;
                          const ans = selectedAnswers[q.id];
                          const isCurrent = idx === safeIndex;
                          const isCorrect =
                            ans !== undefined && ans === q.correctAnswer;
                          const isWrong =
                            ans !== undefined && ans !== q.correctAnswer;
                          const snippet = findMatchingFieldSnippet(
                            q,
                            searchQuery
                          );

                          let badgeClass =
                            'border-slate-200 bg-slate-100 text-slate-700';
                          if (isCorrect) {
                            badgeClass =
                              'border-emerald-600 bg-emerald-600 text-white';
                          } else if (isWrong) {
                            badgeClass = 'border-rose-600 bg-rose-600 text-white';
                          } else if (isCurrent) {
                            badgeClass = 'border-blue-600 bg-blue-600 text-white';
                          }

                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setCurrentIndex(idx);
                                setManualNavPage(null);
                              }}
                              className={`w-full rounded-xl border p-3 text-left transition-all ${
                                isCurrent
                                  ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500'
                                  : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${badgeClass}`}
                                >
                                  Câu {idx + 1}
                                </span>
                                <span className="truncate text-[11px] font-medium text-slate-500">
                                  {getQuestionCategories(q).join(' • ')}
                                </span>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed font-medium text-slate-800">
                                <HighlightText
                                  text={q.content}
                                  query={searchQuery}
                                />
                              </p>
                              {snippet && (
                                <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                                  <span className="font-semibold text-slate-600">
                                    {snippet.label}:{' '}
                                  </span>
                                  <HighlightText
                                    text={snippet.text}
                                    query={searchQuery}
                                  />
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {totalNavPages > 1 && (
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                          <span>
                            {navStart + 1}–
                            {Math.min(
                              navStart + SEARCH_PAGE_SIZE,
                              filteredQuestions.length
                            )}
                            /{filteredQuestions.length}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={activeNavPage === 0}
                              onClick={() =>
                                setManualNavPage(Math.max(0, activeNavPage - 1))
                              }
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              Trước
                            </button>
                            <button
                              type="button"
                              disabled={activeNavPage >= totalNavPages - 1}
                              onClick={() =>
                                setManualNavPage(
                                  Math.min(totalNavPages - 1, activeNavPage + 1)
                                )
                              }
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              Sau
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()
              ) : (
                (() => {
                  const GRID_PAGE_SIZE = 100;
                  const totalGridPages = Math.max(
                    1,
                    Math.ceil(filteredQuestions.length / GRID_PAGE_SIZE)
                  );
                  const activeGridPage = Math.min(
                    manualNavPage ?? Math.floor(safeIndex / GRID_PAGE_SIZE),
                    totalGridPages - 1
                  );
                  const gridStart = activeGridPage * GRID_PAGE_SIZE;
                  const visibleGridQuestions = filteredQuestions.slice(
                    gridStart,
                    gridStart + GRID_PAGE_SIZE
                  );

                  return (
                    <>
                      <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
                        {visibleGridQuestions.map((q, localIdx) => {
                          const idx = gridStart + localIdx;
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
                              onClick={() => {
                                setCurrentIndex(idx);
                                setManualNavPage(null);
                              }}
                              className={`flex h-10 items-center justify-center rounded-lg border text-sm font-bold transition-all ${btnClass} ${
                                isCurrent
                                  ? 'ring-2 ring-blue-600 ring-offset-2'
                                  : ''
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      {totalGridPages > 1 && (
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                          <span>
                            Câu {gridStart + 1}–
                            {Math.min(
                              gridStart + GRID_PAGE_SIZE,
                              filteredQuestions.length
                            )}
                            /{filteredQuestions.length}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={activeGridPage === 0}
                              onClick={() =>
                                setManualNavPage(Math.max(0, activeGridPage - 1))
                              }
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              Trước
                            </button>
                            <button
                              type="button"
                              disabled={activeGridPage >= totalGridPages - 1}
                              onClick={() =>
                                setManualNavPage(
                                  Math.min(
                                    totalGridPages - 1,
                                    activeGridPage + 1
                                  )
                                )
                              }
                              className="rounded-md border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              Sau
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
