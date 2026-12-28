import type {
  ExamConfig,
  OptionKey,
  Question,
  ShuffledExamQuestion,
} from '../types/quiz';
import {
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from './levelExpander';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function parseCommaSeparatedList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,;|]/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

export function getQuestionCategories(
  q: Pick<Question, 'category' | 'categories'>
): string[] {
  if (q.categories && q.categories.length > 0) {
    return Array.from(
      new Set(q.categories.map((c) => c.trim()).filter(Boolean))
    );
  }
  return q.category.trim() ? [q.category.trim()] : [];
}

export function getMatchingQuestionsForConfig(
  questions: Question[],
  config: Pick<ExamConfig, 'sourceType' | 'sourceCategories' | 'sourceTags'>
): Question[] {
  if (config.sourceType === 'all') {
    return questions;
  }

  return questions.filter((q) => {
    const qCategories = getQuestionCategories(q);
    const matchCategory = matchesSelectedCategoriesCumulative(
      qCategories,
      config.sourceCategories,
      'any'
    );
    const matchTags = matchesSelectedTagsCumulative(
      q,
      config.sourceTags,
      'any'
    );
    return matchCategory && matchTags;
  });
}

export function getRequiredCorrectCount(
  config: Pick<ExamConfig, 'passRuleType' | 'passValue'>,
  actualQuestionCount: number
): number {
  if (actualQuestionCount === 0) return 0;
  if (config.passRuleType === 'percent') {
    return Math.ceil((config.passValue / 100) * actualQuestionCount);
  }
  return Math.min(config.passValue, actualQuestionCount);
}

export function buildShuffledExam(
  questions: Question[],
  config: ExamConfig
): ShuffledExamQuestion[] {
  const pool = getMatchingQuestionsForConfig(questions, config);
  const selected = shuffleArray(pool).slice(
    0,
    Math.min(config.questionCount, pool.length)
  );

  return selected.map((q) => {
    const shuffledKeys = shuffleArray(OPTION_KEYS);
    const displayOptions = shuffledKeys.map((origKey, idx) => ({
      key: OPTION_KEYS[idx],
      originalKey: origKey,
      text: q.options[origKey],
    }));
    const correctDisplay = displayOptions.find(
      (opt) => opt.originalKey === q.correctAnswer
    );

    return {
      originalQuestion: q,
      displayOptions,
      correctDisplayKey: correctDisplay ? correctDisplay.key : 'A',
    };
  });
}

export function formatDurationMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type TagMatchMode = 'any' | 'all';

export function matchesSelectedTags(
  itemTags: string[],
  selectedTags: string[],
  matchMode: TagMatchMode = 'any'
): boolean {
  if (selectedTags.length === 0) return true;
  if (matchMode === 'all') {
    return selectedTags.every((tag) => itemTags.includes(tag));
  }
  return selectedTags.some((tag) => itemTags.includes(tag));
}

export function extractUniqueCategoriesAndTags(questions: Question[]): {
  categories: string[];
  tags: string[];
} {
  const catSet = new Set<string>();
  const tagSet = new Set<string>();

  for (const q of questions) {
    for (const cat of getQuestionCategories(q)) {
      catSet.add(cat);
    }
    for (const tag of q.tags) {
      if (tag.trim()) tagSet.add(tag.trim());
    }
  }

  return {
    categories: Array.from(catSet).sort((a, b) => a.localeCompare(b, 'vi')),
    tags: Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'vi')),
  };
}
