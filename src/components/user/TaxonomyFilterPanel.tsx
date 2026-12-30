import { Filter } from 'lucide-react';
import type { SiteContentConfig } from '../../types/quiz';
import type { TagMatchMode } from '../../utils/examGenerator';

interface TaxonomyFilterPanelProps {
  categories: string[];
  tags: string[];
  totalQuestionCount: number;
  categoryCounts: Map<string, number>;
  tagCounts: Map<string, number>;
  selectedCategories: string[];
  categoryMatchMode: TagMatchMode;
  selectedTags: string[];
  tagMatchMode: TagMatchMode;
  siteContent: SiteContentConfig;
  onToggleCategory: (cat: string) => void;
  onClearCategories: () => void;
  onChangeCategoryMatchMode: (mode: TagMatchMode) => void;
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  onChangeTagMatchMode: (mode: TagMatchMode) => void;
}

export function TaxonomyFilterPanel({
  categories,
  tags,
  totalQuestionCount,
  categoryCounts,
  tagCounts,
  selectedCategories,
  categoryMatchMode,
  selectedTags,
  tagMatchMode,
  siteContent,
  onToggleCategory,
  onClearCategories,
  onChangeCategoryMatchMode,
  onToggleTag,
  onClearTags,
  onChangeTagMatchMode,
}: TaxonomyFilterPanelProps) {
  return (
    <div className="space-y-4">
      {/* Multi-Category Filter Row */}
      {categories.length > 0 && (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              {siteContent.categoryLabel}{' '}
              <span className="font-normal normal-case text-slate-400">
                (có thể chọn nhiều mục)
              </span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {selectedCategories.length >= 2 && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onChangeCategoryMatchMode('any')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      categoryMatchMode === 'any'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Khớp 1 mục
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCategoryMatchMode('all')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      categoryMatchMode === 'all'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Khớp đủ {selectedCategories.length} mục
                  </button>
                </div>
              )}

              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCategories}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  Bỏ chọn ({selectedCategories.length})
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClearCategories}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategories.length === 0
                  ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {siteContent.categoryAllLabel} ({totalQuestionCount} câu)
            </button>

            {categories.map((cat) => {
              const isActive = selectedCategories.includes(cat);
              const count = categoryCounts.get(cat) ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onToggleCategory(cat)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                  }`}
                >
                  {isActive ? `✓ ${cat}` : cat} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Tag Filter Row */}
      {tags.length > 0 && (
        <div
          className={
            categories.length > 0 ? 'border-t border-slate-100 pt-3.5' : ''
          }
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {siteContent.tagLabel}{' '}
              <span className="font-normal normal-case text-slate-400">
                (có thể chọn nhiều thẻ)
              </span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {selectedTags.length >= 2 && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onChangeTagMatchMode('any')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      tagMatchMode === 'any'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Khớp 1 thẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTagMatchMode('all')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      tagMatchMode === 'all'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Khớp đủ {selectedTags.length} thẻ
                  </button>
                </div>
              )}

              {selectedTags.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTags}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  Bỏ chọn ({selectedTags.length})
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClearTags}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedTags.length === 0
                  ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {siteContent.tagAllLabel}
            </button>

            {tags.map((tag) => {
              const isActive = selectedTags.includes(tag);
              const count = tagCounts.get(tag) ?? 0;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-amber-500 bg-amber-500 text-white shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60'
                  }`}
                >
                  {isActive ? `✓ ${tag}` : tag} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
