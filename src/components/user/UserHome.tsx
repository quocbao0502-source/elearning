import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Info,
  Layers,
  Power,
  RefreshCw,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { SiteContentConfig } from '../../types/quiz';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import { getFrostedCardStyle } from '../../utils/theme';
import { AnimatedEvnEmblem } from '../AnimatedEvnEmblem';
import {
  AdminEditButton,
  AdminSiteContentModal,
  type SiteContentFieldSpec,
} from '../admin/AdminQuickEdit';
import { CustomBlocksRenderer } from './CustomBlocksRenderer';
import {
  PwaInstallGuideModal,
  type BeforeInstallPromptEvent,
} from './PwaInstallGuideModal';

type HomeEditSection =
  | 'hero'
  | 'study'
  | 'practice'
  | 'exam'
  | 'note'
  | 'updateCard'
  | 'pwaCard'
  | null;

export interface UpdateCheckResult {
  status: 'updated' | 'reloading' | 'error';
  message: string;
}

interface UserHomeProps {
  totalQuestions: number;
  activeExamCount: number;
  categoryCount: number;
  siteContent: SiteContentConfig;
  isAdminAuthenticated?: boolean;
  onSaveSiteContent?: (content: SiteContentConfig) => boolean | void;
  onCheckLatestUpdate?: () => Promise<UpdateCheckResult>;
  onStartStudy: () => void;
  onStartPractice: () => void;
  onStartExam: () => void;
}

const JUST_UPDATED_MSG_KEY = 'evn_just_updated_msg_v1';

export function UserHome({
  totalQuestions,
  activeExamCount,
  categoryCount,
  siteContent,
  isAdminAuthenticated = false,
  onSaveSiteContent,
  onCheckLatestUpdate,
  onStartStudy,
  onStartPractice,
  onStartExam,
}: UserHomeProps) {
  const [editingSection, setEditingSection] = useState<HomeEditSection>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateNotice, setUpdateNotice] = useState<UpdateCheckResult | null>(
    () => {
      try {
        const msg = sessionStorage.getItem(JUST_UPDATED_MSG_KEY);
        if (msg) {
          sessionStorage.removeItem(JUST_UPDATED_MSG_KEY);
          return { status: 'updated', message: msg };
        }
      } catch {
        // Ignore storage restrictions
      }
      return null;
    }
  );
  const [showPwaGuide, setShowPwaGuide] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleRunUpdate = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setUpdateNotice(null);
    try {
      if (onCheckLatestUpdate) {
        const res = await onCheckLatestUpdate();
        setUpdateNotice(res);
      } else {
        window.location.reload();
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTriggerNativeInstall = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } finally {
      setDeferredInstallPrompt(null);
    }
  };
  const canEdit = isAdminAuthenticated && Boolean(onSaveSiteContent);
  const showScenicBg = shouldRenderScenicBackground(siteContent);
  const frostedStyle = getFrostedCardStyle(siteContent.cardOpacity);
  const emblemSrc = siteContent.coverImageUrl || '/images/evn-cover-emblem.jpg';
  const isDefaultEmblem = emblemSrc === '/images/evn-cover-emblem.jpg';
  const hasHeroText =
    Boolean(siteContent.homeBadge) ||
    Boolean(siteContent.homeTitle) ||
    Boolean(siteContent.homeDescription) ||
    Boolean(siteContent.homeHeroImageUrl);

  const showStudyCard = canEdit || siteContent.enableStudyMode !== false;
  const showPracticeCard = canEdit || siteContent.enablePracticeMode !== false;
  const showExamCard = canEdit || siteContent.enableExamMode !== false;
  const visibleModeCount =
    Number(showStudyCard) + Number(showPracticeCard) + Number(showExamCard);
  const modeGridClass =
    visibleModeCount === 1
      ? 'grid gap-4 max-w-md'
      : visibleModeCount === 2
        ? 'grid gap-4 md:grid-cols-2'
        : 'grid gap-4 md:grid-cols-3';

  const handleToggleMode = (
    key: 'enableStudyMode' | 'enablePracticeMode' | 'enableExamMode'
  ) => {
    if (!onSaveSiteContent) return;
    const current = siteContent[key] !== false;
    onSaveSiteContent({
      ...siteContent,
      [key]: !current,
    });
  };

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
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-9 xl:col-span-8">
            {/* Compact Scenic EVN Navy Hero Banner */}
            {hasHeroText && (
              <section className="evn-orbit-card evn-orbit-spectrum relative rounded-3xl border bg-gradient-to-br from-[#071836] via-[#0F2C5C] to-[#174082] p-5 text-white shadow-[0_20px_50px_-15px_rgba(15,43,91,0.42)] sm:p-6">
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 85% 25%, rgba(245, 158, 11, 0.22), transparent 45%), radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.18), transparent 45%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
                    backgroundSize:
                      '100% 100%, 100% 100%, 34px 34px, 34px 34px',
                  }}
                />

                <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {siteContent.homeBadge && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-xs font-bold tracking-wide text-amber-200 backdrop-blur-xs">
                          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                          <span>{siteContent.homeBadge}</span>
                        </div>
                      )}
                      {canEdit && (
                        <AdminEditButton
                          label="Sửa Hero"
                          variant="dark"
                          onClick={() => setEditingSection('hero')}
                        />
                      )}
                    </div>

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
                      <AnimatedEvnEmblem
                        src={emblemSrc}
                        alt={siteContent.brandName}
                        isDefaultEmblem={isDefaultEmblem}
                        size="sm"
                      />
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 3 Frosted Mode Cards: Học, Ôn tập, Thi thử */}
            {visibleModeCount === 0 ? (
              <div
                style={frostedStyle}
                className="rounded-3xl border border-slate-200 bg-white/90 p-6 text-center text-sm font-medium text-slate-600 shadow-sm backdrop-blur-md"
              >
                Các chế độ học tập hiện đang tạm ẩn bởi Quản trị viên. Vui lòng quay lại sau.
              </div>
            ) : (
            <div className={modeGridClass}>
              {/* Card 0: Học (Xem đáp án trực tiếp) */}
              {showStudyCard && (
              <div
                onClick={onStartStudy}
                role="button"
                tabIndex={0}
                aria-label={siteContent.studyTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartStudy();
                  }
                }}
                style={frostedStyle}
                className={`evn-orbit-card evn-orbit-emerald group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-5 shadow-[0_14px_36px_-14px_rgba(5,150,105,0.24)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-14px_rgba(16,185,129,0.34)] focus:outline-none focus:ring-4 focus:ring-emerald-100 sm:p-6 ${
                  siteContent.enableStudyMode === false ? 'opacity-65' : ''
                }`}
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-100/70 blur-2xl transition-transform duration-300 group-hover:scale-125" />
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/25 transition-transform duration-200 group-hover:scale-105">
                      <BookOpenCheck className="h-5 w-5" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {siteContent.studyBadge && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                          {siteContent.studyBadge}
                        </span>
                      )}
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMode('enableStudyMode');
                            }}
                            title="Bật hoặc tắt chế độ Học với Người học"
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                              siteContent.enableStudyMode !== false
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                          >
                            <Power className="h-3 w-3" />
                            <span>
                              {siteContent.enableStudyMode !== false ? 'ON' : 'OFF'}
                            </span>
                          </button>
                          <AdminEditButton
                            label="Sửa"
                            onClick={() => setEditingSection('study')}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  {canEdit && siteContent.enableStudyMode === false && (
                    <div className="mt-2 inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                      Đang tắt (ẩn với Người học)
                    </div>
                  )}

                  {siteContent.studyImageUrl && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <img
                        src={siteContent.studyImageUrl}
                        alt={siteContent.studyTitle}
                        className="max-h-28 w-full object-contain"
                      />
                    </div>
                  )}

                  <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
                    {siteContent.studyTitle}
                  </h2>
                  {siteContent.studyDescription && (
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {siteContent.studyDescription}
                    </p>
                  )}

                  {siteContent.studyBullets.length > 0 && (
                    <ul className="mt-4 space-y-2 text-xs text-slate-700">
                      {siteContent.studyBullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-500">
                    {totalQuestions} câu sẵn sàng
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition-all group-hover:shadow-md group-hover:brightness-105">
                    {siteContent.studyButtonText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
              )}

              {/* Card 1: Ôn tập */}
              {showPracticeCard && (
              <div
                onClick={onStartPractice}
                role="button"
                tabIndex={0}
                aria-label={siteContent.practiceTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartPractice();
                  }
                }}
                style={frostedStyle}
                className={`evn-orbit-card evn-orbit-blue group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-5 shadow-[0_14px_36px_-14px_rgba(30,64,175,0.24)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-14px_rgba(37,99,235,0.34)] focus:outline-none focus:ring-4 focus:ring-blue-100 sm:p-6 ${
                  siteContent.enablePracticeMode === false ? 'opacity-65' : ''
                }`}
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-blue-100/70 blur-2xl transition-transform duration-300 group-hover:scale-125" />
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {siteContent.practiceBadge && (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                          {siteContent.practiceBadge}
                        </span>
                      )}
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMode('enablePracticeMode');
                            }}
                            title="Bật hoặc tắt chế độ Ôn tập với Người học"
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                              siteContent.enablePracticeMode !== false
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                          >
                            <Power className="h-3 w-3" />
                            <span>
                              {siteContent.enablePracticeMode !== false ? 'ON' : 'OFF'}
                            </span>
                          </button>
                          <AdminEditButton
                            label="Sửa"
                            onClick={() => setEditingSection('practice')}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  {canEdit && siteContent.enablePracticeMode === false && (
                    <div className="mt-2 inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                      Đang tắt (ẩn với Người học)
                    </div>
                  )}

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

                <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-500">
                    {totalQuestions} câu sẵn sàng
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition-all group-hover:shadow-md group-hover:brightness-105">
                    {siteContent.practiceButtonText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
              )}

              {/* Card 2: Thi thử */}
              {showExamCard && (
              <div
                onClick={onStartExam}
                role="button"
                tabIndex={0}
                aria-label={siteContent.examTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartExam();
                  }
                }}
                style={frostedStyle}
                className={`evn-orbit-card evn-orbit-amber group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-5 shadow-[0_14px_36px_-14px_rgba(217,119,6,0.24)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-14px_rgba(249,115,22,0.34)] focus:outline-none focus:ring-4 focus:ring-amber-100 sm:p-6 ${
                  siteContent.enableExamMode === false ? 'opacity-65' : ''
                }`}
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                >
                  <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-amber-100/75 blur-2xl transition-transform duration-300 group-hover:scale-125" />
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 transition-transform duration-200 group-hover:scale-105">
                      <ClipboardCheck className="h-6 w-6" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {siteContent.examBadge && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                          {siteContent.examBadge}
                        </span>
                      )}
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMode('enableExamMode');
                            }}
                            title="Bật hoặc tắt chế độ Thi thử với Người học"
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                              siteContent.enableExamMode !== false
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                          >
                            <Power className="h-3 w-3" />
                            <span>
                              {siteContent.enableExamMode !== false ? 'ON' : 'OFF'}
                            </span>
                          </button>
                          <AdminEditButton
                            label="Sửa"
                            variant="amber"
                            onClick={() => setEditingSection('exam')}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  {canEdit && siteContent.enableExamMode === false && (
                    <div className="mt-2 inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                      Đang tắt (ẩn với Người học)
                    </div>
                  )}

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

                <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-500">
                    {activeExamCount} hình thức đang mở
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-amber-500/25 transition-all group-hover:shadow-md group-hover:brightness-105">
                    {siteContent.examButtonText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
              )}
            </div>
            )}

            {(siteContent.homeNote || canEdit) && (
              <div
                style={frostedStyle}
                className="evn-orbit-card evn-orbit-blue evn-orbit-sm flex flex-wrap items-start justify-between gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-xs backdrop-blur-md"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div className="whitespace-pre-line">
                    {siteContent.homeNote ||
                      'Chưa có ghi chú Trang chủ (chỉ Quản trị viên nhìn thấy dòng gợi ý này).'}
                  </div>
                </div>
                {canEdit && (
                  <AdminEditButton
                    label={siteContent.homeNote ? 'Sửa ghi chú' : 'Thêm ghi chú'}
                    onClick={() => setEditingSection('note')}
                  />
                )}
              </div>
            )}

            {/* 2 Utility Cards below home notice: 1. Update Latest Version  2. PWA Home Screen Guide */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              {/* 1. Cập nhật phiên bản mới nhất */}
              <div
                style={frostedStyle}
                className="evn-orbit-card evn-orbit-blue evn-orbit-sm relative flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-xs backdrop-blur-md"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <RefreshCw
                        className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {siteContent.updateSectionTitle}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {siteContent.updateSectionDescription}
                      </p>
                    </div>
                  </div>
                  {canEdit && (
                    <AdminEditButton
                      label="Sửa"
                      onClick={() => setEditingSection('updateCard')}
                    />
                  )}
                </div>

                {updateNotice && (
                  <div
                    className={`relative rounded-xl border px-3 py-2 text-xs font-semibold ${
                      updateNotice.status === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {updateNotice.message}
                  </div>
                )}

                <div className="relative flex items-center justify-end">
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => void handleRunUpdate()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {isUpdating
                        ? 'Đang cập nhật...'
                        : siteContent.updateButtonText}
                    </span>
                  </button>
                </div>
              </div>

              {/* 2. Hướng dẫn xuất ra màn hình thiết bị */}
              <div
                style={frostedStyle}
                className="evn-orbit-card evn-orbit-amber evn-orbit-sm relative flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-xs backdrop-blur-md"
              >
                <span aria-hidden="true" className="evn-orbit-ring" />
                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Smartphone className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {siteContent.pwaSectionTitle}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {siteContent.pwaSectionDescription}
                      </p>
                    </div>
                  </div>
                  {canEdit && (
                    <AdminEditButton
                      label="Sửa"
                      variant="amber"
                      onClick={() => setEditingSection('pwaCard')}
                    />
                  )}
                </div>

                <div className="relative flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setShowPwaGuide(true)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105 sm:w-auto"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>{siteContent.pwaButtonText}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column kept clean so the bottom-right "HỌC TẬP - ĐÀO TẠO" illustration stands out clearly */}
          <div className="hidden lg:block lg:col-span-3 xl:col-span-4" />
        </div>

        <CustomBlocksRenderer
          blocks={siteContent.customBlocks}
          placement="home_bottom"
          className="mt-8"
        />
      </div>

      {editingSection && onSaveSiteContent && (() => {
        const map: Record<
          Exclude<HomeEditSection, null>,
          { title: string; fields: SiteContentFieldSpec[] }
        > = {
          hero: {
            title: 'Chỉnh sửa Hero Banner Trang chủ',
            fields: [
              { key: 'homeBadge', label: 'Nhãn trên tiêu đề', type: 'text' },
              { key: 'homeTitle', label: 'Tiêu đề chính Trang chủ', type: 'text' },
              { key: 'homeDescription', label: 'Mô tả ngắn', type: 'textarea', rows: 3 },
              { key: 'homeHeroImageUrl', label: 'Link ảnh riêng thay thế biểu trưng (tùy chọn)', type: 'text' },
              { key: 'homeHeroImageHeight', label: 'Chiều cao ảnh tối đa (px)', type: 'number', min: 80, max: 360 },
              { key: 'homeNote', label: 'Ghi chú Trang chủ (tùy chọn)', type: 'textarea', rows: 2 },
            ],
          },
          study: {
            title: 'Chỉnh sửa Thẻ chế độ Học',
            fields: [
              { key: 'enableStudyMode', label: 'Hiển thị chế độ Học cho Người học (ON / OFF)', type: 'checkbox' },
              { key: 'studyBadge', label: 'Nhãn thẻ', type: 'text' },
              { key: 'studyTitle', label: 'Tiêu đề thẻ', type: 'text' },
              { key: 'studyDescription', label: 'Mô tả thẻ', type: 'textarea', rows: 2 },
              { key: 'studyBullets', label: 'Danh sách gạch đầu dòng (mỗi dòng 1 ý)', type: 'lines', rows: 4 },
              { key: 'studyButtonText', label: 'Chữ trên nút', type: 'text' },
              { key: 'studyImageUrl', label: 'Link ảnh minh họa (tùy chọn)', type: 'text' },
            ],
          },
          practice: {
            title: 'Chỉnh sửa Thẻ chế độ Ôn tập',
            fields: [
              { key: 'enablePracticeMode', label: 'Hiển thị chế độ Ôn tập cho Người học (ON / OFF)', type: 'checkbox' },
              { key: 'practiceBadge', label: 'Nhãn thẻ', type: 'text' },
              { key: 'practiceTitle', label: 'Tiêu đề thẻ', type: 'text' },
              { key: 'practiceDescription', label: 'Mô tả thẻ', type: 'textarea', rows: 2 },
              { key: 'practiceBullets', label: 'Danh sách gạch đầu dòng (mỗi dòng 1 ý)', type: 'lines', rows: 4 },
              { key: 'practiceButtonText', label: 'Chữ trên nút', type: 'text' },
              { key: 'practiceImageUrl', label: 'Link ảnh minh họa (tùy chọn)', type: 'text' },
            ],
          },
          exam: {
            title: 'Chỉnh sửa Thẻ chế độ Thi thử',
            fields: [
              { key: 'enableExamMode', label: 'Hiển thị chế độ Thi thử cho Người học (ON / OFF)', type: 'checkbox' },
              { key: 'examBadge', label: 'Nhãn thẻ', type: 'text' },
              { key: 'examTitle', label: 'Tiêu đề thẻ', type: 'text' },
              { key: 'examDescription', label: 'Mô tả thẻ', type: 'textarea', rows: 2 },
              { key: 'examBullets', label: 'Danh sách gạch đầu dòng (mỗi dòng 1 ý)', type: 'lines', rows: 4 },
              { key: 'examButtonText', label: 'Chữ trên nút', type: 'text' },
              { key: 'examImageUrl', label: 'Link ảnh minh họa (tùy chọn)', type: 'text' },
            ],
          },
          note: {
            title: 'Chỉnh sửa Ghi chú Trang chủ',
            fields: [
              { key: 'homeNote', label: 'Nội dung ghi chú (để trống để ẩn)', type: 'textarea', rows: 3 },
            ],
          },
          updateCard: {
            title: 'Chỉnh sửa mục Cập nhật phiên bản mới nhất',
            fields: [
              { key: 'updateSectionTitle', label: 'Tiêu đề mục', type: 'text' },
              { key: 'updateSectionDescription', label: 'Mô tả ngắn', type: 'textarea', rows: 2 },
              { key: 'updateButtonText', label: 'Chữ trên nút', type: 'text' },
            ],
          },
          pwaCard: {
            title: 'Chỉnh sửa mục Hướng dẫn xuất ra màn hình',
            fields: [
              { key: 'pwaSectionTitle', label: 'Tiêu đề mục', type: 'text' },
              { key: 'pwaSectionDescription', label: 'Mô tả ngắn', type: 'textarea', rows: 2 },
              { key: 'pwaButtonText', label: 'Chữ trên nút', type: 'text' },
            ],
          },
        };
        const cfg = map[editingSection];
        return (
          <AdminSiteContentModal
            title={cfg.title}
            siteContent={siteContent}
            fields={cfg.fields}
            onSave={onSaveSiteContent}
            onClose={() => setEditingSection(null)}
          />
        );
      })()}

      {showPwaGuide && (
        <PwaInstallGuideModal
          siteContent={siteContent}
          isAdminAuthenticated={isAdminAuthenticated}
          deferredInstallPrompt={deferredInstallPrompt}
          onTriggerNativeInstall={handleTriggerNativeInstall}
          onSaveSiteContent={onSaveSiteContent}
          onClose={() => setShowPwaGuide(false)}
        />
      )}
    </div>
  );
}
