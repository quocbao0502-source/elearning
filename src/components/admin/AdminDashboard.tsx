import { useState, type FormEvent } from 'react';
import {
  Check,
  Database,
  Edit3,
  FileSpreadsheet,
  FolderKanban,
  LayoutTemplate,
  LogOut,
  RotateCcw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ExamBlueprintManager } from './ExamBlueprintManager';
import type {
  ExamConfig,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from '../../types/quiz';
import { shouldRenderScenicBackground } from '../../utils/backgroundScene';
import {
  CategoryTagManager,
  type CategoryDeleteMode,
} from './CategoryTagManager';
import { ExamConfigManager } from './ExamConfigManager';
import { QuestionManager } from './QuestionManager';
import { SiteContentManager } from './SiteContentManager';
import {
  UploadedFilesManager,
  type FileDeleteMode,
} from './UploadedFilesManager';

interface AdminDashboardProps {
  questions: Question[];
  examConfigs: ExamConfig[];
  categories: string[];
  tags: string[];
  uploadedFiles: UploadedFileRecord[];
  siteContent: SiteContentConfig;
  onSaveQuestion: (question: Question) => void;
  onImportFile: (
    fileRecord: UploadedFileRecord,
    questionsToAdd: Question[]
  ) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onSaveFileQuestions: (
    fileId: string,
    updatedFileQuestions: Question[],
    deletedQuestionIds: string[]
  ) => void;
  onDeleteFile: (fileId: string, mode: FileDeleteMode) => void;
  onDeleteQuestion: (id: string) => void;
  onBulkDeleteQuestions: (ids: string[]) => void;
  onBulkChangeCategories: (
    ids: string[],
    targetCategories: string[],
    mode: 'replace' | 'append'
  ) => void;
  onBulkChangeTags: (
    ids: string[],
    targetTags: string[],
    mode: 'replace' | 'append'
  ) => void;
  onDeleteAllQuestions: () => void;
  onDeduplicateQuestions: () => void;
  onNormalizeAllLevels: () => void;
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
  onSaveConfig: (config: ExamConfig) => void;
  onDeleteConfig: (id: string) => void;
  onDeleteAllConfigs: () => void;
  onSaveSiteContent: (content: SiteContentConfig) => boolean;
  onResetToSeed: () => void;
  onLogout: () => void;
}

type AdminTab =
  | 'questions'
  | 'files'
  | 'categories'
  | 'exams'
  | 'blueprint'
  | 'content';

export function AdminDashboard({
  questions,
  examConfigs,
  categories,
  tags,
  uploadedFiles,
  siteContent,
  onSaveQuestion,
  onImportFile,
  onRenameFile,
  onSaveFileQuestions,
  onDeleteFile,
  onDeleteQuestion,
  onBulkDeleteQuestions,
  onBulkChangeCategories,
  onBulkChangeTags,
  onDeleteAllQuestions,
  onDeduplicateQuestions,
  onNormalizeAllLevels,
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
  onSaveConfig,
  onDeleteConfig,
  onDeleteAllConfigs,
  onSaveSiteContent,
  onResetToSeed,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('questions');
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [tabDrafts, setTabDrafts] = useState({
    questions: '',
    files: '',
    categories: '',
    exams: '',
    blueprint: '',
    content: '',
  });
  const showScenicBg = shouldRenderScenicBackground(siteContent);

  const openBannerEditor = () => {
    setTitleDraft(siteContent.adminTitle);
    setTabDrafts({
      questions: siteContent.adminTabQuestions,
      files: siteContent.adminTabFiles,
      categories: siteContent.adminTabCategories,
      exams: siteContent.adminTabExams,
      blueprint: siteContent.adminTabBlueprint,
      content: siteContent.adminTabContent,
    });
    setIsEditingBanner(true);
  };

  const handleSaveBanner = (e: FormEvent) => {
    e.preventDefault();
    onSaveSiteContent({
      ...siteContent,
      adminTitle: titleDraft.trim() || siteContent.adminTitle,
      adminTabQuestions:
        tabDrafts.questions.trim() || siteContent.adminTabQuestions,
      adminTabFiles: tabDrafts.files.trim() || siteContent.adminTabFiles,
      adminTabCategories:
        tabDrafts.categories.trim() || siteContent.adminTabCategories,
      adminTabExams: tabDrafts.exams.trim() || siteContent.adminTabExams,
      adminTabBlueprint:
        tabDrafts.blueprint.trim() || siteContent.adminTabBlueprint,
      adminTabContent: tabDrafts.content.trim() || siteContent.adminTabContent,
    });
    setIsEditingBanner(false);
  };

  return (
    <div className="relative flex-1 overflow-x-clip">
      {showScenicBg && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
            style={{ backgroundImage: 'url("/images/bg-exam-classroom.jpg")' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-white/45 backdrop-blur-[1px]"
          />
        </>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-20 sm:px-6 sm:pt-8 sm:pb-24">
        {/* Admin Header Banner */}
        <div className="evn-orbit-card evn-orbit-spectrum relative flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-gradient-to-r from-slate-900 via-[#0F254A] to-slate-900 px-4 py-4 text-white shadow-lg sm:px-6 sm:py-5">
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-amber-300 ring-1 ring-white/15">
              <ShieldCheck className="h-6 w-6" />
            </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold sm:text-2xl">
                {siteContent.adminTitle}
              </h1>
              <button
                type="button"
                onClick={openBannerEditor}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-semibold text-blue-100 hover:bg-white/20"
                title="Sửa tiêu đề và tên các tab Quản trị"
              >
                <Edit3 className="h-3 w-3" />
                <span>Sửa tiêu đề / tab</span>
              </button>
            </div>
            <p className="text-xs text-slate-300 sm:text-sm">
              {questions.length} câu hỏi &bull; {uploadedFiles.length} file tải
              lên &bull; {categories.length}{' '}
              {siteContent.categoryLabel.toLowerCase()} &bull;{' '}
              {examConfigs.filter((c) => c.isActive).length}/
              {examConfigs.length} hình thức thi đang mở
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Khôi phục lại toàn bộ câu hỏi mẫu, đề mục mặc định, cấu hình thi và nội dung trang chủ ban đầu? Dữ liệu thay đổi hiện tại sẽ bị ghi đè.'
                )
              ) {
                onResetToSeed();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Khôi phục dữ liệu mẫu</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

        {isEditingBanner && (
          <form
            onSubmit={handleSaveBanner}
            className="evn-orbit-card evn-orbit-blue evn-orbit-sm mt-4 rounded-2xl border bg-white/95 p-4 shadow-sm backdrop-blur-md space-y-3"
          >
            <span aria-hidden="true" className="evn-orbit-ring" />
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                Chỉnh sửa trực tiếp tiêu đề &amp; tên các tab Quản trị
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingBanner(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Tiêu đề trang Quản trị
              </label>
              <input
                type="text"
                required
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 1
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.questions}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, questions: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 2
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.files}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, files: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 3
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.categories}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, categories: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 4
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.exams}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, exams: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 5
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.blueprint}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, blueprint: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tab 6
                </label>
                <input
                  type="text"
                  required
                  value={tabDrafts.content}
                  onChange={(e) =>
                    setTabDrafts((s) => ({ ...s, content: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingBanner(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Check className="h-3.5 w-3.5" />
                Lưu
              </button>
            </div>
          </form>
        )}

        {/* Tabs */}
        <div className="evn-orbit-card evn-orbit-blue evn-orbit-sm mt-5 flex gap-1 overflow-x-auto rounded-2xl border bg-white/88 px-2 pt-1.5 shadow-xs backdrop-blur-md sm:flex-wrap sm:px-3">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'questions'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="h-4 w-4 shrink-0" />
          <span>{siteContent.adminTabQuestions}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('files')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'files'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span>
            {siteContent.adminTabFiles} ({uploadedFiles.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'categories'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FolderKanban className="h-4 w-4 shrink-0" />
          <span>
            {siteContent.adminTabCategories} ({categories.length}/{tags.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exams')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'exams'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings2 className="h-4 w-4 shrink-0" />
          <span>{siteContent.adminTabExams}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('blueprint')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'blueprint'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span>{siteContent.adminTabBlueprint}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-3 sm:text-sm ${
            activeTab === 'content'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutTemplate className="h-4 w-4" />
          <span>{siteContent.adminTabContent}</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'questions' ? (
          <QuestionManager
            questions={questions}
            categories={categories}
            tags={tags}
            siteContent={siteContent}
            onSaveSiteContent={onSaveSiteContent}
            onSaveQuestion={onSaveQuestion}
            onImportFile={onImportFile}
            onDeleteQuestion={onDeleteQuestion}
            onBulkDeleteQuestions={onBulkDeleteQuestions}
            onBulkChangeCategories={onBulkChangeCategories}
            onBulkChangeTags={onBulkChangeTags}
            onDeleteAllQuestions={onDeleteAllQuestions}
            onDeduplicateQuestions={onDeduplicateQuestions}
            onNormalizeAllLevels={onNormalizeAllLevels}
          />
        ) : activeTab === 'files' ? (
          <UploadedFilesManager
            uploadedFiles={uploadedFiles}
            questions={questions}
            categories={categories}
            tags={tags}
            siteContent={siteContent}
            onSaveSiteContent={onSaveSiteContent}
            onImportFile={onImportFile}
            onRenameFile={onRenameFile}
            onSaveFileQuestions={onSaveFileQuestions}
            onDeleteFile={onDeleteFile}
          />
        ) : activeTab === 'categories' ? (
          <CategoryTagManager
            categories={categories}
            tags={tags}
            questions={questions}
            examConfigs={examConfigs}
            siteContent={siteContent}
            onSaveSiteContent={onSaveSiteContent}
            onAddCategory={onAddCategory}
            onRenameCategory={onRenameCategory}
            onMoveCategory={onMoveCategory}
            onDeleteCategory={onDeleteCategory}
            onDeleteAllCategories={onDeleteAllCategories}
            onAddTag={onAddTag}
            onRenameTag={onRenameTag}
            onMoveTag={onMoveTag}
            onDeleteTag={onDeleteTag}
            onDeleteAllTags={onDeleteAllTags}
          />
        ) : activeTab === 'exams' ? (
          <ExamConfigManager
            configs={examConfigs}
            questions={questions}
            categories={categories}
            tags={tags}
            siteContent={siteContent}
            onSaveSiteContent={onSaveSiteContent}
            onSaveConfig={onSaveConfig}
            onDeleteConfig={onDeleteConfig}
            onDeleteAllConfigs={onDeleteAllConfigs}
          />
        ) : activeTab === 'blueprint' ? (
          <ExamBlueprintManager
            configs={examConfigs}
            questions={questions}
            categories={categories}
            tags={tags}
            siteContent={siteContent}
            onSaveConfig={onSaveConfig}
          />
        ) : (
          <SiteContentManager
            key={JSON.stringify(siteContent)}
            siteContent={siteContent}
            onSaveSiteContent={onSaveSiteContent}
          />
        )}
      </div>
      </div>
    </div>
  );
}
