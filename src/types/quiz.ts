export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface Question {
  id: string;
  content: string;
  imageUrl?: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation?: string;
  category: string; // Nhóm kiến thức chính (giữ tương thích ngược)
  categories?: string[]; // Danh sách nhiều nhóm kiến thức (nếu chọn nhiều)
  tags: string[];   // Thẻ loại thi / bậc (VD: Giữ bậc, Nâng bậc, Bậc 4->5...)
  sourceFileId?: string;
  sourceFileName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedFileRecord {
  id: string;
  fileName: string;
  fileType: 'xlsx' | 'xls' | 'csv';
  uploadedAt: string;
  updatedAt: string;
  totalRows: number;
  importedCount: number;
}

export type ExamSourceType = 'all' | 'filtered';
export type PassRuleType = 'percent' | 'count';

export interface ExamConfig {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  sourceType: ExamSourceType;
  sourceCategories: string[]; // Nếu rỗng khi filtered thì không lọc theo category
  sourceTags: string[];       // Nếu rỗng khi filtered thì không lọc theo tag
  passRuleType: PassRuleType;
  passValue: number;          // % (0-100) nếu passRuleType === 'percent', hoặc số câu đúng nếu 'count'
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Câu hỏi đã xáo trộn thứ tự đáp án dùng trong 1 lượt thi thử */
export interface ShuffledExamQuestion {
  originalQuestion: Question;
  displayOptions: Array<{
    key: OptionKey;       // Nhãn hiển thị A, B, C, D sau khi trộn
    originalKey: OptionKey;
    text: string;
  }>;
  correctDisplayKey: OptionKey;
}

export interface ExamSessionResult {
  config: ExamConfig;
  questions: ShuffledExamQuestion[];
  answers: Record<string, OptionKey | undefined>; // questionId -> displayKey
  flaggedIds: string[];
  startedAt: number;
  submittedAt: number;
  elapsedSeconds: number;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  requiredCorrectCount: number;
  passed: boolean;
  timedOut: boolean;
}

export type BackgroundMode = 'default' | 'color' | 'image';
export type BackgroundSizeMode = 'cover' | 'contain' | 'repeat';
export type MediaBlockPlacement =
  | 'home_top'
  | 'home_bottom'
  | 'practice_top'
  | 'exam_top';

export interface CustomMediaBlock {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  placement: MediaBlockPlacement;
  isVisible: boolean;
}

export interface SiteContentConfig {
  brandName: string;
  brandBadge: string;
  brandSubtitle: string;
  brandLogoUrl: string;
  navUserLabel: string;
  navAdminLabel: string;
  showCoverPage: boolean;
  coverBadge: string;
  coverTitle: string;
  coverSubtitle: string;
  coverImageUrl: string;
  coverLearnerDescription: string;
  coverAdminDescription: string;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  backgroundImageUrl: string;
  backgroundSize: BackgroundSizeMode;
  backgroundOverlayOpacity: number;
  homeBadge: string;
  homeTitle: string;
  homeDescription: string;
  homeHeroImageUrl: string;
  homeHeroImageHeight: number;
  practiceBadge: string;
  practiceTitle: string;
  practiceDescription: string;
  practiceBullets: string[];
  practiceButtonText: string;
  practiceImageUrl: string;
  practicePageTitle: string;
  practicePageSubtitle: string;
  examBadge: string;
  examTitle: string;
  examDescription: string;
  examBullets: string[];
  examButtonText: string;
  examImageUrl: string;
  examSelectTitle: string;
  examSelectSubtitle: string;
  showHomeStats: boolean;
  customBlocks: CustomMediaBlock[];
  categoryLabel: string;
  categoryDescription: string;
  categoryAllLabel: string;
  tagLabel: string;
  tagDescription: string;
  tagAllLabel: string;
  taxonomySectionTitle: string;
  taxonomySectionDescription: string;
  adminTitle: string;
  adminTabQuestions: string;
  adminTabFiles: string;
  adminTabCategories: string;
  adminTabExams: string;
  adminTabContent: string;
  footerText: string;
}
