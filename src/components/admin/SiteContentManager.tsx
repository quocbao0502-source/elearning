import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutTemplate,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { DEFAULT_SITE_CONTENT } from '../../data/seedData';
import type {
  AccentTheme,
  BackgroundMode,
  BackgroundSizeMode,
  CustomMediaBlock,
  MediaBlockPlacement,
  QuestionFontScale,
  SiteContentConfig,
} from '../../types/quiz';
import { ACCENT_THEMES } from '../../utils/theme';
import { MediaInputField } from './MediaInputField';

interface SiteContentManagerProps {
  siteContent: SiteContentConfig;
  onSaveSiteContent: (content: SiteContentConfig) => boolean;
}

type EditorSubTab =
  | 'appearance'
  | 'home'
  | 'practice_exam'
  | 'blocks'
  | 'labels'
  | 'admin_footer';

type BulletField =
  | 'studyBullets'
  | 'practiceBullets'
  | 'examBullets'
  | 'examPreviewNotes';

const PLACEMENT_LABELS: Record<MediaBlockPlacement, string> = {
  home_top: 'Đầu Trang chủ',
  home_bottom: 'Cuối Trang chủ',
  practice_top: 'Đầu trang Ôn tập',
  exam_top: 'Đầu trang Thi thử',
};

export function SiteContentManager({
  siteContent,
  onSaveSiteContent,
}: SiteContentManagerProps) {
  const [form, setForm] = useState<SiteContentConfig>(siteContent);
  const [subTab, setSubTab] = useState<EditorSubTab>('appearance');
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    const nextCategoryLabel =
      form.categoryLabel.trim() || DEFAULT_SITE_CONTENT.categoryLabel;
    const nextTagLabel = form.tagLabel.trim() || DEFAULT_SITE_CONTENT.tagLabel;

    const payload: SiteContentConfig = {
      ...form,
      brandName: form.brandName.trim() || DEFAULT_SITE_CONTENT.brandName,
      brandBadge: form.brandBadge.trim(),
      brandSubtitle: form.brandSubtitle.trim(),
      brandLogoUrl: form.brandLogoUrl.trim(),
      navCoverLabel:
        form.navCoverLabel.trim() || DEFAULT_SITE_CONTENT.navCoverLabel,
      navUserLabel: form.navUserLabel.trim() || DEFAULT_SITE_CONTENT.navUserLabel,
      navAdminLabel:
        form.navAdminLabel.trim() || DEFAULT_SITE_CONTENT.navAdminLabel,
      cardOpacity: Math.min(100, Math.max(60, Number(form.cardOpacity) || 92)),
      coverHeaderCredit: form.coverHeaderCredit.trim(),
      coverBadge: form.coverBadge.trim(),
      coverTitle: form.coverTitle.trim() || DEFAULT_SITE_CONTENT.coverTitle,
      coverSubtitle: form.coverSubtitle.trim(),
      coverImageUrl:
        form.coverImageUrl.trim() || DEFAULT_SITE_CONTENT.coverImageUrl,
      coverPromptText:
        form.coverPromptText.trim() || DEFAULT_SITE_CONTENT.coverPromptText,
      coverLearnerBadge: form.coverLearnerBadge.trim(),
      coverLearnerDescription: form.coverLearnerDescription.trim(),
      coverAdminBadge: form.coverAdminBadge.trim(),
      coverAdminDescription: form.coverAdminDescription.trim(),
      coverNote: form.coverNote.trim(),
      backgroundColor:
        form.backgroundColor.trim() || DEFAULT_SITE_CONTENT.backgroundColor,
      backgroundImageUrl: form.backgroundImageUrl.trim(),
      backgroundOverlayOpacity: Math.min(
        95,
        Math.max(0, Number(form.backgroundOverlayOpacity) || 0)
      ),
      homeBadge: form.homeBadge.trim(),
      homeTitle: form.homeTitle.trim(),
      homeDescription: form.homeDescription.trim(),
      homeHeroImageUrl: form.homeHeroImageUrl.trim(),
      homeHeroImageHeight: Math.min(
        600,
        Math.max(80, Number(form.homeHeroImageHeight) || 220)
      ),
      homeNote: form.homeNote.trim(),
      studyBadge: form.studyBadge.trim(),
      studyTitle: form.studyTitle.trim() || DEFAULT_SITE_CONTENT.studyTitle,
      studyDescription: form.studyDescription.trim(),
      studyBullets: form.studyBullets.map((b) => b.trim()).filter(Boolean),
      studyButtonText:
        form.studyButtonText.trim() || DEFAULT_SITE_CONTENT.studyButtonText,
      studyImageUrl: form.studyImageUrl.trim(),
      studyPageTitle:
        form.studyPageTitle.trim() || DEFAULT_SITE_CONTENT.studyPageTitle,
      studyPageSubtitle: form.studyPageSubtitle.trim(),
      studySearchNote: form.studySearchNote.trim(),
      practiceBadge: form.practiceBadge.trim(),
      practiceTitle:
        form.practiceTitle.trim() || DEFAULT_SITE_CONTENT.practiceTitle,
      practiceDescription: form.practiceDescription.trim(),
      practiceBullets: form.practiceBullets.map((b) => b.trim()).filter(Boolean),
      practiceButtonText:
        form.practiceButtonText.trim() ||
        DEFAULT_SITE_CONTENT.practiceButtonText,
      practiceImageUrl: form.practiceImageUrl.trim(),
      practicePageTitle:
        form.practicePageTitle.trim() || DEFAULT_SITE_CONTENT.practicePageTitle,
      practicePageSubtitle: form.practicePageSubtitle.trim(),
      practiceSearchPlaceholder:
        form.practiceSearchPlaceholder.trim() ||
        DEFAULT_SITE_CONTENT.practiceSearchPlaceholder,
      practiceSearchNote: form.practiceSearchNote.trim(),
      practiceBottomNote: form.practiceBottomNote.trim(),
      examBadge: form.examBadge.trim(),
      examTitle: form.examTitle.trim() || DEFAULT_SITE_CONTENT.examTitle,
      examDescription: form.examDescription.trim(),
      examBullets: form.examBullets.map((b) => b.trim()).filter(Boolean),
      examButtonText:
        form.examButtonText.trim() || DEFAULT_SITE_CONTENT.examButtonText,
      examImageUrl: form.examImageUrl.trim(),
      examSelectTitle:
        form.examSelectTitle.trim() || DEFAULT_SITE_CONTENT.examSelectTitle,
      examSelectSubtitle: form.examSelectSubtitle.trim(),
      examSelectNote: form.examSelectNote.trim(),
      examPreviewBadge:
        form.examPreviewBadge.trim() || DEFAULT_SITE_CONTENT.examPreviewBadge,
      examPreviewNoteTitle: form.examPreviewNoteTitle.trim(),
      examPreviewNotes: form.examPreviewNotes.map((b) => b.trim()).filter(Boolean),
      examStartButtonText:
        form.examStartButtonText.trim() ||
        DEFAULT_SITE_CONTENT.examStartButtonText,
      examActiveNote: form.examActiveNote.trim(),
      examPassTitle:
        form.examPassTitle.trim() || DEFAULT_SITE_CONTENT.examPassTitle,
      examFailTitle:
        form.examFailTitle.trim() || DEFAULT_SITE_CONTENT.examFailTitle,
      examResultNote: form.examResultNote.trim(),
      customBlocks: form.customBlocks.map((block) => ({
        ...block,
        title: block.title.trim(),
        description: block.description.trim(),
        imageUrl: block.imageUrl.trim(),
      })),
      categoryLabel: nextCategoryLabel,
      categoryDescription: form.categoryDescription.trim(),
      categoryAllLabel:
        form.categoryAllLabel.trim() ||
        `Tất cả ${nextCategoryLabel.toLowerCase()}`,
      tagLabel: nextTagLabel,
      tagDescription: form.tagDescription.trim(),
      tagAllLabel:
        form.tagAllLabel.trim() || `Tất cả ${nextTagLabel.toLowerCase()}`,
      taxonomySectionTitle:
        form.taxonomySectionTitle.trim() ||
        DEFAULT_SITE_CONTENT.taxonomySectionTitle,
      taxonomySectionDescription: form.taxonomySectionDescription.trim(),
      adminLoginTitle:
        form.adminLoginTitle.trim() || DEFAULT_SITE_CONTENT.adminLoginTitle,
      adminLoginSubtitle: form.adminLoginSubtitle.trim(),
      adminLoginNote: form.adminLoginNote.trim(),
      adminTitle: form.adminTitle.trim() || DEFAULT_SITE_CONTENT.adminTitle,
      adminTabQuestions:
        form.adminTabQuestions.trim() || DEFAULT_SITE_CONTENT.adminTabQuestions,
      adminTabFiles:
        form.adminTabFiles.trim() || DEFAULT_SITE_CONTENT.adminTabFiles,
      adminTabCategories:
        form.adminTabCategories.trim() ||
        DEFAULT_SITE_CONTENT.adminTabCategories,
      adminTabExams:
        form.adminTabExams.trim() || DEFAULT_SITE_CONTENT.adminTabExams,
      adminTabBlueprint:
        form.adminTabBlueprint.trim() || DEFAULT_SITE_CONTENT.adminTabBlueprint,
      adminTabContent:
        form.adminTabContent.trim() || DEFAULT_SITE_CONTENT.adminTabContent,
      footerText: form.footerText.trim(),
    };

    const ok = onSaveSiteContent(payload);
    if (!ok) {
      setSaveError(
        'Dung lượng hình ảnh / dữ liệu vượt quá giới hạn lưu trữ trình duyệt (localStorage). Hãy giảm kích thước ảnh tải lên hoặc dùng đường dẫn URL.'
      );
      return;
    }

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetDefaults = () => {
    if (
      window.confirm(
        'Khôi phục toàn bộ giao diện, hình nền, ảnh chèn, ghi chú và nội dung chữ về mặc định ban đầu?'
      )
    ) {
      setForm(DEFAULT_SITE_CONTENT);
      onSaveSiteContent(DEFAULT_SITE_CONTENT);
      setSaveError('');
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    }
  };

  const updateBullet = (field: BulletField, index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].map((item, idx) => (idx === index ? value : item)),
    }));
  };

  const addBullet = (field: BulletField) => {
    setForm((prev) => ({
      ...prev,
      [field]: [...prev[field], ''],
    }));
  };

  const removeBullet = (field: BulletField, index: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, idx) => idx !== index),
    }));
  };

  const handleAddBlock = () => {
    const newBlock: CustomMediaBlock = {
      id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: 'Thông báo / Hình ảnh mới',
      description: '',
      imageUrl: '',
      placement: 'home_top',
      isVisible: true,
    };
    setForm((prev) => ({
      ...prev,
      customBlocks: [...prev.customBlocks, newBlock],
    }));
  };

  const updateBlock = (
    id: string,
    patch: Partial<CustomMediaBlock>
  ) => {
    setForm((prev) => ({
      ...prev,
      customBlocks: prev.customBlocks.map((b) =>
        b.id === id ? { ...b, ...patch } : b
      ),
    }));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.customBlocks.length) return prev;
      const next = [...prev.customBlocks];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, customBlocks: next };
    });
  };

  const removeBlock = (id: string) => {
    setForm((prev) => ({
      ...prev,
      customBlocks: prev.customBlocks.filter((b) => b.id !== id),
    }));
  };

  return (
    <div className="evn-orbit-card evn-orbit-spectrum evn-orbit-sm rounded-2xl border bg-white p-5 shadow-xs sm:p-6">
      <span aria-hidden="true" className="evn-orbit-ring" />
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <LayoutTemplate className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tùy chỉnh Giao diện, Hình ảnh, Ghi chú &amp; Nội dung
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Chỉnh sửa giao diện, màu sắc, cỡ chữ, hình nền, logo, ảnh động và toàn bộ ghi chú / chữ hiển thị trên từng trang.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Khôi phục mặc định</span>
        </button>
      </div>

      {/* Sub-navigation Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            { id: 'appearance', label: 'Giao diện, Nền & Header', icon: Palette },
            { id: 'home', label: 'Trang bìa & Trang chủ', icon: Sparkles },
            {
              id: 'practice_exam',
              label: 'Trang Ôn tập & Thi thử',
              icon: BookOpen,
            },
            {
              id: 'blocks',
              label: `Ảnh động & Khối chèn (${form.customBlocks.length})`,
              icon: ImageIcon,
            },
            { id: 'labels', label: 'Đề mục & Bộ lọc', icon: Tag },
            {
              id: 'admin_footer',
              label: 'Đăng nhập, Quản trị & Footer',
              icon: ShieldCheck,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        {/* SUB-TAB 1: APPEARANCE, THEME & HEADER */}
        {subTab === 'appearance' && (
          <div className="space-y-5">
            {/* Theme Color, Font Scale & Card Opacity */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Màu sắc chủ đạo, Cỡ chữ &amp; Độ mờ thẻ nội dung
              </h3>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Màu nhấn thanh điều hướng &amp; điểm nhấn giao diện
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {(
                    Object.entries(ACCENT_THEMES) as Array<
                      [AccentTheme, (typeof ACCENT_THEMES)[AccentTheme]]
                    >
                  ).map(([key, item]) => {
                    const active = form.accentTheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setForm((s) => ({ ...s, accentTheme: key }))
                        }
                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-blue-600 bg-white text-slate-900 ring-2 ring-blue-100 shadow-2xs'
                            : 'border-slate-200 bg-white/75 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/10"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Cỡ chữ câu hỏi &amp; đáp án khi làm bài
                  </label>
                  <select
                    value={form.questionFontScale}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        questionFontScale: e.target.value as QuestionFontScale,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="normal">Tiêu chuẩn (Dễ đọc mặc định)</option>
                    <option value="large">Lớn (Thoải mái khi đọc lâu)</option>
                    <option value="xlarge">Rất lớn (Chữ to rõ nét)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Độ đậm nền trắng của các thẻ (Frosted card)</span>
                    <span className="font-mono text-blue-700">
                      {form.cardOpacity}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min={65}
                    max={100}
                    step={2}
                    value={form.cardOpacity}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        cardOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>
            </div>

            {/* Background settings */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Hình nền toàn trang
              </h3>

              <div className="flex flex-wrap gap-3">
                {(
                  [
                    {
                      id: 'default',
                      label: 'Mặc định (Bộ hình nền minh họa EVN theo từng trang)',
                    },
                    { id: 'color', label: 'Màu nền đơn sắc tùy chọn' },
                    { id: 'image', label: 'Ảnh nền / Ảnh động chung (GIF)' },
                  ] as Array<{ id: BackgroundMode; label: string }>
                ).map((mode) => (
                  <label
                    key={mode.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium ${
                      form.backgroundMode === mode.id
                        ? 'border-blue-600 bg-white text-blue-800 shadow-2xs'
                        : 'border-slate-200 bg-white/70 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="backgroundMode"
                      checked={form.backgroundMode === mode.id}
                      onChange={() =>
                        setForm((s) => ({ ...s, backgroundMode: mode.id }))
                      }
                      className="accent-blue-700"
                    />
                    <span>{mode.label}</span>
                  </label>
                ))}
              </div>

              {form.backgroundMode === 'color' && (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-slate-600">
                    Chọn màu nền:
                  </label>
                  <input
                    type="color"
                    value={form.backgroundColor}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, backgroundColor: e.target.value }))
                    }
                    className="h-10 w-16 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                  />
                  <input
                    type="text"
                    value={form.backgroundColor}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, backgroundColor: e.target.value }))
                    }
                    className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                  />
                </div>
              )}

              {form.backgroundMode === 'image' && (
                <div className="space-y-4">
                  <MediaInputField
                    label="Hình nền hoặc ảnh động (.gif, .webp, .png, .jpg)"
                    value={form.backgroundImageUrl}
                    onChange={(url) =>
                      setForm((s) => ({ ...s, backgroundImageUrl: url }))
                    }
                    helperText="Hỗ trợ cả ảnh động GIF/WebP. Khuyên dùng lớp phủ sáng bên dưới để chữ luôn dễ đọc."
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Cách hiển thị hình nền
                      </label>
                      <select
                        value={form.backgroundSize}
                        onChange={(e) =>
                          setForm((s) => ({
                            ...s,
                            backgroundSize: e.target
                              .value as BackgroundSizeMode,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="cover">Phủ kín màn hình (Cover)</option>
                        <option value="contain">Hiển thị vừa khung (Contain)</option>
                        <option value="repeat">Lặp lại họa tiết (Repeat)</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>Độ mờ lớp phủ trắng</span>
                        <span className="font-mono text-blue-700">
                          {form.backgroundOverlayOpacity}%
                        </span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={95}
                        step={5}
                        value={form.backgroundOverlayOpacity}
                        onChange={(e) =>
                          setForm((s) => ({
                            ...s,
                            backgroundOverlayOpacity: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Header / Brand settings */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Logo &amp; Thanh điều hướng (Header)
              </h3>

              <MediaInputField
                label="Logo / Ảnh động góc trái Header (để trống dùng biểu tượng tia sét mặc định)"
                value={form.brandLogoUrl}
                onChange={(url) =>
                  setForm((s) => ({ ...s, brandLogoUrl: url }))
                }
                previewHeightClass="max-h-20"
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên hệ thống *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.brandName}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, brandName: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn nhỏ (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.brandBadge}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, brandBadge: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Dòng phụ Header (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.brandSubtitle}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, brandSubtitle: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên nút Trang bìa *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.navCoverLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, navCoverLabel: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên nút Người học *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.navUserLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, navUserLabel: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên nút Quản trị *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.navAdminLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, navAdminLabel: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: COVER PORTAL & HOME PAGE */}
        {subTab === 'home' && (
          <div className="space-y-5">
            {/* Cover Portal section */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Trang bìa chọn vai trò (Người học / Quản trị)
                </h3>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.showCoverPage}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          showCoverPage: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-blue-700"
                    />
                    <span>Hiển thị Trang bìa khi vào web</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Dòng chữ góc phải Header Trang bìa (để trống để ẩn)
                </label>
                <input
                  type="text"
                  value={form.coverHeaderCredit}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      coverHeaderCredit: e.target.value,
                    }))
                  }
                  placeholder="VD: Được phát triển bởi Nguyễn Quốc Bảo"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn trên cùng trang bìa
                  </label>
                  <input
                    type="text"
                    value={form.coverBadge}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, coverBadge: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề lớn trang bìa *
                  </label>
                  <input
                    type="text"
                    value={form.coverTitle}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, coverTitle: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mô tả phụ trang bìa
                </label>
                <textarea
                  rows={2}
                  value={form.coverSubtitle}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, coverSubtitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <MediaInputField
                label="Ảnh biểu trưng Trang bìa (mặc định là huy hiệu EVN)"
                value={form.coverImageUrl}
                onChange={(url) =>
                  setForm((s) => ({ ...s, coverImageUrl: url }))
                }
                previewHeightClass="max-h-36"
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Dòng nhắc chọn vai trò
                  </label>
                  <input
                    type="text"
                    value={form.coverPromptText}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        coverPromptText: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn góc thẻ Người học
                  </label>
                  <input
                    type="text"
                    value={form.coverLearnerBadge}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        coverLearnerBadge: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn góc thẻ Quản trị
                  </label>
                  <input
                    type="text"
                    value={form.coverAdminBadge}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        coverAdminBadge: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả thẻ Người học
                  </label>
                  <textarea
                    rows={2}
                    value={form.coverLearnerDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        coverLearnerDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả thẻ Quản trị
                  </label>
                  <textarea
                    rows={2}
                    value={form.coverAdminDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        coverAdminDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú thêm trên Trang bìa (để trống để ẩn, hỗ trợ xuống dòng)
                </label>
                <textarea
                  rows={2}
                  value={form.coverNote}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, coverNote: e.target.value }))
                  }
                  placeholder="VD: Thông báo lịch thi hoặc lưu ý truy cập..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Hero section */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Banner Trang chủ Người học
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn nổi bật (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.homeBadge}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, homeBadge: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề chính (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.homeTitle}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, homeTitle: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mô tả trang chủ (để trống để ẩn)
                </label>
                <textarea
                  rows={2}
                  value={form.homeDescription}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, homeDescription: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
                <div className="sm:col-span-2">
                  <MediaInputField
                    label="Hình ảnh / Ảnh động Banner đầu Trang chủ (tùy chọn)"
                    value={form.homeHeroImageUrl}
                    onChange={(url) =>
                      setForm((s) => ({ ...s, homeHeroImageUrl: url }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Chiều cao tối đa Banner (px)
                  </label>
                  <input
                    type="number"
                    min={80}
                    max={600}
                    value={form.homeHeroImageHeight}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        homeHeroImageHeight: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú dưới 2 thẻ Trang chủ (để trống để ẩn, hỗ trợ xuống dòng)
                </label>
                <textarea
                  rows={2}
                  value={form.homeNote}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, homeNote: e.target.value }))
                  }
                  placeholder="VD: Khuyến nghị học viên ôn tập trước khi vào thi thử..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            {/* Mode ON/OFF quick toggles + Study, Practice & Exam cards on Home */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Bật / Tắt chế độ chọn (Học / Ôn tập / Thi thử)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Tắt chế độ nào thì thẻ chế độ đó sẽ ẩn khỏi màn hình Người học.
                  </p>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {(
                  [
                    {
                      key: 'enableStudyMode',
                      label: form.studyTitle || 'Học',
                      accent: 'emerald',
                    },
                    {
                      key: 'enablePracticeMode',
                      label: form.practiceTitle || 'Ôn tập',
                      accent: 'blue',
                    },
                    {
                      key: 'enableExamMode',
                      label: form.examTitle || 'Thi thử',
                      accent: 'amber',
                    },
                  ] as const
                ).map((item) => {
                  const enabled = form[item.key] !== false;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() =>
                        setForm((s) => ({
                          ...s,
                          [item.key]: !(s[item.key] !== false),
                        }))
                      }
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                        enabled
                          ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-400 text-white'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Study, Practice & Exam cards on Home */}
            <div className="grid gap-4 lg:grid-cols-3">
              {/* Study card */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Thẻ Học (trên Trang chủ)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((s) => ({
                        ...s,
                        enableStudyMode: s.enableStudyMode === false,
                      }))
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      form.enableStudyMode !== false
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {form.enableStudyMode !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề thẻ *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.studyTitle}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          studyTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nhãn góc thẻ (để trống để ẩn)
                    </label>
                    <input
                      type="text"
                      value={form.studyBadge}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          studyBadge: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả thẻ (để trống để ẩn)
                  </label>
                  <textarea
                    rows={2}
                    value={form.studyDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        studyDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                  />
                </div>

                <MediaInputField
                  label="Ảnh / Ảnh động minh họa trong thẻ Học (tùy chọn)"
                  value={form.studyImageUrl}
                  onChange={(url) =>
                    setForm((s) => ({ ...s, studyImageUrl: url }))
                  }
                  previewHeightClass="max-h-24"
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Danh sách dòng nổi bật
                    </label>
                    <button
                      type="button"
                      onClick={() => addBullet('studyBullets')}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-200"
                    >
                      <Plus className="h-3 w-3" /> Thêm dòng
                    </button>
                  </div>
                  {form.studyBullets.map((b, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) =>
                          updateBullet('studyBullets', idx, e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => removeBullet('studyBullets', idx)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Chữ trên nút *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.studyButtonText}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        studyButtonText: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Practice card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Thẻ Ôn tập (trên Trang chủ)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((s) => ({
                        ...s,
                        enablePracticeMode: s.enablePracticeMode === false,
                      }))
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      form.enablePracticeMode !== false
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {form.enablePracticeMode !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề thẻ *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.practiceTitle}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          practiceTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nhãn góc thẻ (để trống để ẩn)
                    </label>
                    <input
                      type="text"
                      value={form.practiceBadge}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          practiceBadge: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả thẻ (để trống để ẩn)
                  </label>
                  <textarea
                    rows={2}
                    value={form.practiceDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        practiceDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                  />
                </div>

                <MediaInputField
                  label="Ảnh / Ảnh động minh họa trong thẻ Ôn tập (tùy chọn)"
                  value={form.practiceImageUrl}
                  onChange={(url) =>
                    setForm((s) => ({ ...s, practiceImageUrl: url }))
                  }
                  previewHeightClass="max-h-24"
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Danh sách dòng nổi bật
                    </label>
                    <button
                      type="button"
                      onClick={() => addBullet('practiceBullets')}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-200"
                    >
                      <Plus className="h-3 w-3" /> Thêm dòng
                    </button>
                  </div>
                  {form.practiceBullets.map((b, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) =>
                          updateBullet('practiceBullets', idx, e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => removeBullet('practiceBullets', idx)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Chữ trên nút *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.practiceButtonText}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        practiceButtonText: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Exam card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Thẻ Thi thử (trên Trang chủ)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((s) => ({
                        ...s,
                        enableExamMode: s.enableExamMode === false,
                      }))
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      form.enableExamMode !== false
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {form.enableExamMode !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề thẻ *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.examTitle}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, examTitle: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nhãn góc thẻ (để trống để ẩn)
                    </label>
                    <input
                      type="text"
                      value={form.examBadge}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, examBadge: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả thẻ (để trống để ẩn)
                  </label>
                  <textarea
                    rows={2}
                    value={form.examDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                  />
                </div>

                <MediaInputField
                  label="Ảnh / Ảnh động minh họa trong thẻ Thi thử (tùy chọn)"
                  value={form.examImageUrl}
                  onChange={(url) =>
                    setForm((s) => ({ ...s, examImageUrl: url }))
                  }
                  previewHeightClass="max-h-24"
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Danh sách dòng nổi bật
                    </label>
                    <button
                      type="button"
                      onClick={() => addBullet('examBullets')}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"
                    >
                      <Plus className="h-3 w-3" /> Thêm dòng
                    </button>
                  </div>
                  {form.examBullets.map((b, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) =>
                          updateBullet('examBullets', idx, e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => removeBullet('examBullets', idx)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Chữ trên nút *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.examButtonText}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examButtonText: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: PRACTICE & EXAM PAGES + NOTES */}
        {subTab === 'practice_exam' && (
          <div className="space-y-5">
            {/* Study & Practice Page Settings */}
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800">
                Trang Học, Trang Ôn tập &amp; Ghi chú thanh tìm kiếm
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề trang Học *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.studyPageTitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        studyPageTitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả đầu trang Học (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.studyPageSubtitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        studyPageSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề trang Ôn tập *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.practicePageTitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        practicePageTitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả đầu trang Ôn tập (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.practicePageSubtitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        practicePageSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Chữ gợi ý trong ô tìm kiếm (Placeholder)
                </label>
                <input
                  type="text"
                  value={form.practiceSearchPlaceholder}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      practiceSearchPlaceholder: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Ghi chú dưới thanh tìm kiếm — Trang Học (hỗ trợ nhiều dòng — để trống để ẩn)
                  </label>
                  <textarea
                    rows={4}
                    value={form.studySearchNote}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        studySearchNote: e.target.value,
                      }))
                    }
                    placeholder="Nhập hướng dẫn hoặc ghi chú hiển thị dưới thanh tìm kiếm ở Chế độ Học..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Ghi chú dưới thanh tìm kiếm — Trang Ôn tập (hỗ trợ nhiều dòng — để trống để ẩn)
                  </label>
                  <textarea
                    rows={4}
                    value={form.practiceSearchNote}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        practiceSearchNote: e.target.value,
                      }))
                    }
                    placeholder="Nhập hướng dẫn hoặc ghi chú hiển thị dưới thanh tìm kiếm ở Chế độ Ôn tập..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú cuối trang Ôn tập (để trống để ẩn, hỗ trợ nhiều dòng)
                </label>
                <textarea
                  rows={2}
                  value={form.practiceBottomNote}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      practiceBottomNote: e.target.value,
                    }))
                  }
                  placeholder="VD: Ghi chú bản quyền tài liệu hoặc liên hệ bộ phận đào tạo..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            {/* Exam Pages Settings */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Các màn hình &amp; Ghi chú trang Thi thử
              </h3>

              {/* Stage 1: Select */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề trang chọn đề thi *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.examSelectTitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examSelectTitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả đầu trang chọn đề thi (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.examSelectSubtitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examSelectSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú ở trang chọn hình thức thi (để trống để ẩn)
                </label>
                <textarea
                  rows={2}
                  value={form.examSelectNote}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, examSelectNote: e.target.value }))
                  }
                  placeholder="VD: Lưu ý chọn đúng bậc thi trước khi bắt đầu..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                />
              </div>

              {/* Stage 2: Preview */}
              <div className="border-t border-amber-200/70 pt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nhãn màn hình xem trước đề *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.examPreviewBadge}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          examPreviewBadge: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề khung lưu ý trước khi thi
                    </label>
                    <input
                      type="text"
                      value={form.examPreviewNoteTitle}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          examPreviewNoteTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Chữ nút bắt đầu thi *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.examStartButtonText}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          examStartButtonText: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Các dòng lưu ý trước khi bấm Bắt đầu thi
                    </label>
                    <button
                      type="button"
                      onClick={() => addBullet('examPreviewNotes')}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"
                    >
                      <Plus className="h-3 w-3" /> Thêm lưu ý
                    </button>
                  </div>
                  {form.examPreviewNotes.map((note, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) =>
                          updateBullet('examPreviewNotes', idx, e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => removeBullet('examPreviewNotes', idx)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stage 3 & 4: Active Exam & Result */}
              <div className="border-t border-amber-200/70 pt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Ghi chú nhỏ dưới bảng điều hướng khi đang thi (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.examActiveNote}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examActiveNote: e.target.value,
                      }))
                    }
                    placeholder="VD: Không tải lại trang trong khi đang làm bài..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề khi Đạt *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.examPassTitle}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          examPassTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tiêu đề khi Không đạt *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.examFailTitle}
                      onChange={(e) =>
                        setForm((s) => ({
                          ...s,
                          examFailTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Ghi chú trên màn hình kết quả sau khi nộp bài (để trống để ẩn)
                  </label>
                  <textarea
                    rows={2}
                    value={form.examResultNote}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        examResultNote: e.target.value,
                      }))
                    }
                    placeholder="VD: Kết quả thi thử giúp đánh giá năng lực trước kỳ sát hạch chính thức..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: CUSTOM MEDIA BLOCKS */}
        {subTab === 'blocks' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Chèn khối Hình ảnh / Ảnh động (GIF) &amp; Thông báo tùy chỉnh
                </h3>
                <p className="text-xs text-slate-600">
                  Thêm bất kỳ hình ảnh tĩnh, ảnh động GIF/WebP hoặc thông báo hướng dẫn nào và chọn vị trí hiển thị tương ứng.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBlock}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Thêm khối mới</span>
              </button>
            </div>

            {form.customBlocks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                Chưa có khối hình ảnh / nội dung chèn thêm nào. Nhấn &ldquo;Thêm khối mới&rdquo; để chèn ảnh động hoặc banner thông báo.
              </div>
            ) : (
              <div className="space-y-4">
                {form.customBlocks.map((block, idx) => (
                  <div
                    key={block.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                        Khối #{idx + 1}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, {
                              isVisible: !block.isVisible,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            block.isVisible
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-500'
                          }`}
                        >
                          {block.isVisible ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Đang hiện
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Đang ẩn
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveBlock(idx, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Lên"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.customBlocks.length - 1}
                          onClick={() => moveBlock(idx, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Xuống"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => removeBlock(block.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Xóa
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Tiêu đề khối (có thể để trống)
                        </label>
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, { title: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Vị trí hiển thị
                        </label>
                        <select
                          value={block.placement}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              placement: e.target.value as MediaBlockPlacement,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                        >
                          {(
                            Object.entries(PLACEMENT_LABELS) as Array<
                              [MediaBlockPlacement, string]
                            >
                          ).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Nội dung mô tả (có thể để trống)
                      </label>
                      <textarea
                        rows={2}
                        value={block.description}
                        onChange={(e) =>
                          updateBlock(block.id, { description: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                      />
                    </div>

                    <MediaInputField
                      label="Hình ảnh / Ảnh động (.gif, .webp, .png...)"
                      value={block.imageUrl}
                      onChange={(url) =>
                        updateBlock(block.id, { imageUrl: url })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 5: TAXONOMY LABELS */}
        {subTab === 'labels' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Tên đề mục &amp; Bộ lọc phân loại
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tiêu đề trang Đề mục &amp; Thẻ *
                </label>
                <input
                  type="text"
                  required
                  value={form.taxonomySectionTitle}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      taxonomySectionTitle: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mô tả trang Đề mục &amp; Thẻ (để trống để ẩn)
                </label>
                <input
                  type="text"
                  value={form.taxonomySectionDescription}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      taxonomySectionDescription: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="text-xs font-bold text-blue-700">
                  Đề mục chính (mặc định: Nhóm kiến thức)
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên hiển thị *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.categoryLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, categoryLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn &ldquo;Tất cả&rdquo; trong bộ lọc *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.categoryAllLabel}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        categoryAllLabel: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả ngắn (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.categoryDescription}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        categoryDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="text-xs font-bold text-amber-700">
                  Đề mục thẻ (mặc định: Thẻ loại thi / bậc)
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên hiển thị *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tagLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, tagLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nhãn &ldquo;Tất cả&rdquo; trong bộ lọc *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tagAllLabel}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, tagAllLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả ngắn (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.tagDescription}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, tagDescription: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 6: ADMIN LOGIN, ADMIN DASHBOARD & FOOTER */}
        {subTab === 'admin_footer' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Trang Đăng nhập Quản trị
                </h3>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.showDemoCredentials}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        showDemoCredentials: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                  <span>Hiện hộp gợi ý tài khoản dùng thử (MVP)</span>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tiêu đề màn hình đăng nhập *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminLoginTitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminLoginTitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả ngắn dưới tiêu đề (để trống để ẩn)
                  </label>
                  <input
                    type="text"
                    value={form.adminLoginSubtitle}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminLoginSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú tại trang Đăng nhập (để trống để ẩn)
                </label>
                <textarea
                  rows={2}
                  value={form.adminLoginNote}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, adminLoginNote: e.target.value }))
                  }
                  placeholder="VD: Liên hệ quản trị viên đơn vị để được cấp quyền..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tiêu đề &amp; Các tab trang Quản trị
              </h3>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tiêu đề trang Quản trị *
                </label>
                <input
                  type="text"
                  required
                  value={form.adminTitle}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, adminTitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 1 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabQuestions}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminTabQuestions: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 2 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabFiles}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminTabFiles: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 3 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabCategories}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminTabCategories: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 4 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabExams}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, adminTabExams: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 5 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabBlueprint}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminTabBlueprint: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên Tab 6 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.adminTabContent}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        adminTabContent: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nội dung chân trang (Footer — để trống để ẩn)
              </label>
              <input
                type="text"
                value={form.footerText}
                onChange={(e) =>
                  setForm((s) => ({ ...s, footerText: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {saveError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {saveError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
              <Check className="h-4 w-4" />
              Đã lưu tất cả thay đổi!
            </span>
          )}
          <button
            type="submit"
            className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            Lưu thay đổi
          </button>
        </div>
      </form>
    </div>
  );
}
