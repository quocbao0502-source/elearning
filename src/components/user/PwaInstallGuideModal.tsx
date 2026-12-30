import { useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Download,
  Edit3,
  Laptop,
  RotateCcw,
  Share,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { DEFAULT_SITE_CONTENT } from '../../data/seedData';
import type { PwaPlatformGuide, SiteContentConfig } from '../../types/quiz';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type PlatformKey = 'ios' | 'android' | 'desktop';

interface PwaInstallGuideModalProps {
  siteContent: SiteContentConfig;
  isAdminAuthenticated?: boolean;
  deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  onTriggerNativeInstall?: () => Promise<void>;
  onSaveSiteContent?: (content: SiteContentConfig) => boolean | void;
  onClose: () => void;
}

function detectInitialPlatform(): PlatformKey {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

function renderFormattedStepText(text: string, platform: PlatformKey): ReactNode {
  const parts = text.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      const inner = part.slice(1, -1);
      const pillClass =
        platform === 'android'
          ? 'border-emerald-200 bg-white text-emerald-700 shadow-2xs'
          : platform === 'desktop'
            ? 'border-sky-200 bg-sky-50 text-sky-700'
            : 'border-sky-200 bg-sky-50 text-sky-700';

      return (
        <span
          key={idx}
          className={`mx-1 inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-bold align-middle sm:text-sm ${pillClass}`}
        >
          {inner.toLowerCase().includes('chia sẻ') && (
            <Share className="h-3.5 w-3.5 shrink-0" />
          )}
          {inner.toLowerCase().includes('cài đặt') && (
            <Download className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{inner}</span>
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function PwaInstallGuideModal({
  siteContent,
  isAdminAuthenticated = false,
  deferredInstallPrompt = null,
  onTriggerNativeInstall,
  onSaveSiteContent,
  onClose,
}: PwaInstallGuideModalProps) {
  const [activeTab, setActiveTab] = useState<PlatformKey>(detectInitialPlatform);
  const [isEditing, setIsEditing] = useState(false);

  const canEdit = isAdminAuthenticated && Boolean(onSaveSiteContent);
  const appIconSrc =
    siteContent.brandLogoUrl?.trim() || '/icons/icon-192.png';

  const [draftModalTitle, setDraftModalTitle] = useState(
    siteContent.pwaModalTitle
  );
  const [draftBannerTitle, setDraftBannerTitle] = useState(
    siteContent.pwaBannerTitle
  );
  const [draftBannerSubtitle, setDraftBannerSubtitle] = useState(
    siteContent.pwaBannerSubtitle
  );
  const [draftFooterNote, setDraftFooterNote] = useState(
    siteContent.pwaFooterNote
  );
  const [draftLogoUrl, setDraftLogoUrl] = useState(siteContent.brandLogoUrl);
  const [draftIos, setDraftIos] = useState<PwaPlatformGuide>(
    siteContent.pwaIosGuide
  );
  const [draftAndroid, setDraftAndroid] = useState<PwaPlatformGuide>(
    siteContent.pwaAndroidGuide
  );
  const [draftDesktop, setDraftDesktop] = useState<PwaPlatformGuide>(
    siteContent.pwaDesktopGuide
  );

  const openEditor = () => {
    setDraftModalTitle(siteContent.pwaModalTitle);
    setDraftBannerTitle(siteContent.pwaBannerTitle);
    setDraftBannerSubtitle(siteContent.pwaBannerSubtitle);
    setDraftFooterNote(siteContent.pwaFooterNote);
    setDraftLogoUrl(siteContent.brandLogoUrl);
    setDraftIos({ ...siteContent.pwaIosGuide });
    setDraftAndroid({ ...siteContent.pwaAndroidGuide });
    setDraftDesktop({ ...siteContent.pwaDesktopGuide });
    setIsEditing(true);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      brandLogoUrl: draftLogoUrl.trim(),
      pwaModalTitle:
        draftModalTitle.trim() || DEFAULT_SITE_CONTENT.pwaModalTitle,
      pwaBannerTitle:
        draftBannerTitle.trim() || DEFAULT_SITE_CONTENT.pwaBannerTitle,
      pwaBannerSubtitle:
        draftBannerSubtitle.trim() || DEFAULT_SITE_CONTENT.pwaBannerSubtitle,
      pwaFooterNote:
        draftFooterNote.trim() || DEFAULT_SITE_CONTENT.pwaFooterNote,
      pwaIosGuide: draftIos,
      pwaAndroidGuide: draftAndroid,
      pwaDesktopGuide: draftDesktop,
    });
    setIsEditing(false);
  };

  const handleResetGuide = () => {
    setDraftModalTitle(DEFAULT_SITE_CONTENT.pwaModalTitle);
    setDraftBannerTitle(DEFAULT_SITE_CONTENT.pwaBannerTitle);
    setDraftBannerSubtitle(DEFAULT_SITE_CONTENT.pwaBannerSubtitle);
    setDraftFooterNote(DEFAULT_SITE_CONTENT.pwaFooterNote);
    setDraftIos({ ...DEFAULT_SITE_CONTENT.pwaIosGuide });
    setDraftAndroid({ ...DEFAULT_SITE_CONTENT.pwaAndroidGuide });
    setDraftDesktop({ ...DEFAULT_SITE_CONTENT.pwaDesktopGuide });
  };

  const currentGuide =
    activeTab === 'ios'
      ? siteContent.pwaIosGuide
      : activeTab === 'android'
        ? siteContent.pwaAndroidGuide
        : siteContent.pwaDesktopGuide;

  const activeDraftGuide =
    activeTab === 'ios'
      ? draftIos
      : activeTab === 'android'
        ? draftAndroid
        : draftDesktop;

  const updateActiveDraftGuide = (patch: Partial<PwaPlatformGuide>) => {
    if (activeTab === 'ios') {
      setDraftIos((prev) => ({ ...prev, ...patch }));
    } else if (activeTab === 'android') {
      setDraftAndroid((prev) => ({ ...prev, ...patch }));
    } else {
      setDraftDesktop((prev) => ({ ...prev, ...patch }));
    }
  };

  const platformBadgeClass =
    activeTab === 'ios'
      ? 'border-amber-300 bg-amber-100 text-amber-800'
      : activeTab === 'android'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
        : 'border-sky-300 bg-sky-50 text-sky-700';

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[calc(100dvh-20px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#0f172a] px-4 py-3.5 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300">
              <Smartphone className="h-4 w-4" />
            </div>
            <h3 className="truncate text-sm font-bold sm:text-base">
              {siteContent.pwaModalTitle}
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {canEdit && !isEditing && (
              <button
                type="button"
                onClick={openEditor}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Sửa hướng dẫn</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {isEditing ? (
          <form
            onSubmit={handleSaveEdit}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <span>
                  Chế độ chỉnh sửa Quản trị: Dùng cặp ngoặc <code>[...]</code> để tạo khung nút nổi bật trong bước hướng dẫn.
                </span>
                <button
                  type="button"
                  onClick={handleResetGuide}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Mặc định</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Tiêu đề hộp thoại
                  </label>
                  <input
                    type="text"
                    required
                    value={draftModalTitle}
                    onChange={(e) => setDraftModalTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Link biểu tượng App (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={draftLogoUrl}
                    onChange={(e) => setDraftLogoUrl(e.target.value)}
                    placeholder="Để trống sẽ dùng /icons/icon-192.png"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Tiêu đề ô biểu tượng vàng
                  </label>
                  <input
                    type="text"
                    required
                    value={draftBannerTitle}
                    onChange={(e) => setDraftBannerTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Chữ chân hộp thoại
                  </label>
                  <input
                    type="text"
                    value={draftFooterNote}
                    onChange={(e) => setDraftFooterNote(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                  Mô tả ô biểu tượng vàng
                </label>
                <input
                  type="text"
                  value={draftBannerSubtitle}
                  onChange={(e) => setDraftBannerSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              {/* Tab selector inside editor */}
              <div className="border-t border-slate-200 pt-3">
                <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
                  {(
                    [
                      { key: 'ios', label: '🍎 iPhone / iPad' },
                      { key: 'android', label: '🤖 Android' },
                      { key: 'desktop', label: '💻 Máy tính' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${
                        activeTab === tab.key
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Tiêu đề hướng dẫn
                      </label>
                      <input
                        type="text"
                        required
                        value={activeDraftGuide.heading}
                        onChange={(e) =>
                          updateActiveDraftGuide({ heading: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Nhãn hệ điều hành
                      </label>
                      <input
                        type="text"
                        value={activeDraftGuide.badge}
                        onChange={(e) =>
                          updateActiveDraftGuide({ badge: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Đoạn giới thiệu
                    </label>
                    <textarea
                      rows={2}
                      value={activeDraftGuide.intro}
                      onChange={(e) =>
                        updateActiveDraftGuide({ intro: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Bước 1
                    </label>
                    <textarea
                      rows={2}
                      value={activeDraftGuide.step1}
                      onChange={(e) =>
                        updateActiveDraftGuide({ step1: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Bước 2
                    </label>
                    <textarea
                      rows={2}
                      value={activeDraftGuide.step2}
                      onChange={(e) =>
                        updateActiveDraftGuide({ step2: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Bước 3
                    </label>
                    <textarea
                      rows={2}
                      value={activeDraftGuide.step3}
                      onChange={(e) =>
                        updateActiveDraftGuide({ step3: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Ghi chú dưới bước 3 (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={activeDraftGuide.tip}
                      onChange={(e) =>
                        updateActiveDraftGuide({ tip: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                <Check className="h-4 w-4" />
                <span>Lưu hướng dẫn</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
              {/* Top App Icon Banner Card (Yellow / Amber App Brand Strip) */}
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FACC15] p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-[#0b2447] shadow-md sm:h-16 sm:w-16">
                    <img
                      src={appIconSrc}
                      alt={siteContent.brandName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-slate-950 sm:text-base">
                        {siteContent.pwaBannerTitle}
                      </span>
                    </div>
                    {siteContent.pwaBannerSubtitle && (
                      <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-800 sm:text-[13px]">
                        {siteContent.pwaBannerSubtitle}
                      </p>
                    )}
                  </div>
                </div>

                {deferredInstallPrompt && onTriggerNativeInstall && (
                  <button
                    type="button"
                    onClick={() => void onTriggerNativeInstall()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-amber-300 shadow-sm hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Cài đặt ngay</span>
                  </button>
                )}
              </div>

              {/* 3 Platform Selector Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/90 p-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('ios')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                    activeTab === 'ios'
                      ? 'border border-slate-900 bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span aria-hidden="true">🍎</span>
                  <span className="truncate">iPhone / iPad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('android')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                    activeTab === 'android'
                      ? 'border border-slate-900 bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span aria-hidden="true">🤖</span>
                  <span className="truncate">Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('desktop')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                    activeTab === 'desktop'
                      ? 'border border-slate-900 bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Laptop className="h-4 w-4 shrink-0 text-sky-600" />
                  <span className="truncate">Máy tính (PC/Mac)</span>
                </button>
              </div>

              {/* Active Platform Steps Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg" aria-hidden="true">
                      {activeTab === 'ios'
                        ? '🍎'
                        : activeTab === 'android'
                          ? '🤖'
                          : '💻'}
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 sm:text-base">
                      {currentGuide.heading}
                    </h4>
                  </div>
                  {currentGuide.badge && (
                    <span
                      className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-bold ${platformBadgeClass}`}
                    >
                      {currentGuide.badge}
                    </span>
                  )}
                </div>

                {currentGuide.intro && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {currentGuide.intro}
                  </p>
                )}

                <div className="mt-4 space-y-2.5">
                  {[
                    { num: 1, text: currentGuide.step1, showTip: false },
                    { num: 2, text: currentGuide.step2, showTip: false },
                    { num: 3, text: currentGuide.step3, showTip: true },
                  ].map((step) => (
                    <div
                      key={step.num}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-600 text-xs font-extrabold text-white">
                        {step.num}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                        <div className="break-words [overflow-wrap:anywhere]">
                          {renderFormattedStepText(step.text, activeTab)}
                        </div>
                        {step.showTip && currentGuide.tip && (
                          <p className="flex items-start gap-1.5 text-xs italic leading-relaxed text-slate-500">
                            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span>{currentGuide.tip}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Zap className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>{siteContent.pwaFooterNote}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 sm:text-sm"
              >
                Đã hiểu &amp; Đóng
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
