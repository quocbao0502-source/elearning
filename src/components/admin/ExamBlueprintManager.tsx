import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Layers,
  Minus,
  Plus,
  Save,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  ExamCategoryQuota,
  ExamConfig,
  ExamTrackOption,
  Question,
  SiteContentConfig,
  TaxonomyMatchMode,
} from '../../types/quiz';
import {
  computeTaxonomyCounts,
  extractUniqueCategoriesAndTags,
  getMatchingQuestionsForConfig,
  getQuestionCategories,
  mergeExamConfigWithTrack,
  resolveSectionQuestionCount,
} from '../../utils/examGenerator';
import {
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from '../../utils/levelExpander';

interface ExamBlueprintManagerProps {
  configs: ExamConfig[];
  questions: Question[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveConfig: (config: ExamConfig) => void;
}

type AllocationMode = 'pooled' | 'per_category';

interface BlueprintDraft {
  hasTwoPartSections: boolean;
  part1QuestionCount: number;
  allocationMode: AllocationMode;
  questionCount: number;
  durationMinutes: number;
  passValue: number;
  attachedCategories: string[];
  categoryQuotas: ExamCategoryQuota[];
  attachedTags: string[];
  tagMatchMode: TaxonomyMatchMode;
  excludedCategories: string[];
}

function buildDraftFromTarget(
  exam: ExamConfig | null,
  track: ExamTrackOption | null
): BlueprintDraft {
  if (!exam) {
    return {
      hasTwoPartSections: false,
      part1QuestionCount: 20,
      allocationMode: 'pooled',
      questionCount: 10,
      durationMinutes: 15,
      passValue: 70,
      attachedCategories: [],
      categoryQuotas: [],
      attachedTags: [],
      tagMatchMode: 'any',
      excludedCategories: [],
    };
  }

  if (track && track.sections && track.sections.length >= 2) {
    const sec1 = track.sections[0];
    const sec2 = track.sections[1];
    const quotas = sec2.categoryQuotas ?? [];
    const hasQuotas = quotas.length > 0;
    const quotaCats = quotas.map((q) => q.category);
    return {
      hasTwoPartSections: true,
      part1QuestionCount: sec1.questionCount ?? 20,
      allocationMode: hasQuotas ? 'per_category' : 'pooled',
      questionCount: sec2.questionCount ?? track.questionCount ?? exam.questionCount,
      durationMinutes: track.durationMinutes ?? exam.durationMinutes,
      passValue: track.passValue ?? exam.passValue,
      attachedCategories: hasQuotas ? quotaCats : sec2.sourceCategories,
      categoryQuotas: quotas,
      attachedTags: sec2.sourceTags ?? [],
      tagMatchMode: sec2.tagMatchMode ?? 'any',
      excludedCategories: sec2.excludeCategories ?? ['Hotline'],
    };
  }

  if (track) {
    const quotas = track.categoryQuotas ?? [];
    const hasQuotas = quotas.length > 0;
    const quotaCats = quotas.map((q) => q.category);
    return {
      hasTwoPartSections: false,
      part1QuestionCount: 20,
      allocationMode: hasQuotas ? 'per_category' : 'pooled',
      questionCount: track.questionCount ?? exam.questionCount,
      durationMinutes: track.durationMinutes ?? exam.durationMinutes,
      passValue: track.passValue ?? exam.passValue,
      attachedCategories: hasQuotas ? quotaCats : track.sourceCategories,
      categoryQuotas: quotas,
      attachedTags: track.sourceTags ?? [],
      tagMatchMode: track.tagMatchMode ?? 'any',
      excludedCategories: track.excludeCategories ?? [],
    };
  }

  const quotas = exam.categoryQuotas ?? [];
  const hasQuotas = quotas.length > 0;
  const quotaCats = quotas.map((q) => q.category);
  return {
    hasTwoPartSections: false,
    part1QuestionCount: 20,
    allocationMode: hasQuotas ? 'per_category' : 'pooled',
    questionCount: exam.questionCount,
    durationMinutes: exam.durationMinutes,
    passValue: exam.passValue,
    attachedCategories: hasQuotas ? quotaCats : exam.sourceCategories,
    categoryQuotas: quotas,
    attachedTags: exam.sourceTags ?? [],
    tagMatchMode: exam.tagMatchMode ?? 'any',
    excludedCategories: exam.excludeCategories ?? [],
  };
}

export function ExamBlueprintManager({
  configs,
  questions,
  categories,
  tags,
  siteContent,
  onSaveConfig,
}: ExamBlueprintManagerProps) {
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

  const { categoryCounts } = useMemo(
    () => computeTaxonomyCounts(questions, availableCategories, availableTags),
    [questions, availableCategories, availableTags]
  );

  const [selectedExamId, setSelectedExamId] = useState<string>(
    configs[0]?.id ?? ''
  );
  const selectedExam = useMemo(
    () => configs.find((c) => c.id === selectedExamId) ?? configs[0] ?? null,
    [configs, selectedExamId]
  );

  const tracks = useMemo(() => selectedExam?.tracks ?? [], [selectedExam]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('');

  const activeTrack: ExamTrackOption | null = useMemo(() => {
    if (!selectedExam || tracks.length === 0) return null;
    return tracks.find((t) => t.id === selectedTrackId) ?? tracks[0];
  }, [selectedExam, tracks, selectedTrackId]);

  const initialExam = configs[0] ?? null;
  const initialTrack = initialExam?.tracks?.[0] ?? null;
  const initialDraft = buildDraftFromTarget(initialExam, initialTrack);

  // Editable draft state for the currently selected target (either activeTrack or selectedExam)
  const [hasTwoPartSections, setHasTwoPartSections] = useState<boolean>(
    initialDraft.hasTwoPartSections
  );
  const [part1QuestionCount, setPart1QuestionCount] = useState<number>(
    initialDraft.part1QuestionCount
  );
  const [allocationMode, setAllocationMode] = useState<AllocationMode>(
    initialDraft.allocationMode
  );
  const [questionCount, setQuestionCount] = useState<number>(
    initialDraft.questionCount
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(
    initialDraft.durationMinutes
  );
  const [passValue, setPassValue] = useState<number>(initialDraft.passValue);
  const [attachedCategories, setAttachedCategories] = useState<string[]>(
    initialDraft.attachedCategories
  );
  const [categoryQuotas, setCategoryQuotas] = useState<ExamCategoryQuota[]>(
    initialDraft.categoryQuotas
  );
  const [attachedTags, setAttachedTags] = useState<string[]>(
    initialDraft.attachedTags
  );
  const [tagMatchMode, setTagMatchMode] = useState<TaxonomyMatchMode>(
    initialDraft.tagMatchMode
  );
  const [excludedCategories, setExcludedCategories] = useState<string[]>(
    initialDraft.excludedCategories
  );
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const applyDraft = (exam: ExamConfig | null, track: ExamTrackOption | null) => {
    const next = buildDraftFromTarget(exam, track);
    setHasTwoPartSections(next.hasTwoPartSections);
    setPart1QuestionCount(next.part1QuestionCount);
    setAllocationMode(next.allocationMode);
    setQuestionCount(next.questionCount);
    setDurationMinutes(next.durationMinutes);
    setPassValue(next.passValue);
    setAttachedCategories(next.attachedCategories);
    setCategoryQuotas(next.categoryQuotas);
    setAttachedTags(next.attachedTags);
    setTagMatchMode(next.tagMatchMode);
    setExcludedCategories(next.excludedCategories);
    setSavedNotice(false);
  };

  // Helper: count available questions for a specific category under current tag/exclude filters
  const getCategoryAvailableCount = (cat: string): number => {
    const excludedSet = new Set(
      excludedCategories.map((c) => c.trim().toLowerCase())
    );
    if (excludedSet.has(cat.trim().toLowerCase())) return 0;

    return questions.filter((q) => {
      const qCats = getQuestionCategories(q);
      if (qCats.some((c) => excludedSet.has(c.trim().toLowerCase()))) {
        return false;
      }
      const matchCat = matchesSelectedCategoriesCumulative(qCats, [cat], 'any');
      const matchTags = matchesSelectedTagsCumulative(
        q,
        attachedTags,
        tagMatchMode
      );
      return matchCat && matchTags;
    }).length;
  };

  // Total matching pool for preview
  const matchingPoolCount = useMemo(() => {
    if (!selectedExam) return 0;
    const isAllCategories =
      attachedCategories.length === 0 && attachedTags.length === 0;
    return getMatchingQuestionsForConfig(questions, {
      sourceType: isAllCategories ? 'all' : 'filtered',
      sourceCategories: attachedCategories,
      categoryMatchMode: 'any',
      sourceTags: attachedTags,
      tagMatchMode,
      excludeCategories: excludedCategories,
      categoryQuotas:
        allocationMode === 'per_category' ? categoryQuotas : undefined,
    }).length;
  }, [
    selectedExam,
    questions,
    attachedCategories,
    attachedTags,
    tagMatchMode,
    excludedCategories,
    allocationMode,
    categoryQuotas,
  ]);

  const totalQuotaCount = useMemo(
    () => categoryQuotas.reduce((sum, item) => sum + Math.max(0, item.count), 0),
    [categoryQuotas]
  );

  const part1AvailableCount = useMemo(() => {
    if (!hasTwoPartSections || !activeTrack?.sections?.[0]) return 0;
    return getMatchingQuestionsForConfig(questions, {
      ...activeTrack.sections[0],
      sourceTags: attachedTags,
      tagMatchMode,
    }).length;
  }, [hasTwoPartSections, activeTrack, questions, attachedTags, tagMatchMode]);

  const effectivePart2Questions =
    allocationMode === 'per_category' && categoryQuotas.length > 0
      ? totalQuotaCount
      : questionCount;

  const effectiveTotalQuestions = hasTwoPartSections
    ? part1QuestionCount + effectivePart2Questions
    : effectivePart2Questions;

  const handleToggleAttachCategory = (cat: string) => {
    const isAttached = attachedCategories.includes(cat);
    if (isAttached) {
      setAttachedCategories((prev) => prev.filter((c) => c !== cat));
      setCategoryQuotas((prev) => prev.filter((q) => q.category !== cat));
    } else {
      const avail = getCategoryAvailableCount(cat);
      const defaultPerCat = Math.min(10, Math.max(1, avail));
      setAttachedCategories((prev) => [...prev, cat]);
      setCategoryQuotas((prev) => [
        ...prev,
        { category: cat, count: defaultPerCat },
      ]);
      // Ensure attached category isn't also excluded
      setExcludedCategories((prev) => prev.filter((c) => c !== cat));
    }
  };

  const handleSwitchMode = (nextMode: AllocationMode) => {
    setAllocationMode(nextMode);
    if (nextMode === 'per_category' && attachedCategories.length > 0) {
      setCategoryQuotas((prev) => {
        const existingMap = new Map(prev.map((q) => [q.category, q.count]));
        const perCatDefault = Math.max(
          1,
          Math.round(questionCount / attachedCategories.length)
        );
        return attachedCategories.map((cat) => ({
          category: cat,
          count: existingMap.get(cat) ?? perCatDefault,
        }));
      });
    }
  };

  const handleUpdateQuotaCount = (category: string, nextCount: number) => {
    const clamped = Math.max(0, nextCount);
    setCategoryQuotas((prev) =>
      prev.map((item) =>
        item.category === category ? { ...item, count: clamped } : item
      )
    );
  };

  const handleToggleAttachTag = (tag: string) => {
    setAttachedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleToggleExcludeCategory = (cat: string) => {
    const isExcluded = excludedCategories.includes(cat);
    if (isExcluded) {
      setExcludedCategories((prev) => prev.filter((c) => c !== cat));
    } else {
      setExcludedCategories((prev) => [...prev, cat]);
      // Remove from attached if excluded
      setAttachedCategories((prev) => prev.filter((c) => c !== cat));
      setCategoryQuotas((prev) => prev.filter((q) => q.category !== cat));
    }
  };

  const handleSave = () => {
    if (!selectedExam) return;

    const cleanQuotas =
      allocationMode === 'per_category'
        ? categoryQuotas.filter((q) => q.count > 0)
        : [];

    const hasFilters =
      attachedCategories.length > 0 || attachedTags.length > 0;
    const finalSourceType = hasFilters ? 'filtered' : 'all';
    const finalQuestionCount =
      allocationMode === 'per_category' && cleanQuotas.length > 0
        ? cleanQuotas.reduce((sum, q) => sum + q.count, 0)
        : Math.max(1, questionCount);

    const now = new Date().toISOString();

    if (activeTrack) {
      const updatedTracks: ExamTrackOption[] = (selectedExam.tracks ?? []).map(
        (tr) => {
          if (tr.id !== activeTrack.id) return tr;
          if (hasTwoPartSections && tr.sections && tr.sections.length >= 2) {
            const sec1 = tr.sections[0];
            const sec2 = tr.sections[1];
            const part1Count = Math.max(1, part1QuestionCount);
            const part2Count = finalQuestionCount;
            return {
              ...tr,
              sections: [
                {
                  ...sec1,
                  questionCount: part1Count,
                  sourceTags: attachedTags,
                  tagMatchMode,
                },
                {
                  ...sec2,
                  sourceType: finalSourceType,
                  sourceCategories: attachedCategories,
                  categoryMatchMode: 'any',
                  sourceTags: attachedTags,
                  tagMatchMode,
                  excludeCategories: excludedCategories,
                  categoryQuotas: cleanQuotas,
                  questionCount: part2Count,
                },
              ],
              questionCount: part1Count + part2Count,
              durationMinutes: Math.max(1, durationMinutes),
              passValue: Math.min(100, Math.max(1, passValue)),
            };
          }
          return {
            ...tr,
            sourceType: finalSourceType,
            sourceCategories: attachedCategories,
            categoryMatchMode: 'any',
            sourceTags: attachedTags,
            tagMatchMode,
            excludeCategories: excludedCategories,
            categoryQuotas: cleanQuotas,
            questionCount: finalQuestionCount,
            durationMinutes: Math.max(1, durationMinutes),
            passValue: Math.min(100, Math.max(1, passValue)),
          };
        }
      );

      onSaveConfig({
        ...selectedExam,
        tracks: updatedTracks,
        updatedAt: now,
      });
    } else {
      onSaveConfig({
        ...selectedExam,
        questionCount: finalQuestionCount,
        durationMinutes: Math.max(1, durationMinutes),
        passRuleType: 'percent',
        passValue: Math.min(100, Math.max(1, passValue)),
        sourceType: finalSourceType,
        sourceCategories: attachedCategories,
        categoryMatchMode: 'any',
        sourceTags: attachedTags,
        tagMatchMode,
        excludeCategories: excludedCategories,
        categoryQuotas: cleanQuotas,
        updatedAt: now,
      });
    }

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  if (configs.length === 0 || !selectedExam) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        Chưa có hình thức thi thử nào. Hãy tạo hình thức thi ở tab{' '}
        <strong>{siteContent.adminTabExams}</strong> trước.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Phân bổ số lượng câu hỏi &amp; Gắn thẻ {siteContent.categoryLabel}
          </h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Chọn kỳ thi / đội thi để gắn thẻ các {siteContent.categoryLabel.toLowerCase()} tương ứng (tự động lấy kèm câu hỏi của thẻ đó) và điều chỉnh số lượng câu hỏi.
          </p>
        </div>
      </div>

      {/* Step 1: Select Exam & Track */}
      <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border bg-white p-4 shadow-xs sm:p-5 space-y-4">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Chọn hình thức thi
          </label>
          <div className="flex flex-wrap gap-2">
            {configs.map((cfg) => {
              const active = cfg.id === selectedExam.id;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  onClick={() => {
                    const nextTrack = cfg.tracks?.[0] ?? null;
                    setSelectedExamId(cfg.id);
                    setSelectedTrackId(nextTrack?.id ?? '');
                    applyDraft(cfg, nextTrack);
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  {cfg.name}
                  {cfg.tracks && cfg.tracks.length > 0 && (
                    <span
                      className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cfg.tracks.length} đội
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {tracks.length > 0 && (
          <div className="border-t border-slate-100 pt-3.5">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-amber-700">
              2. Chọn đội thi cần điều chỉnh
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {tracks.map((tr, idx) => {
                const isSelected = activeTrack?.id === tr.id;
                const trQuotas = tr.categoryQuotas ?? [];
                const trCount =
                  tr.sections && tr.sections.length > 0
                    ? mergeExamConfigWithTrack(selectedExam, tr).questionCount
                    : trQuotas.length > 0
                      ? trQuotas.reduce((s, q) => s + q.count, 0)
                      : (tr.questionCount ?? selectedExam.questionCount);

                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      setSelectedTrackId(tr.id);
                      applyDraft(selectedExam, tr);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-left transition-all ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/80 text-slate-900 shadow-2xs'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-amber-300 hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold text-white ${
                            isSelected ? 'bg-amber-600' : 'bg-slate-400'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate text-sm font-bold">
                          {tr.name}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {tr.sections && tr.sections.length >= 2
                          ? `2 phần: Hotline (${resolveSectionQuestionCount(tr.sections[0], 20)} câu) + Lý thuyết & BT (${resolveSectionQuestionCount(tr.sections[1], selectedExam.questionCount)} câu)`
                          : tr.sourceCategories.length > 0
                            ? `Đang gắn: ${tr.sourceCategories.join(', ')}`
                            : trQuotas.length > 0
                              ? `Đã phân bổ ${trQuotas.length} nhóm`
                              : 'Nguồn chung theo kỳ thi'}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs">
                      {trCount} câu
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Step 2: General Exam Parameters & Allocation Mode */}
      <div className="evn-orbit-card evn-orbit-amber evn-orbit-sm rounded-2xl border bg-white p-4 shadow-xs sm:p-5 space-y-4">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Thông số đề thi:{' '}
            <span className="text-blue-700">
              {selectedExam.name}
              {activeTrack ? ` — ${activeTrack.name}` : ''}
            </span>
          </h3>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              (hasTwoPartSections
                ? part1AvailableCount >= part1QuestionCount &&
                  matchingPoolCount >= effectivePart2Questions
                : matchingPoolCount >= effectiveTotalQuestions) &&
              effectiveTotalQuestions > 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Nguồn khớp:{' '}
            {hasTwoPartSections
              ? `${part1AvailableCount} Hotline + ${matchingPoolCount} Lý thuyết & BT`
              : `${matchingPoolCount} câu khả dụng`}
          </span>
        </div>

        {hasTwoPartSections && (
          <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-amber-900">
                  Phần 1: Phần Hotline (trộn mỗi lần thi)
                </label>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  Có sẵn: {part1AvailableCount} câu
                </span>
              </div>
              <input
                type="number"
                min={1}
                max={200}
                value={part1QuestionCount}
                onChange={(e) =>
                  setPart1QuestionCount(Math.max(1, Number(e.target.value) || 1))
                }
                className="mt-1.5 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-center rounded-xl border border-blue-200/80 bg-white/85 px-3.5 py-2.5 text-xs">
              <div className="font-bold text-blue-900">
                Phần 2: Lý thuyết kỹ thuật &amp; Bài tập kỹ thuật
              </div>
              <div className="mt-1 text-slate-600">
                Số câu Phần 2:{' '}
                <strong className="text-blue-700">
                  {effectivePart2Questions} câu
                </strong>{' '}
                &bull; Tổng đề thi:{' '}
                <strong className="text-slate-900">
                  {effectiveTotalQuestions} câu
                </strong>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {hasTwoPartSections
                ? allocationMode === 'per_category' && categoryQuotas.length > 0
                  ? 'Số câu Phần 2 (tự cộng từ các nhóm)'
                  : 'Số câu Phần 2 (Lý thuyết & Bài tập KT)'
                : allocationMode === 'per_category' && categoryQuotas.length > 0
                  ? 'Tổng số câu (tự cộng từ các nhóm)'
                  : 'Tổng số lượng câu hỏi trong đề'}
            </label>
            <input
              type="number"
              min={1}
              max={500}
              disabled={
                allocationMode === 'per_category' && categoryQuotas.length > 0
              }
              value={effectivePart2Questions}
              onChange={(e) =>
                setQuestionCount(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none disabled:bg-slate-100 disabled:text-blue-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Thời gian làm bài (phút)
            </label>
            <input
              type="number"
              min={1}
              max={240}
              value={durationMinutes}
              onChange={(e) =>
                setDurationMinutes(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Mức điểm đạt (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={passValue}
              onChange={(e) =>
                setPassValue(
                  Math.min(100, Math.max(1, Number(e.target.value) || 1))
                )
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-600">
            Cách phân bổ số lượng câu hỏi:
          </span>
          <button
            type="button"
            onClick={() => handleSwitchMode('pooled')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              allocationMode === 'pooled'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Lấy ngẫu nhiên gộp từ các nhóm đã gắn
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('per_category')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              allocationMode === 'per_category'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Chia số câu cụ thể cho từng {siteContent.categoryLabel.toLowerCase()}
          </button>
        </div>
      </div>

      {/* Step 3: Attach Knowledge Group Tags (Nhóm kiến thức) + Per-group Question Counts */}
      <div className="evn-orbit-card evn-orbit-emerald evn-orbit-sm rounded-2xl border bg-white p-4 shadow-xs sm:p-5 space-y-5">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-700" />
              <h3 className="text-sm font-bold text-slate-900">
                {hasTwoPartSections
                  ? `Gắn thẻ ${siteContent.categoryLabel} cho Phần 2 (Lý thuyết & Bài tập KT)`
                  : `Gắn thẻ ${siteContent.categoryLabel} vào đề thi`}
              </h3>
            </div>
            {attachedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAttachedCategories([]);
                  setCategoryQuotas([]);
                }}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700"
              >
                Gỡ tất cả ({attachedCategories.length})
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Nhấn để gắn thẻ nhóm kiến thức — tất cả câu hỏi thuộc nhóm đó sẽ được đưa vào nguồn đề thi (bỏ trống toàn bộ = lấy từ tất cả nhóm).
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const isAttached = attachedCategories.includes(cat);
              const totalInCat = categoryCounts.get(cat) ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleToggleAttachCategory(cat)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isAttached
                      ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                  }`}
                >
                  {isAttached ? `✓ ${cat}` : `+ ${cat}`} ({totalInCat} câu)
                </button>
              );
            })}
          </div>
        </div>

        {/* Attached Category Quotas Editor */}
        {attachedCategories.length > 0 && (
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-blue-900">
                Các {siteContent.categoryLabel.toLowerCase()} đã gắn ({attachedCategories.length})
              </span>
              {allocationMode === 'per_category' && (
                <span className="text-xs font-bold text-blue-700">
                  Tổng số câu phân bổ: {totalQuotaCount} câu
                </span>
              )}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {attachedCategories.map((cat) => {
                const avail = getCategoryAvailableCount(cat);
                const quotaItem = categoryQuotas.find(
                  (q) => q.category === cat
                );
                const currentQuota = quotaItem?.count ?? 0;
                const exceedsAvail =
                  allocationMode === 'per_category' && currentQuota > avail;

                return (
                  <div
                    key={cat}
                    className={`flex items-center justify-between gap-2 rounded-xl border bg-white p-3 ${
                      exceedsAvail ? 'border-amber-400' : 'border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                        {cat}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          avail === 0 ? 'text-rose-600' : 'text-slate-500'
                        }`}
                      >
                        Có sẵn: {avail} câu hỏi
                        {exceedsAvail && ` (vượt quá số câu hiện có)`}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {allocationMode === 'per_category' && (
                        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateQuotaCount(cat, currentQuota - 1)
                            }
                            className="p-1.5 text-slate-600 hover:bg-slate-200/70"
                            title="Giảm 1 câu"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={currentQuota}
                            onChange={(e) =>
                              handleUpdateQuotaCount(
                                cat,
                                Number(e.target.value) || 0
                              )
                            }
                            className="w-12 bg-transparent text-center text-xs font-bold text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateQuotaCount(cat, currentQuota + 1)
                            }
                            className="p-1.5 text-slate-600 hover:bg-slate-200/70"
                            title="Tăng 1 câu"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleAttachCategory(cat)}
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                        title="Gỡ nhóm này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional: Exam Type Tags (sourceTags) & Exclude Categories */}
        <div className="grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                <Tag className="h-3.5 w-3.5 text-amber-600" />
                Lọc thêm theo {siteContent.tagLabel}
              </span>
              {attachedTags.length >= 2 && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setTagMatchMode('any')}
                    className={`rounded-md px-2 py-0.5 ${
                      tagMatchMode === 'any'
                        ? 'bg-white text-amber-700 shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Khớp 1 thẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => setTagMatchMode('all')}
                    className={`rounded-md px-2 py-0.5 ${
                      tagMatchMode === 'all'
                        ? 'bg-white text-amber-700 shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Khớp đủ {attachedTags.length} thẻ
                  </button>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const active = attachedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleAttachTag(tag)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {active ? `✓ ${tag}` : tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Loại trừ {siteContent.categoryLabel.toLowerCase()} (nếu cần)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableCategories.map((cat) => {
                const excluded = excludedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleToggleExcludeCategory(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      excluded
                        ? 'border-rose-500 bg-rose-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {excluded ? `✕ ${cat}` : cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Warning + Save Bar */}
        {(hasTwoPartSections
          ? part1AvailableCount < part1QuestionCount ||
            matchingPoolCount < effectivePart2Questions
          : matchingPoolCount < effectiveTotalQuestions) && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              {hasTwoPartSections
                ? `Số câu khả dụng hiện có: Phần 1 (${part1AvailableCount}/${part1QuestionCount} câu Hotline), Phần 2 (${matchingPoolCount}/${effectivePart2Questions} câu Lý thuyết & BT). Khi tạo đề, hệ thống sẽ lấy tối đa số câu hiện có của từng phần.`
                : `Số câu yêu cầu (${effectiveTotalQuestions} câu) đang lớn hơn số câu khả dụng (${matchingPoolCount} câu). Khi tạo đề, hệ thống sẽ lấy tối đa ${matchingPoolCount} câu hiện có.`}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-600 sm:text-sm">
            Cấu hình hiện tại:{' '}
            <strong className="text-slate-900">
              {effectiveTotalQuestions} câu
            </strong>{' '}
            &bull;{' '}
            <strong className="text-slate-900">{durationMinutes} phút</strong>{' '}
            &bull; Đạt{' '}
            <strong className="text-emerald-700">{passValue}%</strong>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 sm:text-sm">
                <Check className="h-4 w-4" />
                Đã lưu phân bổ đề thi!
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-blue-800"
            >
              <Save className="h-4 w-4" />
              <span>Lưu phân bổ đề thi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
