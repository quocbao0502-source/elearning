import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Copy,
  Download,
  Search,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { Question, UploadedFileRecord } from '../../types/quiz';
import { getQuestionDedupeKey } from '../../utils/dedupeQuestions';
import {
  downloadTemplateFile,
  parseQuestionImportFile,
  validateImportDraft,
  type ImportRowDraft,
  type ParsedImportRow,
} from '../../utils/excel';

interface FileImportModalProps {
  isOpen: boolean;
  existingQuestions: Question[];
  categories: string[];
  tags: string[];
  onClose: () => void;
  onConfirmImport: (
    fileRecord: UploadedFileRecord,
    questionsToAdd: Question[]
  ) => void;
}

type RowStatusFilter = 'all' | 'valid' | 'duplicate' | 'invalid';
const ROWS_PER_PAGE = 15;

export function FileImportModal({
  isOpen,
  existingQuestions,
  categories,
  tags,
  onClose,
  onConfirmImport,
}: FileImportModalProps) {
  const [importRows, setImportRows] = useState<ParsedImportRow[] | null>(null);
  const [importError, setImportError] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [importFileType, setImportFileType] = useState<'xlsx' | 'xls' | 'csv'>(
    'xlsx'
  );
  const [expandLevels, setExpandLevels] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [statusFilter, setStatusFilter] = useState<RowStatusFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validImportRows = useMemo(
    () => (importRows ? importRows.filter((r) => r.question && !r.error) : []),
    [importRows]
  );

  const invalidImportRows = useMemo(
    () => (importRows ? importRows.filter((r) => r.error) : []),
    [importRows]
  );

  const duplicateReasons = useMemo(() => {
    const map = new Map<number, 'bank' | 'file'>();
    if (!importRows) return map;

    const existingKeys = new Set(
      existingQuestions.map((q) => getQuestionDedupeKey(q))
    );
    const seenInFile = new Set<string>();

    for (const row of importRows) {
      if (!row.question || row.error) continue;
      const key = getQuestionDedupeKey(row.question);
      if (existingKeys.has(key)) {
        map.set(row.rowNumber, 'bank');
      } else if (seenInFile.has(key)) {
        map.set(row.rowNumber, 'file');
      } else {
        seenInFile.add(key);
      }
    }
    return map;
  }, [existingQuestions, importRows]);

  const rowsToImport = useMemo(() => {
    if (!skipDuplicates) return validImportRows;
    return validImportRows.filter(
      (r) => !duplicateReasons.has(r.rowNumber)
    );
  }, [duplicateReasons, skipDuplicates, validImportRows]);

  const filteredRows = useMemo(() => {
    if (!importRows) return [];
    const q = searchText.trim().toLowerCase();
    return importRows.filter((row) => {
      if (statusFilter === 'valid' && (!row.question || row.error)) {
        return false;
      }
      if (
        statusFilter === 'duplicate' &&
        !duplicateReasons.has(row.rowNumber)
      ) {
        return false;
      }
      if (statusFilter === 'invalid' && !row.error) {
        return false;
      }
      if (!q) return true;
      return (
        row.draft.content.toLowerCase().includes(q) ||
        row.draft.optionA.toLowerCase().includes(q) ||
        row.draft.optionB.toLowerCase().includes(q) ||
        row.draft.optionC.toLowerCase().includes(q) ||
        row.draft.optionD.toLowerCase().includes(q) ||
        row.draft.category.toLowerCase().includes(q) ||
        row.draft.tagsText.toLowerCase().includes(q)
      );
    });
  }, [duplicateReasons, importRows, statusFilter, searchText]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ROWS_PER_PAGE)
  );
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredRows.slice(start, start + ROWS_PER_PAGE);
  }, [filteredRows, safePage]);

  if (!isOpen) return null;

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError('');
    setImportRows(null);
    setImportFileName(file.name);
    setStatusFilter('all');
    setSearchText('');
    setPage(1);

    const ext = file.name.split('.').pop()?.toLowerCase();
    setImportFileType(
      ext === 'csv' ? 'csv' : ext === 'xls' ? 'xls' : 'xlsx'
    );

    try {
      const parsed = await parseQuestionImportFile(file, {
        existingCategories: categories,
        existingTags: tags,
        expandLevels,
      });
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

  const handleUpdateDraft = (
    rowNumber: number,
    patch: Partial<ImportRowDraft>
  ) => {
    setImportRows((prev) => {
      if (!prev) return prev;
      return prev.map((row) => {
        if (row.rowNumber !== rowNumber) return row;
        const nextDraft = { ...row.draft, ...patch };
        const validated = validateImportDraft(nextDraft, {
          existingCategories: categories,
          existingTags: tags,
          expandLevels: false,
        });
        return {
          rowNumber: row.rowNumber,
          draft: nextDraft,
          question: validated.question,
          error: validated.error,
        };
      });
    });
  };

  const handleDeleteRow = (rowNumber: number) => {
    setImportRows((prev) =>
      prev ? prev.filter((r) => r.rowNumber !== rowNumber) : prev
    );
  };

  const handleConfirm = () => {
    if (!importRows || rowsToImport.length === 0) return;
    const now = new Date().toISOString();
    const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanFileName = importFileName || `file_${Date.now()}.${importFileType}`;

    const fileRecord: UploadedFileRecord = {
      id: fileId,
      fileName: cleanFileName,
      fileType: importFileType,
      uploadedAt: now,
      updatedAt: now,
      totalRows: importRows.length,
      importedCount: rowsToImport.length,
    };

    const toAdd: Question[] = rowsToImport.map((row, index) => ({
      ...row.question!,
      id: `q-imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
      sourceFileId: fileId,
      sourceFileName: cleanFileName,
      createdAt: now,
      updatedAt: now,
    }));

    onConfirmImport(fileRecord, toAdd);
    setImportRows(null);
    setImportFileName('');
    setImportError('');
    onClose();
  };

  const handleCloseModal = () => {
    setImportRows(null);
    setImportError('');
    setImportFileName('');
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={handleCloseModal}
    >
      <div
        className="flex max-h-[calc(100dvh-20px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Nhập &amp; Chỉnh sửa trực tiếp File (Excel / CSV)
            </h3>
            <p className="text-xs text-slate-500">
              Hỗ trợ .xlsx, .xls, .csv &bull; Có thể sửa trực tiếp các dòng lỗi hoặc nội dung trước khi lưu vào hệ thống
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-slate-700">
            <span>
              Chưa có file đúng chuẩn? Tải ngay file mẫu để điền câu hỏi:
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => downloadTemplateFile('xlsx')}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-2xs hover:bg-blue-100"
              >
                <Download className="h-3.5 w-3.5" />
                Mẫu .xlsx
              </button>
              <button
                type="button"
                onClick={() => downloadTemplateFile('csv')}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-2xs hover:bg-blue-100"
              >
                <Download className="h-3.5 w-3.5" />
                Mẫu .csv
              </button>
            </div>
          </div>

          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={expandLevels}
              onChange={(e) => setExpandLevels(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-emerald-600"
            />
            <span>
              <strong className="text-emerald-900">
                Tự động tách &amp; mở rộng theo bậc lũy tiến (1–7):
              </strong>{' '}
              Khi cột <em>Nhóm kiến thức</em> ghi dạng{' '}
              <code>Lý thuyết - Kỹ thuật bậc 1, bậc 2...</code> hoặc theo bậc cụ thể, hệ thống tự động tách thành từng mục đầy đủ và tự động gán thẻ bậc tương ứng (Bậc 7 bao gồm bậc 1–7, bậc 6 gồm bậc 1–6...).
            </span>
          </label>

          <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-amber-600"
            />
            <span>
              <strong className="text-amber-900">
                Tự động loại bỏ câu trùng lặp
              </strong>{' '}
              (kiểm tra trùng nội dung + đáp án ngay trong file và với{' '}
              {existingQuestions.length} câu hỏi đã có trong ngân hàng).
            </span>
          </label>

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
            className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40"
          >
            <Upload className="h-7 w-7 text-blue-600" />
            <span className="mt-2 text-sm font-semibold text-slate-800">
              {importFileName
                ? `Đã chọn: ${importFileName} (nhấn để chọn file khác)`
                : 'Nhấn để chọn file .xlsx, .xls hoặc .csv từ máy tính'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Các cột: Nội dung câu hỏi, Đáp án A/B/C/D, Đáp án đúng, Giải thích, Nhóm kiến thức, Loại thi / Thẻ, Hình ảnh
            </span>
          </button>

          {importError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {importError}
            </div>
          )}

          {importRows && (
            <div className="mt-5 space-y-4">
              {/* Status summary & filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setPage(1);
                    }}
                    className={`rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                      statusFilter === 'all'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Tất cả ({importRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('valid');
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                      statusFilter === 'valid'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Hợp lệ ({validImportRows.length})
                  </button>
                  {duplicateReasons.size > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('duplicate');
                        setPage(1);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                        statusFilter === 'duplicate'
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      <Copy className="h-4 w-4" />
                      Trùng lặp ({duplicateReasons.size})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('invalid');
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                      statusFilter === 'invalid'
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    Cần sửa ({invalidImportRows.length})
                  </button>
                </div>

                <div className="relative min-w-56 flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Lọc nhanh dòng trong file..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              {/* Editable rows list */}
              {pagedRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                  Không có dòng nào phù hợp với bộ lọc hiện tại.
                </div>
              ) : (
                <div className="space-y-3">
                  {pagedRows.map((row) => {
                    const isErr = Boolean(row.error);
                    return (
                      <div
                        key={row.rowNumber}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          isErr
                            ? 'border-rose-300 bg-rose-50/40'
                            : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                              Dòng {row.rowNumber}
                            </span>
                            {isErr ? (
                              <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                <XCircle className="h-3.5 w-3.5" />
                                {row.error}
                              </span>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Hợp lệ
                                </span>
                                {duplicateReasons.has(row.rowNumber) && (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                    <Copy className="h-3 w-3" />
                                    {duplicateReasons.get(row.rowNumber) ===
                                    'bank'
                                      ? 'Trùng ngân hàng hiện có'
                                      : 'Trùng dòng trước trong file'}
                                    {skipDuplicates ? ' (tự bỏ qua)' : ''}
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.rowNumber)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                            title="Bỏ dòng này khỏi file"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Bỏ dòng
                          </button>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-6">
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Nội dung câu hỏi *
                            </label>
                            <textarea
                              rows={2}
                              value={row.draft.content}
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  content: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Nhóm kiến thức
                            </label>
                            <input
                              type="text"
                              list="import-cat-list"
                              value={row.draft.category}
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  category: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Đáp án đúng *
                            </label>
                            <select
                              value={
                                ['A', 'B', 'C', 'D'].includes(
                                  row.draft.correctAnswerRaw.trim().toUpperCase()
                                )
                                  ? row.draft.correctAnswerRaw
                                      .trim()
                                      .toUpperCase()
                                  : ''
                              }
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  correctAnswerRaw: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                            >
                              <option value="">
                                {row.draft.correctAnswerRaw
                                  ? `Không hợp lệ (${row.draft.correctAnswerRaw})`
                                  : '-- Chọn A/B/C/D --'}
                              </option>
                              <option value="A">A</option>
                              <option value="B">B</option>
                              <option value="C">C</option>
                              <option value="D">D</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-4">
                          {(
                            [
                              ['optionA', 'Đáp án A *'],
                              ['optionB', 'Đáp án B *'],
                              ['optionC', 'Đáp án C *'],
                              ['optionD', 'Đáp án D *'],
                            ] as const
                          ).map(([field, lbl]) => (
                            <div key={field}>
                              <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                                {lbl}
                              </label>
                              <input
                                type="text"
                                value={row.draft[field]}
                                onChange={(e) =>
                                  handleUpdateDraft(row.rowNumber, {
                                    [field]: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="grid gap-2 sm:grid-cols-3">
                          <div>
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Thẻ loại thi / bậc
                            </label>
                            <input
                              type="text"
                              value={row.draft.tagsText}
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  tagsText: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Giải thích
                            </label>
                            <input
                              type="text"
                              value={row.draft.explanation}
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  explanation: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-semibold text-slate-600">
                              Hình ảnh (URL)
                            </label>
                            <input
                              type="text"
                              value={row.draft.imageUrl}
                              onChange={(e) =>
                                handleUpdateDraft(row.rowNumber, {
                                  imageUrl: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <datalist id="import-cat-list">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span>
                    Trang {safePage} / {totalPages} (hiển thị {pagedRows.length}{' '}
                    / {filteredRows.length} dòng)
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-4 sm:px-6">
          <div className="space-y-0.5 text-xs text-slate-500">
            {duplicateReasons.size > 0 && skipDuplicates && (
              <div className="text-amber-700">
                Đã tự động bỏ qua {duplicateReasons.size} câu trùng lặp.
              </div>
            )}
            {invalidImportRows.length > 0 && (
              <div className="text-rose-700">
                Còn {invalidImportRows.length} dòng đang lỗi (chỉ các dòng hợp lệ sẽ được nhập, hoặc bạn có thể sửa ngay ở trên).
              </div>
            )}
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={handleCloseModal}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={rowsToImport.length === 0}
              onClick={handleConfirm}
              className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Nhập {rowsToImport.length} câu &amp; Lưu file
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
