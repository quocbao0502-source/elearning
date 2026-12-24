import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { SiteContentConfig } from '../../types/quiz';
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
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <CustomBlocksRenderer
        blocks={siteContent.customBlocks}
        placement="home_top"
        className="mb-8"
      />

      {/* Minimalist Hero Header */}
      {(siteContent.homeBadge ||
        siteContent.homeTitle ||
        siteContent.homeDescription ||
        siteContent.homeHeroImageUrl) && (
        <div className="mx-auto max-w-2xl text-center">
          {siteContent.homeBadge && (
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/95 px-3.5 py-1 text-xs font-semibold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{siteContent.homeBadge}</span>
            </div>
          )}
          {siteContent.homeTitle && (
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {siteContent.homeTitle}
            </h1>
          )}
          {siteContent.homeDescription && (
            <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
              {siteContent.homeDescription}
            </p>
          )}
          {siteContent.homeHeroImageUrl && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white/90 p-2 shadow-xs">
              <img
                src={siteContent.homeHeroImageUrl}
                alt={siteContent.homeTitle || 'Banner trang chủ'}
                style={{ maxHeight: `${siteContent.homeHeroImageHeight}px` }}
                className="mx-auto w-auto rounded-xl object-contain"
              />
            </div>
          )}
        </div>
      )}

      {/* 2 Prominent Main Cards */}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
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
          className="group relative flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white/95 p-7 shadow-sm backdrop-blur-xs transition-all duration-200 hover:-translate-y-1 hover:border-blue-500 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-100 sm:p-8"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                <BookOpen className="h-7 w-7" />
              </div>
              {siteContent.practiceBadge && (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {siteContent.practiceBadge}
                </span>
              )}
            </div>

            {siteContent.practiceImageUrl && (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                <img
                  src={siteContent.practiceImageUrl}
                  alt={siteContent.practiceTitle}
                  className="max-h-36 w-full object-contain"
                />
              </div>
            )}

            <h2 className="mt-6 text-2xl font-bold text-slate-900">
              {siteContent.practiceTitle}
            </h2>
            {siteContent.practiceDescription && (
              <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                {siteContent.practiceDescription}
              </p>
            )}

            {siteContent.practiceBullets.length > 0 && (
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                {siteContent.practiceBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <span className="text-sm font-medium text-slate-500">
              {totalQuestions} câu hỏi sẵn sàng
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-blue-800">
              {siteContent.practiceButtonText}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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
          className="group relative flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white/95 p-7 shadow-sm backdrop-blur-xs transition-all duration-200 hover:-translate-y-1 hover:border-amber-500 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-amber-100 sm:p-8"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-500 group-hover:text-white">
                <ClipboardCheck className="h-7 w-7" />
              </div>
              {siteContent.examBadge && (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  {siteContent.examBadge}
                </span>
              )}
            </div>

            {siteContent.examImageUrl && (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                <img
                  src={siteContent.examImageUrl}
                  alt={siteContent.examTitle}
                  className="max-h-36 w-full object-contain"
                />
              </div>
            )}

            <h2 className="mt-6 text-2xl font-bold text-slate-900">
              {siteContent.examTitle}
            </h2>
            {siteContent.examDescription && (
              <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                {siteContent.examDescription}
              </p>
            )}

            {siteContent.examBullets.length > 0 && (
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                {siteContent.examBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <span className="text-sm font-medium text-slate-500">
              {activeExamCount} hình thức thi đang mở
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-amber-700">
              {siteContent.examButtonText}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Stats Strip */}
      {siteContent.showHomeStats && (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 rounded-xl border border-slate-200 bg-white/95 px-6 py-4 text-sm text-slate-600 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-600" />
            <span>
              <strong className="font-semibold text-slate-900">
                {categoryCount}
              </strong>{' '}
              {siteContent.categoryLabel.toLowerCase()}
            </span>
          </div>
          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
          <div>
            Ngân hàng câu hỏi hiện có{' '}
            <strong className="font-semibold text-slate-900">
              {totalQuestions}
            </strong>{' '}
            câu trắc nghiệm
          </div>
          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
          <div>
            Dữ liệu được cập nhật trực tiếp từ trang{' '}
            <strong className="font-semibold text-slate-900">
              {siteContent.navAdminLabel}
            </strong>
          </div>
        </div>
      )}

      <CustomBlocksRenderer
        blocks={siteContent.customBlocks}
        placement="home_bottom"
        className="mt-8"
      />
    </div>
  );
}
