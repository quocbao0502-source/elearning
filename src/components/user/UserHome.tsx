import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SiteContentConfig } from '../../types/quiz';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';

interface UserHomeProps {
  totalQuestions: number;
  activeExamCount: number;
  categoryCount: number;
  siteContent: SiteContentConfig;
  onStartPractice: () => void;
  onStartExam: () => void;
}

export function UserHome({
  totalQuestions,
  activeExamCount,
  categoryCount,
  siteContent,
  onStartPractice,
  onStartExam,
}: UserHomeProps) {
  const showScenicBg = shouldRenderScenicBackground(siteContent);
  const emblemSrc = siteContent.coverImageUrl || '/images/evn-cover-emblem.jpg';
  const isDefaultEmblem = emblemSrc === '/images/evn-cover-emblem.jpg';
  const hasHeroText =
    Boolean(siteContent.homeBadge) ||
    Boolean(siteContent.homeTitle) ||
    Boolean(siteContent.homeDescription) ||
    Boolean(siteContent.homeHeroImageUrl);

  return (
    <div className="relative flex-1 overflow-x-clip">
      {showScenicBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
          style={{ backgroundImage: 'url("/images/bg-home.jpg")' }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-5 pb-20 sm:px-6 lg:pt-6 lg:pb-24">
        <CustomBlocksRenderer
          blocks={siteContent.customBlocks}
          placement="home_top"
          className="mb-5"
        />

        {/* Balanced left-anchored layout so bottom-right "HỌC TẬP - ĐÀO TẠO" illustration stays unobstructed */}
        <div className="grid items-start gap-6 md:grid-cols-12">
          <div className="space-y-5 md:col-span-8 lg:col-span-8 xl:col-span-7">
            {/* Compact Scenic EVN Navy Hero Banner */}
            {hasHeroText && (
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071836] via-[#0F2C5C] to-[#174082] p-5 text-white shadow-[0_20px_50px_-15px_rgba(15,43,91,0.42)] sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 85% 25%, rgba(245, 158, 11, 0.22), transparent 45%), radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.18), transparent 45%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
                    backgroundSize:
                      '100% 100%, 100% 100%, 34px 34px, 34px 34px',
                  }}
                />

                <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    {siteContent.homeBadge && (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-xs font-bold tracking-wide text-amber-200 backdrop-blur-xs">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        <span>{siteContent.homeBadge}</span>
                      </div>
                    )}

                    {siteContent.homeTitle && (
                      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        {siteContent.homeTitle}
                      </h1>
                    )}

                    {siteContent.homeDescription && (
                      <p className="mt-2 text-sm leading-relaxed text-blue-100/90">
                        {siteContent.homeDescription}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                        <Database className="h-3.5 w-3.5 text-amber-300" />
                        {totalQuestions} câu hỏi
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                        <ClipboardCheck className="h-3.5 w-3.5 text-sky-300" />
                        {activeExamCount} bộ đề mở
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-white">
                        <Layers className="h-3.5 w-3.5 text-emerald-300" />
                        {categoryCount} {siteContent.categoryLabel.toLowerCase()}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 justify-center sm:justify-end">
                    {siteContent.homeHeroImageUrl ? (
                      <div className="overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-1.5 shadow-lg backdrop-blur-xs">
                        <img
                          src={siteContent.homeHeroImageUrl}
                          alt={siteContent.homeTitle || 'Banner trang chủ'}
                          style={{
                            maxHeight: `${Math.min(siteContent.homeHeroImageHeight, 160)}px`,
                          }}
                          className="mx-auto w-auto rounded-xl object-contain"
                        />
                      </div>
                    ) : (
                      <div className="relative flex items-center justify-center animate-evn-float">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-2.5 rounded-full border border-dashed border-amber-300/35 animate-evn-spin-slow"
                        />
                        {isDefaultEmblem ? (
                          <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-amber-400/80 bg-[#081936] shadow-[0_12px_32px_-6px_rgba(245,158,11,0.45)] sm:h-32 sm:w-32">
                            <img
                              src={emblemSrc}
                              alt={siteContent.brandName}
                              className="h-full w-full scale-[1.075] object-cover object-center select-none"
                            />
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-2xl border border-amber-300/40 bg-white/10 p-1.5 shadow-lg">
                            <img
                              src={emblemSrc}
                              alt={siteContent.brandName}
                              className="max-h-32 w-auto rounded-xl object-contain"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 2 Frosted Mode Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Card 1: Ôn tập */}
              <div
                onClick={onStartPractice}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartPractice();
                  }
                }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/90 bg-white/92 p-5 shadow-[0_14px_36px_-14px_rgba(30,64,175,0.18)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:border-blue-400 hover:bg-white/97 hover:shadow-[0_22px_44px_-14px_rgba(37,99,235,0.25)] focus:outline-none focus:ring-4 focus:ring-blue-100 sm:p-6"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-blue-100/70 blur-2xl transition-transform duration-300 group-hover:scale-125"
                />

                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    {siteContent.practiceBadge && (
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                        {siteContent.practiceBadge}
                      </span>
                    )}
                  </div>

                  {siteContent.practiceImageUrl && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <img
                        src={siteContent.practiceImageUrl}
                        alt={siteContent.practiceTitle}
                        className="max-h-32 w-full object-contain"
                      />
                    </div>
                  )}

                  <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
                    {siteContent.practiceTitle}
                  </h2>
                  {siteContent.practiceDescription && (
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {siteContent.practiceDescription}
                    </p>
                  )}

                  {siteContent.practiceBullets.length > 0 && (
                    <ul className="mt-4 space-y-2 text-xs text-slate-700 sm:text-sm">
                      {siteContent.practiceBullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-500 sm:text-sm">
                    {totalQuestions} câu sẵn sàng
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition-all group-hover:shadow-md group-hover:brightness-105 sm:text-sm">
                    {siteContent.practiceButtonText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>

              {/* Card 2: Thi thử */}
              <div
                onClick={onStartExam}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartExam();
                  }
                }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/90 bg-white/92 p-5 shadow-[0_14px_36px_-14px_rgba(217,119,6,0.18)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:border-amber-400 hover:bg-white/97 hover:shadow-[0_22px_44px_-14px_rgba(217,119,6,0.25)] focus:outline-none focus:ring-4 focus:ring-amber-100 sm:p-6"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-amber-100/75 blur-2xl transition-transform duration-300 group-hover:scale-125"
                />

                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 transition-transform duration-200 group-hover:scale-105">
                      <ClipboardCheck className="h-6 w-6" />
                    </div>
                    {siteContent.examBadge && (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                        {siteContent.examBadge}
                      </span>
                    )}
                  </div>

                  {siteContent.examImageUrl && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <img
                        src={siteContent.examImageUrl}
                        alt={siteContent.examTitle}
                        className="max-h-32 w-full object-contain"
                      />
                    </div>
                  )}

                  <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
                    {siteContent.examTitle}
                  </h2>
                  {siteContent.examDescription && (
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {siteContent.examDescription}
                    </p>
                  )}

                  {siteContent.examBullets.length > 0 && (
                    <ul className="mt-4 space-y-2 text-xs text-slate-700 sm:text-sm">
                      {siteContent.examBullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-500 sm:text-sm">
                    {activeExamCount} hình thức đang mở
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-amber-500/25 transition-all group-hover:shadow-md group-hover:brightness-105 sm:text-sm">
                    {siteContent.examButtonText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </div>

            {/* Compact 3-Pillar Frosted Stats Strip */}
            {siteContent.showHomeStats && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/85 bg-white/88 px-3.5 py-3 shadow-2xs backdrop-blur-md">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-extrabold text-slate-900">
                      {categoryCount} {siteContent.categoryLabel.toLowerCase()}
                    </div>
                    <div className="truncate text-slate-500">
                      Phân bậc nghề rõ ràng
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/85 bg-white/88 px-3.5 py-3 shadow-2xs backdrop-blur-md">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Database className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-extrabold text-slate-900">
                      {totalQuestions} câu trắc nghiệm
                    </div>
                    <div className="truncate text-slate-500">
                      Đã tự động lọc trùng
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/85 bg-white/88 px-3.5 py-3 shadow-2xs backdrop-blur-md">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-extrabold text-slate-900">
                      Đồng bộ {siteContent.navAdminLabel}
                    </div>
                    <div className="truncate text-slate-500">
                      Cập nhật theo thời gian thực
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column kept clean so the bottom-right "HỌC TẬP - ĐÀO TẠO" illustration stands out clearly */}
          <div className="hidden md:block md:col-span-4 lg:col-span-4 xl:col-span-5" />
        </div>

        <CustomBlocksRenderer
          blocks={siteContent.customBlocks}
          placement="home_bottom"
          className="mt-8"
        />
      </div>
    </div>
  );
}
