import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Info,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  OptionKey,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from '../../types/quiz';
import {
  downloadTemplateFile,
  exportQuestionsToExcel,
} from '../../utils/excel';
import {
  extractUniqueCategoriesAndTags,
  getQuestionCategories,
  parseCommaSeparatedList,
  type TagMatchMode,
} from '../../utils/examGenerator';
import { countDuplicateQuestions } from '../../utils/dedupeQuestions';
import {
  expandCategoriesAndTagsWithLevels,
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from '../../utils/levelExpander';
import { FileImportModal } from './FileImportModal';
import { InlineSectionHeader } from './InlineSectionHeader';
import { MediaInputField } from './MediaInputField';

interface QuestionManagerProps {
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveSiteContent: (content: SiteContentConfig) => boolean;
  onSaveQuestion: (question: Question) => void;
  onImportFile: (
    fileRecord: UploadedFileRecord,
    questionsToAdd: Question[]
  ) => void;
  onDeleteQuestion: (id: string) => void;
  onBulkDeleteQuestions: (ids: string[]) => void;
  onBulkChangeCategories: (
    ids: string[],
    targetCategories: string[],
    mode: 'replace' | 'append'
  ) => void;
  onBulkChangeTags: (
    ids: string[],
    targetTags: string[],
    mode: 'replace' | 'append'
  ) => void;
  onDeleteAllQuestions: () => void;
  onDeduplicateQuestions: () => void;
  onNormalizeAllLevels: () => void;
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
  categoriesText: string;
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
    categoriesText: defaultCategory,
    tagsText: defaultTag,
  };
}

export function QuestionManager({
  questions,
  categories,
  tags,
  siteContent,
  onSaveSiteContent,
  onSaveQuestion,
  onImportFile,
  onDeleteQuestion,
  onBulkDeleteQuestions,
  onBulkChangeCategories,
  onBulkChangeTags,
  onDeleteAllQuestions,
  onDeduplicateQuestions,
  onNormalizeAllLevels,
}: QuestionManagerProps) {
  const duplicateCount = useMemo(
    () => countDuplicateQuestions(questions),
    [questions]
  );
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
  const [selectedFilterCategories, setSelectedFilterCategories] = useState<
    string[]
  >([]);
  const [categoryMatchMode, setCategoryMatchMode] =
    useState<TagMatchMode>('any');
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');

  // Pagination state (keeps 1,000 - 10,000+ questions fast and smooth)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Bulk selection & multi-edit state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategories, setBulkCategories] = useState<string[]>([]);
  const [bulkCatMode, setBulkCatMode] = useState<'replace' | 'append'>('replace');
  const [bulkTags, setBulkTags] = useState<string[]>([]);
  const [bulkTagMode, setBulkTagMode] = useState<'replace' | 'append'>('append');

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formState, setFormState] = useState<QuestionFormState>(() =>
    buildEmptyForm(categories[0] ?? '', tags[0] ?? '')
  );

  // Import modal state
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Inline edit state for Learner search notes (Học & Ôn tập)
  const [isEditingLearnerNotes, setIsEditingLearnerNotes] = useState(false);
  const [studyNoteDraft, setStudyNoteDraft] = useState('');
  const [practiceNoteDraft, setPracticeNoteDraft] = useState('');
  const [practiceBottomNoteDraft, setPracticeBottomNoteDraft] = useState('');

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      const catOk = matchesSelectedCategoriesCumulative(
        getQuestionCategories(item),
        selectedFilterCategories,
        categoryMatchMode
      );
      const tagOk = matchesSelectedTagsCumulative(
        item,
        selectedFilterTags,
        tagMatchMode
      );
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
  }, [
    questions,
    searchQuery,
    selectedFilterCategories,
    categoryMatchMode,
    selectedFilterTags,
    tagMatchMode,
  ]);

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
      categoriesText: getQuestionCategories(q).join(', '),
      tagsText: q.tags.join(', '),
    });
    setIsFormOpen(true);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const parsedCategories = parseCommaSeparatedList(formState.categoriesText);
    const finalCategories =
      parsedCategories.length > 0 ? parsedCategories : ['Chưa phân loại'];
    const parsedTags = parseCommaSeparatedList(formState.tagsText);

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
      category: finalCategories[0],
      categories: finalCategories,
      tags: parsedTags,
      sourceFileId: existing?.sourceFileId,
      sourceFileName: existing?.sourceFileName,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    onSaveQuestion(payload);
    setIsFormOpen(false);
  };

  const activeModalCategories = useMemo(
    () => parseCommaSeparatedList(formState.categoriesText),
    [formState.categoriesText]
  );

  const handleToggleQuickCategory = (cat: string) => {
    const next = activeModalCategories.includes(cat)
      ? activeModalCategories.filter((c) => c !== cat)
      : [...activeModalCategories, cat];
    setFormState((prev) => ({
      ...prev,
      categoriesText: next.join(', '),
    }));
  };

  const activeModalTags = useMemo(
    () => parseCommaSeparatedList(formState.tagsText),
    [formState.tagsText]
  );

  const handleToggleQuickTag = (tag: string) => {
    const next = activeModalTags.includes(tag)
      ? activeModalTags.filter((t) => t !== tag)
      : [...activeModalTags, tag];
    setFormState((prev) => ({
      ...prev,
      tagsText: next.join(', '),
    }));
  };

  const handleAutoExpandModalLevels = () => {
    const expanded = expandCategoriesAndTagsWithLevels(
      formState.categoriesText,
      formState.tagsText,
      { existingCategories: categories, existingTags: tags, cumulative: true }
    );
    setFormState((prev) => ({
      ...prev,
      categoriesText: expanded.categories.join(', '),
      tagsText: expanded.tags.join(', '),
    }));
  };

  const toggleFilterCategory = (cat: string) => {
    setSelectedFilterCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleFilterTag = (tag: string) => {
    setSelectedFilterTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pagedQuestions = useMemo(
    () => filteredQuestions.slice(startIndex, startIndex + pageSize),
    [filteredQuestions, startIndex, pageSize]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredSelectedCount = useMemo(
    () => filteredQuestions.filter((q) => selectedSet.has(q.id)).length,
    [filteredQuestions, selectedSet]
  );

  const pageSelectedCount = useMemo(
    () => pagedQuestions.filter((q) => selectedSet.has(q.id)).length,
    [pagedQuestions, selectedSet]
  );

  const allPageSelected =
    pagedQuestions.length > 0 && pageSelectedCount === pagedQuestions.length;
  const allFilteredSelected =
    filteredQuestions.length > 0 &&
    filteredSelectedCount === filteredQuestions.length;

  const toggleSelectQuestion = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectPage = () => {
    const pageIds = pagedQuestions.map((q) => q.id);
    if (allPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredQuestions.map((q) => q.id);
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredIds);
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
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

  const toggleBulkCategory = (cat: string) => {
    setBulkCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleBulkTag = (tag: string) => {
    setBulkTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleBulkApplyCategories = () => {
    if (selectedIds.length === 0 || bulkCategories.length === 0) return;
    onBulkChangeCategories(selectedIds, bulkCategories, bulkCatMode);
    setBulkCategories([]);
  };

  const handleBulkApplyTags = () => {
    if (selectedIds.length === 0 || bulkTags.length === 0) return;
    onBulkChangeTags(selectedIds, bulkTags, bulkTagMode);
    setBulkTags([]);
  };

  return (
    <div>
      {/* Action Toolbar with Inline Editable Heading & Note */}
      <InlineSectionHeader
        title={siteContent.adminQuestionsTitle}
        countSuffix={`(${questions.length} câu)`}
        description={siteContent.adminQuestionsNote}
        onSave={(nextTitle, nextDesc) =>
          onSaveSiteContent({
            ...siteContent,
            adminQuestionsTitle: nextTitle,
            adminQuestionsNote: nextDesc,
          })
        }
        actions={
          <>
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

          {questions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Chuẩn hóa tự động Nhóm kiến thức & Thẻ theo bậc lũy tiến (1–7) cho toàn bộ ${questions.length} câu hỏi và dọn các mục bậc bị tách lẻ?`
                  )
                ) {
                  onNormalizeAllLevels();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 sm:text-sm"
              title="Tự động mở rộng bậc lũy tiến (1–7) và dọn các mục 'bậc 2', 'bậc 3'... bị tách lẻ"
            >
              <Sparkles className="h-4 w-4" />
              <span>Chuẩn hóa bậc (1–7)</span>
            </button>
          )}

          {questions.length > 0 && (
            <button
              type="button"
              disabled={duplicateCount === 0}
              onClick={() => {
                if (duplicateCount === 0) return;
                if (
                  window.confirm(
                    `Phát hiện ${duplicateCount} câu hỏi trùng lặp (giống nội dung & đáp án). Xóa các bản trùng và gộp thẻ/nhóm kiến thức còn thiếu vào câu giữ lại?`
                  )
                ) {
                  onDeduplicateQuestions();
                  setSelectedIds([]);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold sm:text-sm ${
                duplicateCount > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'cursor-default border-slate-200 bg-slate-50 text-slate-400'
              }`}
              title={
                duplicateCount > 0
                  ? `Loại bỏ ${duplicateCount} câu hỏi trùng lặp`
                  : 'Không phát hiện câu hỏi trùng lặp'
              }
            >
              <Copy className="h-4 w-4" />
              <span>
                {duplicateCount > 0
                  ? `Xóa ${duplicateCount} câu trùng`
                  : 'Không có câu trùng'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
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
          </>
        }
      />

      {/* Inline Editable Learner Search Notes for Trang Học & Trang Ôn tập */}
      <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm mt-4 rounded-2xl border bg-blue-50/60 p-4">
        <span aria-hidden="true" className="evn-orbit-ring" />
        {isEditingLearnerNotes ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveSiteContent({
                ...siteContent,
                studySearchNote: studyNoteDraft.trim(),
                practiceSearchNote: practiceNoteDraft.trim(),
                practiceBottomNote: practiceBottomNoteDraft.trim(),
              });
              setIsEditingLearnerNotes(false);
            }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-blue-900">
                Chỉnh sửa ghi chú hiển thị cho Người học (Trang Học &amp; Ôn tập)
              </span>
              <button
                type="button"
                onClick={() => setIsEditingLearnerNotes(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú dưới thanh tìm kiếm — Trang Học (để trống để ẩn)
                </label>
                <textarea
                  rows={3}
                  value={studyNoteDraft}
                  onChange={(e) => setStudyNoteDraft(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú dưới thanh tìm kiếm — Trang Ôn tập (để trống để ẩn)
                </label>
                <textarea
                  rows={3}
                  value={practiceNoteDraft}
                  onChange={(e) => setPracticeNoteDraft(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ghi chú cuối trang Học / Ôn tập (để trống để ẩn)
              </label>
              <input
                type="text"
                value={practiceBottomNoteDraft}
                onChange={(e) => setPracticeBottomNoteDraft(e.target.value)}
                placeholder="VD: Ghi chú bản quyền hoặc liên hệ bộ phận đào tạo..."
                className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingLearnerNotes(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Check className="h-3.5 w-3.5" />
                Lưu ghi chú
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-2 text-xs text-slate-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div className="min-w-0 space-y-1">
                <div className="font-bold text-slate-900">
                  Ghi chú dưới thanh tìm kiếm (Trang Học &amp; Ôn tập)
                </div>
                <p className="line-clamp-2 whitespace-pre-line text-slate-600">
                  {siteContent.studySearchNote ||
                    siteContent.practiceSearchNote ||
                    '(Đang ẩn — bấm Sửa ghi chú để thêm)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStudyNoteDraft(siteContent.studySearchNote);
                setPracticeNoteDraft(siteContent.practiceSearchNote);
                setPracticeBottomNoteDraft(siteContent.practiceBottomNote);
                setIsEditingLearnerNotes(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Sửa ghi chú Học / Ôn tập</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="evn-orbit-card evn-orbit-spectrum evn-orbit-sm mt-5 rounded-2xl border bg-white p-4 space-y-3">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm nội dung câu hỏi, đáp án, giải thích..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {filterCategories.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {siteContent.categoryLabel}{' '}
                <span className="font-normal normal-case text-slate-400">
                  (có thể chọn nhiều mục)
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedFilterCategories.length >= 2 && (
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setCategoryMatchMode('any')}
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
                      onClick={() => setCategoryMatchMode('all')}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        categoryMatchMode === 'all'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp đủ {selectedFilterCategories.length} mục
                    </button>
                  </div>
                )}

                {selectedFilterCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFilterCategories([])}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    Bỏ chọn ({selectedFilterCategories.length})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFilterCategories([])}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedFilterCategories.length === 0
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {siteContent.categoryAllLabel}
              </button>
              {filterCategories.map((cat) => {
                const isActive = selectedFilterCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleFilterCategory(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                    }`}
                  >
                    {isActive ? `✓ ${cat}` : cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filterTags.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {siteContent.tagLabel}{' '}
                <span className="font-normal normal-case text-slate-400">
                  (có thể chọn nhiều thẻ)
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedFilterTags.length >= 2 && (
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setTagMatchMode('any')}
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
                      onClick={() => setTagMatchMode('all')}
                      className={`rounded-md px-2 py-0.5 transition-colors ${
                        tagMatchMode === 'all'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Khớp đủ {selectedFilterTags.length} thẻ
                    </button>
                  </div>
                )}

                {selectedFilterTags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFilterTags([])}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    Bỏ chọn ({selectedFilterTags.length})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFilterTags([])}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedFilterTags.length === 0
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {siteContent.tagAllLabel}
              </button>
              {filterTags.map((tag) => {
                const isActive = selectedFilterTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleFilterTag(tag)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60'
                    }`}
                  >
                    {isActive ? `✓ ${tag}` : tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Selection & Multi-Edit Bar */}
      {filteredQuestions.length > 0 && (
        <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleSelectPage}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 sm:text-sm"
              >
                {allPageSelected ? (
                  <CheckSquare className="h-4 w-4 text-blue-700" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                <span>
                  {allPageSelected
                    ? `Bỏ chọn trang này (${pagedQuestions.length})`
                    : `Chọn trang này (${pagedQuestions.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {allFilteredSelected
                  ? `Bỏ chọn toàn bộ (${filteredQuestions.length} câu)`
                  : `Chọn toàn bộ đang lọc (${filteredQuestions.length} câu)`}
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Xóa chọn ({selectedIds.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>
                Hiển thị{' '}
                <strong>
                  {startIndex + 1}–
                  {Math.min(startIndex + pageSize, filteredQuestions.length)}
                </strong>{' '}
                / {filteredQuestions.length} câu
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
              >
                <option value={25}>25 / trang</option>
                <option value={50}>50 / trang</option>
                <option value={100}>100 / trang</option>
              </select>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  Đang chọn {selectedIds.length} câu hỏi — Tác động hàng loạt:
                </span>
                <button
                  type="button"
                  onClick={handleBulkDeleteSelected}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa {selectedIds.length} câu đã chọn</span>
                </button>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                {/* Bulk Multi-Category */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Cập nhật nhiều {siteContent.categoryLabel}
                    </span>
                    <select
                      value={bulkCatMode}
                      onChange={(e) =>
                        setBulkCatMode(
                          e.target.value as 'replace' | 'append'
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      <option value="replace">Thay thế nhóm hiện tại</option>
                      <option value="append">Thêm vào nhóm sẵn có</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {categories.map((cat) => {
                      const active = bulkCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleBulkCategory(cat)}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {active ? `✓ ${cat}` : `+ ${cat}`}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => toggleBulkCategory('Chưa phân loại')}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        bulkCategories.includes('Chưa phân loại')
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {bulkCategories.includes('Chưa phân loại')
                        ? '✓ Chưa phân loại'
                        : '+ Chưa phân loại'}
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={bulkCategories.length === 0}
                      onClick={handleBulkApplyCategories}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Áp dụng {bulkCategories.length} nhóm cho{' '}
                      {selectedIds.length} câu
                    </button>
                  </div>
                </div>

                {/* Bulk Multi-Tag */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Cập nhật nhiều {siteContent.tagLabel}
                    </span>
                    <select
                      value={bulkTagMode}
                      onChange={(e) =>
                        setBulkTagMode(
                          e.target.value as 'replace' | 'append'
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      <option value="append">Thêm vào thẻ sẵn có</option>
                      <option value="replace">Thay thế toàn bộ thẻ</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {tags.length === 0 ? (
                      <span className="text-[11px] text-slate-400">
                        Chưa có thẻ phân loại nào.
                      </span>
                    ) : (
                      tags.map((tag) => {
                        const active = bulkTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleBulkTag(tag)}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {active ? `✓ ${tag}` : `+ ${tag}`}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={bulkTags.length === 0}
                      onClick={handleBulkApplyTags}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Áp dụng {bulkTags.length} thẻ cho {selectedIds.length} câu
                    </button>
                  </div>
                </div>
              </div>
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
          pagedQuestions.map((q, index) => {
            const isSelected = selectedSet.has(q.id);
            const displayNumber = startIndex + index + 1;
            return (
              <div
                key={q.id}
                className={`evn-orbit-card ${isSelected ? 'evn-orbit-blue' : 'evn-orbit-emerald'} evn-orbit-sm rounded-2xl border p-4 shadow-xs transition-colors sm:p-5 ${
                  isSelected
                    ? 'bg-blue-50/30'
                    : 'bg-white'
                }`}
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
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
                          #{displayNumber}
                        </span>
                        {getQuestionCategories(q).map((cat) => (
                          <span
                            key={cat}
                            className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700"
                          >
                            {cat}
                          </span>
                        ))}
                        {q.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                          >
                            {t}
                          </span>
                        ))}
                        {q.sourceFileName && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            <FileSpreadsheet className="h-3 w-3" />
                            {q.sourceFileName}
                          </span>
                        )}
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

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:text-sm">
          <span>
            Trang <strong className="text-slate-900">{safePage}</strong> /{' '}
            {totalPages} ({filteredQuestions.length} câu)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Đầu
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Trang trước
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Trang sau
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Cuối
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Question Modal */}
      {isFormOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
            onClick={() => setIsFormOpen(false)}
          >
            <div
              className="flex max-h-[calc(100dvh-20px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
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

              <form
                onSubmit={handleFormSubmit}
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <div className="max-h-[calc(100dvh-145px)] flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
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

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Có thể chọn nhiều nhóm &amp; thẻ cùng lúc
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoExpandModalLevels}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                    title="Tự động tách & mở rộng từ bậc thấp nhất lên bậc 7 và đồng bộ thẻ bậc"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Tự động mở rộng bậc (1–7)</span>
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {siteContent.categoryLabel} * (cách nhau bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.categoriesText}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        categoriesText: e.target.value,
                      }))
                    }
                    placeholder="VD: An toàn điện, Lý thuyết - Kỹ thuật bậc 1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  {categories.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {categories.map((c) => {
                        const isSelected = activeModalCategories.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => handleToggleQuickCategory(c)}
                            className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              isSelected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {isSelected ? `✓ ${c}` : `+ ${c}`}
                          </button>
                        );
                      })}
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
                      {tags.map((tag) => {
                        const isSelected = activeModalTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleQuickTag(tag)}
                            className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              isSelected
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {isSelected ? `✓ ${tag}` : `+ ${tag}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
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
              </div>

              <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-100 bg-slate-50/90 px-4 py-3 sm:px-6 sm:py-3.5">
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
        </div>,
        document.body
      )}

      {/* Bulk Import Excel/CSV Modal */}
      <FileImportModal
        isOpen={isImportOpen}
        existingQuestions={questions}
        categories={categories}
        tags={tags}
        onClose={() => setIsImportOpen(false)}
        onConfirmImport={onImportFile}
      />
    </div>
  );
}
