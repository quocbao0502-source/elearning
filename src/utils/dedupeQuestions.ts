import type { Question, QuestionOptions } from '../types/quiz';
import { getQuestionCategories } from './examGenerator';

export function normalizeQuestionText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getQuestionDedupeKey(question: {
  content: string;
  options: QuestionOptions;
}): string {
  const normContent = normalizeQuestionText(question.content);
  const normOptions = [
    normalizeQuestionText(question.options.A),
    normalizeQuestionText(question.options.B),
    normalizeQuestionText(question.options.C),
    normalizeQuestionText(question.options.D),
  ]
    .sort()
    .join('||');
  return `${normContent}::${normOptions}`;
}

function mergeUniqueStrings(base: string[], extra: string[]): string[] {
  return Array.from(
    new Set([...base, ...extra].map((item) => item.trim()).filter(Boolean))
  );
}

function mergeDuplicateQuestion(kept: Question, dup: Question): Question {
  const keptCats = getQuestionCategories(kept);
  const dupCats = getQuestionCategories(dup);
  const mergedCats = mergeUniqueStrings(keptCats, dupCats);
  const nonEmptyCats = mergedCats.filter((c) => c !== 'Chưa phân loại');
  const finalCats =
    nonEmptyCats.length > 0 ? nonEmptyCats : ['Chưa phân loại'];

  const mergedTags = mergeUniqueStrings(kept.tags, dup.tags);
  const explanation = kept.explanation?.trim() || dup.explanation?.trim();
  const imageUrl = kept.imageUrl?.trim() || dup.imageUrl?.trim();

  return {
    ...kept,
    category: finalCats[0],
    categories: finalCats,
    tags: mergedTags,
    explanation: explanation || undefined,
    imageUrl: imageUrl || undefined,
  };
}

export function deduplicateQuestions(questions: Question[]): {
  uniqueQuestions: Question[];
  removedCount: number;
} {
  const indexByKey = new Map<string, number>();
  const uniqueQuestions: Question[] = [];
  let removedCount = 0;

  for (const question of questions) {
    const key = getQuestionDedupeKey(question);
    const existingIndex = indexByKey.get(key);
    if (existingIndex === undefined) {
      indexByKey.set(key, uniqueQuestions.length);
      uniqueQuestions.push(question);
    } else {
      uniqueQuestions[existingIndex] = mergeDuplicateQuestion(
        uniqueQuestions[existingIndex],
        question
      );
      removedCount += 1;
    }
  }

  return { uniqueQuestions, removedCount };
}

export function countDuplicateQuestions(questions: Question[]): number {
  const seen = new Set<string>();
  let duplicates = 0;
  for (const question of questions) {
    const key = getQuestionDedupeKey(question);
    if (seen.has(key)) {
      duplicates += 1;
    } else {
      seen.add(key);
    }
  }
  return duplicates;
}
