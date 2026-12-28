import {
  ArrowRight,
  BookOpenCheck,
  ClipboardCheck,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { SiteContentConfig } from '../types/quiz';

interface CoverPortalProps {
  totalQuestions: number;
  activeExamCount: number;
  categoryCount: number;
  isAdminAuthenticated: boolean;
  siteContent: SiteContentConfig;
  onEnterLearner: () => void;
  onEnterAdmin: () => void;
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
  totalQuestions,
  activeExamCount,
  categoryCount,
  isAdminAuthenticated,
  siteContent,
  onEnterLearner,
  onEnterAdmin,
}: CoverPortalProps) {
  const coverImage =
    siteContent.coverImageUrl || '/images/evn-cover-emblem.jpg';
  const isDefaultEmblem = coverImage === '/images/evn-cover-emblem.jpg';

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#061226] text-white selection:bg-amber-400 selection:text-slate-950">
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {siteContent.brandLogoUrl ? (
              <img
                src={siteContent.brandLogoUrl}
                alt={siteContent.brandName}
                className="h-10 w-10 rounded-xl border border-amber-300/40 bg-white object-cover shadow-md"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/20">
                <Zap className="h-5 w-5 fill-slate-950" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {siteContent.brandName}
                </span>
                {siteContent.brandBadge && (
                  <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-200">
                    {siteContent.brandBadge}
                  </span>
                )}
              </div>
              {siteContent.brandSubtitle && (
                <p className="text-xs text-slate-300/90">
                  {siteContent.brandSubtitle}
                </p>
              )}
            </div>
          </div>

          {siteContent.showHomeStats && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-semibold text-slate-100">
                <Database className="h-3.5 w-3.5 text-amber-300" />
                {totalQuestions} câu hỏi
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-semibold text-slate-100">
                <ClipboardCheck className="h-3.5 w-3.5 text-sky-300" />
                {activeExamCount} đề thi
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-semibold text-slate-100 sm:inline-flex">
                <Layers className="h-3.5 w-3.5 text-emerald-300" />
                {categoryCount} nhóm kiến thức
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Main Cover Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Crisp EVN Emblem Showcase */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="relative flex items-center justify-center animate-evn-float">
              {/* Ambient electric aura behind the emblem */}
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-full bg-gradient-to-tr from-amber-500/25 via-blue-500/20 to-amber-300/25 blur-2xl"
              />
              {/* Precision dashed outer ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full border border-dashed border-amber-300/35 animate-evn-spin-slow"
              />

              {isDefaultEmblem ? (
                <div className="relative h-72 w-72 overflow-hidden rounded-full border-[3px] border-amber-400/80 bg-[#081936] shadow-[0_24px_65px_-10px_rgba(245,158,11,0.35)] ring-4 ring-white/10 sm:h-88 sm:w-88 lg:h-[23rem] lg:w-[23rem]">
                  <img
                    src={coverImage}
                    alt={siteContent.coverTitle || siteContent.brandName}
                    className="h-full w-full scale-[1.075] object-cover object-center select-none"
                  />
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-3xl border border-amber-300/40 bg-white/8 p-3 shadow-2xl backdrop-blur-xs">
                  <img
                    src={coverImage}
                    alt={siteContent.coverTitle || siteContent.brandName}
                    className="max-h-80 w-auto rounded-2xl object-contain sm:max-h-96"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Headline & Role Selection */}
          <div className="lg:col-span-7">
            {siteContent.coverBadge && (
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/12 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>{siteContent.coverBadge}</span>
              </div>
            )}

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight leading-[1.15] sm:text-5xl">
              {renderSplitCoverTitle(
                siteContent.coverTitle || siteContent.brandName
              )}
            </h1>

            {siteContent.coverSubtitle && (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {siteContent.coverSubtitle}
              </p>
            )}

            {/* Role Choice Prompt Label */}
            <div className="mt-8 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300/90">
              <span className="h-px w-6 bg-amber-400/60" />
              <span>Chọn vai trò truy cập hệ thống</span>
            </div>

            {/* Dual Role Selection Cards */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {/* Option 1: Người học */}
              <button
                type="button"
                onClick={onEnterLearner}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-blue-400/50 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-left shadow-xl shadow-blue-950/50 transition-all duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-2xl hover:shadow-blue-900/60 focus:outline-none focus:ring-4 focus:ring-blue-400/40"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl transition-transform duration-300 group-hover:scale-125"
                />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-amber-300 ring-1 ring-white/25 backdrop-blur-xs transition-colors group-hover:bg-amber-400 group-hover:text-slate-950">
                      <BookOpenCheck className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-100">
                      Ôn tập &amp; Thi thử
                    </span>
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
              </button>

              {/* Option 2: Quản trị */}
              <button
                type="button"
                onClick={onEnterAdmin}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0B1E3D]/90 p-6 text-left shadow-xl shadow-black/35 backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-amber-300 hover:bg-[#0F274E] hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-400/30"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/10 blur-xl transition-transform duration-300 group-hover:scale-125"
                />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300 transition-colors group-hover:bg-amber-400 group-hover:text-slate-950">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    {isAdminAuthenticated ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Đã đăng nhập
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-300">
                        Hệ thống &amp; Dữ liệu
                      </span>
                    )}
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
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Caption */}
      {siteContent.footerText && (
        <footer className="relative z-10 border-t border-white/10 bg-[#050E1E]/60 py-3.5 text-center text-xs text-slate-400 backdrop-blur-xs">
          {siteContent.footerText}
        </footer>
      )}
    </div>
  );
}
