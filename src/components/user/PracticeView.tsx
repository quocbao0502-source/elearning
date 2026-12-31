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
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { OptionKey, Question, SiteContentConfig } from '../../types/quiz';
import {
  computeTaxonomyCounts,
  extractUniqueCategoriesAndTags,
  getQuestionCategories,
  type TagMatchMode,
} from '../../utils/examGenerator';
import {
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from '../../utils/levelExpander';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { getFrostedCardStyle, getQuestionFontClasses } from '../../utils/theme';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';
import { TaxonomyFilterPanel } from './TaxonomyFilterPanel';
import {
  AdminEditButton,
  AdminQuestionQuickModal,
  AdminSiteContentModal,
  type SiteContentFieldSpec,
} from '../admin/AdminQuickEdit';

interface PracticeViewProps {
  mode?: 'practice' | 'study';
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  isAdminAuthenticated?: boolean;
  onSaveQuestion?: (updated: Question) => void;
  onSaveSiteContent?: (content: SiteContentConfig) => boolean | void;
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
  mode = 'practice',
  questions,
  categories: managedCategories,
  tags: managedTags,
  siteContent,
  isAdminAuthenticated = false,
  onSaveQuestion,
  onSaveSiteContent,
  onBackHome,
}: PracticeViewProps) {
  const [editingContentSection, setEditingContentSection] = useState<
    'header' | 'teamScope' | 'taxonomy' | 'bottomNote' | null
  >(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const canEditSite = isAdminAuthenticated && Boolean(onSaveSiteContent);
  const canEditQuestion = isAdminAuthenticated && Boolean(onSaveQuestion);
  const isStudyMode = mode === 'study';
  const activeSearchNote = isStudyMode
    ? siteContent.studySearchNote
    : siteContent.practiceSearchNote;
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
  const [selectedTeamScope, setSelectedTeamScope] = useState<
    'hotline' | 'xl_qlvh' | null
  >(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [categoryMatchMode, setCategoryMatchMode] =
    useState<TagMatchMode>('any');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [manualNavPage, setManualNavPage] = useState<number | null>(null);
  const [isFilterExpanded, setIsFilterExpanded] = useState<boolean>(false);
  const [showSearchAnswers, setShowSearchAnswers] = useState<boolean>(true);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, OptionKey>
  >({});

  const hasSearchQuery = searchQuery.trim().length > 0;

  const isHotlineCategory = (cat: string) =>
    cat.trim().toLowerCase() === 'hotline';

  const nonHotlineQuestions = useMemo(
    () =>
      questions.filter(
        (q) => !getQuestionCategories(q).some((cat) => isHotlineCategory(cat))
      ),
    [questions]
  );

  const teamScopedQuestions = useMemo(() => {
    if (selectedTeamScope === 'hotline') return questions;
    if (selectedTeamScope === 'xl_qlvh') return nonHotlineQuestions;
    return [];
  }, [nonHotlineQuestions, questions, selectedTeamScope]);

  const visibleCategories = useMemo(() => {
    if (selectedTeamScope === 'xl_qlvh') {
      return categories.filter((c) => !isHotlineCategory(c));
    }
    return categories;
  }, [categories, selectedTeamScope]);

  const { categoryCounts: cumulativeCategoryCounts, tagCounts: cumulativeTagCounts } =
    useMemo(
      () =>
        computeTaxonomyCounts(
          selectedTeamScope === null ? [] : teamScopedQuestions,
          visibleCategories,
          tags
        ),
      [selectedTeamScope, tags, teamScopedQuestions, visibleCategories]
    );

  const filteredQuestions = useMemo(() => {
    if (selectedTeamScope === null) return [];
    return teamScopedQuestions.filter((q) => {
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
  }, [
    selectedTeamScope,
    teamScopedQuestions,
    selectedCategories,
    categoryMatchMode,
    selectedTags,
    tagMatchMode,
    searchQuery,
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

  const handleSelectTeamScope = (scope: 'hotline' | 'xl_qlvh') => {
    setSelectedTeamScope(scope);
    if (scope === 'xl_qlvh') {
      setSelectedCategories((prev) => prev.filter((c) => !isHotlineCategory(c)));
    }
    setCurrentIndex(0);
    setManualNavPage(null);
  };

  const progressPercent =
    filteredQuestions.length > 0
      ? Math.round((answeredCount / filteredQuestions.length) * 100)
      : 0;

  const showScenicBg = shouldRenderScenicBackground(siteContent);
  const frostedStyle = getFrostedCardStyle(siteContent.cardOpacity);
  const fontClasses = getQuestionFontClasses(siteContent.questionFontScale);
  const activeFilterCount = selectedCategories.length + selectedTags.length;

  return (
    <div className="relative flex-1 overflow-x-clip">
      {showScenicBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
          style={{ backgroundImage: 'url("/images/bg-practice.jpg?v=2")' }}
        />
      )}

      <div
        className={`relative z-10 mx-auto px-2.5 pt-4 pb-24 transition-all sm:px-6 sm:pt-7 sm:pb-32 ${
          hasSearchQuery ? 'max-w-7xl' : 'max-w-6xl'
        }`}
      >
        {/* Illustrated Top Banner + Search & Progress */}
        <div
          className={`evn-orbit-card ${isStudyMode ? 'evn-orbit-emerald' : 'evn-orbit-blue'} relative rounded-3xl border bg-gradient-to-b from-[#DDF0F9] via-[#EDF5EE] to-[#FDF7E7] shadow-[0_16px_42px_-16px_rgba(30,64,175,0.18)] backdrop-blur-md`}
        >
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
          >
            <div
              className="absolute inset-0 bg-[length:auto_105%] bg-right-bottom bg-no-repeat"
              style={{
                backgroundImage: 'url("/images/bg-practice-banner.jpg?v=2")',
              }}
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/70 to-transparent lg:via-white/50"
            />
          </div>

          <div className="relative z-10 grid items-end gap-4 p-4 sm:p-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {/* Header Title & Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Trang chủ</span>
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                      {isStudyMode
                        ? siteContent.studyPageTitle
                        : siteContent.practicePageTitle}
                    </h1>
                    {(isStudyMode
                      ? siteContent.studyPageSubtitle
                      : siteContent.practicePageSubtitle) && (
                      <p className="text-xs font-medium text-slate-600 sm:text-sm">
                        {isStudyMode
                          ? siteContent.studyPageSubtitle
                          : siteContent.practicePageSubtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedTeamScope !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTeamScope(null);
                        setIsFilterExpanded(false);
                        setSearchQuery('');
                        setSelectedCategories([]);
                        setSelectedTags([]);
                        setCurrentIndex(0);
                        setManualNavPage(null);
                      }}
                      title="Nhấn để quay lại chọn lại đội"
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-2xs transition-colors sm:text-sm ${
                        selectedTeamScope === 'hotline'
                          ? 'border-sky-600 bg-sky-500 text-white hover:bg-sky-600'
                          : 'border-indigo-700 bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {selectedTeamScope === 'hotline' ? (
                        <Zap className="h-4 w-4" />
                      ) : (
                        <Users className="h-4 w-4" />
                      )}
                      <span>
                        {selectedTeamScope === 'hotline'
                          ? siteContent.teamHotlineLabel || 'Đội Hotline'
                          : siteContent.teamXlQlvhLabel || 'Đội XLĐ/ Đội QLVH'}
                      </span>
                      <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold">
                        Đổi đội
                      </span>
                    </button>
                  )}

                  {!isStudyMode && (
                    <button
                      type="button"
                      onClick={handleResetProgress}
                      disabled={answeredCount === 0}
                      aria-label="Làm lại bài ôn tập"
                      title="Làm lại bài ôn tập"
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span className="hidden sm:inline">Làm lại</span>
                    </button>
                  )}

                  {canEditSite && (
                    <AdminEditButton
                      label="Sửa trang"
                      title="Sửa tiêu đề và hướng dẫn trang này"
                      onClick={() => setEditingContentSection('header')}
                    />
                  )}
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="evn-orbit-card evn-orbit-spectrum evn-orbit-sm rounded-2xl border bg-white/90 p-3.5 shadow-sm backdrop-blur-md sm:p-4">
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {/* Search Input */}
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="practice-search-input"
                        type="text"
                        disabled={selectedTeamScope === null}
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder={
                          selectedTeamScope === null
                            ? `Vui lòng chọn ${siteContent.teamHotlineLabel || 'Đội Hotline'} hoặc ${siteContent.teamXlQlvhLabel || 'Đội XLĐ/ Đội QLVH'} bên dưới...`
                            : siteContent.practiceSearchPlaceholder ||
                              'Tìm nhanh câu hỏi, đáp án...'
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2.5 pl-10 pr-9 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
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

                  {/* Collapsible Filter Toggle */}
                  {(categories.length > 0 || tags.length > 0) && (
                    <button
                      type="button"
                      disabled={selectedTeamScope === null}
                      onClick={() => setIsFilterExpanded((v) => !v)}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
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

                {/* Multi-line Search / Helper Note */}
                {activeSearchNote && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-blue-100/90 bg-blue-50/70 px-3 py-2 text-xs leading-relaxed text-slate-600">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <div className="whitespace-pre-line">{activeSearchNote}</div>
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
            <div className="relative z-10 border-t border-slate-200/80 bg-white/95 p-4 backdrop-blur-md sm:p-5">
              {canEditSite && (
                <div className="mb-3 flex items-center justify-end">
                  <AdminEditButton
                    label="Sửa nhãn bộ lọc"
                    onClick={() => setEditingContentSection('taxonomy')}
                  />
                </div>
              )}
              <TaxonomyFilterPanel
                categories={visibleCategories}
                tags={tags}
                totalQuestionCount={teamScopedQuestions.length}
                categoryCounts={cumulativeCategoryCounts}
                tagCounts={cumulativeTagCounts}
                selectedCategories={selectedCategories}
                categoryMatchMode={categoryMatchMode}
                selectedTags={selectedTags}
                tagMatchMode={tagMatchMode}
                siteContent={siteContent}
                onToggleCategory={handleToggleCategory}
                onClearCategories={handleClearCategories}
                onChangeCategoryMatchMode={(mode) => {
                  setCategoryMatchMode(mode);
                  setCurrentIndex(0);
                }}
                onToggleTag={handleToggleTag}
                onClearTags={handleClearTags}
                onChangeTagMatchMode={(mode) => {
                  setTagMatchMode(mode);
                  setCurrentIndex(0);
                }}
              />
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
      {selectedTeamScope === null ? (
        <div
          style={frostedStyle}
          className="evn-orbit-card evn-orbit-blue relative mt-6 rounded-3xl border bg-white/95 p-5 text-center shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-8"
        >
          <span aria-hidden="true" className="evn-orbit-ring" />
          {canEditSite && (
            <div className="mb-3 flex justify-end sm:absolute sm:right-5 sm:top-5 sm:mb-0">
              <AdminEditButton
                label="Sửa nội dung"
                title="Sửa tiêu đề, mô tả và tên các đội hiển thị cho Người học"
                onClick={() => setEditingContentSection('teamScope')}
              />
            </div>
          )}
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            {siteContent.teamScopePromptTitle ||
              'Chọn đội công tác để hiển thị câu hỏi'}
          </h2>
          {siteContent.teamScopePromptSubtitle && (
            <p className="mx-auto mt-1.5 max-w-xl whitespace-pre-line text-xs leading-relaxed text-slate-600 sm:text-sm">
              {siteContent.teamScopePromptSubtitle}
            </p>
          )}

          <div className="mt-5 grid gap-3 sm:mx-auto sm:max-w-2xl sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleSelectTeamScope('hotline')}
              className="group flex items-center justify-between gap-2.5 rounded-2xl border border-sky-400/90 bg-gradient-to-r from-sky-500 via-sky-500 to-blue-600 px-4 py-3.5 text-left text-white shadow-md shadow-sky-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/35"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
                  <Zap className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-extrabold tracking-tight sm:text-[15px]">
                  {siteContent.teamHotlineLabel || 'Đội Hotline'}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/25">
                {questions.length} câu
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTeamScope('xl_qlvh')}
              className="group flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-white to-slate-50 px-4 py-3.5 text-left text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/15"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 transition-transform duration-200 group-hover:scale-105">
                  <Users className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-[15px]">
                  {siteContent.teamXlQlvhLabel || 'Đội XLĐ/ Đội QLVH'}
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                {nonHotlineQuestions.length} câu
              </span>
            </button>
          </div>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="evn-orbit-card evn-orbit-amber evn-orbit-sm mt-8 rounded-2xl border bg-white/90 p-12 text-center backdrop-blur-md">
          <span aria-hidden="true" className="evn-orbit-ring" />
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
          {/* Question Area (hidden while actively searching so only Search Results appear cleanly) */}
          {!hasSearchQuery && (
          <div className={isStudyMode ? 'lg:col-span-12' : 'lg:col-span-8'}>
            {currentQuestion && (
              <div
                style={frostedStyle}
                className={`evn-orbit-card ${isStudyMode ? 'evn-orbit-emerald' : 'evn-orbit-blue'} relative rounded-2xl border p-4 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:rounded-3xl sm:p-7`}
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                {/* Question Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                      Câu {safeIndex + 1} / {filteredQuestions.length}
                    </span>
                  </div>
                  {canEditQuestion && (
                    <AdminEditButton
                      label="Sửa câu hỏi này"
                      onClick={() => setEditingQuestion(currentQuestion)}
                    />
                  )}
                </div>

                {/* Question Text */}
                <h2
                  className={`mt-4 min-w-0 break-words [overflow-wrap:anywhere] font-semibold leading-relaxed text-slate-900 sm:mt-5 ${fontClasses.stem}`}
                >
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
                      className="mx-auto max-h-64 max-w-full w-auto rounded-lg object-contain sm:max-h-72"
                    />
                  </div>
                )}

                {/* Options */}
                <div className="mt-6 space-y-3">
                  {OPTION_KEYS.map((key) => {
                    const userChoice = selectedAnswers[currentQuestion.id];
                    const isAnswered = isStudyMode || userChoice !== undefined;
                    const isSelected = !isStudyMode && userChoice === key;
                    const isCorrectOption = currentQuestion.correctAnswer === key;

                    let cardStyle =
                      'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
                    let badgeStyle =
                      'border-slate-300 bg-slate-50 text-slate-700';

                    if (isAnswered) {
                      if (isCorrectOption) {
                        cardStyle =
                          'border-[#8B5A2B] bg-[#F7EFE6] text-[#4A2C11] ring-1 ring-[#8B5A2B]';
                        badgeStyle =
                          'border-[#7A4B22] bg-[#7A4B22] text-white';
                      } else if (isSelected && !isCorrectOption) {
                        cardStyle =
                          'border-rose-500 bg-rose-50 text-rose-950 ring-1 ring-rose-500';
                        badgeStyle = 'border-rose-600 bg-rose-600 text-white';
                      } else {
                        cardStyle = isStudyMode
                          ? 'border-slate-200 bg-slate-50/60 text-slate-600'
                          : 'border-slate-200 bg-slate-50/60 text-slate-500 opacity-80';
                        badgeStyle =
                          'border-slate-200 bg-slate-100 text-slate-400';
                      }
                    }

                    if (isStudyMode) {
                      return (
                        <div
                          key={key}
                          className={`flex w-full items-start gap-2.5 rounded-xl border-2 p-3 text-left sm:gap-3.5 sm:p-4 ${cardStyle}`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${badgeStyle}`}
                          >
                            {key}
                          </span>
                          <span
                            className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] leading-relaxed font-medium ${fontClasses.option}`}
                          >
                            <HighlightText
                              text={currentQuestion.options[key]}
                              query={searchQuery}
                            />
                          </span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(key)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all disabled:cursor-default sm:gap-3.5 sm:p-4 ${cardStyle}`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${badgeStyle}`}
                        >
                          {key}
                        </span>
                        <span
                          className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] leading-relaxed font-medium ${fontClasses.option}`}
                        >
                          <HighlightText
                            text={currentQuestion.options[key]}
                            query={searchQuery}
                          />
                        </span>
                        {isAnswered && isCorrectOption && (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#7A4B22]" />
                        )}
                        {isAnswered && isSelected && !isCorrectOption && (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Immediate Feedback & Explanation (Practice mode only) */}
                {!isStudyMode &&
                  selectedAnswers[currentQuestion.id] !== undefined && (
                    <div
                      className={`mt-6 rounded-xl border p-4 sm:p-5 ${
                        selectedAnswers[currentQuestion.id] ===
                        currentQuestion.correctAnswer
                          ? 'border-[#C8A889] bg-[#F7EFE6]/90'
                          : 'border-rose-200 bg-rose-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {selectedAnswers[currentQuestion.id] ===
                        currentQuestion.correctAnswer ? (
                          <>
                            <CheckCircle2 className="h-5 w-5 text-[#7A4B22]" />
                            <span className="font-bold text-[#5C3616]">
                              Chính xác! Đáp án đúng là{' '}
                              {currentQuestion.correctAnswer}.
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
                <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 sm:mt-7 sm:pt-5">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => {
                      setCurrentIndex((i) => Math.max(0, i - 1));
                      setManualNavPage(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:px-4 sm:py-2.5 sm:text-sm"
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:px-4 sm:py-2.5 sm:text-sm"
                  >
                    Câu tiếp
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
          )}

          {/* Question Navigator Grid / Expanded Search Results */}
          {(hasSearchQuery || !isStudyMode) && (
            <div className={hasSearchQuery ? 'lg:col-span-12' : 'lg:col-span-4'}>
            <div
              className={`evn-orbit-card evn-orbit-spectrum rounded-3xl border bg-white/94 p-4 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-5 ${
                hasSearchQuery ? '' : 'lg:sticky lg:top-20'
              }`}
            >
              <span aria-hidden="true" className="evn-orbit-ring" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                  {hasSearchQuery
                    ? `Kết quả tìm kiếm (${filteredQuestions.length})`
                    : 'Danh sách câu hỏi'}
                </h3>

                {hasSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setShowSearchAnswers((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      showSearchAnswers
                        ? 'border-[#C8A889] bg-[#F7EFE6] text-[#5C3616] hover:bg-[#EFE2D3]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {showSearchAnswers ? 'Đang hiện đáp án' : 'Hiện đáp án'}
                    </span>
                  </button>
                )}
              </div>

              {/* Study Position / Practice Progress Box */}
              {hasSearchQuery ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8A889]/80 bg-[#F7EFE6]/85 px-3 py-2 text-xs font-semibold text-[#5C3616]">
                  <span>
                    Hiển thị{' '}
                    <strong className="text-[#7A4B22]">
                      {filteredQuestions.length}
                    </strong>{' '}
                    kết quả khớp từ khóa "{searchQuery.trim()}"
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="rounded-lg border border-[#C8A889] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5C3616] hover:bg-[#F7EFE6]"
                  >
                    Đóng tìm kiếm
                  </button>
                </div>
              ) : isStudyMode ? (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#C8A889]/80 bg-[#F7EFE6]/85 px-3 py-2 text-xs font-semibold text-[#5C3616]">
                  <span>
                    Đang xem:{' '}
                    <strong className="text-[#7A4B22]">
                      {filteredQuestions.length > 0 ? safeIndex + 1 : 0}/
                      {filteredQuestions.length}
                    </strong>{' '}
                    câu
                  </span>
                  <span className="rounded-full bg-[#7A4B22]/15 px-2 py-0.5 text-[11px] font-bold text-[#5C3616]">
                    Hiện sẵn đáp án
                  </span>
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
                    <span>
                      Tiến độ:{' '}
                      <strong className="text-slate-900">
                        {answeredCount}/{filteredQuestions.length}
                      </strong>{' '}
                      ({progressPercent}%)
                    </span>
                    <span className="flex items-center gap-2.5">
                      <span className="text-emerald-700">
                        Đúng: <strong>{correctCount}</strong>
                      </span>
                      <span className="text-rose-600">
                        Sai: <strong>{answeredCount - correctCount}</strong>
                      </span>
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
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
              )}

              {/* Legend */}
              {!isStudyMode && (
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
              )}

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
                      <div
                        className={
                          hasSearchQuery
                            ? 'mt-4 space-y-2.5'
                            : 'mt-4 max-h-[600px] space-y-2.5 overflow-y-auto pr-1'
                        }
                      >
                        {visibleResults.map((q, localIdx) => {
                          const idx = navStart + localIdx;
                          const ans = selectedAnswers[q.id];
                          const isCurrent = idx === safeIndex;
                          const isCorrect =
                            !isStudyMode &&
                            ans !== undefined &&
                            ans === q.correctAnswer;
                          const isWrong =
                            !isStudyMode &&
                            ans !== undefined &&
                            ans !== q.correctAnswer;
                          const snippet = findMatchingFieldSnippet(
                            q,
                            searchQuery
                          );
                          const isSnippetSameAsCorrect =
                            snippet?.label === `Đáp án ${q.correctAnswer}`;

                          let badgeClass =
                            'border-slate-200 bg-slate-100 text-slate-700';
                          if (isCorrect) {
                            badgeClass =
                              'border-emerald-600 bg-emerald-600 text-white';
                          } else if (isWrong) {
                            badgeClass = 'border-rose-600 bg-rose-600 text-white';
                          } else if (isCurrent) {
                            badgeClass = isStudyMode
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-blue-600 bg-blue-600 text-white';
                          }

                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setCurrentIndex(idx);
                                setManualNavPage(null);
                              }}
                              className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                                isCurrent
                                  ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500'
                                  : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${badgeClass}`}
                                  >
                                    Câu {idx + 1}
                                  </span>
                                  {isWrong && (
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700">
                                      Đã chọn {ans}
                                    </span>
                                  )}
                                  {isCorrect && (
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                      Đã trả lời đúng
                                    </span>
                                  )}
                                </div>
                                <span className="break-words text-[11px] font-medium text-slate-500">
                                  {getQuestionCategories(q).join(' • ')}
                                </span>
                              </div>
                              <p className="mt-2 text-sm leading-relaxed font-semibold text-slate-900">
                                <HighlightText
                                  text={q.content}
                                  query={searchQuery}
                                />
                              </p>

                              {showSearchAnswers && (
                                <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-[#C8A889] bg-[#F7EFE6]/95 px-2.5 py-2 text-xs text-[#4A2C11]">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A4B22]" />
                                  <div className="leading-relaxed">
                                    <span className="font-bold text-[#5C3616]">
                                      Đáp án đúng ({q.correctAnswer}):{' '}
                                    </span>
                                    <HighlightText
                                      text={q.options[q.correctAnswer]}
                                      query={searchQuery}
                                    />
                                  </div>
                                </div>
                              )}

                              {snippet &&
                                !(showSearchAnswers && isSnippetSameAsCorrect) && (
                                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                    <span className="font-semibold text-slate-700">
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
                          if (isStudyMode) {
                            if (isCurrent) {
                              btnClass =
                                'border-emerald-600 bg-emerald-600 text-white';
                            }
                          } else if (ans !== undefined) {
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
          )}
        </div>
      )}

      {(siteContent.practiceBottomNote || canEditSite) && (
        <div
          style={frostedStyle}
          className="evn-orbit-card evn-orbit-blue evn-orbit-sm mt-6 flex flex-wrap items-start justify-between gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed text-slate-600 shadow-xs backdrop-blur-md sm:text-sm"
        >
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div className="whitespace-pre-line">
              {siteContent.practiceBottomNote ||
                'Chưa có ghi chú cuối trang (chỉ Quản trị viên nhìn thấy dòng gợi ý này).'}
            </div>
          </div>
          {canEditSite && (
            <AdminEditButton
              label={
                siteContent.practiceBottomNote
                  ? 'Sửa ghi chú'
                  : 'Thêm ghi chú'
              }
              onClick={() => setEditingContentSection('bottomNote')}
            />
          )}
        </div>
      )}
      </div>

      {editingContentSection && onSaveSiteContent && (() => {
        const headerFields: SiteContentFieldSpec[] = isStudyMode
          ? [
              { key: 'studyPageTitle', label: 'Tiêu đề trang Học', type: 'text' },
              { key: 'studyPageSubtitle', label: 'Phụ đề trang Học', type: 'text' },
              { key: 'studySearchNote', label: 'Hướng dẫn tìm kiếm (trang Học)', type: 'textarea', rows: 4 },
            ]
          : [
              { key: 'practicePageTitle', label: 'Tiêu đề trang Ôn tập', type: 'text' },
              { key: 'practicePageSubtitle', label: 'Phụ đề trang Ôn tập', type: 'text' },
              { key: 'practiceSearchPlaceholder', label: 'Chữ gợi ý trong ô tìm kiếm', type: 'text' },
              { key: 'practiceSearchNote', label: 'Hướng dẫn tìm kiếm (trang Ôn tập)', type: 'textarea', rows: 4 },
              { key: 'practiceBottomNote', label: 'Ghi chú cuối trang', type: 'textarea', rows: 2 },
            ];
        const cfg =
          editingContentSection === 'header'
            ? {
                title: isStudyMode
                  ? 'Chỉnh sửa tiêu đề & hướng dẫn trang Học'
                  : 'Chỉnh sửa tiêu đề & hướng dẫn trang Ôn tập',
                fields: headerFields,
              }
            : editingContentSection === 'teamScope'
              ? {
                  title: 'Chỉnh sửa nội dung chọn đội (Giao diện Người học)',
                  fields: [
                    {
                      key: 'teamScopePromptTitle',
                      label: 'Tiêu đề khung chọn đội',
                      type: 'text',
                    },
                    {
                      key: 'teamScopePromptSubtitle',
                      label: 'Mô tả hướng dẫn chọn đội',
                      type: 'textarea',
                      rows: 2,
                    },
                    {
                      key: 'teamHotlineLabel',
                      label: 'Tên nút lựa chọn 1 (mặc định: Đội Hotline)',
                      type: 'text',
                    },
                    {
                      key: 'teamHotlineDescription',
                      label: 'Mô tả dưới nút lựa chọn 1',
                      type: 'text',
                    },
                    {
                      key: 'teamXlQlvhLabel',
                      label: 'Tên nút lựa chọn 2 (mặc định: Đội XLĐ/ Đội QLVH)',
                      type: 'text',
                    },
                    {
                      key: 'teamXlQlvhDescription',
                      label: 'Mô tả dưới nút lựa chọn 2',
                      type: 'text',
                    },
                  ] satisfies SiteContentFieldSpec[],
                }
            : editingContentSection === 'taxonomy'
              ? {
                  title: 'Chỉnh sửa nhãn Bộ lọc Đề mục & Thẻ',
                  fields: [
                    { key: 'categoryLabel', label: 'Tên gọi Nhóm kiến thức', type: 'text' },
                    { key: 'categoryAllLabel', label: 'Nhãn "Tất cả nhóm"', type: 'text' },
                    { key: 'tagLabel', label: 'Tên gọi Thẻ phân loại', type: 'text' },
                    { key: 'tagAllLabel', label: 'Nhãn "Tất cả thẻ"', type: 'text' },
                  ] satisfies SiteContentFieldSpec[],
                }
              : {
                  title: 'Chỉnh sửa Ghi chú cuối trang Ôn tập',
                  fields: [
                    {
                      key: 'practiceBottomNote',
                      label: 'Nội dung ghi chú (để trống để ẩn)',
                      type: 'textarea',
                      rows: 3,
                    },
                  ] satisfies SiteContentFieldSpec[],
                };
        return (
          <AdminSiteContentModal
            title={cfg.title}
            siteContent={siteContent}
            fields={cfg.fields}
            onSave={onSaveSiteContent}
            onClose={() => setEditingContentSection(null)}
          />
        );
      })()}

      {editingQuestion && onSaveQuestion && (
        <AdminQuestionQuickModal
          question={editingQuestion}
          categories={categories}
          tags={tags}
          siteContent={siteContent}
          onSaveQuestion={onSaveQuestion}
          onClose={() => setEditingQuestion(null)}
        />
      )}
    </div>
  );
}
