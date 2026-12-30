import { useState, type FormEvent, type ReactNode } from 'react';
import { Check, Edit3, X } from 'lucide-react';

interface InlineSectionHeaderProps {
  title: string;
  countSuffix?: string;
  description: string;
  onSave: (nextTitle: string, nextDescription: string) => void;
  titlePlaceholder?: string;
  descriptionPlaceholder?: string;
  actions?: ReactNode;
}

export function InlineSectionHeader({
  title,
  countSuffix,
  description,
  onSave,
  titlePlaceholder = 'Nhập tiêu đề đề mục...',
  descriptionPlaceholder = 'Nhập ghi chú / mô tả (để trống để ẩn)...',
  actions,
}: InlineSectionHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');

  const startEdit = () => {
    setTitleDraft(title);
    setDescDraft(description);
    setIsEditing(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(titleDraft.trim() || title, descDraft.trim());
    setIsEditing(false);
  };

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <form
            onSubmit={handleSubmit}
            className="max-w-2xl space-y-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3"
          >
            <input
              type="text"
              required
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              placeholder={titlePlaceholder}
              className="w-full rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <textarea
              rows={2}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              placeholder={descriptionPlaceholder}
              className="w-full rounded-lg border border-blue-200 bg-white p-2 text-xs leading-relaxed text-slate-700 focus:border-blue-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Check className="h-3.5 w-3.5" />
                Lưu
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                {title}
                {countSuffix ? ` ${countSuffix}` : ''}
              </h2>
              <button
                type="button"
                onClick={startEdit}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                title="Sửa tiêu đề và ghi chú đề mục này"
              >
                <Edit3 className="h-3 w-3" />
                <span>Sửa</span>
              </button>
            </div>
            {description && (
              <p className="mt-0.5 whitespace-pre-line text-xs text-slate-500 sm:text-sm">
                {description}
              </p>
            )}
          </div>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
