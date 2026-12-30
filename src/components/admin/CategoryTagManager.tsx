import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FolderKanban,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  isAggregateRankCategory,
  matchesSelectedCategoriesCumulative,
  matchesSelectedTagsCumulative,
} from '../../utils/levelExpander';
import type { ExamConfig, Question, SiteContentConfig } from '../../types/quiz';
import { getQuestionCategories } from '../../utils/examGenerator';

export type CategoryDeleteMode = 'delete_questions' | 'reassign';

interface CategoryTagManagerProps {
  categories: string[];
  tags: string[];
  questions: Question[];
  examConfigs: ExamConfig[];
  siteContent: SiteContentConfig;
  onSaveSiteContent: (content: SiteContentConfig) => void;
  onAddCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onMoveCategory: (index: number, direction: -1 | 1) => void;
  onDeleteCategory: (
    name: string,
    mode: CategoryDeleteMode,
    targetCategory?: string
  ) => void;
  onDeleteAllCategories: (mode: CategoryDeleteMode) => void;
  onAddTag: (name: string) => void;
  onRenameTag: (oldName: string, newName: string) => void;
  onMoveTag: (index: number, direction: -1 | 1) => void;
  onDeleteTag: (name: string) => void;
  onDeleteAllTags: () => void;
}

interface DeleteCategoryModalState {
  categoryName: string;
  questionCount: number;
  mode: CategoryDeleteMode;
  targetCategory: string;
}

export function CategoryTagManager({
  categories,
  tags,
  questions,
  examConfigs,
  siteContent,
  onSaveSiteContent,
  onAddCategory,
  onRenameCategory,
  onMoveCategory,
  onDeleteCategory,
  onDeleteAllCategories,
  onAddTag,
  onRenameTag,
  onMoveTag,
  onDeleteTag,
  onDeleteAllTags,
}: CategoryTagManagerProps) {
  // Add inputs
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Inline item rename states
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTagValue, setEditingTagValue] = useState('');

  // Inline section/panel label edit states
  const [isEditingSectionHeader, setIsEditingSectionHeader] = useState(false);
  const [sectionTitleDraft, setSectionTitleDraft] = useState('');
  const [sectionDescDraft, setSectionDescDraft] = useState('');

  const [isEditingCatHeader, setIsEditingCatHeader] = useState(false);
  const [catLabelDraft, setCatLabelDraft] = useState('');
  const [catAllLabelDraft, setCatAllLabelDraft] = useState('');
  const [catDescDraft, setCatDescDraft] = useState('');

  const [isEditingTagHeader, setIsEditingTagHeader] = useState(false);
  const [tagLabelDraft, setTagLabelDraft] = useState('');
  const [tagAllLabelDraft, setTagAllLabelDraft] = useState('');
  const [tagDescDraft, setTagDescDraft] = useState('');

  // Delete category modal when questions exist
  const [deleteModal, setDeleteModal] =
    useState<DeleteCategoryModalState | null>(null);
  const [deleteAllCatModalOpen, setDeleteAllCatModalOpen] = useState(false);
  const [deleteAllCatMode, setDeleteAllCatMode] =
    useState<CategoryDeleteMode>('reassign');

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      for (const cat of getQuestionCategories(q)) {
        map.set(cat, (map.get(cat) ?? 0) + 1);
      }
    }
    return map;
  }, [questions]);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      for (const t of q.tags) {
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return map;
  }, [questions]);

  const cumulativeCategoryCounts = useMemo(() => {
    const map = new Map<string, number>();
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
      map.set(cat, total);
    }
    return map;
  }, [categories, questions]);

  const cumulativeTagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tag of tags) {
      let total = 0;
      for (const q of questions) {
        if (matchesSelectedTagsCumulative(q, [tag], 'any')) {
          total += 1;
        }
      }
      map.set(tag, total);
    }
    return map;
  }, [tags, questions]);

  const openEditSectionHeader = () => {
    setSectionTitleDraft(siteContent.taxonomySectionTitle);
    setSectionDescDraft(siteContent.taxonomySectionDescription);
    setIsEditingSectionHeader(true);
  };

  const saveSectionHeader = (e: FormEvent) => {
    e.preventDefault();
    onSaveSiteContent({
      ...siteContent,
      taxonomySectionTitle:
        sectionTitleDraft.trim() || siteContent.taxonomySectionTitle,
      taxonomySectionDescription: sectionDescDraft.trim(),
    });
    setIsEditingSectionHeader(false);
  };

  const openEditCatHeader = () => {
    setCatLabelDraft(siteContent.categoryLabel);
    setCatAllLabelDraft(siteContent.categoryAllLabel);
    setCatDescDraft(siteContent.categoryDescription);
    setIsEditingCatHeader(true);
  };

  const saveCatHeader = (e: FormEvent) => {
    e.preventDefault();
    const nextLabel = catLabelDraft.trim() || siteContent.categoryLabel;
    onSaveSiteContent({
      ...siteContent,
      categoryLabel: nextLabel,
      categoryAllLabel:
        catAllLabelDraft.trim() || `Tất cả ${nextLabel.toLowerCase()}`,
      categoryDescription: catDescDraft.trim(),
    });
    setIsEditingCatHeader(false);
  };

  const openEditTagHeader = () => {
    setTagLabelDraft(siteContent.tagLabel);
    setTagAllLabelDraft(siteContent.tagAllLabel);
    setTagDescDraft(siteContent.tagDescription);
    setIsEditingTagHeader(true);
  };

  const saveTagHeader = (e: FormEvent) => {
    e.preventDefault();
    const nextLabel = tagLabelDraft.trim() || siteContent.tagLabel;
    onSaveSiteContent({
      ...siteContent,
      tagLabel: nextLabel,
      tagAllLabel:
        tagAllLabelDraft.trim() || `Tất cả ${nextLabel.toLowerCase()}`,
      tagDescription: tagDescDraft.trim(),
    });
    setIsEditingTagHeader(false);
  };

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategoryName('');
  };

  const handleCreateTag = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    onAddTag(trimmed);
    setNewTagName('');
  };

  const startEditCategory = (cat: string) => {
    setEditingCategory(cat);
    setEditingCategoryValue(cat);
  };

  const confirmEditCategory = (oldName: string) => {
    const trimmed = editingCategoryValue.trim();
    if (trimmed && trimmed !== oldName) {
      onRenameCategory(oldName, trimmed);
    }
    setEditingCategory(null);
    setEditingCategoryValue('');
  };

  const startEditTag = (tag: string) => {
    setEditingTag(tag);
    setEditingTagValue(tag);
  };

  const confirmEditTag = (oldName: string) => {
    const trimmed = editingTagValue.trim();
    if (trimmed && trimmed !== oldName) {
      onRenameTag(oldName, trimmed);
    }
    setEditingTag(null);
    setEditingTagValue('');
  };

  const handleRequestDeleteCategory = (cat: string) => {
    const count = categoryCounts.get(cat) ?? 0;
    const otherCategories = categories.filter((c) => c !== cat);

    if (count === 0) {
      if (
        window.confirm(`Bạn có chắc chắn muốn bỏ đề mục "${cat}" khỏi hệ thống?`)
      ) {
        onDeleteCategory(cat, 'reassign');
      }
      return;
    }

    setDeleteModal({
      categoryName: cat,
      questionCount: count,
      mode: 'reassign',
      targetCategory: otherCategories[0] ?? 'Chưa phân loại',
    });
  };

  const handleConfirmDeleteCategoryModal = () => {
    if (!deleteModal) return;
    onDeleteCategory(
      deleteModal.categoryName,
      deleteModal.mode,
      deleteModal.targetCategory
    );
    setDeleteModal(null);
  };

  const handleRequestDeleteAllCategories = () => {
    if (categories.length === 0) return;
    if (questions.length === 0) {
      if (
        window.confirm(
          `Xóa toàn bộ các mục trong "${siteContent.categoryLabel}" hiện có?`
        )
      ) {
        onDeleteAllCategories('reassign');
      }
      return;
    }
    setDeleteAllCatMode('reassign');
    setDeleteAllCatModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Editable Section Header */}
      {isEditingSectionHeader ? (
        <form
          onSubmit={saveSectionHeader}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tiêu đề khu vực quản lý
            </label>
            <input
              type="text"
              required
              value={sectionTitleDraft}
              onChange={(e) => setSectionTitleDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mô tả ngắn (để trống để ẩn)
            </label>
            <input
              type="text"
              value={sectionDescDraft}
              onChange={(e) => setSectionDescDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditingSectionHeader(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
            >
              <Check className="h-3.5 w-3.5" />
              Lưu tiêu đề
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                {siteContent.taxonomySectionTitle}
              </h2>
              <button
                type="button"
                onClick={openEditSectionHeader}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                title="Chỉnh sửa tiêu đề & mô tả"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Sửa tiêu đề</span>
              </button>
            </div>
            {siteContent.taxonomySectionDescription && (
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {siteContent.taxonomySectionDescription}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Panel 1: Category Group (default: Nhóm kiến thức) */}
        <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm rounded-2xl border bg-white p-5 shadow-xs">
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="border-b border-slate-100 pb-4">
            {isEditingCatHeader ? (
              <form
                onSubmit={saveCatHeader}
                className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/50 p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Tên đề mục chính *
                    </label>
                    <input
                      type="text"
                      required
                      value={catLabelDraft}
                      onChange={(e) => setCatLabelDraft(e.target.value)}
                      placeholder="VD: Nhóm kiến thức"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Nhãn "Tất cả" trong bộ lọc *
                    </label>
                    <input
                      type="text"
                      required
                      value={catAllLabelDraft}
                      onChange={(e) => setCatAllLabelDraft(e.target.value)}
                      placeholder="VD: Tất cả nhóm kiến thức"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Mô tả ngắn (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={catDescDraft}
                    onChange={(e) => setCatDescDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditingCatHeader(false)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Lưu
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold text-slate-900">
                        {siteContent.categoryLabel} ({categories.length})
                      </h3>
                      <button
                        type="button"
                        onClick={openEditCatHeader}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                        title="Đổi tên đề mục & nhãn bộ lọc"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {siteContent.categoryDescription && (
                      <p className="text-xs text-slate-500">
                        {siteContent.categoryDescription}
                      </p>
                    )}
                  </div>
                </div>

                {categories.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRequestDeleteAllCategories}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleCreateCategory} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={`Thêm mục mới vào ${siteContent.categoryLabel.toLowerCase()}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              disabled={!newCategoryName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm</span>
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {categories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Chưa có mục nào trong {siteContent.categoryLabel.toLowerCase()}. Bạn có thể thêm mới ở ô trên.
              </div>
            ) : (
              categories.map((cat, idx) => {
                const count = categoryCounts.get(cat) ?? 0;
                const cumulativeCount =
                  cumulativeCategoryCounts.get(cat) ?? count;
                const lowerCount = Math.max(0, cumulativeCount - count);
                const usedInConfigs = examConfigs.filter((cfg) =>
                  cfg.sourceCategories.includes(cat)
                ).length;
                const isEditing = editingCategory === cat;

                return (
                  <div
                    key={cat}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingCategoryValue}
                          onChange={(e) =>
                            setEditingCategoryValue(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              confirmEditCategory(cat);
                            } else if (e.key === 'Escape') {
                              setEditingCategory(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 rounded-lg border border-blue-400 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => confirmEditCategory(cat)}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                          title="Lưu"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100"
                          title="Hủy"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {cat}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {cumulativeCount} câu hỏi
                            {lowerCount > 0 &&
                              (isAggregateRankCategory(cat)
                                ? count > 0
                                  ? ` (${count} trực tiếp + ${lowerCount} từ các bậc)`
                                  : ' (tổng hợp từ các bậc)'
                                : ` (${count} riêng + ${lowerCount} bậc dưới)`)}
                            {usedInConfigs > 0 &&
                              ` • Dùng trong ${usedInConfigs} đề thi`}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveCategory(idx, -1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Di chuyển lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => onMoveCategory(idx, 1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Di chuyển xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditCategory(cat)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDeleteCategory(cat)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Bỏ ra</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Panel 2: Tag Group (default: Thẻ loại thi / bậc) */}
        <div className="evn-orbit-card evn-orbit-amber evn-orbit-sm rounded-2xl border bg-white p-5 shadow-xs">
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="border-b border-slate-100 pb-4">
            {isEditingTagHeader ? (
              <form
                onSubmit={saveTagHeader}
                className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Tên đề mục thẻ *
                    </label>
                    <input
                      type="text"
                      required
                      value={tagLabelDraft}
                      onChange={(e) => setTagLabelDraft(e.target.value)}
                      placeholder="VD: Thẻ loại thi / bậc"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Nhãn "Tất cả" trong bộ lọc *
                    </label>
                    <input
                      type="text"
                      required
                      value={tagAllLabelDraft}
                      onChange={(e) => setTagAllLabelDraft(e.target.value)}
                      placeholder="VD: Tất cả loại thi / thẻ"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Mô tả ngắn (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={tagDescDraft}
                    onChange={(e) => setTagDescDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditingTagHeader(false)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Lưu
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Tag className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold text-slate-900">
                        {siteContent.tagLabel} ({tags.length})
                      </h3>
                      <button
                        type="button"
                        onClick={openEditTagHeader}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-amber-700"
                        title="Đổi tên đề mục thẻ & nhãn bộ lọc"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {siteContent.tagDescription && (
                      <p className="text-xs text-slate-500">
                        {siteContent.tagDescription}
                      </p>
                    )}
                  </div>
                </div>

                {tags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Xóa tất cả mục trong "${siteContent.tagLabel}"? Thẻ cũng sẽ được gỡ khỏi toàn bộ câu hỏi và cấu hình thi.`
                        )
                      ) {
                        onDeleteAllTags();
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleCreateTag} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder={`Thêm mục mới vào ${siteContent.tagLabel.toLowerCase()}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              disabled={!newTagName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm</span>
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {tags.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Chưa có mục nào trong {siteContent.tagLabel.toLowerCase()}. Bạn có thể thêm mới ở ô trên.
              </div>
            ) : (
              tags.map((tag, idx) => {
                const count = tagCounts.get(tag) ?? 0;
                const cumulativeCount = cumulativeTagCounts.get(tag) ?? count;
                const lowerCount = Math.max(0, cumulativeCount - count);
                const usedInConfigs = examConfigs.filter((cfg) =>
                  cfg.sourceTags.includes(tag)
                ).length;
                const isEditing = editingTag === tag;

                return (
                  <div
                    key={tag}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingTagValue}
                          onChange={(e) => setEditingTagValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              confirmEditTag(tag);
                            } else if (e.key === 'Escape') {
                              setEditingTag(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 rounded-lg border border-blue-400 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => confirmEditTag(tag)}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                          title="Lưu"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTag(null)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100"
                          title="Hủy"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {tag}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {cumulativeCount} câu hỏi
                            {lowerCount > 0 &&
                              ` (${count} riêng + ${lowerCount} bậc dưới)`}
                            {usedInConfigs > 0 &&
                              ` • Dùng trong ${usedInConfigs} đề thi`}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveTag(idx, -1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Di chuyển lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === tags.length - 1}
                            onClick={() => onMoveTag(idx, 1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Di chuyển xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditTag(tag)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const msg =
                                count > 0
                                  ? `Bỏ thẻ "${tag}" khỏi hệ thống và gỡ thẻ này khỏi ${count} câu hỏi?`
                                  : `Bỏ thẻ "${tag}" khỏi hệ thống?`;
                              if (window.confirm(msg)) {
                                onDeleteTag(tag);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Bỏ ra</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal: Delete Single Category with Questions */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Xóa đề mục "{deleteModal.categoryName}"
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Đề mục này đang có{' '}
                  <strong className="text-slate-900">
                    {deleteModal.questionCount} câu hỏi
                  </strong>
                  . Bạn muốn xử lý các câu hỏi này như thế nào?
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <input
                    type="radio"
                    name="deleteCatMode"
                    checked={deleteModal.mode === 'reassign'}
                    onChange={() =>
                      setDeleteModal((m) =>
                        m ? { ...m, mode: 'reassign' } : null
                      )
                    }
                    className="accent-blue-700"
                  />
                  <span>Giữ lại câu hỏi và chuyển sang nhóm khác</span>
                </div>
                {deleteModal.mode === 'reassign' && (
                  <div className="mt-2.5 pl-6">
                    <select
                      value={deleteModal.targetCategory}
                      onChange={(e) =>
                        setDeleteModal((m) =>
                          m ? { ...m, targetCategory: e.target.value } : null
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      {categories
                        .filter((c) => c !== deleteModal.categoryName)
                        .map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      <option value="Chưa phân loại">Chưa phân loại</option>
                    </select>
                  </div>
                )}
              </label>

              <label className="block cursor-pointer rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm">
                <div className="flex items-center gap-2 font-semibold text-rose-800">
                  <input
                    type="radio"
                    name="deleteCatMode"
                    checked={deleteModal.mode === 'delete_questions'}
                    onChange={() =>
                      setDeleteModal((m) =>
                        m ? { ...m, mode: 'delete_questions' } : null
                      )
                    }
                    className="accent-rose-600"
                  />
                  <span>
                    Xóa luôn đề mục và {deleteModal.questionCount} câu hỏi thuộc
                    đề mục này
                  </span>
                </div>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategoryModal}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận bỏ đề mục
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Delete All Categories */}
      {deleteAllCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Xóa toàn bộ {siteContent.categoryLabel}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Hiện có {questions.length} câu hỏi trong ngân hàng. Bạn muốn xử lý các câu hỏi hiện tại như thế nào?
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-900">
                <input
                  type="radio"
                  name="deleteAllCatMode"
                  checked={deleteAllCatMode === 'reassign'}
                  onChange={() => setDeleteAllCatMode('reassign')}
                  className="accent-blue-700"
                />
                <span>Giữ lại câu hỏi (gán về "Chưa phân loại")</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm font-semibold text-rose-800">
                <input
                  type="radio"
                  name="deleteAllCatMode"
                  checked={deleteAllCatMode === 'delete_questions'}
                  onChange={() => setDeleteAllCatMode('delete_questions')}
                  className="accent-rose-600"
                />
                <span>Xóa luôn toàn bộ {questions.length} câu hỏi</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteAllCatModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllCategories(deleteAllCatMode);
                  setDeleteAllCatModalOpen(false);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận xóa tất cả
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
