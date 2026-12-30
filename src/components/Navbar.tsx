import { BookOpenCheck, Home, ShieldCheck, Zap } from 'lucide-react';
import type { SiteContentConfig } from '../types/quiz';
import { getAccentPalette } from '../utils/theme';

export type AppSection = 'cover' | 'user' | 'admin';
export type UserViewMode = 'home' | 'study' | 'practice' | 'exam';

interface NavbarProps {
  section: AppSection;
  userMode: UserViewMode;
  isExamRunning: boolean;
  isAdminAuthenticated: boolean;
  siteContent: SiteContentConfig;
  onNavigateCover: () => void;
  onNavigateUserHome: () => void;
  onNavigateAdmin: () => void;
}

export function Navbar({
  section,
  userMode,
  isExamRunning,
  isAdminAuthenticated,
  siteContent,
  onNavigateCover,
  onNavigateUserHome,
  onNavigateAdmin,
}: NavbarProps) {
  const palette = getAccentPalette(siteContent.accentTheme);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-white/85 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)] backdrop-blur-md">
      <div className={`h-0.5 w-full bg-gradient-to-r ${palette.topStripeGradient}`} />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={
            siteContent.showCoverPage ? onNavigateCover : onNavigateUserHome
          }
          disabled={isExamRunning}
          className="flex items-center gap-3 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-75"
          title={
            isExamRunning
              ? 'Vui lòng hoàn thành hoặc nộp bài thi trước khi rời trang'
              : siteContent.showCoverPage
                ? 'Về trang bìa'
                : 'Về trang chủ'
          }
        >
          {siteContent.brandLogoUrl ? (
            <img
              src={siteContent.brandLogoUrl}
              alt={siteContent.brandName}
              className="h-10 w-10 rounded-xl border border-slate-200 bg-white object-cover shadow-xs"
            />
          ) : (
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${palette.brandIconGradient}`}
            >
              <Zap className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {siteContent.brandName}
              </span>
              {siteContent.brandBadge && (
                <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-block">
                  {siteContent.brandBadge}
                </span>
              )}
            </div>
            {siteContent.brandSubtitle && (
              <p className="text-xs text-slate-500">
                {siteContent.brandSubtitle}
              </p>
            )}
          </div>
        </button>

        <nav className="flex items-center gap-2">
          {siteContent.showCoverPage && (
            <button
              type="button"
              disabled={isExamRunning}
              onClick={onNavigateCover}
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
              title="Về trang bìa chọn Người học / Quản trị"
            >
              <Home className="h-4 w-4" />
              <span>{siteContent.navCoverLabel}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isExamRunning}
            onClick={onNavigateUserHome}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              section === 'user'
                ? `bg-gradient-to-r text-white shadow-sm ${palette.activeNavGradient}`
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>{siteContent.navUserLabel}</span>
            {section === 'user' && userMode !== 'home' && (
              <span className="hidden rounded-md bg-white/20 px-1.5 py-0.5 text-[11px] font-semibold text-white sm:inline">
                {userMode === 'study'
                  ? siteContent.studyTitle
                  : userMode === 'practice'
                    ? siteContent.practiceTitle
                    : siteContent.examTitle}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={isExamRunning}
            onClick={onNavigateAdmin}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              section === 'admin'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{siteContent.navAdminLabel}</span>
            {isAdminAuthenticated && section !== 'admin' && (
              <span className="h-2 w-2 rounded-full bg-emerald-500" title="Đã đăng nhập" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
