import { useState } from 'react';
import {
  Database,
  FileSpreadsheet,
  FolderKanban,
  LayoutTemplate,
  LogOut,
  RotateCcw,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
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

type AdminTab = 'questions' | 'files' | 'categories' | 'exams' | 'content';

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
  const showScenicBg = shouldRenderScenicBackground(siteContent);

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
        <div className="relative overflow-hidden flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-700/60 bg-gradient-to-r from-slate-900 via-[#0F254A] to-slate-900 px-6 py-5 text-white shadow-lg">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-amber-300 ring-1 ring-white/15">
              <ShieldCheck className="h-6 w-6" />
            </div>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              {siteContent.adminTitle}
            </h1>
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

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap gap-1 rounded-2xl border border-white/85 bg-white/88 px-3 pt-1.5 shadow-xs backdrop-blur-md">
        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${
            activeTab === 'questions'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="h-4 w-4" />
          <span>{siteContent.adminTabQuestions}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('files')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${
            activeTab === 'files'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>
            {siteContent.adminTabFiles} ({uploadedFiles.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${
            activeTab === 'categories'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          <span>
            {siteContent.adminTabCategories} ({categories.length}/{tags.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exams')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${
            activeTab === 'exams'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings2 className="h-4 w-4" />
          <span>{siteContent.adminTabExams}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${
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
            onSaveConfig={onSaveConfig}
            onDeleteConfig={onDeleteConfig}
            onDeleteAllConfigs={onDeleteAllConfigs}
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
