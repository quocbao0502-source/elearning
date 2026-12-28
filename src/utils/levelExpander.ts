import type { Question } from '../types/quiz';

export type CumulativeMatchMode = 'any' | 'all';

function splitCommaList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,;|]/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function readQuestionCategories(
  q: Pick<Question, 'category' | 'categories'>
): string[] {
  if (q.categories && q.categories.length > 0) {
    return Array.from(
      new Set(q.categories.map((c) => c.trim()).filter(Boolean))
    );
  }
  return q.category.trim() ? [q.category.trim()] : [];
}

const MAX_LEVEL = 7;

const PREFIXED_LEVEL_RE = /^(.+?)[\s\-–]+bậc\s*([1-7])$/i;
const BARE_LEVEL_RE = /^bậc\s*([1-7])$/i;
const DIGIT_ONLY_RE = /^([1-7])$/;
const LEVEL_TAG_RANGE_RE = /^bậc\s*([1-7](?:\s*[-–,/]\s*[1-7])*)$/i;

export function normalizeLevelPrefixKey(prefix: string): string {
  return prefix.toLowerCase().replace(/[\s\-–]+/g, ' ').trim();
}

export function parseCategoryLevel(
  category: string
): { prefix: string; prefixKey: string; level: number } | null {
  const trimmed = category.trim();
  const prefixed = trimmed.match(PREFIXED_LEVEL_RE);
  if (prefixed) {
    const prefix = prefixed[1].trim();
    return {
      prefix,
      prefixKey: normalizeLevelPrefixKey(prefix),
      level: Number(prefixed[2]),
    };
  }
  const bare = trimmed.match(BARE_LEVEL_RE);
  if (bare) {
    return {
      prefix: 'Bậc',
      prefixKey: 'bậc',
      level: Number(bare[1]),
    };
  }
  return null;
}

export function parseLevelNumbersFromTag(tag: string): number[] {
  const match = tag.trim().match(LEVEL_TAG_RANGE_RE);
  if (!match) return [];
  const nums = match[1]
    .split(/[-–,/]/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL);
  return Array.from(new Set(nums));
}

export function isAggregateRankCategory(category: string): boolean {
  const normalized = category
    .toLowerCase()
    .replace(/[\s/\\|,&\-–]+/g, ' ')
    .trim();
  return (
    normalized.includes('nâng bậc') && normalized.includes('giữ bậc')
  );
}

function normalizeCategoryToken(category: string): string {
  return category.trim().replace(/\s+/g, ' ').toLowerCase();
}

function questionMatchesSingleCategory(
  questionCategories: string[],
  selectedCategory: string
): boolean {
  const selectedNorm = normalizeCategoryToken(selectedCategory);
  if (
    questionCategories.some(
      (qCat) => normalizeCategoryToken(qCat) === selectedNorm
    )
  ) {
    return true;
  }

  if (isAggregateRankCategory(selectedCategory)) {
    return questionCategories.some(
      (qCat) =>
        parseCategoryLevel(qCat) !== null || isAggregateRankCategory(qCat)
    );
  }

  const selectedParsed = parseCategoryLevel(selectedCategory);
  if (!selectedParsed) return false;

  return questionCategories.some((qCat) => {
    const qParsed = parseCategoryLevel(qCat);
    if (!qParsed) return false;
    return (
      qParsed.prefixKey === selectedParsed.prefixKey &&
      qParsed.level <= selectedParsed.level
    );
  });
}

export function matchesSelectedCategoriesCumulative(
  questionCategories: string[],
  selectedCategories: string[],
  matchMode: CumulativeMatchMode = 'any'
): boolean {
  if (selectedCategories.length === 0) return true;
  if (matchMode === 'all') {
    return selectedCategories.every((sel) =>
      questionMatchesSingleCategory(questionCategories, sel)
    );
  }
  return selectedCategories.some((sel) =>
    questionMatchesSingleCategory(questionCategories, sel)
  );
}

function questionMatchesSingleTag(
  question: Pick<Question, 'category' | 'categories' | 'tags'>,
  selectedTag: string
): boolean {
  if (question.tags.includes(selectedTag)) {
    return true;
  }
  const selectedLevels = parseLevelNumbersFromTag(selectedTag);
  if (selectedLevels.length === 0) return false;

  const maxSelectedLevel = Math.max(...selectedLevels);

  // Cumulative rule: selecting tag "Bậc K" includes questions from Bậc 1..K
  const tagMatch = question.tags.some((qTag) => {
    const qLevels = parseLevelNumbersFromTag(qTag);
    return qLevels.some((lvl) => lvl <= maxSelectedLevel);
  });
  if (tagMatch) return true;

  return readQuestionCategories(question).some((qCat) => {
    const parsed = parseCategoryLevel(qCat);
    return parsed !== null && parsed.level <= maxSelectedLevel;
  });
}

export function matchesSelectedTagsCumulative(
  question: Pick<Question, 'category' | 'categories' | 'tags'>,
  selectedTags: string[],
  matchMode: CumulativeMatchMode = 'any'
): boolean {
  if (selectedTags.length === 0) return true;
  if (matchMode === 'all') {
    return selectedTags.every((sel) => questionMatchesSingleTag(question, sel));
  }
  return selectedTags.some((sel) => questionMatchesSingleTag(question, sel));
}

function findCaseInsensitiveMatch(
  candidate: string,
  existingList: string[]
): string {
  const lower = candidate.toLowerCase();
  const found = existingList.find((item) => item.trim().toLowerCase() === lower);
  return found ?? candidate;
}

function resolveTagForLevel(level: number, existingTags: string[]): string {
  const exactCandidate = `Bậc ${level}`;
  const exactMatch = existingTags.find(
    (t) => t.trim().toLowerCase() === exactCandidate.toLowerCase()
  );
  if (exactMatch) return exactMatch;

  const rangeMatch = existingTags.find((t) =>
    parseLevelNumbersFromTag(t).includes(level)
  );
  if (rangeMatch) return rangeMatch;

  return exactCandidate;
}

export interface ExpandLevelsOptions {
  existingCategories?: string[];
  existingTags?: string[];
  cumulative?: boolean;
}

export interface ExpandedTaxonomyResult {
  categories: string[];
  tags: string[];
  detectedLevels: number[];
}

/**
 * Parses category & tag text from Excel or Admin input:
 * - Inherits prefix for shorthand segments like "Lý thuyết - Kỹ thuật bậc 1, bậc 2, bậc 3..."
 * - Automatically adds corresponding level tags into `tags` while preserving existing tags.
 * - When `cumulative` is true, also expands upward to Bậc 7 on the record itself.
 */
export function expandCategoriesAndTagsWithLevels(
  rawCategoriesText: string,
  rawTagsText: string,
  options: ExpandLevelsOptions = {}
): ExpandedTaxonomyResult {
  const {
    existingCategories = [],
    existingTags = [],
    cumulative = false,
  } = options;

  const rawCategoryTokens = splitCommaList(rawCategoriesText);
  const rawTagTokens = splitCommaList(rawTagsText);

  const plainCategories: string[] = [];
  const prefixLevels = new Map<string, Set<number>>();
  const allDetectedLevels = new Set<number>();

  let lastPrefix: string | null = null;

  for (const token of rawCategoryTokens) {
    const prefixed = token.match(PREFIXED_LEVEL_RE);
    if (prefixed) {
      const prefix = prefixed[1].trim();
      const level = Number(prefixed[2]);
      lastPrefix = prefix;
      allDetectedLevels.add(level);

      const set = prefixLevels.get(prefix) ?? new Set<number>();
      set.add(level);
      prefixLevels.set(prefix, set);
      continue;
    }

    const bare = token.match(BARE_LEVEL_RE);
    if (bare) {
      const level = Number(bare[1]);
      allDetectedLevels.add(level);
      const prefixKey = lastPrefix ?? 'Bậc';
      const set = prefixLevels.get(prefixKey) ?? new Set<number>();
      set.add(level);
      prefixLevels.set(prefixKey, set);
      continue;
    }

    const digit = lastPrefix ? token.match(DIGIT_ONLY_RE) : null;
    if (digit && lastPrefix) {
      const level = Number(digit[1]);
      allDetectedLevels.add(level);
      const set = prefixLevels.get(lastPrefix) ?? new Set<number>();
      set.add(level);
      prefixLevels.set(lastPrefix, set);
      continue;
    }

    lastPrefix = null;
    plainCategories.push(findCaseInsensitiveMatch(token, existingCategories));
  }

  for (const tagToken of rawTagTokens) {
    for (const lvl of parseLevelNumbersFromTag(tagToken)) {
      allDetectedLevels.add(lvl);
    }
  }

  const expandedCategories: string[] = [...plainCategories];

  for (const [prefix, levelSet] of prefixLevels.entries()) {
    const levels = Array.from(levelSet).sort((a, b) => a - b);
    const targetLevels = cumulative
      ? Array.from(
          { length: MAX_LEVEL - levels[0] + 1 },
          (_, idx) => levels[0] + idx
        )
      : levels;

    for (const lvl of targetLevels) {
      const formatted =
        prefix === 'Bậc' ? `Bậc ${lvl}` : `${prefix} bậc ${lvl}`;
      expandedCategories.push(
        findCaseInsensitiveMatch(formatted, existingCategories)
      );
    }
  }

  const finalCategories = Array.from(new Set(expandedCategories));

  const finalTags: string[] = rawTagTokens.map((t) =>
    findCaseInsensitiveMatch(t, existingTags)
  );

  if (allDetectedLevels.size > 0) {
    const sortedLevels = Array.from(allDetectedLevels).sort((a, b) => a - b);
    const targetTagLevels = cumulative
      ? Array.from(
          { length: MAX_LEVEL - sortedLevels[0] + 1 },
          (_, idx) => sortedLevels[0] + idx
        )
      : sortedLevels;

    for (const lvl of targetTagLevels) {
      const resolvedTag = resolveTagForLevel(lvl, existingTags);
      if (!finalTags.includes(resolvedTag)) {
        finalTags.push(resolvedTag);
      }
    }
  }

  return {
    categories: finalCategories,
    tags: Array.from(new Set(finalTags)),
    detectedLevels: Array.from(allDetectedLevels).sort((a, b) => a - b),
  };
}
