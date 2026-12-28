import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  HelpCircle,
  Info,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  TrendingUp,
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
  formatDurationMMSS,
  getMatchingQuestionsForConfig,
  getQuestionCategories,
  getRequiredCorrectCount,
} from '../../utils/examGenerator';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';

interface ExamFlowProps {
  questions: Question[];
  examConfigs: ExamConfig[];
  siteContent: SiteContentConfig;
  onBackHome: () => void;
  onExamRunningChange: (running: boolean) => void;
}

type ExamStage = 'select' | 'preview' | 'active' | 'result';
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
    label: 'Sát hạch định kỳ',
    activeBgImage: '/images/bg-exam-classroom.jpg',
  };
}

export function ExamFlow({
  questions,
  examConfigs,
  siteContent,
  onBackHome,
  onExamRunningChange,
}: ExamFlowProps) {
  const activeConfigs = useMemo(
    () => examConfigs.filter((c) => c.isActive),
    [examConfigs]
  );

  const [stage, setStage] = useState<ExamStage>('select');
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
          <div className="grid items-start gap-6 md:grid-cols-12">
            {/* Left-anchored stack so the right-side "HỌC TẬP & ĐÀO TẠO" team illustration stays clear */}
            <div className="space-y-4 md:col-span-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/88 px-4 py-3.5 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:px-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Trang chủ</span>
                  </button>
                  <div>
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
              </div>

              <CustomBlocksRenderer
                blocks={siteContent.customBlocks}
                placement="exam_top"
              />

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
                        className={`group relative overflow-hidden rounded-3xl border border-white/90 bg-white/92 p-5 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1 sm:p-6 ${theme.hoverBorder}`}
                      >
                        <div
                          className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${theme.accentBar}`}
                        />
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full blur-2xl transition-transform duration-300 group-hover:scale-125 ${theme.cornerGlow}`}
                        />

                        <div className="relative pl-2">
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
            <div className="hidden md:block md:col-span-4 lg:col-span-5" />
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
    const actualQuestionCount = Math.min(
      selectedConfig.questionCount,
      matchingPool.length
    );
    const requiredCorrect = getRequiredCorrectCount(
      selectedConfig,
      actualQuestionCount
    );
    const hasShortage = matchingPool.length < selectedConfig.questionCount;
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
            onClick={() => setStage('select')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/85 bg-white/90 px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs backdrop-blur-md hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Chọn hình thức khác</span>
          </button>

          <div className="mt-4 overflow-hidden rounded-3xl border border-white/90 bg-white/94 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md">
            <div
              className={`relative overflow-hidden bg-gradient-to-r px-6 py-7 text-white sm:px-8 ${theme.bannerGradient}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"
              />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide uppercase backdrop-blur-xs">
                    <ThemeIcon className="h-3.5 w-3.5" />
                    <span>Thông tin bài thi</span>
                  </span>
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
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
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

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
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

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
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

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Nguồn đề thi
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {selectedConfig.sourceType === 'all'
                      ? 'Toàn bộ ngân hàng câu hỏi'
                      : 'Lọc theo nhóm / thẻ chuyên môn'}
                  </div>
                  {selectedConfig.sourceType === 'filtered' && (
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

              <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700">
                <p className="font-bold text-blue-900">Lưu ý khi làm bài:</p>
                <ul className="mt-1.5 list-inside list-disc space-y-1 text-slate-600">
                  <li>Thứ tự câu hỏi và các đáp án A/B/C/D được xáo trộn tự động.</li>
                  <li>
                    Đáp án đúng sẽ được ẩn trong suốt quá trình thi và hiển thị ngay sau khi nộp bài.
                  </li>
                  <li>
                    Bạn có thể nhấn <strong>Đánh dấu xem lại</strong> để tô vàng những câu chưa chắc chắn.
                  </li>
                </ul>
              </div>

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setStage('select')}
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
                  Bắt đầu thi
                </button>
              </div>
            </div>
          </div>
        </div>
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

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 sm:pb-28">
          {/* Sticky Exam Status Header */}
          <div className="sticky top-18 z-20 overflow-hidden rounded-2xl border border-white/85 bg-white/92 shadow-[0_12px_34px_-14px_rgba(15,23,42,0.16)] backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div>
                <div className="flex items-center gap-2">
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

              <div className="flex items-center gap-3">
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-base font-extrabold sm:text-lg ${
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <Send className="h-4 w-4" />
                  <span>Nộp bài</span>
                </button>
              </div>
            </div>
            <div className="h-1 w-full bg-slate-100">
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
                <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/94 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-7">
                  <div
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.accentBar}`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        Câu {currentIndex + 1} / {examQuestions.length}
                      </span>
                      <span
                        title={currentCats.join(', ')}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
                      >
                        {summarizeCategoriesLabel(currentCats)}
                      </span>
                    </div>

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

                  <h2 className="mt-5 text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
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
                          <span className="flex-1 text-base leading-relaxed font-medium">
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
              <div className="sticky top-42 rounded-3xl border border-white/90 bg-white/92 p-5 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md">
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
            </div>
          </div>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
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
          <div className="overflow-hidden rounded-3xl border border-white/90 bg-white/94 shadow-md backdrop-blur-md">
          <div
            className={`px-6 py-7 text-white sm:px-8 ${
              result.passed
                ? 'bg-gradient-to-r from-emerald-600 to-teal-700'
                : 'bg-gradient-to-r from-rose-600 to-red-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  <Award className="h-4 w-4" />
                  <span>
                    {result.timedOut ? 'Hết thời gian làm bài' : 'Đã nộp bài thi'}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  {result.passed ? 'CHÚC MỪNG: ĐẠT YÊU CẦU' : 'KẾT QUẢ: KHÔNG ĐẠT'}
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

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-6 py-4">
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
                    className="rounded-2xl border border-white/90 bg-white/94 p-5 shadow-xs backdrop-blur-md sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                          Câu {idx + 1}
                        </span>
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
                      <span className="text-xs font-medium text-slate-500">
                        {getQuestionCategories(q).join(' • ')}
                      </span>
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
                            'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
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
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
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
      </div>
    );
  }

  return null;
}
