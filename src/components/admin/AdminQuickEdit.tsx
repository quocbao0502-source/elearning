import { useState, type FormEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, Edit3, ShieldCheck, X } from 'lucide-react';
import type {
  ExamConfig,
  ExamSectionConfig,
  ExamTrackOption,
  OptionKey,
  PassRuleType,
  Question,
  SiteContentConfig,
} from '../../types/quiz';
import { getQuestionCategories } from '../../utils/examGenerator';

interface AdminEditButtonProps {
  label?: string;
  title?: string;
  variant?: 'light' | 'dark' | 'amber' | 'subtle';
  onClick: () => void;
  className?: string;
}

export function AdminEditButton({
  label = 'Sửa',
  title = 'Chỉnh sửa mục này (Quyền Quản trị)',
  variant = 'light',
  onClick,
  className = '',
}: AdminEditButtonProps) {
  const variantClass =
    variant === 'dark'
      ? 'border-white/25 bg-white/15 text-amber-200 hover:bg-white/25 hover:text-white'
      : variant === 'amber'
        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
        : variant === 'subtle'
          ? 'border-slate-200/90 bg-white/85 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
          : 'border-blue-200 bg-blue-50/95 text-blue-800 hover:border-blue-300 hover:bg-blue-100';

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={title}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold shadow-2xs transition-colors ${variantClass} ${className}`}
    >
      <Edit3 className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </button>
  );
}

export type SiteContentFieldType =
  | 'text'
  | 'textarea'
  | 'lines'
  | 'number'
  | 'checkbox';

export interface SiteContentFieldSpec {
  key: keyof SiteContentConfig;
  label: string;
  type: SiteContentFieldType;
  placeholder?: string;
  rows?: number;
  min?: number;
  max?: number;
}

interface AdminSiteContentModalProps {
  title: string;
  subtitle?: string;
  siteContent: SiteContentConfig;
  fields: SiteContentFieldSpec[];
  onSave: (updated: SiteContentConfig) => boolean | void;
  onClose: () => void;
}

export function AdminSiteContentModal({
  title,
  subtitle = 'Thay đổi áp dụng ngay và đồng bộ với trang Quản trị.',
  siteContent,
  fields,
  onSave,
  onClose,
}: AdminSiteContentModalProps) {
  const [draft, setDraft] = useState<Record<string, string | number | boolean>>(
    () => {
      const initial: Record<string, string | number | boolean> = {};
      for (const field of fields) {
        const val = siteContent[field.key];
        if (field.type === 'lines') {
          initial[field.key] = Array.isArray(val) ? val.join('\n') : '';
        } else if (field.type === 'number') {
          initial[field.key] = typeof val === 'number' ? val : 0;
        } else if (field.type === 'checkbox') {
          initial[field.key] = Boolean(val);
        } else {
          initial[field.key] = typeof val === 'string' ? val : '';
        }
      }
      return initial;
    }
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const updated: SiteContentConfig = { ...siteContent };
    const mutable = updated as unknown as Record<string, unknown>;
    for (const field of fields) {
      const raw = draft[field.key];
      if (field.type === 'lines') {
        mutable[field.key] = String(raw ?? '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
      } else if (field.type === 'number') {
        const num = Number(raw);
        mutable[field.key] = Number.isFinite(num) ? num : 0;
      } else if (field.type === 'checkbox') {
        mutable[field.key] = Boolean(raw);
      } else {
        mutable[field.key] = String(raw ?? '').trim();
      }
    }
    onSave(updated);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[calc(100dvh-20px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="h-3 w-3" />
                Quản trị
              </span>
              <h3 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="max-h-[calc(100dvh-155px)] flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            {fields.map((field) => {
              const value = draft[field.key];
              if (field.type === 'checkbox') {
                const enabled = Boolean(value);
                return (
                  <button
                    key={field.key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        [field.key]: !enabled,
                      }))
                    }
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                      enabled
                        ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
                        : 'border-slate-200 bg-slate-100/80 text-slate-700'
                    }`}
                  >
                    <span>{field.label}</span>
                    <span className="inline-flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-400 text-white'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          enabled ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </span>
                  </button>
                );
              }

              return (
                <div key={field.key}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {field.label}
                  </label>
                  {field.type === 'textarea' || field.type === 'lines' ? (
                    <textarea
                      rows={field.rows ?? (field.type === 'lines' ? 4 : 3)}
                      value={String(value ?? '')}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      value={Number(value ?? 0)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={String(value ?? '')}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-100 bg-slate-50/90 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Check className="h-4 w-4" />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface AdminQuestionQuickModalProps {
  question: Question;
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  onSaveQuestion: (updated: Question) => void;
  onClose: () => void;
}

export function AdminQuestionQuickModal({
  question,
  categories,
  tags,
  siteContent,
  onSaveQuestion,
  onClose,
}: AdminQuestionQuickModalProps) {
  const [content, setContent] = useState(question.content);
  const [imageUrl, setImageUrl] = useState(question.imageUrl ?? '');
  const [options, setOptions] = useState({ ...question.options });
  const [correctAnswer, setCorrectAnswer] = useState<OptionKey>(
    question.correctAnswer
  );
  const [explanation, setExplanation] = useState(question.explanation ?? '');
  const [categoriesText, setCategoriesText] = useState(
    getQuestionCategories(question).join(', ')
  );
  const [tagsText, setTagsText] = useState(question.tags.join(', '));

  const parseCommaList = (raw: string) =>
    Array.from(
      new Set(
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );

  const activeCats = parseCommaList(categoriesText);
  const activeTags = parseCommaList(tagsText);

  const toggleItem = (
    item: string,
    current: string[],
    setter: (next: string) => void
  ) => {
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    setter(next.join(', '));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedCats = parseCommaList(categoriesText);
    const primaryCat =
      parsedCats[0] || question.category || categories[0] || 'An toàn điện';
    onSaveQuestion({
      ...question,
      content: content.trim(),
      imageUrl: imageUrl.trim() || undefined,
      options: {
        A: options.A.trim(),
        B: options.B.trim(),
        C: options.C.trim(),
        D: options.D.trim(),
      },
      correctAnswer,
      explanation: explanation.trim() || undefined,
      category: primaryCat,
      categories: parsedCats.length > 0 ? parsedCats : [primaryCat],
      tags: parseCommaList(tagsText),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[calc(100dvh-20px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="h-3 w-3" />
              Quản trị
            </span>
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              Chỉnh sửa nhanh câu hỏi
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="max-h-[calc(100dvh-145px)] flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nội dung câu hỏi *
              </label>
              <textarea
                required
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Link / Data URL ảnh minh họa (tùy chọn)
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... hoặc để trống"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as const).map((key) => (
                <div key={key}>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <span>Đáp án {key} *</span>
                    <label className="flex cursor-pointer items-center gap-1 text-[11px] font-bold text-emerald-700 normal-case">
                      <input
                        type="radio"
                        name="quickCorrectAnswer"
                        checked={correctAnswer === key}
                        onChange={() => setCorrectAnswer(key)}
                        className="accent-emerald-600"
                      />
                      Đáp án đúng
                    </label>
                  </label>
                  <input
                    type="text"
                    required
                    value={options[key]}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      correctAnswer === key
                        ? 'border-emerald-400 bg-emerald-50/40 focus:ring-emerald-100'
                        : 'border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-blue-100'
                    }`}
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {siteContent.categoryLabel} * (dấu phẩy)
                </label>
                <input
                  type="text"
                  required
                  value={categoriesText}
                  onChange={(e) => setCategoriesText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                {categories.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {categories.map((cat) => {
                      const active = activeCats.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            toggleItem(cat, activeCats, setCategoriesText)
                          }
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {active ? `✓ ${cat}` : `+ ${cat}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {siteContent.tagLabel} (dấu phẩy)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                {tags.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {tags.map((tag) => {
                      const active = activeTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleItem(tag, activeTags, setTagsText)}
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            active
                              ? 'border-amber-500 bg-amber-500 text-white'
                              : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {active ? `✓ ${tag}` : `+ ${tag}`}
                        </button>
                      );
                    })}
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
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-100 bg-slate-50/90 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Check className="h-4 w-4" />
              <span>Lưu câu hỏi</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface AdminExamQuickModalProps {
  config: ExamConfig;
  trackId?: string;
  onSaveConfig: (updated: ExamConfig) => void;
  onClose: () => void;
}

export function AdminExamQuickModal({
  config,
  trackId,
  onSaveConfig,
  onClose,
}: AdminExamQuickModalProps) {
  const targetTrack = trackId
    ? config.tracks?.find((t) => t.id === trackId)
    : undefined;

  const [name, setName] = useState(targetTrack ? targetTrack.name : config.name);
  const [description, setDescription] = useState(
    targetTrack ? (targetTrack.description ?? '') : config.description
  );
  const [questionCount, setQuestionCount] = useState<number>(
    targetTrack
      ? (targetTrack.questionCount ?? config.questionCount)
      : config.questionCount
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(
    targetTrack
      ? (targetTrack.durationMinutes ?? config.durationMinutes)
      : config.durationMinutes
  );
  const [passRuleType, setPassRuleType] = useState<PassRuleType>(
    config.passRuleType
  );
  const [passValue, setPassValue] = useState<number>(
    targetTrack ? (targetTrack.passValue ?? config.passValue) : config.passValue
  );
  const [isActive, setIsActive] = useState<boolean>(config.isActive);
  const [sections, setSections] = useState<ExamSectionConfig[]>(() =>
    (targetTrack?.sections ?? config.sections ?? []).map((sec) => ({ ...sec }))
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();

    if (targetTrack) {
      const updatedTracks: ExamTrackOption[] = (config.tracks ?? []).map(
        (tr) => {
          if (tr.id !== targetTrack.id) return tr;
          const nextTrack: ExamTrackOption = {
            ...tr,
            name: name.trim() || tr.name,
            description: description.trim(),
            questionCount: Math.max(1, Number(questionCount) || 1),
            durationMinutes: Math.max(1, Number(durationMinutes) || 1),
            passValue: Math.max(1, Number(passValue) || 1),
            ...(tr.sections ? { sections } : {}),
          };
          return nextTrack;
        }
      );
      onSaveConfig({
        ...config,
        tracks: updatedTracks,
        updatedAt: now,
      });
    } else {
      onSaveConfig({
        ...config,
        name: name.trim() || config.name,
        description: description.trim(),
        questionCount: Math.max(1, Number(questionCount) || 1),
        durationMinutes: Math.max(1, Number(durationMinutes) || 1),
        passRuleType,
        passValue: Math.max(1, Number(passValue) || 1),
        isActive,
        ...(config.sections ? { sections } : {}),
        updatedAt: now,
      });
    }
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[calc(100dvh-20px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="h-3 w-3" />
                Quản trị
              </span>
              <h3 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {targetTrack
                  ? `Chỉnh sửa đội thi: ${targetTrack.name}`
                  : `Chỉnh sửa hình thức thi: ${config.name}`}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Cập nhật nhanh tên, mô tả, số câu, thời gian và điểm đạt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="max-h-[calc(100dvh-155px)] flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                {targetTrack ? 'Tên đội thi *' : 'Tên hình thức thi *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Mô tả ngắn
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Số câu hỏi *
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Thời gian (phút) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Mức đạt ({passRuleType === 'percent' ? '%' : 'câu'}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={passRuleType === 'percent' ? 100 : 200}
                  required
                  value={passValue}
                  onChange={(e) => setPassValue(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </div>
            </div>

            {!targetTrack && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span>Kiểu tính đạt:</span>
                  <select
                    value={passRuleType}
                    onChange={(e) =>
                      setPassRuleType(e.target.value as PassRuleType)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    <option value="percent">Theo tỷ lệ (%)</option>
                    <option value="count">Theo số câu đúng</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span>Đang mở cho Người học</span>
                </label>
              </div>
            )}

            {sections.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                  Cấu hình các phần thi ({sections.length})
                </p>
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="grid gap-2 rounded-xl border border-amber-200/80 bg-white p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-8">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        Tiêu đề phần #{idx + 1}
                      </label>
                      <input
                        type="text"
                        required
                        value={sec.title}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, title: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        Số câu phần này (trống = theo đội)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={sec.questionCount ?? ''}
                        placeholder="Mặc định"
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    questionCount:
                                      e.target.value === ''
                                        ? undefined
                                        : Math.max(0, Number(e.target.value)),
                                  }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-100 bg-slate-50/90 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Check className="h-4 w-4" />
              <span>Lưu cấu hình</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
