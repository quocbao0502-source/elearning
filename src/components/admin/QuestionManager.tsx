import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Square,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { OptionKey, Question, SiteContentConfig } from '../../types/quiz';
import {
  downloadTemplateFile,
  exportQuestionsToExcel,
  parseQuestionImportFile,
  type ParsedImportRow,
} from '../../utils/excel';
import { extractUniqueCategoriesAndTags } from '../../utils/examGenerator';
import { MediaInputField } from './MediaInputField';

interface QuestionManagerProps {
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveQuestion: (question: Question) => void;
  onBulkAddQuestions: (newQuestions: Question[]) => void;
  onDeleteQuestion: (id: string) => void;
  onBulkDeleteQuestions: (ids: string[]) => void;
  onBulkChangeCategory: (ids: string[], newCategory: string) => void;
  onDeleteAllQuestions: () => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

interface QuestionFormState {
  id?: string;
  content: string;
  imageUrl: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: OptionKey;
  explanation: string;
  category: string;
  tagsText: string;
}

function buildEmptyForm(defaultCategory: string, defaultTag: string): QuestionFormState {
  return {
    content: '',
    imageUrl: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
    explanation: '',
    category: defaultCategory,
    tagsText: defaultTag,
  };
}

export function QuestionManager({
  questions,
  categories,
  tags,
  siteContent,
  onSaveQuestion,
  onBulkAddQuestions,
  onDeleteQuestion,
  onBulkDeleteQuestions,
  onBulkChangeCategory,
  onDeleteAllQuestions,
}: QuestionManagerProps) {
  const { categories: questionCategories, tags: questionTags } = useMemo(
    () => extractUniqueCategoriesAndTags(questions),
    [questions]
  );

  const filterCategories = useMemo(
    () => Array.from(new Set([...categories, ...questionCategories])),
    [categories, questionCategories]
  );

  const filterTags = useMemo(
    () => Array.from(new Set([...tags, ...questionTags])),
    [tags, questionTags]
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('ALL');

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetCategory, setBulkTargetCategory] = useState<string>('');

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formState, setFormState] = useState<QuestionFormState>(() =>
    buildEmptyForm(categories[0] ?? '', tags[0] ?? '')
  );

  // Import modal state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportRow[] | null>(null);
  const [importError, setImportError] = useState<string>('');
  const [importFileName, setImportFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      const catOk =
        categoryFilter === 'ALL' || item.category === categoryFilter;
      const tagOk = tagFilter === 'ALL' || item.tags.includes(tagFilter);
      if (!catOk || !tagOk) return false;
      if (!qLower) return true;

      return (
        item.content.toLowerCase().includes(qLower) ||
        item.options.A.toLowerCase().includes(qLower) ||
        item.options.B.toLowerCase().includes(qLower) ||
        item.options.C.toLowerCase().includes(qLower) ||
        item.options.D.toLowerCase().includes(qLower) ||
        (item.explanation && item.explanation.toLowerCase().includes(qLower))
      );
    });
  }, [questions, searchQuery, categoryFilter, tagFilter]);

  const openCreateModal = () => {
    setFormState(buildEmptyForm(categories[0] ?? '', tags[0] ?? ''));
    setIsFormOpen(true);
  };

  const openEditModal = (q: Question) => {
    setFormState({
      id: q.id,
      content: q.content,
      imageUrl: q.imageUrl || '',
      optionA: q.options.A,
      optionB: q.options.B,
      optionC: q.options.C,
      optionD: q.options.D,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      category: q.category,
      tagsText: q.tags.join(', '),
    });
    setIsFormOpen(true);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const parsedTags = formState.tagsText
      .split(/[,;|]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const existing = formState.id
      ? questions.find((q) => q.id === formState.id)
      : undefined;

    const payload: Question = {
      id: formState.id || `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: formState.content.trim(),
      imageUrl: formState.imageUrl.trim() || undefined,
      options: {
        A: formState.optionA.trim(),
        B: formState.optionB.trim(),
        C: formState.optionC.trim(),
        D: formState.optionD.trim(),
      },
      correctAnswer: formState.correctAnswer,
      explanation: formState.explanation.trim() || undefined,
      category: formState.category.trim() || 'Chưa phân loại',
      tags: parsedTags,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    onSaveQuestion(payload);
    setIsFormOpen(false);
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError('');
    setImportRows(null);
    setImportFileName(file.name);

    try {
      const parsed = await parseQuestionImportFile(file);
      setImportRows(parsed);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Không thể đọc file. Vui lòng kiểm tra lại định dạng Excel hoặc CSV.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const validImportQuestions = useMemo(
    () => (importRows ? importRows.filter((r) => r.question && !r.error) : []),
    [importRows]
  );

  const invalidImportRows = useMemo(
    () => (importRows ? importRows.filter((r) => r.error) : []),
    [importRows]
  );

  const handleConfirmImport = () => {
    if (validImportQuestions.length === 0) return;
    const now = new Date().toISOString();
    const toAdd: Question[] = validImportQuestions.map((row, index) => ({
      ...row.question!,
      id: `q-imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: now,
      updatedAt: now,
    }));

    onBulkAddQuestions(toAdd);
    setIsImportOpen(false);
    setImportRows(null);
    setImportFileName('');
  };

  const handleAppendQuickTag = (tag: string) => {
    const current = formState.tagsText
      .split(/[,;|]/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (current.includes(tag)) return;
    setFormState((prev) => ({
      ...prev,
      tagsText: [...current, tag].join(', '),
    }));
  };

  const visibleSelectedCount = useMemo(() => {
    const visibleSet = new Set(filteredQuestions.map((q) => q.id));
    return selectedIds.filter((id) => visibleSet.has(id)).length;
  }, [filteredQuestions, selectedIds]);

  const allVisibleSelected =
    filteredQuestions.length > 0 &&
    visibleSelectedCount === filteredQuestions.length;

  const toggleSelectQuestion = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredQuestions.map((q) => q.id);
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa ${selectedIds.length} câu hỏi đã chọn khỏi ngân hàng?`
      )
    ) {
      onBulkDeleteQuestions(selectedIds);
      setSelectedIds([]);
    }
  };

  const handleBulkApplyCategory = () => {
    const target = bulkTargetCategory.trim();
    if (selectedIds.length === 0 || !target) return;
    onBulkChangeCategory(selectedIds, target);
    setSelectedIds([]);
    setBulkTargetCategory('');
  };

  return (
    <div>
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Ngân hàng câu hỏi ({questions.length} câu)
          </h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Thêm mới, chỉnh sửa, chọn nhiều để xóa/chuyển nhóm hoặc nhập từ Excel (.xlsx) / CSV
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTemplateFile('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>File mẫu (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadTemplateFile('csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>File mẫu (.csv)</span>
          </button>

          <button
            type="button"
            onClick={() => exportQuestionsToExcel(questions)}
            disabled={questions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportRows(null);
              setImportError('');
              setImportFileName('');
              setIsImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 sm:text-sm"
          >
            <Upload className="h-4 w-4" />
            <span>Import Excel/CSV</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm câu hỏi</span>
          </button>

          {questions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Bạn có chắc chắn muốn XÓA TOÀN BỘ ${questions.length} câu hỏi trong ngân hàng?`
                  )
                ) {
                  onDeleteAllQuestions();
                  setSelectedIds([]);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 sm:text-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa tất cả</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm nội dung câu hỏi, đáp án, giải thích..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">{siteContent.categoryAllLabel}</option>
            {filterCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">{siteContent.tagAllLabel}</option>
            {filterTags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {filteredQuestions.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <button
            type="button"
            onClick={toggleSelectAllVisible}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-blue-700 sm:text-sm"
          >
            {allVisibleSelected ? (
              <CheckSquare className="h-4 w-4 text-blue-700" />
            ) : (
              <Square className="h-4 w-4 text-slate-400" />
            )}
            <span>
              {allVisibleSelected
                ? `Bỏ chọn tất cả (${filteredQuestions.length} câu đang hiển thị)`
                : `Chọn tất cả đang hiển thị (${filteredQuestions.length} câu)`}
            </span>
          </button>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                Đã chọn {selectedIds.length} câu
              </span>

              <div className="flex items-center gap-1.5">
                <select
                  value={bulkTargetCategory}
                  onChange={(e) => setBulkTargetCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Chuyển sang nhóm --</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Chưa phân loại">Chưa phân loại</option>
                </select>
                <button
                  type="button"
                  disabled={!bulkTargetCategory}
                  onClick={handleBulkApplyCategory}
                  className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Áp dụng
                </button>
              </div>

              <button
                type="button"
                onClick={handleBulkDeleteSelected}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa đã chọn</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Question List */}
      <div className="mt-4 space-y-3">
        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            {questions.length === 0
              ? 'Ngân hàng câu hỏi đang trống. Nhấn "Thêm câu hỏi" hoặc "Import Excel/CSV" để thêm nội dung mới.'
              : 'Không có câu hỏi nào phù hợp với từ khóa / bộ lọc.'}
          </div>
        ) : (
          filteredQuestions.map((q, index) => {
            const isSelected = selectedIds.includes(q.id);
            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-4 shadow-xs transition-colors sm:p-5 ${
                  isSelected
                    ? 'border-blue-400 bg-blue-50/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleSelectQuestion(q.id)}
                      className="mt-0.5 shrink-0 text-slate-400 hover:text-blue-700"
                      title={isSelected ? 'Bỏ chọn' : 'Chọn câu hỏi'}
                    >
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-blue-700" />
                      ) : (
                        <Square className="h-5 w-5" />
                      )}
                    </button>

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                          #{index + 1}
                        </span>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                          {q.category}
                        </span>
                        {q.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <p className="mt-2.5 text-base font-semibold text-slate-900">
                        {q.content}
                      </p>

                      {q.imageUrl && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                          <img
                            src={q.imageUrl}
                            alt="Hình minh họa câu hỏi"
                            className="max-h-48 w-auto rounded-lg object-contain"
                          />
                        </div>
                      )}

                      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        {OPTION_KEYS.map((key) => {
                          const isCorrect = q.correctAnswer === key;
                          return (
                            <div
                              key={key}
                              className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
                                isCorrect
                                  ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-950'
                                  : 'border-slate-100 bg-slate-50 text-slate-600'
                              }`}
                            >
                              <span className="font-bold">{key}.</span>
                              <span className="flex-1">{q.options[key]}</span>
                            </div>
                          );
                        })}
                      </div>

                      {q.explanation && (
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                          <strong className="text-slate-700">Giải thích:</strong>{' '}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Bạn có chắc chắn muốn xóa câu hỏi này khỏi ngân hàng?'
                          )
                        ) {
                          onDeleteQuestion(q.id);
                          setSelectedIds((prev) =>
                            prev.filter((id) => id !== q.id)
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Question Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {formState.id ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Nội dung câu hỏi *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formState.content}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, content: e.target.value }))
                  }
                  placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <MediaInputField
                label="Hình ảnh / Ảnh động minh họa câu hỏi (tùy chọn)"
                value={formState.imageUrl}
                onChange={(url) =>
                  setFormState((s) => ({ ...s, imageUrl: url }))
                }
                previewHeightClass="max-h-32"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {(['A', 'B', 'C', 'D'] as const).map((key) => {
                  const field = `option${key}` as
                    | 'optionA'
                    | 'optionB'
                    | 'optionC'
                    | 'optionD';
                  return (
                    <div key={key}>
                      <label className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <span>Đáp án {key} *</span>
                        <label className="flex cursor-pointer items-center gap-1 text-[11px] font-bold text-emerald-700 normal-case">
                          <input
                            type="radio"
                            name="correctAnswer"
                            checked={formState.correctAnswer === key}
                            onChange={() =>
                              setFormState((s) => ({
                                ...s,
                                correctAnswer: key,
                              }))
                            }
                            className="accent-emerald-600"
                          />
                          Đáp án đúng
                        </label>
                      </label>
                      <input
                        type="text"
                        required
                        value={formState[field]}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            [field]: e.target.value,
                          }))
                        }
                        placeholder={`Nhập đáp án ${key}`}
                        className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                          formState.correctAnswer === key
                            ? 'border-emerald-400 bg-emerald-50/40 focus:ring-emerald-100'
                            : 'border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-blue-100'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {siteContent.categoryLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    list="category-suggestions"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, category: e.target.value }))
                    }
                    placeholder="Chọn hoặc nhập nhóm kiến thức mới"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  <datalist id="category-suggestions">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  {categories.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {categories.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setFormState((s) => ({ ...s, category: c }))
                          }
                          className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            formState.category === c
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {siteContent.tagLabel} (cách nhau bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={formState.tagsText}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, tagsText: e.target.value }))
                    }
                    placeholder="VD: Giữ bậc, Nâng bậc"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  {tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleAppendQuickTag(tag)}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
                        >
                          + {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Giải thích đáp án (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={formState.explanation}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, explanation: e.target.value }))
                  }
                  placeholder="Giải thích căn cứ quy trình hoặc lý do đáp án đúng..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  {formState.id ? 'Lưu thay đổi' : 'Thêm vào ngân hàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Excel/CSV Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Nhập câu hỏi hàng loạt (Excel / CSV)
                </h3>
                <p className="text-xs text-slate-500">
                  Hỗ trợ định dạng .xlsx, .xls và .csv theo cấu trúc file mẫu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-slate-700">
                <span>
                  Chưa có file đúng chuẩn? Tải ngay file mẫu để điền câu hỏi:
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => downloadTemplateFile('xlsx')}
                    className="rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-2xs hover:bg-blue-100"
                  >
                    Mẫu .xlsx
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTemplateFile('csv')}
                    className="rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-2xs hover:bg-blue-100"
                  >
                    Mẫu .csv
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40"
              >
                <Upload className="h-8 w-8 text-blue-600" />
                <span className="mt-2 text-sm font-semibold text-slate-800">
                  {importFileName
                    ? `Đã chọn: ${importFileName} (nhấn để chọn lại)`
                    : 'Nhấn để chọn file .xlsx hoặc .csv từ máy tính'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Các cột: Nội dung câu hỏi, Đáp án A/B/C/D, Đáp án đúng, Giải thích, Nhóm kiến thức, Loại thi / Thẻ
                </span>
              </button>

              {importError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {importError}
                </div>
              )}

              {importRows && (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Hợp lệ: {validImportQuestions.length} câu
                    </span>
                    {invalidImportRows.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 font-semibold text-rose-700">
                        <XCircle className="h-4 w-4" />
                        Lỗi định dạng: {invalidImportRows.length} dòng
                      </span>
                    )}
                  </div>

                  {invalidImportRows.length > 0 && (
                    <div className="max-h-32 overflow-y-auto rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800">
                      {invalidImportRows.map((row) => (
                        <div key={row.rowNumber}>
                          <strong>Dòng {row.rowNumber}:</strong> {row.error}
                        </div>
                      ))}
                    </div>
                  )}

                  {validImportQuestions.length > 0 && (
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="mb-2 font-semibold text-slate-900">
                        Xem trước câu hỏi hợp lệ:
                      </p>
                      <ul className="space-y-1.5">
                        {validImportQuestions.slice(0, 5).map((r) => (
                          <li
                            key={r.rowNumber}
                            className="truncate rounded bg-white px-2.5 py-1.5 shadow-2xs"
                          >
                            <span className="font-bold text-blue-700">
                              [Đáp án {r.question?.correctAnswer}]
                            </span>{' '}
                            {r.question?.content}
                          </li>
                        ))}
                        {validImportQuestions.length > 5 && (
                          <li className="text-slate-500">
                            ... và {validImportQuestions.length - 5} câu hỏi khác
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={validImportQuestions.length === 0}
                onClick={handleConfirmImport}
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Nhập {validImportQuestions.length} câu hỏi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
