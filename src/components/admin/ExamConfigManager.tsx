import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  Info,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { InlineSectionHeader } from './InlineSectionHeader';
import type {
  ExamConfig,
  ExamSourceType,
  ExamTrackOption,
  PassRuleType,
  Question,
  SiteContentConfig,
  TaxonomyMatchMode,
} from '../../types/quiz';
import {
  buildDefaultTeamTracks,
  extractUniqueCategoriesAndTags,
  getMatchingQuestionsForConfig,
  getRequiredCorrectCount,
} from '../../utils/examGenerator';

interface ExamConfigManagerProps {
  configs: ExamConfig[];
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveSiteContent: (content: SiteContentConfig) => boolean;
  onSaveConfig: (config: ExamConfig) => void;
  onDeleteConfig: (id: string) => void;
  onDeleteAllConfigs: () => void;
}

interface ConfigFormState {
  id?: string;
  name: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  sourceType: ExamSourceType;
  sourceCategories: string[];
  categoryMatchMode: TaxonomyMatchMode;
  sourceTags: string[];
  tagMatchMode: TaxonomyMatchMode;
  tracks: ExamTrackOption[];
  passRuleType: PassRuleType;
  passValue: number;
  isActive: boolean;
}

const DEFAULT_CONFIG_FORM: ConfigFormState = {
  name: '',
  description: '',
  questionCount: 10,
  durationMinutes: 15,
  sourceType: 'all',
  sourceCategories: [],
  categoryMatchMode: 'any',
  sourceTags: [],
  tagMatchMode: 'any',
  tracks: [],
  passRuleType: 'percent',
  passValue: 70,
  isActive: true,
};

export function ExamConfigManager({
  configs,
  questions,
  categories,
  tags,
  siteContent,
  onSaveSiteContent,
  onSaveConfig,
  onDeleteConfig,
  onDeleteAllConfigs,
}: ExamConfigManagerProps) {
  const { categories: questionCategories, tags: questionTags } = useMemo(
    () => extractUniqueCategoriesAndTags(questions),
    [questions]
  );

  const availableCategories = useMemo(
    () => Array.from(new Set([...categories, ...questionCategories])),
    [categories, questionCategories]
  );

  const availableTags = useMemo(
    () => Array.from(new Set([...tags, ...questionTags])),
    [tags, questionTags]
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] =
    useState<ConfigFormState>(DEFAULT_CONFIG_FORM);

  // Inline edit state for Exam page headings & notes shown to Learners
  const [isEditingExamNotes, setIsEditingExamNotes] = useState(false);
  const [examTitleDraft, setExamTitleDraft] = useState('');
  const [examSubtitleDraft, setExamSubtitleDraft] = useState('');
  const [examSelectNoteDraft, setExamSelectNoteDraft] = useState('');
  const [examActiveNoteDraft, setExamActiveNoteDraft] = useState('');
  const [examResultNoteDraft, setExamResultNoteDraft] = useState('');

  const openCreateModal = () => {
    setFormState(DEFAULT_CONFIG_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (cfg: ExamConfig) => {
    setFormState({
      id: cfg.id,
      name: cfg.name,
      description: cfg.description,
      questionCount: cfg.questionCount,
      durationMinutes: cfg.durationMinutes,
      sourceType: cfg.sourceType,
      sourceCategories: cfg.sourceCategories,
      categoryMatchMode: cfg.categoryMatchMode ?? 'any',
      sourceTags: cfg.sourceTags,
      tagMatchMode: cfg.tagMatchMode ?? 'any',
      tracks: cfg.tracks ?? [],
      passRuleType: cfg.passRuleType,
      passValue: cfg.passValue,
      isActive: cfg.isActive,
    });
    setIsModalOpen(true);
  };

  const handleToggleActive = (cfg: ExamConfig) => {
    onSaveConfig({
      ...cfg,
      isActive: !cfg.isActive,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleCategorySelection = (cat: string) => {
    setFormState((prev) => ({
      ...prev,
      sourceCategories: prev.sourceCategories.includes(cat)
        ? prev.sourceCategories.filter((c) => c !== cat)
        : [...prev.sourceCategories, cat],
    }));
  };

  const toggleTagSelection = (tag: string) => {
    setFormState((prev) => ({
      ...prev,
      sourceTags: prev.sourceTags.includes(tag)
        ? prev.sourceTags.filter((t) => t !== tag)
        : [...prev.sourceTags, tag],
    }));
  };

  const previewMatchingPool = useMemo(() => {
    return getMatchingQuestionsForConfig(questions, {
      sourceType: formState.sourceType,
      sourceCategories: formState.sourceCategories,
      categoryMatchMode: formState.categoryMatchMode,
      sourceTags: formState.sourceTags,
      tagMatchMode: formState.tagMatchMode,
    });
  }, [
    questions,
    formState.sourceType,
    formState.sourceCategories,
    formState.categoryMatchMode,
    formState.sourceTags,
    formState.tagMatchMode,
  ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const existing = formState.id
      ? configs.find((c) => c.id === formState.id)
      : undefined;

    const payload: ExamConfig = {
      ...(existing ?? {}),
      id: formState.id || `exam-${Date.now()}`,
      name: formState.name.trim(),
      description: formState.description.trim(),
      questionCount: Math.max(1, Number(formState.questionCount) || 1),
      durationMinutes: Math.max(1, Number(formState.durationMinutes) || 1),
      sourceType: formState.sourceType,
      sourceCategories:
        formState.sourceType === 'all' ? [] : formState.sourceCategories,
      categoryMatchMode:
        formState.sourceType === 'all' ? 'any' : formState.categoryMatchMode,
      sourceTags: formState.sourceType === 'all' ? [] : formState.sourceTags,
      tagMatchMode:
        formState.sourceType === 'all' ? 'any' : formState.tagMatchMode,
      tracks: formState.tracks,
      passRuleType: formState.passRuleType,
      passValue:
        formState.passRuleType === 'percent'
          ? Math.min(100, Math.max(1, Number(formState.passValue) || 1))
          : Math.max(1, Number(formState.passValue) || 1),
      isActive: formState.isActive,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    onSaveConfig(payload);
    setIsModalOpen(false);
  };

  return (
    <div>
      {/* Header with Inline Editable Heading & Note */}
      <InlineSectionHeader
        title={siteContent.adminExamsTitle}
        countSuffix={`(${configs.length})`}
        description={siteContent.adminExamsNote}
        onSave={(nextTitle, nextDesc) =>
          onSaveSiteContent({
            ...siteContent,
            adminExamsTitle: nextTitle,
            adminExamsNote: nextDesc,
          })
        }
        actions={
          <>
          {configs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Bạn có chắc chắn muốn xóa toàn bộ ${configs.length} hình thức thi thử?`
                  )
                ) {
                  onDeleteAllConfigs();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 sm:text-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa tất cả</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo hình thức thi mới</span>
          </button>
          </>
        }
      />

      {/* Inline Editable Exam Page Headings & Notes */}
      <div className="evn-orbit-card evn-orbit-amber evn-orbit-sm mt-4 rounded-2xl border bg-amber-50/50 p-4">
        <span aria-hidden="true" className="evn-orbit-ring" />
        {isEditingExamNotes ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveSiteContent({
                ...siteContent,
                examSelectTitle:
                  examTitleDraft.trim() || siteContent.examSelectTitle,
                examSelectSubtitle: examSubtitleDraft.trim(),
                examSelectNote: examSelectNoteDraft.trim(),
                examActiveNote: examActiveNoteDraft.trim(),
                examResultNote: examResultNoteDraft.trim(),
              });
              setIsEditingExamNotes(false);
            }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Chỉnh sửa tiêu đề &amp; ghi chú hiển thị cho Người học ở Trang Thi thử
              </span>
              <button
                type="button"
                onClick={() => setIsEditingExamNotes(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề trang chọn đề Thi thử *
                </label>
                <input
                  type="text"
                  required
                  value={examTitleDraft}
                  onChange={(e) => setExamTitleDraft(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mô tả ngắn đầu trang (để trống để ẩn)
                </label>
                <input
                  type="text"
                  value={examSubtitleDraft}
                  onChange={(e) => setExamSubtitleDraft(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú trang chọn đề thi
                </label>
                <textarea
                  rows={2}
                  value={examSelectNoteDraft}
                  onChange={(e) => setExamSelectNoteDraft(e.target.value)}
                  placeholder="Để trống để ẩn..."
                  className="w-full rounded-xl border border-amber-200 bg-white p-2 text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú khi đang làm bài
                </label>
                <textarea
                  rows={2}
                  value={examActiveNoteDraft}
                  onChange={(e) => setExamActiveNoteDraft(e.target.value)}
                  placeholder="Để trống để ẩn..."
                  className="w-full rounded-xl border border-amber-200 bg-white p-2 text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú màn hình kết quả
                </label>
                <textarea
                  rows={2}
                  value={examResultNoteDraft}
                  onChange={(e) => setExamResultNoteDraft(e.target.value)}
                  placeholder="Để trống để ẩn..."
                  className="w-full rounded-xl border border-amber-200 bg-white p-2 text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingExamNotes(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                <Check className="h-3.5 w-3.5" />
                Lưu thay đổi
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-2 text-xs text-slate-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0 space-y-0.5">
                <div className="font-bold text-slate-900">
                  Tiêu đề &amp; Ghi chú trang Thi thử: &ldquo;{siteContent.examSelectTitle}&rdquo;
                </div>
                <p className="text-slate-600">
                  {siteContent.examSelectNote ||
                    siteContent.examSelectSubtitle ||
                    '(Chưa có ghi chú thêm)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setExamTitleDraft(siteContent.examSelectTitle);
                setExamSubtitleDraft(siteContent.examSelectSubtitle);
                setExamSelectNoteDraft(siteContent.examSelectNote);
                setExamActiveNoteDraft(siteContent.examActiveNote);
                setExamResultNoteDraft(siteContent.examResultNote);
                setIsEditingExamNotes(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Sửa đề mục / ghi chú Thi thử</span>
            </button>
          </div>
        )}
      </div>

      {/* Config Cards */}
      {configs.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Chưa có hình thức thi thử nào. Nhấn "Tạo hình thức thi mới" để thiết lập đề thi.
        </div>
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
        {configs.map((cfg) => {
          const matchingPool = getMatchingQuestionsForConfig(questions, cfg);
          const actualCount = Math.min(cfg.questionCount, matchingPool.length);
          const requiredCorrect = getRequiredCorrectCount(cfg, actualCount);
          const hasPoolWarning = matchingPool.length < cfg.questionCount;

          return (
            <div
              key={cfg.id}
              className={`evn-orbit-card ${cfg.isActive ? 'evn-orbit-spectrum' : 'evn-orbit-blue'} evn-orbit-sm flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition-all ${
                cfg.isActive
                  ? 'bg-white'
                  : 'bg-slate-50/80 opacity-80'
              }`}
            >
              <span aria-hidden="true" className="evn-orbit-ring" />
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          cfg.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {cfg.isActive ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Đang bật
                          </>
                        ) : (
                          'Đã tạm tắt'
                        )}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        Nguồn khả dụng: {matchingPool.length} câu
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold text-slate-900">
                      {cfg.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(cfg)}
                    title={cfg.isActive ? 'Tắt hình thức này' : 'Bật hình thức này'}
                    className={`rounded-lg border p-2 transition-colors ${
                      cfg.isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <Power className="h-4 w-4" />
                  </button>
                </div>

                {cfg.description && (
                  <p className="mt-1.5 text-sm text-slate-600">
                    {cfg.description}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                  <div>
                    <div className="text-slate-500">Số câu / đề</div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900">
                      {cfg.questionCount} câu
                    </div>
                  </div>
                  <div className="border-x border-slate-200">
                    <div className="text-slate-500">Thời gian</div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900">
                      {cfg.durationMinutes} phút
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Mức đạt</div>
                    <div className="mt-0.5 text-sm font-bold text-emerald-700">
                      {cfg.passRuleType === 'percent'
                        ? `${cfg.passValue}% (${requiredCorrect} câu)`
                        : `${requiredCorrect} câu`}
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-xs text-slate-600">
                  <strong>Nguồn lấy câu hỏi:</strong>{' '}
                  {cfg.sourceType === 'all' ? (
                    <span>Toàn bộ ngân hàng câu hỏi</span>
                  ) : (
                    <span>
                      {[
                        ...cfg.sourceCategories.map((c) => `Nhóm: ${c}`),
                        ...cfg.sourceTags.map((t) => `Thẻ: ${t}`),
                      ].join(' • ') || 'Tất cả (chưa chọn bộ lọc)'}
                    </span>
                  )}
                </div>

                {hasPoolWarning && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Nguồn hiện có {matchingPool.length} câu, ít hơn mức cấu hình ({cfg.questionCount} câu).
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => openEditModal(cfg)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Bạn có chắc chắn muốn xóa hình thức thi "${cfg.name}"?`
                      )
                    ) {
                      onDeleteConfig(cfg.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa</span>
                </button>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* Create / Edit Config Modal */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
            onClick={() => setIsModalOpen(false)}
          >
            <div
              className="flex max-h-[calc(100dvh-20px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  {formState.id
                    ? 'Chỉnh sửa hình thức thi thử'
                    : 'Tạo hình thức thi thử mới'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <div className="max-h-[calc(100dvh-145px)] flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Tên hình thức thi *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, name: e.target.value }))
                  }
                  placeholder="VD: Thi nâng bậc 4 lên bậc 5"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, description: e.target.value }))
                  }
                  placeholder="Mô tả mục đích và đối tượng của kỳ thi..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Số lượng câu hỏi trong 1 đề *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={formState.questionCount}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        questionCount: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Thời gian làm bài (phút) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    required
                    value={formState.durationMinutes}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        durationMinutes: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Pass Threshold */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Mức điểm / số câu tối thiểu để Đạt
                </label>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <select
                    value={formState.passRuleType}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        passRuleType: e.target.value as PassRuleType,
                        passValue: e.target.value === 'percent' ? 70 : Math.min(s.questionCount, 7),
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="percent">Theo tỷ lệ phần trăm (%)</option>
                    <option value="count">Theo số câu trả lời đúng</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={
                        formState.passRuleType === 'percent'
                          ? 100
                          : Math.max(1, formState.questionCount)
                      }
                      required
                      value={formState.passValue}
                      onChange={(e) =>
                        setFormState((s) => ({
                          ...s,
                          passValue: Number(e.target.value),
                        }))
                      }
                      className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <span className="text-sm font-medium text-slate-600">
                      {formState.passRuleType === 'percent' ? '%' : 'câu đúng'}
                    </span>
                  </div>

                  <span className="text-xs text-emerald-700">
                    (Tương đương tối thiểu{' '}
                    <strong>
                      {getRequiredCorrectCount(
                        {
                          passRuleType: formState.passRuleType,
                          passValue: formState.passValue,
                        },
                        Math.max(1, formState.questionCount)
                      )}
                      /{Math.max(1, formState.questionCount)}
                    </strong>{' '}
                    câu)
                  </span>
                </div>
              </div>

              {/* Question Source Selection */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Nguồn lấy câu hỏi
                  </label>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      previewMatchingPool.length >= formState.questionCount
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Khớp {previewMatchingPool.length} câu trong ngân hàng
                  </span>
                </div>

                <div className="mt-2.5 flex gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                    <input
                      type="radio"
                      name="sourceType"
                      checked={formState.sourceType === 'all'}
                      onChange={() =>
                        setFormState((s) => ({ ...s, sourceType: 'all' }))
                      }
                      className="accent-blue-700"
                    />
                    Toàn bộ ngân hàng
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                    <input
                      type="radio"
                      name="sourceType"
                      checked={formState.sourceType === 'filtered'}
                      onChange={() =>
                        setFormState((s) => ({ ...s, sourceType: 'filtered' }))
                      }
                      className="accent-blue-700"
                    />
                    Chọn theo nhóm / thẻ
                  </label>
                </div>

                {formState.sourceType === 'filtered' && (
                  <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-600">
                          {siteContent.categoryLabel} (có thể chọn nhiều mục — bỏ trống = lấy mọi mục):
                        </p>
                        {formState.sourceCategories.length >= 2 && (
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  categoryMatchMode: 'any',
                                }))
                              }
                              className={`rounded-md px-2 py-0.5 ${
                                formState.categoryMatchMode === 'any'
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Khớp 1 mục
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  categoryMatchMode: 'all',
                                }))
                              }
                              className={`rounded-md px-2 py-0.5 ${
                                formState.categoryMatchMode === 'all'
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Khớp đủ {formState.sourceCategories.length} mục
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {availableCategories.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            Chưa có {siteContent.categoryLabel.toLowerCase()} nào.
                          </span>
                        ) : (
                          availableCategories.map((cat) => {
                            const active =
                              formState.sourceCategories.includes(cat);
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => toggleCategorySelection(cat)}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? 'border-blue-600 bg-blue-600 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {active ? `✓ ${cat}` : cat}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-600">
                          {siteContent.tagLabel} (có thể chọn nhiều thẻ — bỏ trống = lấy mọi thẻ):
                        </p>
                        {formState.sourceTags.length >= 2 && (
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  tagMatchMode: 'any',
                                }))
                              }
                              className={`rounded-md px-2 py-0.5 ${
                                formState.tagMatchMode === 'any'
                                  ? 'bg-amber-500 text-white'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Khớp 1 thẻ
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  tagMatchMode: 'all',
                                }))
                              }
                              className={`rounded-md px-2 py-0.5 ${
                                formState.tagMatchMode === 'all'
                                  ? 'bg-amber-500 text-white'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Khớp đủ {formState.sourceTags.length} thẻ
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {availableTags.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            Chưa có {siteContent.tagLabel.toLowerCase()} nào.
                          </span>
                        ) : (
                          availableTags.map((tag) => {
                            const active = formState.sourceTags.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleTagSelection(tag)}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? 'border-amber-500 bg-amber-500 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {active ? `✓ ${tag}` : tag}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Team Sub-options (Tracks) inside this Exam */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Các đội / lựa chọn con khi chọn hình thức này ({formState.tracks.length})
                    </label>
                    <p className="text-[11px] text-slate-500">
                      VD: 1 - Đội Thi công sửa chữa điện nóng, 2 - Đội Xây lắp/ Quản lý vận hành
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {formState.tracks.length === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormState((s) => ({
                            ...s,
                            tracks: buildDefaultTeamTracks({
                              sourceType: s.sourceType,
                              sourceCategories: s.sourceCategories,
                              categoryMatchMode: s.categoryMatchMode,
                              sourceTags: s.sourceTags,
                              tagMatchMode: s.tagMatchMode,
                            }),
                          }))
                        }
                        className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"
                      >
                        + Tạo 2 đội mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setFormState((s) => ({
                          ...s,
                          tracks: [
                            ...s.tracks,
                            {
                              id: `track-${Date.now()}`,
                              name: `Đội thi #${s.tracks.length + 1}`,
                              description: '',
                              sourceType: 'filtered',
                              sourceCategories: [],
                              categoryMatchMode: 'any',
                              sourceTags: s.sourceTags,
                              tagMatchMode: s.tagMatchMode,
                              excludeCategories: [],
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-200"
                    >
                      <Plus className="h-3 w-3" /> Thêm đội
                    </button>
                  </div>
                </div>

                {formState.tracks.length > 0 && (
                  <div className="space-y-3">
                    {formState.tracks.map((track, tIdx) => {
                      const trackMatchCount = getMatchingQuestionsForConfig(
                        questions,
                        track
                      ).length;

                      const toggleTrackCategory = (cat: string) => {
                        setFormState((s) => ({
                          ...s,
                          tracks: s.tracks.map((tr, i) => {
                            if (i !== tIdx) return tr;
                            const nextCats = tr.sourceCategories.includes(cat)
                              ? tr.sourceCategories.filter((c) => c !== cat)
                              : [...tr.sourceCategories, cat];
                            return {
                              ...tr,
                              sourceType:
                                nextCats.length > 0 || tr.sourceTags.length > 0
                                  ? 'filtered'
                                  : 'all',
                              sourceCategories: nextCats,
                            };
                          }),
                        }));
                      };

                      const toggleTrackExclude = (cat: string) => {
                        setFormState((s) => ({
                          ...s,
                          tracks: s.tracks.map((tr, i) => {
                            if (i !== tIdx) return tr;
                            const current = tr.excludeCategories ?? [];
                            const next = current.includes(cat)
                              ? current.filter((c) => c !== cat)
                              : [...current, cat];
                            return { ...tr, excludeCategories: next };
                          }),
                        }));
                      };

                      return (
                        <div
                          key={track.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Lựa chọn #{tIdx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Khớp {trackMatchCount} câu
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setFormState((s) => ({
                                    ...s,
                                    tracks: s.tracks.filter((_, i) => i !== tIdx),
                                  }))
                                }
                                className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-100"
                              >
                                Xóa đội
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              required
                              value={track.name}
                              onChange={(e) =>
                                setFormState((s) => ({
                                  ...s,
                                  tracks: s.tracks.map((tr, i) =>
                                    i === tIdx
                                      ? { ...tr, name: e.target.value }
                                      : tr
                                  ),
                                }))
                              }
                              placeholder="Tên đội thi..."
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                            />
                            <input
                              type="text"
                              value={track.description || ''}
                              onChange={(e) =>
                                setFormState((s) => ({
                                  ...s,
                                  tracks: s.tracks.map((tr, i) =>
                                    i === tIdx
                                      ? { ...tr, description: e.target.value }
                                      : tr
                                  ),
                                }))
                              }
                              placeholder="Mô tả ngắn..."
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                            />
                          </div>

                          <div className="grid gap-2 sm:grid-cols-3">
                            <div>
                              <label className="mb-0.5 block text-[11px] font-semibold text-slate-500">
                                Số câu riêng (trống = mặc định)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={200}
                                value={track.questionCount ?? ''}
                                placeholder={String(formState.questionCount)}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    tracks: s.tracks.map((tr, i) =>
                                      i === tIdx
                                        ? {
                                            ...tr,
                                            questionCount:
                                              e.target.value === ''
                                                ? undefined
                                                : Math.max(
                                                    1,
                                                    Number(e.target.value)
                                                  ),
                                          }
                                        : tr
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="mb-0.5 block text-[11px] font-semibold text-slate-500">
                                Thời gian riêng (phút)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={240}
                                value={track.durationMinutes ?? ''}
                                placeholder={String(formState.durationMinutes)}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    tracks: s.tracks.map((tr, i) =>
                                      i === tIdx
                                        ? {
                                            ...tr,
                                            durationMinutes:
                                              e.target.value === ''
                                                ? undefined
                                                : Math.max(
                                                    1,
                                                    Number(e.target.value)
                                                  ),
                                          }
                                        : tr
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="mb-0.5 block text-[11px] font-semibold text-slate-500">
                                Điểm đạt riêng
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={200}
                                value={track.passValue ?? ''}
                                placeholder={String(formState.passValue)}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    tracks: s.tracks.map((tr, i) =>
                                      i === tIdx
                                        ? {
                                            ...tr,
                                            passValue:
                                              e.target.value === ''
                                                ? undefined
                                                : Math.max(
                                                    1,
                                                    Number(e.target.value)
                                                  ),
                                          }
                                        : tr
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                              />
                            </div>
                          </div>

                          {track.sections && track.sections.length > 0 && (
                            <div className="space-y-1.5 rounded-lg border border-amber-200/80 bg-amber-50/50 p-2.5">
                              <p className="text-[11px] font-bold text-amber-900">
                                Các phần thi ({track.sections.length}):
                              </p>
                              {track.sections.map((sec, sIdx) => (
                                <div
                                  key={sec.id}
                                  className="grid gap-2 sm:grid-cols-12 sm:items-center"
                                >
                                  <input
                                    type="text"
                                    required
                                    value={sec.title}
                                    onChange={(e) =>
                                      setFormState((s) => ({
                                        ...s,
                                        tracks: s.tracks.map((tr, i) =>
                                          i === tIdx
                                            ? {
                                                ...tr,
                                                sections: (tr.sections ?? []).map(
                                                  (sc, j) =>
                                                    j === sIdx
                                                      ? {
                                                          ...sc,
                                                          title: e.target.value,
                                                        }
                                                      : sc
                                                ),
                                              }
                                            : tr
                                        ),
                                      }))
                                    }
                                    className="rounded-md border border-amber-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-900 sm:col-span-8"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    max={200}
                                    value={sec.questionCount ?? ''}
                                    placeholder="Số câu"
                                    onChange={(e) =>
                                      setFormState((s) => ({
                                        ...s,
                                        tracks: s.tracks.map((tr, i) =>
                                          i === tIdx
                                            ? {
                                                ...tr,
                                                sections: (tr.sections ?? []).map(
                                                  (sc, j) =>
                                                    j === sIdx
                                                      ? {
                                                          ...sc,
                                                          questionCount:
                                                            e.target.value === ''
                                                              ? undefined
                                                              : Math.max(
                                                                  0,
                                                                  Number(
                                                                    e.target.value
                                                                  )
                                                                ),
                                                        }
                                                      : sc
                                                ),
                                              }
                                            : tr
                                        ),
                                      }))
                                    }
                                    className="rounded-md border border-amber-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-900 sm:col-span-4"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Lấy từ {siteContent.categoryLabel.toLowerCase()} (bỏ trống = mọi nhóm):
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {availableCategories.map((cat) => {
                                const active =
                                  track.sourceCategories.includes(cat);
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => toggleTrackCategory(cat)}
                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                      active
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    {active ? `✓ ${cat}` : cat}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Loại trừ nhóm (tùy chọn, VD: Hotline):
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {availableCategories.map((cat) => {
                                const excluded = (
                                  track.excludeCategories ?? []
                                ).includes(cat);
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => toggleTrackExclude(cat)}
                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                      excluded
                                        ? 'border-rose-500 bg-rose-500 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    {excluded ? `✕ ${cat}` : cat}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 accent-emerald-600"
                />
                Kích hoạt hình thức thi này để Người học có thể chọn ngay
              </label>
              </div>

              <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-100 bg-slate-50/90 px-4 py-3 sm:px-6 sm:py-3.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  {formState.id ? 'Lưu cấu hình' : 'Tạo hình thức thi'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
