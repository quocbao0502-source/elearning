import { BookOpenCheck, Home, ShieldCheck } from 'lucide-react';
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
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={
            siteContent.showCoverPage ? onNavigateCover : onNavigateUserHome
          }
          disabled={isExamRunning}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-75 sm:gap-3"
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
              className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-cover shadow-xs sm:h-10 sm:w-10"
            />
          ) : (
            <img
              src="/icons/app-logo.png"
              alt={siteContent.brandName}
              className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm sm:h-10 sm:w-10"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-lg">
                {siteContent.brandName}
              </span>
              {siteContent.brandBadge && (
                <span className="hidden shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-block">
                  {siteContent.brandBadge}
                </span>
              )}
            </div>
            {siteContent.brandSubtitle && (
              <p className="hidden truncate text-xs text-slate-500 md:block">
                {siteContent.brandSubtitle}
              </p>
            )}
          </div>
        </button>

        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {siteContent.showCoverPage && (
            <button
              type="button"
              disabled={isExamRunning}
              onClick={onNavigateCover}
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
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
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 sm:py-2 sm:text-sm ${
              section === 'user'
                ? `bg-gradient-to-r text-white shadow-sm ${palette.activeNavGradient}`
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="h-4 w-4 shrink-0" />
            <span>{siteContent.navUserLabel}</span>
            {section === 'user' && userMode !== 'home' && (
              <span className="hidden rounded-md bg-white/20 px-1.5 py-0.5 text-[11px] font-semibold text-white md:inline">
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
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 sm:py-2 sm:text-sm ${
              section === 'admin'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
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
