import * as XLSX from 'xlsx';
import type { OptionKey, Question } from '../types/quiz';
import {
  getQuestionCategories,
  parseCommaSeparatedList,
} from './examGenerator';
import { expandCategoriesAndTagsWithLevels } from './levelExpander';

export interface ImportRowDraft {
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswerRaw: string;
  explanation: string;
  category: string;
  tagsText: string;
  imageUrl: string;
}

export interface ParsedImportRow {
  rowNumber: number;
  draft: ImportRowDraft;
  question?: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>;
  error?: string;
}

const HEADER_ALIASES: Record<string, string[]> = {
  content: [
    'nội dung câu hỏi',
    'noi dung cau hoi',
    'câu hỏi',
    'cau hoi',
    'content',
    'question',
  ],
  optionA: ['đáp án a', 'dap an a', 'a', 'optiona', 'option a'],
  optionB: ['đáp án b', 'dap an b', 'b', 'optionb', 'option b'],
  optionC: ['đáp án c', 'dap an c', 'c', 'optionc', 'option c'],
  optionD: ['đáp án d', 'dap an d', 'd', 'optiond', 'option d'],
  correctAnswer: [
    'đáp án đúng',
    'dap an dung',
    'đáp án',
    'dap an',
    'correctanswer',
    'correct',
    'answer',
  ],
  explanation: ['giải thích', 'giai thich', 'explanation', 'note'],
  category: [
    'nhóm kiến thức',
    'nhom kien thuc',
    'danh mục',
    'danh muc',
    'chủ đề',
    'chu de',
    'category',
    'topic',
  ],
  tags: [
    'loại thi / thẻ',
    'loai thi / the',
    'loại thi',
    'loai thi',
    'thẻ',
    'the',
    'tags',
    'tag',
    'bậc thi',
  ],
  imageUrl: [
    'hình ảnh',
    'hinh anh',
    'ảnh',
    'anh',
    'image',
    'imageurl',
    'image url',
  ],
};

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getFieldValue(
  row: Record<string, unknown>,
  fieldKey: keyof typeof HEADER_ALIASES
): string {
  const aliases = HEADER_ALIASES[fieldKey];
  for (const [rawKey, rawVal] of Object.entries(row)) {
    const normalized = normalizeHeader(rawKey);
    if (aliases.includes(normalized)) {
      return rawVal === undefined || rawVal === null
        ? ''
        : String(rawVal).trim();
    }
  }
  return '';
}

export function parseCorrectOption(raw: string): OptionKey | null {
  const upper = raw.trim().toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
    return upper;
  }
  // Handle values like "Đáp án A" or "A."
  const match = upper.match(/\b([ABCD])\b/);
  if (match) {
    return match[1] as OptionKey;
  }
  return null;
}

export interface ImportParseOptions {
  existingCategories?: string[];
  existingTags?: string[];
  expandLevels?: boolean;
}

export function validateImportDraft(
  draft: ImportRowDraft,
  options: ImportParseOptions = {}
): {
  question?: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>;
  error?: string;
} {
  const {
    existingCategories = [],
    existingTags = [],
    expandLevels = true,
  } = options;

  const content = draft.content.trim();
  const optionA = draft.optionA.trim();
  const optionB = draft.optionB.trim();
  const optionC = draft.optionC.trim();
  const optionD = draft.optionD.trim();
  const explanation = draft.explanation.trim();
  const imageUrl = draft.imageUrl.trim();

  const errors: string[] = [];
  if (!content) errors.push('Thiếu nội dung câu hỏi');
  if (!optionA || !optionB || !optionC || !optionD) {
    errors.push('Phải có đủ 4 đáp án A, B, C, D');
  }
  const correctAnswer = parseCorrectOption(draft.correctAnswerRaw);
  if (!correctAnswer) {
    errors.push(
      `Đáp án đúng không hợp lệ ("${draft.correctAnswerRaw.trim() || 'trống'}")`
    );
  }

  if (errors.length > 0 || !correctAnswer) {
    return { error: errors.join('; ') };
  }

  let finalCategories: string[];
  let finalTags: string[];

  if (expandLevels) {
    const expanded = expandCategoriesAndTagsWithLevels(
      draft.category,
      draft.tagsText,
      { existingCategories, existingTags, cumulative: false }
    );
    finalCategories =
      expanded.categories.length > 0
        ? expanded.categories
        : ['Chưa phân loại'];
    finalTags = expanded.tags;
  } else {
    const parsedCategories = parseCommaSeparatedList(draft.category);
    finalCategories =
      parsedCategories.length > 0 ? parsedCategories : ['Chưa phân loại'];
    finalTags = parseCommaSeparatedList(draft.tagsText);
  }

  return {
    question: {
      content,
      imageUrl: imageUrl || undefined,
      options: { A: optionA, B: optionB, C: optionC, D: optionD },
      correctAnswer,
      explanation: explanation || undefined,
      category: finalCategories[0],
      categories: finalCategories,
      tags: finalTags,
    },
  };
}

export async function parseQuestionImportFile(
  file: File,
  options: ImportParseOptions = {}
): Promise<ParsedImportRow[]> {
  const {
    existingCategories = [],
    existingTags = [],
    expandLevels = true,
  } = options;

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File không có dữ liệu sheet hợp lệ.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (rawRows.length === 0) {
    throw new Error('File không có dòng dữ liệu nào.');
  }

  return rawRows.map((row, index) => {
    const rowNumber = index + 2; // Header is row 1
    const rawCategory = getFieldValue(row, 'category') || 'Chưa phân loại';
    const rawTags = getFieldValue(row, 'tags');

    let normalizedCategory = rawCategory;
    let normalizedTags = rawTags;

    if (expandLevels) {
      const expanded = expandCategoriesAndTagsWithLevels(
        rawCategory,
        rawTags,
        { existingCategories, existingTags, cumulative: false }
      );
      if (expanded.categories.length > 0) {
        normalizedCategory = expanded.categories.join(', ');
      }
      normalizedTags = expanded.tags.join(', ');
    }

    const draft: ImportRowDraft = {
      content: getFieldValue(row, 'content'),
      optionA: getFieldValue(row, 'optionA'),
      optionB: getFieldValue(row, 'optionB'),
      optionC: getFieldValue(row, 'optionC'),
      optionD: getFieldValue(row, 'optionD'),
      correctAnswerRaw: getFieldValue(row, 'correctAnswer'),
      explanation: getFieldValue(row, 'explanation'),
      category: normalizedCategory,
      tagsText: normalizedTags,
      imageUrl: getFieldValue(row, 'imageUrl'),
    };

    const validated = validateImportDraft(draft, options);

    return {
      rowNumber,
      draft,
      ...validated,
    };
  });
}

function buildExportRows(questions: Question[]) {
  return questions.map((q) => ({
    'Nội dung câu hỏi': q.content,
    'Đáp án A': q.options.A,
    'Đáp án B': q.options.B,
    'Đáp án C': q.options.C,
    'Đáp án D': q.options.D,
    'Đáp án đúng': q.correctAnswer,
    'Giải thích': q.explanation || '',
    'Nhóm kiến thức': getQuestionCategories(q).join(', '),
    'Loại thi / Thẻ': q.tags.join(', '),
    'Hình ảnh': q.imageUrl || '',
  }));
}

export function downloadTemplateFile(format: 'xlsx' | 'csv'): void {
  const sampleRows = [
    {
      'Nội dung câu hỏi':
        'Khoảng cách an toàn tối thiểu khi không có rào chắn đối với điện áp 22 kV là bao nhiêu?',
      'Đáp án A': '0,7 mét',
      'Đáp án B': '1,0 mét',
      'Đáp án C': '1,5 mét',
      'Đáp án D': '2,0 mét',
      'Đáp án đúng': 'B',
      'Giải thích':
        'Theo Quy trình An toàn điện EVN, cấp điện áp từ trên 15kV đến 35kV là 1,0m.',
      'Nhóm kiến thức': 'An toàn điện',
      'Loại thi / Thẻ': 'Giữ bậc, Nâng bậc',
    },
    {
      'Nội dung câu hỏi':
        'Tần số danh định của hệ thống điện quốc gia Việt Nam là bao nhiêu?',
      'Đáp án A': '45 Hz',
      'Đáp án B': '50 Hz',
      'Đáp án C': '60 Hz',
      'Đáp án D': '100 Hz',
      'Đáp án đúng': 'B',
      'Giải thích': 'Hệ thống điện Việt Nam vận hành ở tần số chuẩn 50 Hz.',
      'Nhóm kiến thức': 'Vận hành lưới điện',
      'Loại thi / Thẻ': 'Giữ bậc',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 52 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 45 },
    { wch: 24 },
    { wch: 24 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Mau_Cau_Hoi');

  if (format === 'csv') {
    const csvContent = '\uFEFF' + XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, 'mau_nhap_cau_hoi_evn.csv');
  } else {
    XLSX.writeFile(workbook, 'mau_nhap_cau_hoi_evn.xlsx');
  }
}

export function exportQuestionsToFile(
  questions: Question[],
  filenameBase: string,
  format: 'xlsx' | 'csv'
): void {
  const safeBase =
    filenameBase
      .replace(/\.(xlsx|xls|csv)$/i, '')
      .replace(/[\\/:*?"<>|]/g, '_')
      .trim() || 'ngan_hang_cau_hoi_evn';

  const rows = buildExportRows(questions);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 52 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 45 },
    { wch: 24 },
    { wch: 24 },
    { wch: 32 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Ngan_Hang_Cau_Hoi');

  if (format === 'csv') {
    const csvContent = '\uFEFF' + XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `${safeBase}.csv`);
  } else {
    XLSX.writeFile(workbook, `${safeBase}.xlsx`);
  }
}

export function exportQuestionsToExcel(questions: Question[]): void {
  exportQuestionsToFile(questions, 'ngan_hang_cau_hoi_evn', 'xlsx');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
