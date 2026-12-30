import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SiteContentConfig } from '../types/quiz';
import { AnimatedEvnEmblem } from './AnimatedEvnEmblem';
import {
  AdminEditButton,
  AdminSiteContentModal,
  type SiteContentFieldSpec,
} from './admin/AdminQuickEdit';

type CoverEditSection =
  | 'header'
  | 'hero'
  | 'learnerCard'
  | 'adminCard'
  | 'footer'
  | null;

interface CoverPortalProps {
  isAdminAuthenticated: boolean;
  siteContent: SiteContentConfig;
  onEnterLearner: () => void;
  onEnterAdmin: () => void;
  onSaveSiteContent?: (content: SiteContentConfig) => boolean | void;
}

function renderSplitCoverTitle(title: string) {
  const dashMatch = title.match(/^(.+?)\s*[—–-]\s*(.+)$/);
  if (!dashMatch) {
    return <span className="text-white">{title}</span>;
  }
  return (
    <>
      <span className="block text-white">{dashMatch[1].trim()}</span>
      <span className="mt-1 block bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300 bg-clip-text text-transparent">
        {dashMatch[2].trim()}
      </span>
    </>
  );
}

export function CoverPortal({
  isAdminAuthenticated,
  siteContent,
  onEnterLearner,
  onEnterAdmin,
  onSaveSiteContent,
}: CoverPortalProps) {
  const [editingSection, setEditingSection] = useState<CoverEditSection>(null);
  const canEdit = isAdminAuthenticated && Boolean(onSaveSiteContent);
  const coverImage =
    siteContent.coverImageUrl || '/images/evn-cover-emblem.jpg';
  const isDefaultEmblem = coverImage === '/images/evn-cover-emblem.jpg';

  const modalConfig: { title: string; fields: SiteContentFieldSpec[] } | null =
    editingSection === 'header'
      ? {
          title: 'Sửa Header Trang bìa & Thương hiệu',
          fields: [
            { key: 'brandName', label: 'Tên ứng dụng / Thương hiệu', type: 'text' },
            { key: 'brandBadge', label: 'Nhãn nhỏ (VD: MVP)', type: 'text' },
            { key: 'brandSubtitle', label: 'Phụ đề dưới thương hiệu', type: 'text' },
            {
              key: 'brandLogoUrl',
              label: 'Link / Data URL Logo riêng (để trống dùng logo EVN mặc định)',
              type: 'text',
            },
            {
              key: 'coverHeaderCredit',
              label: 'Dòng giới thiệu góc phải Header',
              type: 'text',
            },
          ],
        }
      : editingSection === 'hero'
        ? {
            title: 'Sửa Nội dung & Biểu trưng Trang bìa',
            fields: [
              { key: 'coverBadge', label: 'Nhãn trên tiêu đề', type: 'text' },
              { key: 'coverTitle', label: 'Tiêu đề lớn Trang bìa', type: 'text' },
              { key: 'coverSubtitle', label: 'Mô tả ngắn Trang bìa', type: 'textarea', rows: 2 },
              {
                key: 'coverImageUrl',
                label: 'Đường dẫn ảnh Biểu trưng Trang bìa',
                type: 'text',
              },
              { key: 'coverPromptText', label: 'Dòng nhắc chọn vai trò', type: 'text' },
              { key: 'coverNote', label: 'Ghi chú cuối Trang bìa (tùy chọn)', type: 'textarea', rows: 2 },
            ],
          }
        : editingSection === 'learnerCard'
          ? {
              title: 'Sửa Thẻ cổng Người học',
              fields: [
                { key: 'navUserLabel', label: 'Tên nút / thẻ Người học', type: 'text' },
                { key: 'coverLearnerBadge', label: 'Nhãn góc phải thẻ', type: 'text' },
                { key: 'coverLearnerDescription', label: 'Mô tả cổng Người học', type: 'textarea', rows: 3 },
              ],
            }
          : editingSection === 'adminCard'
            ? {
                title: 'Sửa Thẻ cổng Quản trị',
                fields: [
                  { key: 'navAdminLabel', label: 'Tên nút / thẻ Quản trị', type: 'text' },
                  { key: 'coverAdminBadge', label: 'Nhãn góc phải thẻ', type: 'text' },
                  { key: 'coverAdminDescription', label: 'Mô tả cổng Quản trị', type: 'textarea', rows: 3 },
                ],
              }
            : editingSection === 'footer'
              ? {
                  title: 'Sửa Chân trang (Footer)',
                  fields: [
                    { key: 'footerText', label: 'Nội dung Footer', type: 'text' },
                  ],
                }
              : null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#061226] text-white selection:bg-amber-400 selection:text-slate-950">
      {/* Crisp EVN atmospheric lighting & subtle grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 22% 45%, rgba(245, 158, 11, 0.16), transparent 45%), radial-gradient(circle at 82% 20%, rgba(37, 99, 235, 0.28), transparent 46%), radial-gradient(circle at 75% 85%, rgba(14, 165, 233, 0.14), transparent 42%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 100% 100%, 44px 44px, 44px 44px',
        }}
      />

      {/* Top Brand Header Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#07152D]/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {siteContent.brandLogoUrl ? (
              <img
                src={siteContent.brandLogoUrl}
                alt={siteContent.brandName}
                className="h-9 w-9 shrink-0 rounded-xl border border-amber-300/40 bg-white object-cover shadow-md sm:h-10 sm:w-10"
              />
            ) : (
              <img
                src="/icons/app-logo.png"
                alt={siteContent.brandName}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-md shadow-amber-500/20 ring-1 ring-amber-300/45 sm:h-10 sm:w-10"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {siteContent.brandName}
                </span>
                {siteContent.brandBadge && (
                  <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-200 sm:px-2.5 sm:text-[11px]">
                    {siteContent.brandBadge}
                  </span>
                )}
              </div>
              {siteContent.brandSubtitle && (
                <p className="truncate text-[11px] text-slate-300/90 sm:text-xs">
                  {siteContent.brandSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {siteContent.coverHeaderCredit && (
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/35 bg-white/8 px-3 py-1 text-[11px] font-semibold text-amber-100 shadow-2xs backdrop-blur-xs sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate">{siteContent.coverHeaderCredit}</span>
              </div>
            )}
            {canEdit && (
              <AdminEditButton
                label="Sửa Header"
                variant="dark"
                onClick={() => setEditingSection('header')}
              />
            )}
          </div>
        </div>
      </header>

      {/* Main Cover Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-5 sm:px-6 sm:py-7 lg:py-10">
        <div className="grid w-full items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Animated EVN Emblem Showcase */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <AnimatedEvnEmblem
              src={coverImage}
              alt={siteContent.coverTitle || siteContent.brandName}
              isDefaultEmblem={isDefaultEmblem}
              size="lg"
            />
          </div>

          {/* Right Column: Headline & Role Selection */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {siteContent.coverBadge && (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/12 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200 shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>{siteContent.coverBadge}</span>
                </div>
              )}
              {canEdit && (
                <AdminEditButton
                  label="Sửa nội dung Trang bìa"
                  variant="dark"
                  onClick={() => setEditingSection('hero')}
                />
              )}
            </div>

            <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight leading-[1.15] sm:mt-4 sm:text-4xl lg:text-5xl">
              {renderSplitCoverTitle(
                siteContent.coverTitle || siteContent.brandName
              )}
            </h1>

            {siteContent.coverSubtitle && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:mt-4 sm:text-base lg:text-lg">
                {siteContent.coverSubtitle}
              </p>
            )}

            {/* Role Choice Prompt Label */}
            <div className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300/90 sm:mt-7">
              <span className="h-px w-6 bg-amber-400/60" />
              <span>{siteContent.coverPromptText}</span>
            </div>

            {/* Dual Role Selection Cards */}
            <div className="mt-3.5 grid gap-3.5 sm:mt-4 sm:grid-cols-2 sm:gap-4">
              {/* Option 1: Người học */}
              <div
                role="button"
                tabIndex={0}
                onClick={onEnterLearner}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEnterLearner();
                  }
                }}
                className="evn-orbit-card evn-orbit-blue group relative flex cursor-pointer flex-col justify-between rounded-2xl border bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-4 text-left shadow-xl shadow-blue-950/50 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-900/60 focus:outline-none focus:ring-4 focus:ring-blue-400/40 sm:p-6"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl transition-transform duration-300 group-hover:scale-125" />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-amber-300 ring-1 ring-white/25 backdrop-blur-xs transition-colors group-hover:bg-amber-400 group-hover:text-slate-950">
                      <BookOpenCheck className="h-6 w-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {siteContent.coverLearnerBadge && (
                        <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-100">
                          {siteContent.coverLearnerBadge}
                        </span>
                      )}
                      {canEdit && (
                        <AdminEditButton
                          label="Sửa"
                          variant="dark"
                          onClick={() => setEditingSection('learnerCard')}
                        />
                      )}
                    </div>
                  </div>

                  <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white">
                    {siteContent.navUserLabel}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-blue-100/90">
                    {siteContent.coverLearnerDescription}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-sm font-bold text-amber-200">
                  <span>Vào cổng {siteContent.navUserLabel}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white transition-all group-hover:translate-x-1 group-hover:bg-amber-400 group-hover:text-slate-950">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>

              {/* Option 2: Quản trị */}
              <div
                role="button"
                tabIndex={0}
                onClick={onEnterAdmin}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEnterAdmin();
                  }
                }}
                className="evn-orbit-card evn-orbit-amber group relative flex cursor-pointer flex-col justify-between rounded-2xl border bg-[#0B1E3D]/90 p-4 text-left shadow-xl shadow-black/35 backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:bg-[#0F274E] hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-400/30 sm:p-6"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/10 blur-xl transition-transform duration-300 group-hover:scale-125" />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300 transition-colors group-hover:bg-amber-400 group-hover:text-slate-950">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isAdminAuthenticated ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Đã đăng nhập
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-300">
                          {siteContent.coverAdminBadge || 'Hệ thống & Dữ liệu'}
                        </span>
                      )}
                      {canEdit && (
                        <AdminEditButton
                          label="Sửa"
                          variant="dark"
                          onClick={() => setEditingSection('adminCard')}
                        />
                      )}
                    </div>
                  </div>

                  <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white">
                    {siteContent.navAdminLabel}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {siteContent.coverAdminDescription}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-bold text-amber-300">
                  <span>Vào cổng {siteContent.navAdminLabel}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/15 text-amber-300 transition-all group-hover:translate-x-1 group-hover:bg-amber-400 group-hover:text-slate-950">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>

            {siteContent.coverNote && (
              <div className="evn-orbit-card evn-orbit-amber evn-orbit-sm mt-5 rounded-2xl border bg-white/8 px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-slate-200 backdrop-blur-xs">
                <span aria-hidden="true" className="evn-orbit-ring" />
                {siteContent.coverNote}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Caption */}
      {(siteContent.footerText || canEdit) && (
        <footer className="relative z-10 border-t border-white/10 bg-[#050E1E]/60 px-4 py-3.5 text-center text-xs text-slate-400 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
            <span>{siteContent.footerText || '(Chưa đặt nội dung Footer)'}</span>
            {canEdit && (
              <AdminEditButton
                label="Sửa Footer"
                variant="dark"
                onClick={() => setEditingSection('footer')}
              />
            )}
          </div>
        </footer>
      )}

      {modalConfig && onSaveSiteContent && (
        <AdminSiteContentModal
          title={modalConfig.title}
          siteContent={siteContent}
          fields={modalConfig.fields}
          onSave={onSaveSiteContent}
          onClose={() => setEditingSection(null)}
        />
      )}
    </div>
  );
}
