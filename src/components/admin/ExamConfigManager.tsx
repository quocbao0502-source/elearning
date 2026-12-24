import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ExamConfig,
  ExamSourceType,
  PassRuleType,
  Question,
  SiteContentConfig,
} from '../../types/quiz';
import {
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
  sourceTags: string[];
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
  sourceTags: [],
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
      sourceTags: cfg.sourceTags,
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
      sourceTags: formState.sourceTags,
    });
  }, [questions, formState.sourceType, formState.sourceCategories, formState.sourceTags]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const existing = formState.id
      ? configs.find((c) => c.id === formState.id)
      : undefined;

    const payload: ExamConfig = {
      id: formState.id || `exam-${Date.now()}`,
      name: formState.name.trim(),
      description: formState.description.trim(),
      questionCount: Math.max(1, Number(formState.questionCount) || 1),
      durationMinutes: Math.max(1, Number(formState.durationMinutes) || 1),
      sourceType: formState.sourceType,
      sourceCategories:
        formState.sourceType === 'all' ? [] : formState.sourceCategories,
      sourceTags: formState.sourceType === 'all' ? [] : formState.sourceTags,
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Cấu hình hình thức Thi thử ({configs.length})
          </h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Thiết lập đề thi mẫu (Giữ bậc, Nâng bậc...), số câu, thời gian, nguồn câu hỏi và mức đạt
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        </div>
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
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition-all ${
                cfg.isActive
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-200 bg-slate-50/80 opacity-80'
              }`}
            >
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
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                      <p className="mb-1.5 text-xs font-semibold text-slate-600">
                        {siteContent.categoryLabel} (bỏ trống = lấy mọi mục):
                      </p>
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
                                {cat}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-slate-600">
                        {siteContent.tagLabel} (bỏ trống = lấy mọi thẻ):
                      </p>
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
                                {tag}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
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

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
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
        </div>
      )}
    </div>
  );
}
