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
export type TaxonomyMatchMode = 'any' | 'all';

export interface ExamCategoryQuota {
  category: string;
  count: number;
}

export interface ExamSectionConfig {
  id: string;
  title: string;
  description?: string;
  /** Undefined = inherit parent/track questionCount (adjusted by Admin as before) */
  questionCount?: number;
  sourceType: ExamSourceType;
  sourceCategories: string[];
  categoryMatchMode?: TaxonomyMatchMode;
  sourceTags: string[];
  tagMatchMode?: TaxonomyMatchMode;
  excludeCategories?: string[];
  categoryQuotas?: ExamCategoryQuota[];
}

export interface ExamTrackOption {
  id: string;
  name: string;
  description?: string;
  sourceType: ExamSourceType;
  sourceCategories: string[];
  categoryMatchMode?: TaxonomyMatchMode;
  sourceTags: string[];
  tagMatchMode?: TaxonomyMatchMode;
  excludeCategories?: string[];
  categoryQuotas?: ExamCategoryQuota[];
  sections?: ExamSectionConfig[];
  questionCount?: number;
  durationMinutes?: number;
  passValue?: number;
}

export interface ExamConfig {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  sourceType: ExamSourceType;
  sourceCategories: string[]; // Nếu rỗng khi filtered thì không lọc theo category
  categoryMatchMode?: TaxonomyMatchMode;
  sourceTags: string[];       // Nếu rỗng khi filtered thì không lọc theo tag
  tagMatchMode?: TaxonomyMatchMode;
  excludeCategories?: string[];
  categoryQuotas?: ExamCategoryQuota[]; // Phân bổ số lượng câu hỏi theo từng nhóm kiến thức đã gắn
  sections?: ExamSectionConfig[]; // Cấu hình nhiều phần thi cố định thứ tự (VD: Phần 1 Hotline + Phần 2 Lý thuyết & Bài tập)
  tracks?: ExamTrackOption[]; // Tùy chọn đội thi con bên trong kỳ thi (VD: Điện nóng / Xây lắp-QLVH)
  passRuleType: PassRuleType;
  passValue: number;          // % (0-100) nếu passRuleType === 'percent', hoặc số câu đúng nếu 'count'
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Câu hỏi dùng trong 1 lượt thi thử (giữ nguyên thứ tự đáp án A/B/C/D) */
export interface ShuffledExamQuestion {
  originalQuestion: Question;
  displayOptions: Array<{
    key: OptionKey;       // Nhãn hiển thị A, B, C, D giữ nguyên thứ tự gốc
    originalKey: OptionKey;
    text: string;
  }>;
  correctDisplayKey: OptionKey;
  sectionId?: string;
  sectionTitle?: string;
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
export type AccentTheme = 'blue' | 'indigo' | 'emerald' | 'amber' | 'slate';
export type QuestionFontScale = 'normal' | 'large' | 'xlarge';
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

export interface PwaPlatformGuide {
  heading: string;
  badge: string;
  intro: string;
  step1: string;
  step2: string;
  step3: string;
  tip: string;
}

export interface SiteContentConfig {
  brandName: string;
  brandBadge: string;
  brandSubtitle: string;
  brandLogoUrl: string;
  navCoverLabel: string;
  navUserLabel: string;
  navAdminLabel: string;
  accentTheme: AccentTheme;
  questionFontScale: QuestionFontScale;
  cardOpacity: number;
  showCoverPage: boolean;
  coverHeaderCredit: string;
  coverBadge: string;
  coverTitle: string;
  coverSubtitle: string;
  coverImageUrl: string;
  coverPromptText: string;
  coverLearnerBadge: string;
  coverLearnerDescription: string;
  coverAdminBadge: string;
  coverAdminDescription: string;
  coverNote: string;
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
  homeNote: string;
  enableStudyMode: boolean;
  studyBadge: string;
  studyTitle: string;
  studyDescription: string;
  studyBullets: string[];
  studyButtonText: string;
  studyImageUrl: string;
  studyPageTitle: string;
  studyPageSubtitle: string;
  studySearchNote: string;
  enablePracticeMode: boolean;
  practiceBadge: string;
  practiceTitle: string;
  practiceDescription: string;
  practiceBullets: string[];
  practiceButtonText: string;
  practiceImageUrl: string;
  practicePageTitle: string;
  practicePageSubtitle: string;
  practiceSearchPlaceholder: string;
  practiceSearchNote: string;
  practiceBottomNote: string;
  enableExamMode: boolean;
  examBadge: string;
  examTitle: string;
  examDescription: string;
  examBullets: string[];
  examButtonText: string;
  examImageUrl: string;
  examSelectTitle: string;
  examSelectSubtitle: string;
  examSelectNote: string;
  examPreviewBadge: string;
  examPreviewNoteTitle: string;
  examPreviewNotes: string[];
  examStartButtonText: string;
  examActiveNote: string;
  examPassTitle: string;
  examFailTitle: string;
  examResultNote: string;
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
  adminLoginTitle: string;
  adminLoginSubtitle: string;
  adminLoginNote: string;
  showDemoCredentials: boolean;
  adminTitle: string;
  adminTabQuestions: string;
  adminTabFiles: string;
  adminTabCategories: string;
  adminTabExams: string;
  adminTabBlueprint: string;
  adminTabContent: string;
  adminQuestionsTitle: string;
  adminQuestionsNote: string;
  adminFilesTitle: string;
  adminFilesNote: string;
  adminExamsTitle: string;
  adminExamsNote: string;
  updateSectionTitle: string;
  updateSectionDescription: string;
  updateButtonText: string;
  pwaSectionTitle: string;
  pwaSectionDescription: string;
  pwaButtonText: string;
  pwaModalTitle: string;
  pwaBannerTitle: string;
  pwaBannerSubtitle: string;
  pwaFooterNote: string;
  pwaIosGuide: PwaPlatformGuide;
  pwaAndroidGuide: PwaPlatformGuide;
  pwaDesktopGuide: PwaPlatformGuide;
  teamScopePromptTitle: string;
  teamScopePromptSubtitle: string;
  teamHotlineLabel: string;
  teamHotlineDescription: string;
  teamXlQlvhLabel: string;
  teamXlQlvhDescription: string;
  footerText: string;
}
