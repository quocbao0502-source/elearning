import type {
  ExamConfig,
  ExamSectionConfig,
  ExamTrackOption,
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
  config: Pick<
    ExamConfig,
    | 'sourceType'
    | 'sourceCategories'
    | 'categoryMatchMode'
    | 'sourceTags'
    | 'tagMatchMode'
    | 'excludeCategories'
    | 'categoryQuotas'
    | 'sections'
  >
): Question[] {
  if (config.sections && config.sections.length > 0) {
    const seen = new Set<string>();
    const combined: Question[] = [];
    for (const sec of config.sections) {
      for (const q of getMatchingQuestionsForConfig(questions, {
        ...sec,
        sections: undefined,
      })) {
        if (!seen.has(q.id)) {
          seen.add(q.id);
          combined.push(q);
        }
      }
    }
    return combined;
  }

  const excludedSet = new Set(
    (config.excludeCategories ?? [])
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean)
  );

  const isExcluded = (q: Question): boolean => {
    if (excludedSet.size === 0) return false;
    return getQuestionCategories(q).some((cat) =>
      excludedSet.has(cat.trim().toLowerCase())
    );
  };

  const quotaCategories = (config.categoryQuotas ?? [])
    .map((item) => item.category)
    .filter(Boolean);

  if (quotaCategories.length > 0) {
    const tagMode = config.tagMatchMode ?? 'any';
    return questions.filter((q) => {
      if (isExcluded(q)) return false;
      const matchQuotaCat = matchesSelectedCategoriesCumulative(
        getQuestionCategories(q),
        quotaCategories,
        'any'
      );
      const matchTags = matchesSelectedTagsCumulative(
        q,
        config.sourceTags,
        tagMode
      );
      return matchQuotaCat && matchTags;
    });
  }

  if (config.sourceType === 'all') {
    return excludedSet.size === 0
      ? questions
      : questions.filter((q) => !isExcluded(q));
  }

  const catMode = config.categoryMatchMode ?? 'any';
  const tagMode = config.tagMatchMode ?? 'any';

  return questions.filter((q) => {
    if (isExcluded(q)) return false;
    const qCategories = getQuestionCategories(q);
    const matchCategory = matchesSelectedCategoriesCumulative(
      qCategories,
      config.sourceCategories,
      catMode
    );
    const matchTags = matchesSelectedTagsCumulative(
      q,
      config.sourceTags,
      tagMode
    );
    return matchCategory && matchTags;
  });
}

export function buildDefaultHotlineSections(
  parentConfig: Pick<
    ExamConfig,
    | 'sourceType'
    | 'sourceCategories'
    | 'categoryMatchMode'
    | 'sourceTags'
    | 'tagMatchMode'
  >,
  existingTrack?: Partial<ExamTrackOption>
): ExamSectionConfig[] {
  const existingPart2Categories = (
    existingTrack?.sourceCategories ??
    parentConfig.sourceCategories ??
    []
  ).filter((c) => c.trim().toLowerCase() !== 'hotline');

  const existingPart2Quotas = (existingTrack?.categoryQuotas ?? []).filter(
    (q) => q.category.trim().toLowerCase() !== 'hotline' && q.count > 0
  );

  const part2Categories =
    existingPart2Quotas.length > 0
      ? existingPart2Quotas.map((q) => q.category)
      : existingPart2Categories;

  const part2Tags = existingTrack?.sourceTags ?? parentConfig.sourceTags ?? [];

  return [
    {
      id: 'part-hotline',
      title: 'Phần 1: Phần Hotline',
      description:
        '20 câu hỏi chuyên ngành thi công sửa chữa điện nóng (Hotline), trộn ngẫu nhiên mỗi lượt thi.',
      questionCount: 20,
      sourceType: 'filtered',
      sourceCategories: ['Hotline'],
      categoryMatchMode: 'any',
      sourceTags: part2Tags,
      tagMatchMode: existingTrack?.tagMatchMode ?? parentConfig.tagMatchMode ?? 'any',
      excludeCategories: [],
      categoryQuotas: [],
    },
    {
      id: 'part-theory-practice',
      title: 'Phần 2: Lý thuyết kỹ thuật & Bài tập kỹ thuật',
      description:
        'Bao gồm lý thuyết kỹ thuật và bài tập kỹ thuật; số lượng câu hỏi do Quản trị viên điều chỉnh.',
      questionCount: existingTrack?.questionCount,
      sourceType:
        part2Categories.length > 0 || part2Tags.length > 0
          ? 'filtered'
          : parentConfig.sourceType,
      sourceCategories: part2Categories,
      categoryMatchMode:
        existingTrack?.categoryMatchMode ??
        parentConfig.categoryMatchMode ??
        'any',
      sourceTags: part2Tags,
      tagMatchMode: existingTrack?.tagMatchMode ?? parentConfig.tagMatchMode ?? 'any',
      excludeCategories: ['Hotline'],
      categoryQuotas: existingPart2Quotas,
    },
  ];
}

export function resolveSectionQuestionCount(
  section: ExamSectionConfig,
  fallbackCount: number
): number {
  const quotas = (section.categoryQuotas ?? []).filter((q) => q.count > 0);
  if (quotas.length > 0) {
    return quotas.reduce((sum, q) => sum + q.count, 0);
  }
  return section.questionCount ?? fallbackCount;
}

export function buildDefaultTeamTracks(
  parentConfig: Pick<
    ExamConfig,
    | 'sourceType'
    | 'sourceCategories'
    | 'categoryMatchMode'
    | 'sourceTags'
    | 'tagMatchMode'
  >
): ExamTrackOption[] {
  return [
    {
      id: 'track-hotline',
      name: 'Đội Thi công sửa chữa điện nóng',
      description:
        'Cuộc thi chia 2 phần: Phần 1 gồm 20 câu Hotline (trộn mỗi lần thi) và Phần 2 gồm Lý thuyết kỹ thuật & Bài tập kỹ thuật.',
      sourceType: 'filtered',
      sourceCategories: ['Hotline'],
      categoryMatchMode: 'any',
      sourceTags: parentConfig.sourceTags ?? [],
      tagMatchMode: parentConfig.tagMatchMode ?? 'any',
      excludeCategories: [],
      sections: buildDefaultHotlineSections(parentConfig),
    },
    {
      id: 'track-xl-qlvh',
      name: 'Đội Xây lắp/ Quản lý vận hành',
      description:
        'Bộ đề lý thuyết, bài tập kỹ thuật bậc nghề, xây lắp và quản lý vận hành lưới điện.',
      sourceType: parentConfig.sourceType,
      sourceCategories: parentConfig.sourceCategories ?? [],
      categoryMatchMode: parentConfig.categoryMatchMode ?? 'any',
      sourceTags: parentConfig.sourceTags ?? [],
      tagMatchMode: parentConfig.tagMatchMode ?? 'any',
      excludeCategories: ['Hotline'],
    },
  ];
}

export function mergeExamConfigWithTrack(
  parentConfig: ExamConfig,
  track: ExamTrackOption
): ExamConfig {
  const fallbackCount = track.questionCount ?? parentConfig.questionCount;

  if (track.sections && track.sections.length > 0) {
    const resolvedSections = track.sections.map((sec) => ({
      ...sec,
      questionCount: resolveSectionQuestionCount(sec, fallbackCount),
    }));
    const totalFromSections = resolvedSections.reduce(
      (sum, sec) => sum + (sec.questionCount ?? 0),
      0
    );

    return {
      ...parentConfig,
      id: `${parentConfig.id}__${track.id}`,
      name: `${parentConfig.name} — ${track.name}`,
      description: track.description || parentConfig.description,
      questionCount: totalFromSections,
      durationMinutes: track.durationMinutes ?? parentConfig.durationMinutes,
      passValue: track.passValue ?? parentConfig.passValue,
      sourceType: track.sourceType,
      sourceCategories: track.sourceCategories,
      categoryMatchMode: track.categoryMatchMode ?? 'any',
      sourceTags: track.sourceTags,
      tagMatchMode: track.tagMatchMode ?? 'any',
      excludeCategories: track.excludeCategories ?? [],
      categoryQuotas: track.categoryQuotas ?? [],
      sections: resolvedSections,
      tracks: undefined,
    };
  }

  const quotas = track.categoryQuotas ?? [];
  const quotaTotal = quotas.reduce((sum, q) => sum + Math.max(0, q.count), 0);
  const resolvedQuestionCount =
    quotas.length > 0 && quotaTotal > 0 ? quotaTotal : fallbackCount;

  return {
    ...parentConfig,
    id: `${parentConfig.id}__${track.id}`,
    name: `${parentConfig.name} — ${track.name}`,
    description: track.description || parentConfig.description,
    questionCount: resolvedQuestionCount,
    durationMinutes: track.durationMinutes ?? parentConfig.durationMinutes,
    passValue: track.passValue ?? parentConfig.passValue,
    sourceType: track.sourceType,
    sourceCategories: track.sourceCategories,
    categoryMatchMode: track.categoryMatchMode ?? 'any',
    sourceTags: track.sourceTags,
    tagMatchMode: track.tagMatchMode ?? 'any',
    excludeCategories: track.excludeCategories ?? [],
    categoryQuotas: quotas,
    sections: undefined,
    tracks: undefined,
  };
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

function selectQuestionsForSinglePool(
  questions: Question[],
  config: Pick<
    ExamConfig,
    | 'questionCount'
    | 'sourceType'
    | 'sourceCategories'
    | 'categoryMatchMode'
    | 'sourceTags'
    | 'tagMatchMode'
    | 'excludeCategories'
    | 'categoryQuotas'
  >,
  alreadyPickedIds?: Set<string>
): Question[] {
  const pool = getMatchingQuestionsForConfig(questions, config).filter(
    (q) => !alreadyPickedIds?.has(q.id)
  );
  const quotas = (config.categoryQuotas ?? []).filter((q) => q.count > 0);

  if (quotas.length > 0) {
    const pickedIds = new Set<string>(alreadyPickedIds ?? []);
    const pickedList: Question[] = [];

    for (const quota of quotas) {
      const catPool = shuffleArray(
        pool.filter(
          (q) =>
            !pickedIds.has(q.id) &&
            matchesSelectedCategoriesCumulative(
              getQuestionCategories(q),
              [quota.category],
              'any'
            )
        )
      ).slice(0, quota.count);

      for (const q of catPool) {
        pickedIds.add(q.id);
        pickedList.push(q);
      }
    }

    return shuffleArray(pickedList);
  }

  return shuffleArray(pool).slice(
    0,
    Math.min(config.questionCount, pool.length)
  );
}

export function buildShuffledExam(
  questions: Question[],
  config: ExamConfig
): ShuffledExamQuestion[] {
  if (config.sections && config.sections.length > 0) {
    const pickedIds = new Set<string>();
    const result: ShuffledExamQuestion[] = [];

    for (const sec of config.sections) {
      const secCount = resolveSectionQuestionCount(sec, config.questionCount);
      const secSelected = selectQuestionsForSinglePool(
        questions,
        {
          ...sec,
          questionCount: secCount,
        },
        pickedIds
      );

      for (const q of secSelected) {
        pickedIds.add(q.id);
        const displayOptions = OPTION_KEYS.map((key) => ({
          key,
          originalKey: key,
          text: q.options[key],
        }));

        result.push({
          originalQuestion: q,
          displayOptions,
          correctDisplayKey: q.correctAnswer,
          sectionId: sec.id,
          sectionTitle: sec.title,
        });
      }
    }

    return result;
  }

  const selected = selectQuestionsForSinglePool(questions, config);

  return selected.map((q) => {
    const displayOptions = OPTION_KEYS.map((key) => ({
      key,
      originalKey: key,
      text: q.options[key],
    }));

    return {
      originalQuestion: q,
      displayOptions,
      correctDisplayKey: q.correctAnswer,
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

export function computeTaxonomyCounts(
  questions: Question[],
  categories: string[],
  tags: string[]
): {
  categoryCounts: Map<string, number>;
  tagCounts: Map<string, number>;
} {
  const categoryCounts = new Map<string, number>();
  for (const cat of categories) {
    let total = 0;
    for (const q of questions) {
      if (
        matchesSelectedCategoriesCumulative(
          getQuestionCategories(q),
          [cat],
          'any'
        )
      ) {
        total += 1;
      }
    }
    categoryCounts.set(cat, total);
  }

  const tagCounts = new Map<string, number>();
  for (const tag of tags) {
    let total = 0;
    for (const q of questions) {
      if (matchesSelectedTagsCumulative(q, [tag], 'any')) {
        total += 1;
      }
    }
    tagCounts.set(tag, total);
  }

  return { categoryCounts, tagCounts };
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
