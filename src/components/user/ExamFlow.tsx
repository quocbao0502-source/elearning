import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Filter,
  Flag,
  HelpCircle,
  Info,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  ExamConfig,
  ExamSessionResult,
  OptionKey,
  Question,
  ShuffledExamQuestion,
  SiteContentConfig,
} from '../../types/quiz';
import {
  buildShuffledExam,
  computeTaxonomyCounts,
  extractUniqueCategoriesAndTags,
  formatDurationMMSS,
  getMatchingQuestionsForConfig,
  getQuestionCategories,
  getRequiredCorrectCount,
  mergeExamConfigWithTrack,
  resolveSectionQuestionCount,
  type TagMatchMode,
} from '../../utils/examGenerator';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { getFrostedCardStyle, getQuestionFontClasses } from '../../utils/theme';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';
import { TaxonomyFilterPanel } from './TaxonomyFilterPanel';
import {
  AdminEditButton,
  AdminExamQuickModal,
  AdminQuestionQuickModal,
  AdminSiteContentModal,
  type SiteContentFieldSpec,
} from '../admin/AdminQuickEdit';

interface ExamFlowProps {
  questions: Question[];
  examConfigs: ExamConfig[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  isAdminAuthenticated?: boolean;
  onSaveConfig?: (updated: ExamConfig) => void;
  onSaveQuestion?: (updated: Question) => void;
  onSaveSiteContent?: (content: SiteContentConfig) => boolean | void;
  onBackHome: () => void;
  onExamRunningChange: (running: boolean) => void;
}

type ExamStage = 'select' | 'track' | 'preview' | 'active' | 'result';
type ReviewFilter = 'all' | 'wrong' | 'flagged';

function stripLeadingOptionLabel(text: string): string {
  const cleaned = text.replace(/^[A-Da-d][).:]\s*/, '').trim();
  return cleaned || text;
}

function summarizeCategoriesLabel(cats: string[]): string {
  if (cats.length <= 2) return cats.join(' • ');
  return `${cats[0]} (+${cats.length - 1} nhóm)`;
}

function getExamTheme(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('an toàn')) {
    return {
      Icon: Zap,
      accentBar: 'from-emerald-500 via-teal-500 to-green-600',
      bannerGradient: 'from-emerald-700 via-teal-700 to-emerald-900',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/25',
      ctaBg: 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:brightness-105 shadow-emerald-600/20',
      hoverBorder: 'hover:border-emerald-400 hover:shadow-[0_24px_48px_-14px_rgba(5,150,105,0.24)]',
      cornerGlow: 'bg-emerald-100/75',
      badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      orbitClass: 'evn-orbit-emerald',
      label: 'Chuyên đề an toàn',
      activeBgImage: '/images/bg-exam-safety.jpg',
    };
  }
  if (lower.includes('nâng bậc')) {
    return {
      Icon: TrendingUp,
      accentBar: 'from-amber-500 via-orange-500 to-rose-500',
      bannerGradient: 'from-amber-600 via-orange-600 to-amber-800',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/25',
      ctaBg: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-105 shadow-amber-500/25',
      hoverBorder: 'hover:border-amber-400 hover:shadow-[0_24px_48px_-14px_rgba(217,119,6,0.25)]',
      cornerGlow: 'bg-amber-100/75',
      badge: 'border-amber-200 bg-amber-50 text-amber-800',
      orbitClass: 'evn-orbit-amber',
      label: 'Sát hạch nâng bậc',
      activeBgImage: '/images/bg-exam-field.jpg',
    };
  }
  return {
    Icon: ShieldCheck,
    accentBar: 'from-blue-600 via-sky-500 to-indigo-600',
    bannerGradient: 'from-blue-800 via-indigo-800 to-slate-900',
    iconBg: 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-600/25',
    ctaBg: 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:brightness-105 shadow-blue-600/25',
    hoverBorder: 'hover:border-blue-400 hover:shadow-[0_24px_48px_-14px_rgba(37,99,235,0.24)]',
    cornerGlow: 'bg-blue-100/75',
    badge: 'border-blue-200 bg-blue-50 text-blue-700',
    orbitClass: 'evn-orbit-blue',
    label: 'Sát hạch định kỳ',
    activeBgImage: '/images/bg-exam-classroom.jpg',
  };
}

export function ExamFlow({
  questions,
  examConfigs,
  categories: managedCategories,
  tags: managedTags,
  siteContent,
  isAdminAuthenticated = false,
  onSaveConfig,
  onSaveQuestion,
  onSaveSiteContent,
  onBackHome,
  onExamRunningChange,
}: ExamFlowProps) {
  const [editingExamModal, setEditingExamModal] = useState<{
    config: ExamConfig;
    trackId?: string;
  } | null>(null);
  const [editingQuestionModal, setEditingQuestionModal] =
    useState<Question | null>(null);
  const [editingSiteSection, setEditingSiteSection] = useState<
    'select' | 'preview' | 'active' | 'result' | null
  >(null);

  const canEditSite = isAdminAuthenticated && Boolean(onSaveSiteContent);
  const canEditConfig = isAdminAuthenticated && Boolean(onSaveConfig);
  const canEditQuestion = isAdminAuthenticated && Boolean(onSaveQuestion);

  const activeConfigs = useMemo(
    () => examConfigs.filter((c) => c.isActive),
    [examConfigs]
  );

  const { categories: questionCategories, tags: questionTags } = useMemo(
    () => extractUniqueCategoriesAndTags(questions),
    [questions]
  );

  const availableCategories = useMemo(
    () => Array.from(new Set([...managedCategories, ...questionCategories])),
    [managedCategories, questionCategories]
  );

  const availableTags = useMemo(
    () => Array.from(new Set([...managedTags, ...questionTags])),
    [managedTags, questionTags]
  );

  const { categoryCounts, tagCounts } = useMemo(
    () => computeTaxonomyCounts(questions, availableCategories, availableTags),
    [questions, availableCategories, availableTags]
  );

  const [isFilterExpanded, setIsFilterExpanded] = useState<boolean>(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [categoryMatchMode, setCategoryMatchMode] =
    useState<TagMatchMode>('any');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');

  // Custom multi-tag exam options
  const [customQuestionCount, setCustomQuestionCount] = useState<number>(20);
  const [customDurationMinutes, setCustomDurationMinutes] =
    useState<number>(20);
  const [customPassPercent, setCustomPassPercent] = useState<number>(70);

  const [stage, setStage] = useState<ExamStage>('select');
  const [parentConfigForTrack, setParentConfigForTrack] =
    useState<ExamConfig | null>(null);
  const [selectedConfig, setSelectedConfig] = useState<ExamConfig | null>(null);

  // Active exam state
  const [examQuestions, setExamQuestions] = useState<ShuffledExamQuestion[]>(
    []
  );
  const [answers, setAnswers] = useState<Record<string, OptionKey | undefined>>(
    {}
  );
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false);

  // Result state
  const [result, setResult] = useState<ExamSessionResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const submittedRef = useRef<boolean>(false);

  const handleQuickSaveConfig = (updated: ExamConfig) => {
    onSaveConfig?.(updated);
    if (parentConfigForTrack?.id === updated.id) {
      setParentConfigForTrack(updated);
      if (selectedConfig && editingExamModal?.trackId) {
        const refreshedTrack = updated.tracks?.find(
          (t) => t.id === editingExamModal.trackId
        );
        if (refreshedTrack) {
          setSelectedConfig(mergeExamConfigWithTrack(updated, refreshedTrack));
        }
      }
    }
    if (selectedConfig?.id === updated.id) {
      setSelectedConfig(updated);
    }
  };

  const handleQuickSaveQuestion = (updated: Question) => {
    onSaveQuestion?.(updated);
    setExamQuestions((prev) =>
      prev.map((item) =>
        item.originalQuestion.id === updated.id
          ? {
              ...item,
              originalQuestion: updated,
              displayOptions: item.displayOptions.map((opt) => ({
                ...opt,
                text: updated.options[opt.originalKey],
              })),
            }
          : item
      )
    );
    setResult((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((item) =>
              item.originalQuestion.id === updated.id
                ? {
                    ...item,
                    originalQuestion: updated,
                    displayOptions: item.displayOptions.map((opt) => ({
                      ...opt,
                      text: updated.options[opt.originalKey],
                    })),
                  }
                : item
            ),
          }
        : prev
    );
  };

  const renderQuickEditModals = () => {
    const siteModalMap: Record<
      'select' | 'preview' | 'active' | 'result',
      { title: string; fields: SiteContentFieldSpec[] }
    > = {
      select: {
        title: 'Chỉnh sửa tiêu đề & ghi chú trang Thi thử',
        fields: [
          { key: 'examSelectTitle', label: 'Tiêu đề trang chọn đề', type: 'text' },
          { key: 'examSelectSubtitle', label: 'Mô tả ngắn đầu trang', type: 'text' },
          { key: 'examSelectNote', label: 'Ghi chú trang chọn đề', type: 'textarea', rows: 3 },
        ],
      },
      preview: {
        title: 'Chỉnh sửa thông tin & lưu ý trước khi thi',
        fields: [
          { key: 'examPreviewBadge', label: 'Nhãn thông tin bài thi', type: 'text' },
          { key: 'examPreviewNoteTitle', label: 'Tiêu đề khung lưu ý', type: 'text' },
          { key: 'examPreviewNotes', label: 'Các dòng lưu ý (mỗi dòng 1 ý)', type: 'lines', rows: 4 },
          { key: 'examStartButtonText', label: 'Chữ trên nút Bắt đầu thi', type: 'text' },
        ],
      },
      active: {
        title: 'Chỉnh sửa ghi chú khi đang làm bài thi',
        fields: [
          { key: 'examActiveNote', label: 'Ghi chú trong phòng thi (trống để ẩn)', type: 'textarea', rows: 3 },
        ],
      },
      result: {
        title: 'Chỉnh sửa tiêu đề & ghi chú kết quả thi',
        fields: [
          { key: 'examPassTitle', label: 'Tiêu đề khi Đạt yêu cầu', type: 'text' },
          { key: 'examFailTitle', label: 'Tiêu đề khi Không đạt', type: 'text' },
          { key: 'examResultNote', label: 'Ghi chú màn hình kết quả', type: 'textarea', rows: 3 },
        ],
      },
    };

    return (
      <>
        {editingSiteSection && onSaveSiteContent && (
          <AdminSiteContentModal
            title={siteModalMap[editingSiteSection].title}
            siteContent={siteContent}
            fields={siteModalMap[editingSiteSection].fields}
            onSave={onSaveSiteContent}
            onClose={() => setEditingSiteSection(null)}
          />
        )}
        {editingExamModal && onSaveConfig && (
          <AdminExamQuickModal
            config={editingExamModal.config}
            trackId={editingExamModal.trackId}
            onSaveConfig={handleQuickSaveConfig}
            onClose={() => setEditingExamModal(null)}
          />
        )}
        {editingQuestionModal && onSaveQuestion && (
          <AdminQuestionQuickModal
            question={editingQuestionModal}
            categories={availableCategories}
            tags={availableTags}
            siteContent={siteContent}
            onSaveQuestion={handleQuickSaveQuestion}
            onClose={() => setEditingQuestionModal(null)}
          />
        )}
      </>
    );
  };

  // Notify parent navbar whether an exam is actively running
  useEffect(() => {
    onExamRunningChange(stage === 'active');
    return () => onExamRunningChange(false);
  }, [stage, onExamRunningChange]);

  // Reset scroll to top on stage transitions so headers/results are immediately visible
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [stage]);

  const finishExam = useCallback(
    (timedOut: boolean) => {
      if (submittedRef.current || !selectedConfig) return;
      submittedRef.current = true;
      setShowSubmitConfirm(false);

      const submittedAt = Date.now();
      const totalSecondsAllowed = selectedConfig.durationMinutes * 60;
      const elapsedSeconds = timedOut
        ? totalSecondsAllowed
        : Math.max(1, Math.round((submittedAt - startedAt) / 1000));

      let correctCount = 0;
      for (const item of examQuestions) {
        if (answers[item.originalQuestion.id] === item.correctDisplayKey) {
          correctCount++;
        }
      }

      const totalQuestions = examQuestions.length;
      const scorePercent =
        totalQuestions > 0
          ? Math.round((correctCount / totalQuestions) * 100)
          : 0;
      const requiredCorrectCount = getRequiredCorrectCount(
        selectedConfig,
        totalQuestions
      );
      const passed = correctCount >= requiredCorrectCount;

      setResult({
        config: selectedConfig,
        questions: examQuestions,
        answers,
        flaggedIds,
        startedAt,
        submittedAt,
        elapsedSeconds,
        correctCount,
        totalQuestions,
        scorePercent,
        requiredCorrectCount,
        passed,
        timedOut,
      });
      setReviewFilter('all');
      setStage('result');
    },
    [answers, examQuestions, flaggedIds, selectedConfig, startedAt]
  );

  // Countdown timer effect
  useEffect(() => {
    if (stage !== 'active') return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (stage === 'active' && secondsLeft === 0 && !submittedRef.current) {
      finishExam(true);
    }
  }, [stage, secondsLeft, finishExam]);

  const handleChooseConfig = (config: ExamConfig) => {
    if (config.tracks && config.tracks.length > 0) {
      setParentConfigForTrack(config);
      setStage('track');
      return;
    }
    setParentConfigForTrack(null);
    setSelectedConfig(config);
    setStage('preview');
  };

  const handleStartExam = () => {
    if (!selectedConfig) return;
    const generated = buildShuffledExam(questions, selectedConfig);
    if (generated.length === 0) return;

    submittedRef.current = false;
    setExamQuestions(generated);
    setAnswers({});
    setFlaggedIds([]);
    setCurrentIndex(0);
    setSecondsLeft(selectedConfig.durationMinutes * 60);
    setStartedAt(Date.now());
    setShowSubmitConfirm(false);
    setStage('active');
  };

  const handleSelectOption = (questionId: string, optionKey: OptionKey) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleToggleFlag = (questionId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const showScenicBg = shouldRenderScenicBackground(siteContent);
  const frostedStyle = getFrostedCardStyle(siteContent.cardOpacity);
  const fontClasses = getQuestionFontClasses(siteContent.questionFontScale);

  const activeFilterCount = selectedCategories.length + selectedTags.length;

  const customFilteredPool = useMemo(() => {
    return getMatchingQuestionsForConfig(questions, {
      sourceType: activeFilterCount > 0 ? 'filtered' : 'all',
      sourceCategories: selectedCategories,
      categoryMatchMode,
      sourceTags: selectedTags,
      tagMatchMode,
    });
  }, [
    questions,
    activeFilterCount,
    selectedCategories,
    categoryMatchMode,
    selectedTags,
    tagMatchMode,
  ]);

  const handleToggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleStartCustomExamPreview = () => {
    const now = new Date().toISOString();
    const parts: string[] = [];
    if (selectedCategories.length > 0) {
      parts.push(summarizeCategoriesLabel(selectedCategories));
    }
    if (selectedTags.length > 0) {
      parts.push(selectedTags.join(', '));
    }

    const customConfig: ExamConfig = {
      id: `exam-custom-${Date.now()}`,
      name:
        parts.length > 0
          ? `Thi thử tự chọn (${parts.join(' • ')})`
          : 'Thi thử tổng hợp tự chọn',
      description:
        activeFilterCount > 0
          ? `Đề thi ngẫu nhiên được tạo từ ${selectedCategories.length} ${siteContent.categoryLabel.toLowerCase()} và ${selectedTags.length} ${siteContent.tagLabel.toLowerCase()} bạn đã chọn.`
          : 'Đề thi ngẫu nhiên từ toàn bộ ngân hàng câu hỏi theo thông số tự chọn.',
      questionCount: Math.max(
        1,
        Math.min(customQuestionCount, Math.max(1, customFilteredPool.length))
      ),
      durationMinutes: Math.max(1, customDurationMinutes),
      sourceType: activeFilterCount > 0 ? 'filtered' : 'all',
      sourceCategories: selectedCategories,
      categoryMatchMode,
      sourceTags: selectedTags,
      tagMatchMode,
      passRuleType: 'percent',
      passValue: customPassPercent,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    handleChooseConfig(customConfig);
  };

  // ==================== STAGE 1: SELECT EXAM MODE ====================
  if (stage === 'select') {
    return (
      <div className="relative flex-1 overflow-x-clip">
        {showScenicBg && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: 'url("/images/bg-exam-select.jpg")' }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-5 pb-20 sm:px-6 lg:pt-7 lg:pb-24">
          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Left-anchored stack so the right-side "HỌC TẬP & ĐÀO TẠO" team illustration stays clear */}
            <div className="space-y-4 lg:col-span-7">
              <div className="evn-orbit-card evn-orbit-spectrum evn-orbit-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white/88 px-4 py-3.5 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:px-5">
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Trang chủ</span>
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                      {siteContent.examSelectTitle}
                    </h1>
                    {siteContent.examSelectSubtitle && (
                      <p className="text-xs text-slate-500 sm:text-sm">
                        {siteContent.examSelectSubtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(availableCategories.length > 0 ||
                    availableTags.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setIsFilterExpanded((v) => !v)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
                        isFilterExpanded || activeFilterCount > 0
                          ? 'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100/80'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Filter className="h-4 w-4" />
                      <span>
                        Chọn nhóm &amp; thẻ{' '}
                        {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                      </span>
                      {isFilterExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  {canEditSite && (
                    <AdminEditButton
                      label="Sửa trang"
                      onClick={() => setEditingSiteSection('select')}
                    />
                  )}
                </div>
              </div>

              {/* Multi-Category & Multi-Tag Selector for Thi thử */}
              {(isFilterExpanded || activeFilterCount > 0) && (
                <div
                  style={frostedStyle}
                  className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border shadow-sm backdrop-blur-md"
                >
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  {isFilterExpanded && (
                    <div className="p-4 sm:p-5">
                      <TaxonomyFilterPanel
                        categories={availableCategories}
                        tags={availableTags}
                        totalQuestionCount={questions.length}
                        categoryCounts={categoryCounts}
                        tagCounts={tagCounts}
                        selectedCategories={selectedCategories}
                        categoryMatchMode={categoryMatchMode}
                        selectedTags={selectedTags}
                        tagMatchMode={tagMatchMode}
                        siteContent={siteContent}
                        onToggleCategory={handleToggleCategory}
                        onClearCategories={() => setSelectedCategories([])}
                        onChangeCategoryMatchMode={setCategoryMatchMode}
                        onToggleTag={handleToggleTag}
                        onClearTags={() => setSelectedTags([])}
                        onChangeTagMatchMode={setTagMatchMode}
                      />
                    </div>
                  )}

                  {!isFilterExpanded && activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 px-4 py-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Đang chọn:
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
                        }}
                        className="ml-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                      >
                        Xóa tất cả
                      </button>
                    </div>
                  )}

                  {/* Custom Multi-Tag Exam Builder Bar */}
                  {activeFilterCount > 0 && (
                    <div className="border-t border-slate-200/80 bg-blue-50/60 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <SlidersHorizontal className="h-4 w-4 text-blue-700" />
                          <span className="text-sm font-bold text-slate-900">
                            Thi thử theo {selectedCategories.length + selectedTags.length} mục/thẻ đã chọn
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            customFilteredPool.length > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          Khớp {customFilteredPool.length} câu hỏi
                        </span>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                            Số câu hỏi
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, customFilteredPool.length)}
                            value={Math.min(
                              customQuestionCount,
                              Math.max(1, customFilteredPool.length)
                            )}
                            onChange={(e) =>
                              setCustomQuestionCount(
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                            Thời gian (phút)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={180}
                            value={customDurationMinutes}
                            onChange={(e) =>
                              setCustomDurationMinutes(
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                            Điểm đạt (%)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={customPassPercent}
                            onChange={(e) =>
                              setCustomPassPercent(
                                Math.min(
                                  100,
                                  Math.max(1, Number(e.target.value) || 1)
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-slate-600">
                          Đề thi sẽ lấy ngẫu nhiên tối đa{' '}
                          <strong>
                            {Math.min(
                              customQuestionCount,
                              customFilteredPool.length
                            )}
                          </strong>{' '}
                          câu từ các nhóm/thẻ đã chọn.
                        </span>
                        <button
                          type="button"
                          disabled={customFilteredPool.length === 0}
                          onClick={handleStartCustomExamPreview}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
                        >
                          <span>Tạo đề thi thử theo mục đã chọn</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <CustomBlocksRenderer
                blocks={siteContent.customBlocks}
                placement="exam_top"
              />

              {siteContent.examSelectNote && (
                <div
                  style={frostedStyle}
                  className="evn-orbit-card evn-orbit-blue evn-orbit-sm flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-xs backdrop-blur-md"
                >
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div className="whitespace-pre-line">
                    {siteContent.examSelectNote}
                  </div>
                </div>
              )}

              {activeConfigs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-12 text-center backdrop-blur-md">
                  <p className="text-base font-semibold text-slate-700">
                    Hiện chưa có hình thức thi thử nào đang được bật.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Vui lòng liên hệ Quản trị viên để tạo hoặc kích hoạt đề thi.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeConfigs.map((config) => {
                    const matchingPool = getMatchingQuestionsForConfig(
                      questions,
                      config
                    );
                    const actualCount = Math.min(
                      config.questionCount,
                      matchingPool.length
                    );
                    const requiredCorrect = getRequiredCorrectCount(
                      config,
                      actualCount
                    );
                    const theme = getExamTheme(config.name);
                    const Icon = theme.Icon;

                    return (
                      <div
                        key={config.id}
                        className={`evn-orbit-card ${theme.orbitClass} group relative rounded-3xl border bg-white/92 p-5 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.16)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1 sm:p-6 ${theme.hoverBorder}`}
                      >
                        <span aria-hidden="true" className="evn-orbit-ring" />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                        >
                          <div
                            className={`absolute -right-10 -top-10 h-28 w-28 rounded-full blur-2xl transition-transform duration-300 group-hover:scale-125 ${theme.cornerGlow}`}
                          />
                        </div>

                        <div className="relative">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3.5">
                              <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-md transition-transform duration-200 group-hover:scale-105 ${theme.iconBg}`}
                              >
                                <Icon className="h-6 w-6" />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                                    {config.name}
                                  </h2>
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}
                                  >
                                    {theme.label}
                                  </span>
                                  {config.tracks && config.tracks.length > 0 && (
                                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                      {config.tracks.length} đội thi
                                    </span>
                                  )}
                                  {canEditConfig && (
                                    <AdminEditButton
                                      label="Sửa đề thi"
                                      onClick={() =>
                                        setEditingExamModal({ config })
                                      }
                                    />
                                  )}
                                </div>
                                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                                  {config.description ||
                                    'Đề thi trắc nghiệm ngẫu nhiên theo cấu hình quy chuẩn.'}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                              <span className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-slate-700">
                                Số câu:{' '}
                                <strong className="text-slate-900">
                                  {actualCount}
                                </strong>
                              </span>
                              <span className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-slate-700">
                                Thời gian:{' '}
                                <strong className="text-slate-900">
                                  {config.durationMinutes} phút
                                </strong>
                              </span>
                              <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
                                Đạt:{' '}
                                <strong>
                                  {config.passRuleType === 'percent'
                                    ? `${config.passValue}%`
                                    : `${requiredCorrect} câu`}
                                </strong>
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={matchingPool.length === 0}
                              onClick={() => handleChooseConfig(config)}
                              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none ${theme.ctaBg}`}
                            >
                              <span>
                                {matchingPool.length === 0
                                  ? 'Chưa có câu phù hợp'
                                  : 'Chọn hình thức này'}
                              </span>
                              {matchingPool.length > 0 && (
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right scenic column kept clear for the "HỌC TẬP & ĐÀO TẠO" illustration */}
            <div className="hidden lg:block lg:col-span-5" />
          </div>
        </div>
        {renderQuickEditModals()}
      </div>
    );
  }

  // ==================== STAGE 1.5: SELECT TEAM TRACK ====================
  if (stage === 'track' && parentConfigForTrack && parentConfigForTrack.tracks) {
    const parentTheme = getExamTheme(parentConfigForTrack.name);
    const ParentIcon = parentTheme.Icon;

    return (
      <div className="relative flex-1 overflow-x-clip">
        {showScenicBg && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: 'url("/images/bg-exam-select.jpg")' }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10 sm:pb-32">
          <button
            type="button"
            onClick={() => {
              setParentConfigForTrack(null);
              setStage('select');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/85 bg-white/90 px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs backdrop-blur-md hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Chọn hình thức thi khác</span>
          </button>

          <div
            style={frostedStyle}
            className={`evn-orbit-card ${parentTheme.orbitClass} mt-4 rounded-3xl border shadow-sm backdrop-blur-md`}
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
            <div
              className={`rounded-t-[inherit] bg-gradient-to-r px-6 py-5 text-white sm:px-8 ${parentTheme.bannerGradient}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25">
                    <ParentIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
                      {parentConfigForTrack.name}
                    </div>
                    <h1 className="text-xl font-extrabold sm:text-2xl">
                      Chọn đội thi của bạn
                    </h1>
                  </div>
                </div>
                {canEditConfig && (
                  <AdminEditButton
                    label="Sửa hình thức thi"
                    variant="dark"
                    onClick={() =>
                      setEditingExamModal({ config: parentConfigForTrack })
                    }
                  />
                )}
              </div>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
              {parentConfigForTrack.tracks.map((track, idx) => {
                const merged = mergeExamConfigWithTrack(
                  parentConfigForTrack,
                  track
                );
                const matchingPool = getMatchingQuestionsForConfig(
                  questions,
                  merged
                );
                const actualCount =
                  merged.sections && merged.sections.length > 0
                    ? merged.sections.reduce((sum, sec) => {
                        const secPool = getMatchingQuestionsForConfig(
                          questions,
                          sec
                        );
                        const secReq = resolveSectionQuestionCount(
                          sec,
                          merged.questionCount
                        );
                        return sum + Math.min(secReq, secPool.length);
                      }, 0)
                    : Math.min(merged.questionCount, matchingPool.length);
                const isHotline =
                  track.name.toLowerCase().includes('điện nóng') ||
                  track.sourceCategories.some(
                    (c) => c.toLowerCase() === 'hotline'
                  );

                return (
                  <div
                    key={track.id}
                    className={`evn-orbit-card ${
                      isHotline ? 'evn-orbit-amber' : 'evn-orbit-blue'
                    } evn-orbit-sm group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md`}
                  >
                    <span aria-hidden="true" className="evn-orbit-ring" />
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-white ${
                            isHotline ? 'bg-amber-600' : 'bg-blue-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              matchingPool.length > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {matchingPool.length} câu khả dụng
                          </span>
                          {canEditConfig && (
                            <AdminEditButton
                              label="Sửa đội này"
                              variant={isHotline ? 'amber' : 'light'}
                              onClick={() =>
                                setEditingExamModal({
                                  config: parentConfigForTrack,
                                  trackId: track.id,
                                })
                              }
                            />
                          )}
                        </div>
                      </div>

                      <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                        {track.name}
                      </h2>
                      {track.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                          {track.description}
                        </p>
                      )}

                      {merged.sections && merged.sections.length > 0 && (
                        <div className="mt-3 space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-xs">
                          {merged.sections.map((sec, sIdx) => {
                            const secReq = resolveSectionQuestionCount(
                              sec,
                              merged.questionCount
                            );
                            const secAvail = getMatchingQuestionsForConfig(
                              questions,
                              sec
                            ).length;
                            return (
                              <div
                                key={sec.id}
                                className="flex items-center justify-between gap-2 text-slate-700"
                              >
                                <span className="font-semibold leading-snug">
                                  {sec.title}
                                </span>
                                <span
                                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                                    sIdx === 0
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-blue-100 text-blue-900'
                                  }`}
                                >
                                  {Math.min(secReq, secAvail)} câu
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                          Số câu: <strong className="text-slate-900">{actualCount}</strong>
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                          Thời gian:{' '}
                          <strong className="text-slate-900">
                            {merged.durationMinutes} phút
                          </strong>
                        </span>
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-800">
                          Đạt:{' '}
                          <strong>
                            {merged.passRuleType === 'percent'
                              ? `${merged.passValue}%`
                              : `${merged.passValue} câu`}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={matchingPool.length === 0}
                      onClick={() => {
                        setSelectedConfig(merged);
                        setStage('preview');
                      }}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors disabled:cursor-not-allowed disabled:bg-slate-300 ${
                        isHotline
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-blue-700 hover:bg-blue-800'
                      }`}
                    >
                      <span>
                        {matchingPool.length === 0
                          ? 'Chưa có câu hỏi phù hợp'
                          : 'Chọn đội này'}
                      </span>
                      {matchingPool.length > 0 && (
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STAGE 2: PRE-EXAM PREVIEW ====================
  if (stage === 'preview' && selectedConfig) {
    const matchingPool = getMatchingQuestionsForConfig(
      questions,
      selectedConfig
    );
    const sectionSummaries = (selectedConfig.sections ?? []).map((sec) => {
      const secPool = getMatchingQuestionsForConfig(questions, sec);
      const requested = resolveSectionQuestionCount(
        sec,
        selectedConfig.questionCount
      );
      return {
        section: sec,
        requested,
        available: secPool.length,
        actual: Math.min(requested, secPool.length),
      };
    });
    const actualQuestionCount =
      sectionSummaries.length > 0
        ? sectionSummaries.reduce((sum, item) => sum + item.actual, 0)
        : Math.min(selectedConfig.questionCount, matchingPool.length);
    const requiredCorrect = getRequiredCorrectCount(
      selectedConfig,
      actualQuestionCount
    );
    const hasShortage =
      sectionSummaries.length > 0
        ? sectionSummaries.some((item) => item.available < item.requested)
        : matchingPool.length < selectedConfig.questionCount;
    const theme = getExamTheme(selectedConfig.name);
    const ThemeIcon = theme.Icon;

    return (
      <div className="relative flex-1 overflow-x-clip">
        {showScenicBg && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: 'url("/images/bg-exam-room.jpg")' }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-3xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10 sm:pb-32">
          <button
            type="button"
            onClick={() =>
              setStage(
                parentConfigForTrack && parentConfigForTrack.tracks?.length
                  ? 'track'
                  : 'select'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/85 bg-white/90 px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs backdrop-blur-md hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {parentConfigForTrack ? 'Chọn lại đội thi' : 'Chọn hình thức khác'}
            </span>
          </button>

          <div
            className={`evn-orbit-card ${theme.orbitClass} mt-4 rounded-3xl border bg-white/94 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md`}
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
            <div
              className={`relative overflow-hidden rounded-t-[inherit] bg-gradient-to-r px-6 py-7 text-white sm:px-8 ${theme.bannerGradient}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"
              />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide uppercase backdrop-blur-xs">
                      <ThemeIcon className="h-3.5 w-3.5" />
                      <span>{siteContent.examPreviewBadge}</span>
                    </span>
                    {canEditSite && (
                      <AdminEditButton
                        label="Sửa lưu ý"
                        variant="dark"
                        onClick={() => setEditingSiteSection('preview')}
                      />
                    )}
                    {canEditConfig &&
                      !selectedConfig.id.startsWith('custom-') && (
                        <AdminEditButton
                          label="Sửa đề thi"
                          variant="dark"
                          onClick={() => {
                            if (parentConfigForTrack) {
                              const activeTr = parentConfigForTrack.tracks?.find(
                                (t) => selectedConfig.name.includes(t.name)
                              );
                              setEditingExamModal({
                                config: parentConfigForTrack,
                                trackId: activeTr?.id,
                              });
                            } else {
                              setEditingExamModal({ config: selectedConfig });
                            }
                          }}
                        />
                      )}
                  </div>
                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {selectedConfig.name}
                  </h1>
                  {selectedConfig.description && (
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90">
                      {selectedConfig.description}
                    </p>
                  )}
                </div>
                <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs sm:flex">
                  <ThemeIcon className="h-7 w-7" />
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border bg-slate-50/90 p-4">
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Số lượng câu hỏi
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900">
                    {actualQuestionCount} câu
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Lấy ngẫu nhiên từ {matchingPool.length} câu khả dụng
                  </div>
                </div>

                <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border bg-slate-50/90 p-4">
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Thời gian làm bài
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900">
                    {selectedConfig.durationMinutes} phút
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Tự động nộp bài khi hết giờ
                  </div>
                </div>

                <div className="evn-orbit-card evn-orbit-emerald evn-orbit-sm rounded-2xl border bg-emerald-50/80 p-4">
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Mức điểm đạt yêu cầu
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-emerald-800">
                    Tối thiểu {requiredCorrect}/{actualQuestionCount} câu
                  </div>
                  <div className="mt-1 text-xs text-emerald-700">
                    Tương đương{' '}
                    {actualQuestionCount > 0
                      ? Math.round((requiredCorrect / actualQuestionCount) * 100)
                      : 0}
                    % số câu trả lời đúng
                  </div>
                </div>

                <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border bg-slate-50/90 p-4">
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Nguồn đề thi
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {sectionSummaries.length > 0
                      ? `Cấu trúc ${sectionSummaries.length} phần thi`
                      : selectedConfig.categoryQuotas &&
                          selectedConfig.categoryQuotas.length > 0
                        ? 'Phân bổ theo nhóm kiến thức'
                        : selectedConfig.sourceType === 'all'
                          ? 'Toàn bộ ngân hàng câu hỏi'
                          : 'Lọc theo nhóm / thẻ chuyên môn'}
                  </div>
                  {sectionSummaries.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {sectionSummaries.map((item, sIdx) => (
                        <div
                          key={item.section.id}
                          className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs border border-slate-200/80"
                        >
                          <span className="font-semibold text-slate-800">
                            {item.section.title}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                              sIdx === 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {item.actual} câu (có {item.available})
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : selectedConfig.categoryQuotas &&
                  selectedConfig.categoryQuotas.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {selectedConfig.categoryQuotas.map((q) => (
                        <span
                          key={q.category}
                          className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800"
                        >
                          {q.category}: {q.count} câu
                        </span>
                      ))}
                    </div>
                  ) : (
                    selectedConfig.sourceType === 'filtered' && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {selectedConfig.sourceCategories.map((c) => (
                          <span
                            key={c}
                            className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800"
                          >
                            {c}
                          </span>
                        ))}
                        {selectedConfig.sourceTags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )
                  )}
                </div>
              </div>

              {hasShortage && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <span>
                    Cấu hình yêu cầu {selectedConfig.questionCount} câu, nhưng nguồn
                    dữ liệu hiện có {matchingPool.length} câu phù hợp. Hệ thống sẽ tạo
                    đề với tối đa {actualQuestionCount} câu hiện có.
                  </span>
                </div>
              )}

              {(siteContent.examPreviewNoteTitle ||
                siteContent.examPreviewNotes.length > 0) && (
                <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700">
                  {siteContent.examPreviewNoteTitle && (
                    <p className="font-bold text-blue-900">
                      {siteContent.examPreviewNoteTitle}
                    </p>
                  )}
                  {siteContent.examPreviewNotes.length > 0 && (
                    <ul className="mt-1.5 list-inside list-disc space-y-1 text-slate-600">
                      {siteContent.examPreviewNotes.map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setStage(
                      parentConfigForTrack &&
                        parentConfigForTrack.tracks?.length
                        ? 'track'
                        : 'select'
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  disabled={actualQuestionCount === 0}
                  onClick={handleStartExam}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3 text-base font-bold text-white shadow-md transition-all disabled:opacity-50 ${theme.ctaBg}`}
                >
                  <Play className="h-5 w-5 fill-current" />
                  {siteContent.examStartButtonText || 'Bắt đầu thi'}
                </button>
              </div>
            </div>
          </div>
        </div>
        {renderQuickEditModals()}
      </div>
    );
  }

  // ==================== STAGE 3: ACTIVE EXAM ====================
  if (stage === 'active' && selectedConfig) {
    const currentItem = examQuestions[currentIndex];
    const answeredCount = examQuestions.filter(
      (item) => answers[item.originalQuestion.id] !== undefined
    ).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const progressPercent =
      examQuestions.length > 0
        ? Math.round((answeredCount / examQuestions.length) * 100)
        : 0;
    const isLowTime = secondsLeft <= 300;
    const isCriticalTime = secondsLeft <= 60;
    const theme = getExamTheme(selectedConfig.name);
    const currentCats = currentItem
      ? getQuestionCategories(currentItem.originalQuestion)
      : [];

    return (
      <div className="relative flex-1 overflow-x-clip">
        {showScenicBg && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: `url("${theme.activeBgImage}")` }}
          />
        )}

        <div className="relative mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 sm:pb-28">
          {/* Exam Status Header (non-sticky so question controls never get occluded while scrolling) */}
          <div
            className={`evn-orbit-card ${theme.orbitClass} evn-orbit-sm relative z-10 rounded-2xl border bg-white/92 shadow-[0_12px_34px_-14px_rgba(15,23,42,0.16)] backdrop-blur-md`}
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    {selectedConfig.name}
                  </h1>
                  <span
                    className={`hidden rounded-full border px-2 py-0.5 text-[11px] font-bold sm:inline-block ${theme.badge}`}
                  >
                    {progressPercent}% hoàn thành
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Đã trả lời{' '}
                  <strong className="text-emerald-700">{answeredCount}</strong> /{' '}
                  {examQuestions.length} câu &bull; Đánh dấu xem lại:{' '}
                  <strong className="text-amber-600">{flaggedIds.length}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3">
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-extrabold sm:px-3.5 sm:py-2 sm:text-lg ${
                    isCriticalTime
                      ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-700'
                      : isLowTime
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span>{formatDurationMMSS(secondsLeft)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>Nộp bài</span>
                </button>
              </div>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-b-[inherit] bg-slate-100">
              <div
                className={`h-full bg-gradient-to-r transition-all duration-300 ${theme.accentBar}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Main Exam Grid */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Question Card */}
            <div className="lg:col-span-8">
              {currentItem && (
                <div
                  className={`evn-orbit-card ${theme.orbitClass} relative rounded-3xl border bg-white/94 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-7`}
                >
                  <span aria-hidden="true" className="evn-orbit-ring" />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        Câu {currentIndex + 1} / {examQuestions.length}
                      </span>
                      {currentItem.sectionTitle && (
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            currentItem.sectionId === 'part-hotline'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-blue-100 text-blue-900'
                          }`}
                        >
                          {currentItem.sectionTitle}
                        </span>
                      )}
                      <span
                        title={currentCats.join(', ')}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
                      >
                        {summarizeCategoriesLabel(currentCats)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canEditQuestion && (
                        <AdminEditButton
                          label="Sửa câu hỏi"
                          onClick={() =>
                            setEditingQuestionModal(currentItem.originalQuestion)
                          }
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleFlag(currentItem.originalQuestion.id)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          flaggedIds.includes(currentItem.originalQuestion.id)
                            ? 'border-amber-400 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Flag
                          className={`h-3.5 w-3.5 ${
                            flaggedIds.includes(currentItem.originalQuestion.id)
                              ? 'fill-amber-500 text-amber-600'
                              : ''
                          }`}
                        />
                        <span>
                          {flaggedIds.includes(currentItem.originalQuestion.id)
                            ? 'Đã đánh dấu xem lại'
                            : 'Đánh dấu xem lại'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <h2
                    className={`mt-5 font-semibold leading-relaxed text-slate-900 ${fontClasses.stem}`}
                  >
                    {currentItem.originalQuestion.content}
                  </h2>

                  {currentItem.originalQuestion.imageUrl && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <img
                        src={currentItem.originalQuestion.imageUrl}
                        alt="Hình minh họa câu hỏi"
                        className="mx-auto max-h-72 w-auto rounded-lg object-contain"
                      />
                    </div>
                  )}

                  <div className="mt-6 space-y-3">
                    {currentItem.displayOptions.map((opt) => {
                      const isSelected =
                        answers[currentItem.originalQuestion.id] === opt.key;

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            handleSelectOption(
                              currentItem.originalQuestion.id,
                              opt.key
                            )
                          }
                          className={`flex w-full items-start gap-3.5 rounded-xl border-2 p-4 text-left transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${
                              isSelected
                                ? 'border-blue-700 bg-blue-700 text-white'
                                : 'border-slate-300 bg-slate-50 text-slate-700'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <span
                            className={`flex-1 leading-relaxed font-medium ${fontClasses.option}`}
                          >
                            {stripLeadingOptionLabel(opt.text)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Câu trước
                    </button>

                    {currentIndex < examQuestions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentIndex((i) =>
                            Math.min(examQuestions.length - 1, i + 1)
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        Câu tiếp
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSubmitConfirm(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                      >
                        <Send className="h-4 w-4" />
                        Hoàn thành &amp; Nộp bài
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Exam Navigator Sidebar */}
            <div className="lg:col-span-4">
              <div className="evn-orbit-card evn-orbit-spectrum rounded-3xl border bg-white/92 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md lg:sticky lg:top-20">
              <span aria-hidden="true" className="evn-orbit-ring" />
              <div className="mb-4 hidden items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5 lg:flex">
                <div
                  className={`flex items-center gap-1.5 font-mono text-base font-extrabold ${
                    isCriticalTime
                      ? 'animate-pulse text-rose-700'
                      : isLowTime
                        ? 'text-amber-700'
                        : 'text-slate-900'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  <span>{formatDurationMMSS(secondsLeft)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Nộp bài</span>
                </button>
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                Bảng điều hướng câu hỏi
              </h3>

              {/* Legend */}
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-600" />
                  <span>Đã làm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-amber-400" />
                  <span>Xem lại</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-slate-300 bg-slate-100" />
                  <span>Chưa làm</span>
                </div>
              </div>

              {examQuestions.some((item) => item.sectionId) ? (
                <div className="mt-4 space-y-4">
                  {Array.from(
                    new Map(
                      examQuestions.map((item) => [
                        item.sectionId ?? 'default',
                        item.sectionTitle ?? 'Câu hỏi',
                      ])
                    ).entries()
                  ).map(([secId, secTitle]) => {
                    const secItems = examQuestions
                      .map((item, idx) => ({ item, idx }))
                      .filter(
                        ({ item }) => (item.sectionId ?? 'default') === secId
                      );

                    return (
                      <div key={secId} className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
                          <span
                            className={`text-xs font-bold ${
                              secId === 'part-hotline'
                                ? 'text-amber-800'
                                : 'text-blue-800'
                            }`}
                          >
                            {secTitle}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {secItems.length} câu
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
                          {secItems.map(({ item, idx }) => {
                            const qId = item.originalQuestion.id;
                            const isAnswered = answers[qId] !== undefined;
                            const isFlagged = flaggedIds.includes(qId);
                            const isCurrent = idx === currentIndex;

                            let btnClass =
                              'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                            if (isFlagged) {
                              btnClass =
                                'border-amber-500 bg-amber-400 text-slate-950 font-extrabold';
                            } else if (isAnswered) {
                              btnClass =
                                'border-emerald-600 bg-emerald-600 text-white';
                            }

                            return (
                              <button
                                key={qId}
                                type="button"
                                onClick={() => setCurrentIndex(idx)}
                                className={`relative flex h-10 items-center justify-center rounded-lg border text-sm font-bold transition-all ${btnClass} ${
                                  isCurrent
                                    ? 'ring-2 ring-blue-600 ring-offset-2'
                                    : ''
                                }`}
                              >
                                {idx + 1}
                                {isFlagged && isAnswered && (
                                  <span
                                    className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-emerald-600"
                                    title="Đã chọn đáp án & đánh dấu xem lại"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
                  {examQuestions.map((item, idx) => {
                    const qId = item.originalQuestion.id;
                    const isAnswered = answers[qId] !== undefined;
                    const isFlagged = flaggedIds.includes(qId);
                    const isCurrent = idx === currentIndex;

                    let btnClass =
                      'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                    if (isFlagged) {
                      btnClass =
                        'border-amber-500 bg-amber-400 text-slate-950 font-extrabold';
                    } else if (isAnswered) {
                      btnClass =
                        'border-emerald-600 bg-emerald-600 text-white';
                    }

                    return (
                      <button
                        key={qId}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`relative flex h-10 items-center justify-center rounded-lg border text-sm font-bold transition-all ${btnClass} ${
                          isCurrent ? 'ring-2 ring-blue-600 ring-offset-2' : ''
                        }`}
                      >
                        {idx + 1}
                        {isFlagged && isAnswered && (
                          <span
                            className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-emerald-600"
                            title="Đã chọn đáp án & đánh dấu xem lại"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {(siteContent.examActiveNote || canEditSite) && (
                <div className="mt-4 flex flex-wrap items-start justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/80 p-3 text-xs leading-relaxed text-slate-700">
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <div className="whitespace-pre-line">
                      {siteContent.examActiveNote ||
                        'Chưa có ghi chú phòng thi (chỉ Quản trị nhìn thấy).'}
                    </div>
                  </div>
                  {canEditSite && (
                    <AdminEditButton
                      label={siteContent.examActiveNote ? 'Sửa' : 'Thêm ghi chú'}
                      onClick={() => setEditingSiteSection('active')}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        {renderQuickEditModals()}

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="evn-orbit-card evn-orbit-amber w-full max-w-md rounded-2xl border bg-white p-6 shadow-xl">
              <span aria-hidden="true" className="evn-orbit-ring" />
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Xác nhận nộp bài thi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Thời gian còn lại: {formatDurationMMSS(secondsLeft)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex justify-between">
                  <span>Số câu đã trả lời:</span>
                  <strong className="text-emerald-700">
                    {answeredCount} / {examQuestions.length}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Số câu chưa làm:</span>
                  <strong
                    className={
                      unansweredCount > 0 ? 'text-rose-600' : 'text-slate-900'
                    }
                  >
                    {unansweredCount} câu
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Đánh dấu xem lại:</span>
                  <strong className="text-amber-600">
                    {flaggedIds.length} câu
                  </strong>
                </div>
              </div>

              {unansweredCount > 0 && (
                <p className="mt-3 text-xs font-medium text-rose-600">
                  Bạn vẫn còn {unansweredCount} câu chưa chọn đáp án. Bạn có chắc chắn muốn nộp bài ngay?
                </p>
              )}

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Làm tiếp
                </button>
                <button
                  type="button"
                  onClick={() => finishExam(false)}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  Nộp bài ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    );
  }

  // ==================== STAGE 4: RESULT & REVIEW ====================
  if (stage === 'result' && result) {
    const unansweredCount = result.questions.filter(
      (q) => result.answers[q.originalQuestion.id] === undefined
    ).length;
    const wrongCount =
      result.totalQuestions - result.correctCount - unansweredCount;

    const filteredReviewItems = result.questions
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const qId = item.originalQuestion.id;
        const userAns = result.answers[qId];
        if (reviewFilter === 'wrong') {
          return userAns !== item.correctDisplayKey;
        }
        if (reviewFilter === 'flagged') {
          return result.flaggedIds.includes(qId);
        }
        return true;
      });

    const resultTheme = getExamTheme(result.config.name);

    return (
      <div className="relative flex-1 overflow-x-clip">
        {showScenicBg && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: `url("${resultTheme.activeBgImage}")` }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-5xl px-4 pt-8 pb-24 sm:px-6 sm:pt-10 sm:pb-28">
          {/* Summary Card */}
          <div
            className={`evn-orbit-card ${
              result.passed ? 'evn-orbit-emerald' : 'evn-orbit-rose'
            } rounded-3xl border bg-white/94 shadow-md backdrop-blur-md`}
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
          <div
            className={`rounded-t-[inherit] px-6 py-7 text-white sm:px-8 ${
              result.passed
                ? 'bg-gradient-to-r from-emerald-600 to-teal-700'
                : 'bg-gradient-to-r from-rose-600 to-red-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                    <Award className="h-4 w-4" />
                    <span>
                      {result.timedOut ? 'Hết thời gian làm bài' : 'Đã nộp bài thi'}
                    </span>
                  </div>
                  {canEditSite && (
                    <AdminEditButton
                      label="Sửa tiêu đề & ghi chú"
                      variant="dark"
                      onClick={() => setEditingSiteSection('result')}
                    />
                  )}
                </div>
                <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  {result.passed
                    ? siteContent.examPassTitle
                    : siteContent.examFailTitle}
                </h1>
                <p className="mt-1 text-sm text-white/90">{result.config.name}</p>
              </div>

              <div className="rounded-2xl bg-white/15 px-6 py-4 text-center backdrop-blur-xs">
                <div className="text-xs font-semibold uppercase text-white/85">
                  Điểm số của bạn
                </div>
                <div className="mt-1 text-4xl font-black">
                  {result.scorePercent}%
                </div>
                <div className="mt-0.5 text-xs text-white/90">
                  {result.correctCount} / {result.totalQuestions} câu đúng
                </div>
              </div>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-b border-slate-200 sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4 text-center">
              <div className="text-xs font-medium text-slate-500">Số câu đúng</div>
              <div className="mt-1 text-xl font-extrabold text-emerald-600">
                {result.correctCount}
              </div>
            </div>
            <div className="p-4 text-center">
              <div className="text-xs font-medium text-slate-500">
                Số câu sai / bỏ trống
              </div>
              <div className="mt-1 text-xl font-extrabold text-rose-600">
                {wrongCount + unansweredCount}
              </div>
            </div>
            <div className="p-4 text-center">
              <div className="text-xs font-medium text-slate-500">
                Yêu cầu tối thiểu
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-800">
                {result.requiredCorrectCount}/{result.totalQuestions} câu
              </div>
            </div>
            <div className="p-4 text-center">
              <div className="text-xs font-medium text-slate-500">
                Thời gian làm bài
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-slate-800">
                {formatDurationMMSS(result.elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Section Breakdown (for 2-part Hotline exams) */}
          {result.questions.some((q) => q.sectionId) && (
            <div className="grid gap-3 border-b border-slate-200 bg-slate-50/60 px-6 py-3.5 sm:grid-cols-2">
              {Array.from(
                new Map(
                  result.questions.map((q) => [
                    q.sectionId ?? 'default',
                    q.sectionTitle ?? 'Phần thi',
                  ])
                ).entries()
              ).map(([secId, secTitle]) => {
                const secQs = result.questions.filter(
                  (q) => (q.sectionId ?? 'default') === secId
                );
                const secCorrect = secQs.filter(
                  (q) =>
                    result.answers[q.originalQuestion.id] ===
                    q.correctDisplayKey
                ).length;

                return (
                  <div
                    key={secId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="font-bold text-slate-800">{secTitle}</span>
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                        secId === 'part-hotline'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}
                    >
                      Đúng {secCorrect}/{secQs.length} câu
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[inherit] bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={() => setStage('select')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Chọn kỳ thi khác
            </button>
            <button
              type="button"
              onClick={handleStartExam}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <RotateCcw className="h-4 w-4" />
              Thi lại đề mới
            </button>
          </div>
        </div>

        {siteContent.examResultNote && (
          <div
            style={frostedStyle}
            className="evn-orbit-card evn-orbit-blue evn-orbit-sm mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-xs backdrop-blur-md"
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div className="whitespace-pre-line">
              {siteContent.examResultNote}
            </div>
          </div>
        )}

        {/* Detailed Question Review */}
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Xem lại chi tiết bài làm
            </h2>

            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              {(
                [
                  { id: 'all', label: `Tất cả (${result.questions.length})` },
                  {
                    id: 'wrong',
                    label: `Chưa đúng (${wrongCount + unansweredCount})`,
                  },
                  {
                    id: 'flagged',
                    label: `Đánh dấu (${result.flaggedIds.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    reviewFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {filteredReviewItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Không có câu hỏi nào trong mục lọc này.
              </div>
            ) : (
              filteredReviewItems.map(({ item, idx }) => {
                const q = item.originalQuestion;
                const userAns = result.answers[q.id];
                const isCorrect = userAns === item.correctDisplayKey;
                const isFlagged = result.flaggedIds.includes(q.id);

                return (
                  <div
                    key={q.id}
                    className={`evn-orbit-card ${
                      isCorrect
                        ? 'evn-orbit-emerald'
                        : userAns === undefined
                          ? 'evn-orbit-amber'
                          : 'evn-orbit-rose'
                    } evn-orbit-sm rounded-2xl border bg-white/94 p-5 shadow-xs backdrop-blur-md sm:p-6`}
                  >
                    <span aria-hidden="true" className="evn-orbit-ring" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                          Câu {idx + 1}
                        </span>
                        {item.sectionTitle && (
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                              item.sectionId === 'part-hotline'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-blue-100 text-blue-900'
                            }`}
                          >
                            {item.sectionTitle}
                          </span>
                        )}
                        {isCorrect ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Đúng
                          </span>
                        ) : userAns === undefined ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                            Chưa trả lời
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                            <XCircle className="h-3.5 w-3.5" />
                            Sai
                          </span>
                        )}
                        {isFlagged && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            <Flag className="h-3 w-3 fill-amber-500" />
                            Đã đánh dấu
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-slate-500">
                          {getQuestionCategories(q).join(' • ')}
                        </span>
                        {canEditQuestion && (
                          <AdminEditButton
                            label="Sửa câu hỏi"
                            onClick={() => setEditingQuestionModal(q)}
                          />
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-base font-semibold leading-relaxed text-slate-900">
                      {q.content}
                    </p>

                    {q.imageUrl && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                        <img
                          src={q.imageUrl}
                          alt="Hình minh họa câu hỏi"
                          className="mx-auto max-h-60 w-auto rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {item.displayOptions.map((opt) => {
                        const isOptCorrect = opt.key === item.correctDisplayKey;
                        const isOptUser = opt.key === userAns;

                        let optClass =
                          'border-slate-200 bg-slate-50/70 text-slate-700';
                        if (isOptCorrect) {
                          optClass =
                            'border-[#8B5A2B] bg-[#F7EFE6] text-[#4A2C11] font-semibold';
                        } else if (isOptUser && !isOptCorrect) {
                          optClass =
                            'border-rose-400 bg-rose-50 text-rose-950';
                        }

                        return (
                          <div
                            key={opt.key}
                            className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${optClass}`}
                          >
                            <span className="font-bold">{opt.key}.</span>
                            <span className="flex-1">
                              {stripLeadingOptionLabel(opt.text)}
                            </span>
                            {isOptCorrect && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A4B22]" />
                            )}
                            {isOptUser && !isOptCorrect && (
                              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-sm leading-relaxed text-slate-700">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <div>
                          <strong className="text-slate-900">Giải thích: </strong>
                          {q.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
        </div>
        {renderQuickEditModals()}
      </div>
    );
  }

  return null;
}
