import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Save,
  Search,
  Sparkles,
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
import { exportQuestionsToFile } from '../../utils/excel';
import {
  getQuestionCategories,
  parseCommaSeparatedList,
} from '../../utils/examGenerator';
import { expandCategoriesAndTagsWithLevels } from '../../utils/levelExpander';
import { FileImportModal } from './FileImportModal';
import { InlineSectionHeader } from './InlineSectionHeader';

export type FileDeleteMode = 'keep_questions' | 'delete_questions';

interface UploadedFilesManagerProps {
  uploadedFiles: UploadedFileRecord[];
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveSiteContent: (content: SiteContentConfig) => boolean;
  onImportFile: (
    fileRecord: UploadedFileRecord,
    questionsToAdd: Question[]
  ) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onSaveFileQuestions: (
    fileId: string,
    updatedFileQuestions: Question[],
    deletedQuestionIds: string[]
  ) => void;
  onDeleteFile: (fileId: string, mode: FileDeleteMode) => void;
}

interface EditableRow {
  id: string;
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: OptionKey;
  category: string;
  tagsText: string;
  explanation: string;
  imageUrl: string;
  createdAt: string;
  isNew?: boolean;
}

const ROWS_PER_PAGE = 20;

function formatDateTimeVi(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function toEditableRow(q: Question): EditableRow {
  return {
    id: q.id,
    content: q.content,
    optionA: q.options.A,
    optionB: q.options.B,
    optionC: q.options.C,
    optionD: q.options.D,
    correctAnswer: q.correctAnswer,
    category: getQuestionCategories(q).join(', '),
    tagsText: q.tags.join(', '),
    explanation: q.explanation || '',
    imageUrl: q.imageUrl || '',
    createdAt: q.createdAt,
  };
}

export function UploadedFilesManager({
  uploadedFiles,
  questions,
  categories,
  tags,
  siteContent,
  onSaveSiteContent,
  onImportFile,
  onRenameFile,
  onSaveFileQuestions,
  onDeleteFile,
}: UploadedFilesManagerProps) {
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Rename file inline state
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Delete file modal state
  const [deleteFileTarget, setDeleteFileTarget] = useState<{
    file: UploadedFileRecord;
    liveCount: number;
  } | null>(null);
  const [deleteMode, setDeleteMode] =
    useState<FileDeleteMode>('delete_questions');

  // Inline File Editor state
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [draftRows, setDraftRows] = useState<EditableRow[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [validationError, setValidationError] = useState('');
  const [editorSearch, setEditorSearch] = useState('');
  const [editorPage, setEditorPage] = useState(1);
  const [batchCategories, setBatchCategories] = useState<string[]>([]);

  const fileQuestionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      if (q.sourceFileId) {
        counts.set(q.sourceFileId, (counts.get(q.sourceFileId) ?? 0) + 1);
      }
    }
    return counts;
  }, [questions]);

  const activeFile = useMemo(
    () => uploadedFiles.find((f) => f.id === activeFileId) ?? null,
    [uploadedFiles, activeFileId]
  );

  const openFileEditor = (file: UploadedFileRecord) => {
    const rows = questions
      .filter((q) => q.sourceFileId === file.id)
      .map(toEditableRow);
    setActiveFileId(file.id);
    setDraftRows(rows);
    setDeletedIds([]);
    setIsDirty(false);
    setSaveMessage('');
    setValidationError('');
    setEditorSearch('');
    setEditorPage(1);
    setBatchCategories([]);
  };

  const handleCloseEditor = () => {
    if (
      isDirty &&
      !window.confirm(
        'Bạn có thay đổi chưa lưu trong file này. Bạn có chắc muốn đóng mà không lưu?'
      )
    ) {
      return;
    }
    setActiveFileId(null);
    setDraftRows([]);
    setDeletedIds([]);
    setIsDirty(false);
    setValidationError('');
  };

  const filteredDraftRows = useMemo(() => {
    const q = editorSearch.trim().toLowerCase();
    if (!q) return draftRows;
    return draftRows.filter(
      (row) =>
        row.content.toLowerCase().includes(q) ||
        row.optionA.toLowerCase().includes(q) ||
        row.optionB.toLowerCase().includes(q) ||
        row.optionC.toLowerCase().includes(q) ||
        row.optionD.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.tagsText.toLowerCase().includes(q)
    );
  }, [draftRows, editorSearch]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDraftRows.length / ROWS_PER_PAGE)
  );
  const safePage = Math.min(editorPage, totalPages);
  const pagedDraftRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredDraftRows.slice(start, start + ROWS_PER_PAGE);
  }, [filteredDraftRows, safePage]);

  const updateRow = (id: string, patch: Partial<EditableRow>) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
    setIsDirty(true);
    setSaveMessage('');
    setValidationError('');
  };

  const handleAddRowToFile = () => {
    const now = new Date().toISOString();
    const newRow: EditableRow = {
      id: `q-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      category: categories[0] || 'Chưa phân loại',
      tagsText: '',
      explanation: '',
      imageUrl: '',
      createdAt: now,
      isNew: true,
    };
    setDraftRows((prev) => [newRow, ...prev]);
    setEditorSearch('');
    setEditorPage(1);
    setIsDirty(true);
    setSaveMessage('');
    setValidationError('');
  };

  const handleRemoveRowFromFile = (row: EditableRow) => {
    setDraftRows((prev) => prev.filter((r) => r.id !== row.id));
    if (!row.isNew) {
      setDeletedIds((prev) => [...prev, row.id]);
    }
    setIsDirty(true);
    setSaveMessage('');
    setValidationError('');
  };

  const toggleBatchCategory = (cat: string) => {
    setBatchCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleBatchApplyCategories = () => {
    if (batchCategories.length === 0) return;
    const joined = batchCategories.join(', ');
    const visibleSet = new Set(filteredDraftRows.map((r) => r.id));
    setDraftRows((prev) =>
      prev.map((row) =>
        visibleSet.has(row.id) ? { ...row, category: joined } : row
      )
    );
    setIsDirty(true);
    setSaveMessage('');
  };

  const handleToggleRowCategory = (row: EditableRow, cat: string) => {
    const current = parseCommaSeparatedList(row.category);
    const next = current.includes(cat)
      ? current.filter((c) => c !== cat)
      : [...current, cat];
    updateRow(row.id, { category: next.join(', ') });
  };

  const handleAutoExpandAllRows = () => {
    setDraftRows((prev) =>
      prev.map((row) => {
        const expanded = expandCategoriesAndTagsWithLevels(
          row.category,
          row.tagsText,
          {
            existingCategories: categories,
            existingTags: tags,
            cumulative: true,
          }
        );
        return {
          ...row,
          category:
            expanded.categories.length > 0
              ? expanded.categories.join(', ')
              : row.category,
          tagsText: expanded.tags.join(', '),
        };
      })
    );
    setIsDirty(true);
    setSaveMessage('');
  };

  const buildQuestionsFromDrafts = (): {
    questions?: Question[];
    error?: string;
  } => {
    if (!activeFile) return { error: 'Không tìm thấy file đang mở.' };
    const now = new Date().toISOString();
    const built: Question[] = [];

    for (let i = 0; i < draftRows.length; i++) {
      const r = draftRows[i];
      if (
        !r.content.trim() ||
        !r.optionA.trim() ||
        !r.optionB.trim() ||
        !r.optionC.trim() ||
        !r.optionD.trim()
      ) {
        return {
          error: `Dòng #${i + 1} chưa đủ nội dung câu hỏi và 4 đáp án A, B, C, D.`,
        };
      }
      const parsedCats = parseCommaSeparatedList(r.category);
      const finalCats =
        parsedCats.length > 0 ? parsedCats : ['Chưa phân loại'];

      built.push({
        id: r.id,
        content: r.content.trim(),
        imageUrl: r.imageUrl.trim() || undefined,
        options: {
          A: r.optionA.trim(),
          B: r.optionB.trim(),
          C: r.optionC.trim(),
          D: r.optionD.trim(),
        },
        correctAnswer: r.correctAnswer,
        explanation: r.explanation.trim() || undefined,
        category: finalCats[0],
        categories: finalCats,
        tags: parseCommaSeparatedList(r.tagsText),
        sourceFileId: activeFile.id,
        sourceFileName: activeFile.fileName,
        createdAt: r.createdAt,
        updatedAt: now,
      });
    }
    return { questions: built };
  };

  const handleSaveEditor = () => {
    if (!activeFile) return;
    const { questions: built, error } = buildQuestionsFromDrafts();
    if (error || !built) {
      setValidationError(error || 'Dữ liệu chưa hợp lệ.');
      return;
    }

    onSaveFileQuestions(activeFile.id, built, deletedIds);
    setDraftRows(built.map(toEditableRow));
    setDeletedIds([]);
    setIsDirty(false);
    setValidationError('');
    setSaveMessage(
      `Đã lưu ${built.length} câu hỏi trực tiếp vào file "${activeFile.fileName}" và đồng bộ lên ngân hàng!`
    );
  };

  const handleExportCurrentEditor = (format: 'xlsx' | 'csv') => {
    if (!activeFile) return;
    const { questions: built, error } = buildQuestionsFromDrafts();
    if (error || !built) {
      setValidationError(error || 'Dữ liệu chưa hợp lệ để xuất file.');
      return;
    }
    exportQuestionsToFile(built, activeFile.fileName, format);
  };

  const startRenameFile = (file: UploadedFileRecord) => {
    setRenamingFileId(file.id);
    setRenameValue(file.fileName);
  };

  const confirmRenameFile = (fileId: string) => {
    const trimmed = renameValue.trim();
    if (trimmed) {
      onRenameFile(fileId, trimmed);
    }
    setRenamingFileId(null);
    setRenameValue('');
  };

  const handleRequestDeleteFile = (file: UploadedFileRecord) => {
    const liveCount = fileQuestionCounts.get(file.id) ?? 0;
    if (liveCount === 0) {
      if (
        window.confirm(`Xóa bản ghi file "${file.fileName}" khỏi danh sách?`)
      ) {
        onDeleteFile(file.id, 'keep_questions');
      }
      return;
    }
    setDeleteMode('delete_questions');
    setDeleteFileTarget({ file, liveCount });
  };

  // ==================== INLINE FILE EDITOR VIEW ====================
  if (activeFile) {
    return (
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCloseEditor}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Danh sách file</span>
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  {activeFile.fileName}
                </h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  {draftRows.length} câu trong file
                </span>
                {isDirty && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Có thay đổi chưa lưu
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Chỉnh sửa trực tiếp nội dung từng dòng trong file, thêm/xóa câu hỏi hoặc xuất lại thành file mới
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportCurrentEditor('xlsx')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-emerald-600" />
              <span>Tải về .xlsx</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportCurrentEditor('csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Tải về .csv</span>
            </button>
            <button
              type="button"
              onClick={handleAddRowToFile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm dòng</span>
            </button>
            <button
              type="button"
              onClick={handleSaveEditor}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 sm:text-sm"
            >
              <Save className="h-4 w-4" />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </div>

        {validationError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 sm:text-sm">
            {validationError}
          </div>
        )}

        {saveMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 sm:text-sm">
            <Check className="h-4 w-4 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        {/* Filter & Batch Category Bar */}
        <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm space-y-3 rounded-2xl border bg-white p-4">
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-56 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={editorSearch}
                onChange={(e) => {
                  setEditorSearch(e.target.value);
                  setEditorPage(1);
                }}
                placeholder="Tìm nội dung, đáp án, nhóm trong file..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={draftRows.length === 0}
                onClick={handleAutoExpandAllRows}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40"
                title="Tự động tách & mở rộng nhóm kiến thức và thẻ theo bậc lũy tiến (1–7)"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Mở rộng bậc (1–7) toàn file</span>
              </button>
              <button
                type="button"
                disabled={
                  batchCategories.length === 0 || filteredDraftRows.length === 0
                }
                onClick={handleBatchApplyCategories}
                className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-40"
              >
                Gán {batchCategories.length} nhóm cho {filteredDraftRows.length} dòng đang lọc
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
            <span className="mr-1 text-[11px] font-semibold text-slate-500">
              Chọn nhiều {siteContent.categoryLabel.toLowerCase()} để gán nhanh:
            </span>
            {categories.map((c) => {
              const active = batchCategories.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleBatchCategory(c)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {active ? `✓ ${c}` : `+ ${c}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Spreadsheet-style Row Editor */}
        {pagedDraftRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            {draftRows.length === 0
              ? 'File hiện không còn câu hỏi nào. Nhấn "Thêm dòng" để thêm câu hỏi mới hoặc "Lưu thay đổi" để cập nhật.'
              : 'Không tìm thấy dòng nào khớp với từ khóa.'}
          </div>
        ) : (
          <div className="space-y-3">
            {pagedDraftRows.map((row, idx) => {
              const displayIndex = (safePage - 1) * ROWS_PER_PAGE + idx + 1;
              const missingRequired =
                !row.content.trim() ||
                !row.optionA.trim() ||
                !row.optionB.trim() ||
                !row.optionC.trim() ||
                !row.optionD.trim();

              return (
                <div
                  key={row.id}
                  className={`rounded-2xl border p-4 shadow-2xs space-y-3 ${
                    missingRequired
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                        Dòng #{displayIndex}
                      </span>
                      {row.isNew && (
                        <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          Mới thêm
                        </span>
                      )}
                      {missingRequired && (
                        <span className="text-xs font-semibold text-rose-600">
                          Thiếu nội dung hoặc 4 đáp án
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveRowFromFile(row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa dòng</span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Nội dung câu hỏi *
                      </label>
                      <textarea
                        rows={2}
                        value={row.content}
                        onChange={(e) =>
                          updateRow(row.id, { content: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {siteContent.categoryLabel} (cách nhau dấu phẩy)
                      </label>
                      <input
                        type="text"
                        value={row.category}
                        onChange={(e) =>
                          updateRow(row.id, { category: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                      />
                      {categories.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {categories.map((c) => {
                            const selected = parseCommaSeparatedList(
                              row.category
                            ).includes(c);
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => handleToggleRowCategory(row, c)}
                                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                  selected
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {selected ? `✓ ${c}` : `+ ${c}`}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Đáp án đúng *
                      </label>
                      <select
                        value={row.correctAnswer}
                        onChange={(e) =>
                          updateRow(row.id, {
                            correctAnswer: e.target.value as OptionKey,
                          })
                        }
                        className="w-full rounded-xl border border-emerald-300 bg-emerald-50/50 px-3 py-2 text-xs font-bold text-emerald-900 focus:border-emerald-500 focus:outline-none sm:text-sm"
                      >
                        <option value="A">Đáp án A</option>
                        <option value="B">Đáp án B</option>
                        <option value="C">Đáp án C</option>
                        <option value="D">Đáp án D</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        ['optionA', 'Đáp án A *'],
                        ['optionB', 'Đáp án B *'],
                        ['optionC', 'Đáp án C *'],
                        ['optionD', 'Đáp án D *'],
                      ] as const
                    ).map(([field, lbl]) => {
                      const optKey = field.slice(-1) as OptionKey;
                      const isCorrect = row.correctAnswer === optKey;
                      return (
                        <div key={field}>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            {lbl}
                          </label>
                          <input
                            type="text"
                            value={row[field]}
                            onChange={(e) =>
                              updateRow(row.id, { [field]: e.target.value })
                            }
                            className={`w-full rounded-xl border px-3 py-1.5 text-xs focus:outline-none sm:text-sm ${
                              isCorrect
                                ? 'border-emerald-300 bg-emerald-50/40 text-emerald-950 font-medium'
                                : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-500 focus:bg-white'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {siteContent.tagLabel}
                      </label>
                      <input
                        type="text"
                        value={row.tagsText}
                        onChange={(e) =>
                          updateRow(row.id, { tagsText: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Giải thích
                      </label>
                      <input
                        type="text"
                        value={row.explanation}
                        onChange={(e) =>
                          updateRow(row.id, { explanation: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Hình ảnh / GIF (URL)
                      </label>
                      <input
                        type="text"
                        value={row.imageUrl}
                        onChange={(e) =>
                          updateRow(row.id, { imageUrl: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <datalist id="file-editor-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <span>
              Trang {safePage} / {totalPages} (hiển thị {pagedDraftRows.length} /{' '}
              {filteredDraftRows.length} dòng)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setEditorPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                Trang trước
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setEditorPage((p) => Math.min(totalPages, p + 1))
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== UPLOADED FILES LIST VIEW ====================
  return (
    <div className="space-y-5">
      <InlineSectionHeader
        title={siteContent.adminFilesTitle}
        countSuffix={`(${uploadedFiles.length} file)`}
        description={siteContent.adminFilesNote}
        onSave={(nextTitle, nextDesc) =>
          onSaveSiteContent({
            ...siteContent,
            adminFilesTitle: nextTitle,
            adminFilesNote: nextDesc,
          })
        }
        actions={
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 sm:text-sm"
          >
            <Upload className="h-4 w-4" />
            <span>Tải lên &amp; Sửa file mới</span>
          </button>
        }
      />

      {uploadedFiles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileSpreadsheet className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Chưa có file Excel / CSV nào được lưu trong danh sách quản lý.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Mỗi lần bạn tải lên file câu hỏi mới, file sẽ xuất hiện tại đây để bạn kiểm soát, sửa trực tiếp nội dung trong file và tải xuống lại bất kỳ lúc nào.
          </p>
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 sm:text-sm"
          >
            <Upload className="h-4 w-4" />
            Tải lên file ngay
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {uploadedFiles.map((file) => {
            const liveCount = fileQuestionCounts.get(file.id) ?? 0;
            const fileQuestions = questions.filter(
              (q) => q.sourceFileId === file.id
            );
            const isRenaming = renamingFileId === file.id;

            return (
              <div
                key={file.id}
                className="evn-orbit-card evn-orbit-emerald evn-orbit-sm flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-colors"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <FileSpreadsheet className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  confirmRenameFile(file.id);
                                } else if (e.key === 'Escape') {
                                  setRenamingFileId(null);
                                }
                              }}
                              autoFocus
                              className="w-full rounded-lg border border-blue-400 px-2.5 py-1 text-sm font-semibold text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => confirmRenameFile(file.id)}
                              className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingFileId(null)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-base font-bold text-slate-900">
                              {file.fileName}
                            </h3>
                            <button
                              type="button"
                              onClick={() => startRenameFile(file)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                              title="Đổi tên file"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase text-slate-700">
                            {file.fileType}
                          </span>
                          <span>
                            Tải lên: {formatDateTimeVi(file.uploadedAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                    <div>
                      <div className="text-slate-500">Khi tải lên</div>
                      <div className="mt-0.5 font-bold text-slate-900">
                        {file.importedCount}/{file.totalRows} dòng
                      </div>
                    </div>
                    <div className="border-x border-slate-200">
                      <div className="text-slate-500">Hiện còn</div>
                      <div className="mt-0.5 font-bold text-blue-700">
                        {liveCount} câu
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Cập nhật</div>
                      <div className="mt-0.5 font-semibold text-slate-700">
                        {formatDateTimeVi(file.updatedAt).split(' ')[0]}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openFileEditor(file)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    <FolderOpen className="h-4 w-4" />
                    <span>Mở &amp; Sửa trong file</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={fileQuestions.length === 0}
                      onClick={() =>
                        exportQuestionsToFile(
                          fileQuestions,
                          file.fileName,
                          'xlsx'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      title="Xuất file đã chỉnh sửa (.xlsx)"
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-600" />
                      <span>.xlsx</span>
                    </button>
                    <button
                      type="button"
                      disabled={fileQuestions.length === 0}
                      onClick={() =>
                        exportQuestionsToFile(
                          fileQuestions,
                          file.fileName,
                          'csv'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      title="Xuất file đã chỉnh sửa (.csv)"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      <span>.csv</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDeleteFile(file)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Import Modal */}
      <FileImportModal
        isOpen={isImportOpen}
        existingQuestions={questions}
        categories={categories}
        tags={tags}
        onClose={() => setIsImportOpen(false)}
        onConfirmImport={onImportFile}
      />

      {/* Delete File Confirmation Modal */}
      {deleteFileTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Xóa file "{deleteFileTarget.file.fileName}"
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  File này hiện đang có{' '}
                  <strong className="text-slate-900">
                    {deleteFileTarget.liveCount} câu hỏi
                  </strong>{' '}
                  trong ngân hàng. Bạn muốn xử lý các câu hỏi này như thế nào?
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-900">
                <input
                  type="radio"
                  name="deleteFileMode"
                  checked={deleteMode === 'keep_questions'}
                  onChange={() => setDeleteMode('keep_questions')}
                  className="accent-blue-700"
                />
                <span>
                  Chỉ xóa bản ghi file (giữ lại {deleteFileTarget.liveCount} câu hỏi)
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm font-semibold text-rose-800">
                <input
                  type="radio"
                  name="deleteFileMode"
                  checked={deleteMode === 'delete_questions'}
                  onChange={() => setDeleteMode('delete_questions')}
                  className="accent-rose-600"
                />
                <span>
                  Xóa file và xóa luôn {deleteFileTarget.liveCount} câu hỏi thuộc file này
                </span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteFileTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFile(deleteFileTarget.file.id, deleteMode);
                  setDeleteFileTarget(null);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
