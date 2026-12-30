import type {
  ExamConfig,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from '../types/quiz';
import seedQuestionsBank from './seedQuestionsBank.json';

const SEED_TIMESTAMP = '2026-01-15T08:00:00.000Z';

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  brandName: 'EVN E-Learning',
  brandBadge: 'MVP',
  brandSubtitle: 'Hệ thống Ôn tập & Thi thử Trắc nghiệm',
  brandLogoUrl: '',
  navCoverLabel: 'Trang bìa',
  navUserLabel: 'Người học',
  navAdminLabel: 'Quản trị',
  accentTheme: 'blue',
  questionFontScale: 'normal',
  cardOpacity: 92,
  showCoverPage: true,
  coverHeaderCredit: 'Được phát triển bởi Nguyễn Quốc Bảo',
  coverBadge: 'Cổng Đào tạo & Sát hạch Trực tuyến EVN',
  coverTitle: 'Học hết sức — Làm hết mình',
  coverSubtitle:
    'Tri thức là sức mạnh • Nền tảng ôn tập & thi thử trắc nghiệm nâng bậc, giữ bậc và an toàn điện.',
  coverImageUrl: '/images/evn-cover-emblem.jpg',
  coverPromptText: 'Chọn vai trò truy cập hệ thống',
  coverLearnerBadge: 'Ôn tập & Thi thử',
  coverLearnerDescription:
    'Ôn tập linh hoạt theo nhóm kiến thức, bậc nghề hoặc tham gia thi thử mô phỏng sát hạch.',
  coverAdminBadge: 'Hệ thống & Dữ liệu',
  coverAdminDescription:
    'Quản trị ngân hàng câu hỏi, nhập & sửa trực tiếp file Excel, cấu hình đề thi & tùy biến giao diện.',
  coverNote: '',
  backgroundMode: 'default',
  backgroundColor: '#f8fafc',
  backgroundImageUrl: '',
  backgroundSize: 'cover',
  backgroundOverlayOpacity: 75,
  homeBadge: 'Cổng luyện thi trắc nghiệm trực tuyến',
  homeTitle: 'Chọn chế độ học tập của bạn',
  homeDescription:
    'Củng cố kiến thức chuyên môn, quy trình an toàn điện và làm quen áp lực phòng thi với đề thi sát hạch mô phỏng.',
  homeHeroImageUrl: '',
  homeHeroImageHeight: 220,
  homeNote: '',
  enableStudyMode: true,
  studyBadge: 'Xem đáp án ngay',
  studyTitle: 'Học',
  studyDescription:
    'Xem trực tiếp câu hỏi kèm đáp án đúng và giải thích chi tiết mà không cần tự chọn đáp án.',
  studyBullets: [
    'Hiển thị sẵn đáp án đúng nổi bật',
    'Tìm kiếm & lọc theo đề mục, bậc thi',
    'Xem giải thích chi tiết ngay trên câu hỏi',
  ],
  studyButtonText: 'Vào học',
  studyImageUrl: '',
  studyPageTitle: 'Chế độ Học',
  studyPageSubtitle:
    'Hiển thị sẵn đáp án đúng & giải thích • Không cần chọn đáp án',
  studySearchNote:
    '• Gõ từ khóa hoặc con số (có dấu hay không dấu đều được) để lọc nhanh câu hỏi, đáp án và giải thích.\n• Khi đang tìm kiếm, ô "Kết quả tìm kiếm" bên phải tự động mở rộng và hiển thị sẵn đáp án đúng để tra cứu nhanh.\n• Nhấn "Bộ lọc" để lọc theo nhóm kiến thức hoặc bậc thi; bấm vào từng câu bên phải để mở xem chi tiết.',
  enablePracticeMode: true,
  practiceBadge: 'Tự học linh hoạt',
  practiceTitle: 'Ôn tập',
  practiceDescription:
    'Lọc câu hỏi theo nhóm kiến thức hoặc bậc thi. Xem ngay đáp án đúng và giải thích chi tiết sau mỗi lựa chọn.',
  practiceBullets: [
    'Không giới hạn thời gian làm bài',
    'Hiển thị đáp án & giải thích tức thì',
    'Nhảy nhanh đến câu bất kỳ qua bảng câu hỏi',
  ],
  practiceButtonText: 'Vào ôn tập',
  practiceImageUrl: '',
  practicePageTitle: 'Chế độ Ôn tập',
  practicePageSubtitle:
    'Không giới hạn thời gian • Xem đáp án & giải thích ngay',
  practiceSearchPlaceholder: 'Tìm nhanh câu hỏi, đáp án...',
  practiceSearchNote:
    '• Gõ từ khóa hoặc con số (có dấu hay không dấu đều được) để lọc nhanh câu hỏi, đáp án và giải thích.\n• Khi đang tìm kiếm, ô "Kết quả tìm kiếm" bên phải tự động mở rộng và hiển thị sẵn đáp án đúng để tra cứu nhanh.\n• Nhấn "Bộ lọc" để lọc theo nhóm kiến thức hoặc bậc thi; bấm vào từng câu bên phải để mở xem chi tiết.',
  practiceBottomNote: '',
  enableExamMode: true,
  examBadge: 'Mô phỏng kỳ thi thật',
  examTitle: 'Thi thử',
  examDescription:
    'Trải nghiệm đề thi ngẫu nhiên theo hình thức Giữ bậc, Nâng bậc với đồng hồ đếm ngược và chấm điểm tự động.',
  examBullets: [
    'Lấy & trộn ngẫu nhiên thứ tự câu hỏi mỗi lượt',
    'Đánh dấu câu cần xem lại, ẩn đáp án đến khi nộp',
    'Kết quả Đạt / Không đạt & xem lại chi tiết',
  ],
  examButtonText: 'Chọn đề thi thử',
  examImageUrl: '',
  examSelectTitle: 'Chọn hình thức Thi thử',
  examSelectSubtitle:
    'Chọn một kỳ thi được thiết lập sẵn bên dưới để xem cấu hình và bắt đầu',
  examSelectNote: '',
  examPreviewBadge: 'Thông tin bài thi',
  examPreviewNoteTitle: 'Lưu ý khi làm bài:',
  examPreviewNotes: [
    'Thứ tự câu hỏi được chọn ngẫu nhiên và xáo trộn; thứ tự các đáp án A/B/C/D giữ nguyên.',
    'Đáp án đúng sẽ được ẩn trong suốt quá trình thi và hiển thị ngay sau khi nộp bài.',
    'Bạn có thể nhấn "Đánh dấu xem lại" để tô vàng những câu chưa chắc chắn.',
  ],
  examStartButtonText: 'Bắt đầu thi',
  examActiveNote: '',
  examPassTitle: 'CHÚC MỪNG: ĐẠT YÊU CẦU',
  examFailTitle: 'KẾT QUẢ: KHÔNG ĐẠT',
  examResultNote: '',
  showHomeStats: true,
  customBlocks: [],
  categoryLabel: 'Nhóm kiến thức',
  categoryDescription:
    'Danh sách đề mục trong bộ lọc Ôn tập & Ngân hàng câu hỏi',
  categoryAllLabel: 'Tất cả nhóm kiến thức',
  tagLabel: 'Thẻ loại thi / bậc',
  tagDescription:
    'Gắn thẻ cho câu hỏi & lọc nguồn đề thi (VD: Giữ bậc, Nâng bậc...)',
  tagAllLabel: 'Tất cả loại thi / thẻ',
  taxonomySectionTitle: 'Quản lý Đề mục & Thẻ phân loại',
  taxonomySectionDescription:
    'Tùy chỉnh thêm mới, đổi tên, sắp xếp hoặc bỏ ra các đề mục và thẻ phân loại hiển thị cho Người học & trong cấu hình đề thi.',
  adminLoginTitle: 'Đăng nhập Quản trị viên',
  adminLoginSubtitle: 'Quản lý ngân hàng câu hỏi và cấu hình đề thi thử',
  adminLoginNote: '',
  showDemoCredentials: false,
  adminTitle: 'Trang Quản trị Hệ thống',
  adminTabQuestions: 'Ngân hàng câu hỏi',
  adminTabFiles: 'File đã tải lên',
  adminTabCategories: 'Đề mục & Thẻ',
  adminTabExams: 'Hình thức Thi thử',
  adminTabBlueprint: 'Phân bổ đề thi',
  adminTabContent: 'Nội dung & Giao diện',
  adminQuestionsTitle: 'Ngân hàng câu hỏi',
  adminQuestionsNote:
    'Thêm mới, chỉnh sửa, chọn nhiều để xóa/chuyển nhóm hoặc nhập từ Excel (.xlsx) / CSV',
  adminFilesTitle: 'Quản lý File đã tải lên',
  adminFilesNote:
    'Kiểm soát toàn bộ file Excel/CSV đã import, mở để chỉnh sửa trực tiếp từng dòng bên trong file, tải về bản đã sửa hoặc xóa bỏ.',
  adminExamsTitle: 'Cấu hình hình thức Thi thử',
  adminExamsNote:
    'Thiết lập đề thi mẫu (Giữ bậc, Nâng bậc...), số câu, thời gian, nguồn câu hỏi và mức đạt',
  updateSectionTitle: 'Cập nhật phiên bản mới nhất',
  updateSectionDescription:
    'Tải đồng bộ ngân hàng câu hỏi và giao diện mới nhất từ máy chủ GitHub & Vercel.',
  updateButtonText: 'Cập nhật',
  pwaSectionTitle: 'Hướng dẫn xuất ra màn hình thiết bị',
  pwaSectionDescription:
    'Đưa biểu tượng ứng dụng ra màn hình chính điện thoại hoặc máy tính để mở nhanh 1 chạm.',
  pwaButtonText: 'Hướng dẫn xuất ra màn hình',
  pwaModalTitle: 'Cài đặt App sang Màn Hình chính - PWA',
  pwaBannerTitle: 'EVN E-Learning — Đưa ra màn hình chính',
  pwaBannerSubtitle:
    'Cài đặt ứng dụng lên điện thoại & máy tính để học tập, ôn luyện và thi thử cực nhanh.',
  pwaFooterNote: 'Hoàn toàn miễn phí & không tốn dung lượng máy',
  pwaIosGuide: {
    heading: 'Hướng dẫn cài đặt trên iPhone & iPad (Safari)',
    badge: 'iOS Safari',
    intro:
      'Hệ điều hành iOS (Apple) không hỗ trợ nút cài đặt tự động từ trình duyệt. Bạn chỉ cần thực hiện 3 bước đơn giản sau:',
    step1:
      'Mở đường link trên trình duyệt Safari, sau đó nhấn biểu tượng [Chia sẻ (Share)] ở thanh công cụ dưới đáy màn hình.',
    step2:
      'Cuộn xuống danh sách tính năng và chọn [+ Thêm vào MH chính (Add to Home Screen)].',
    step3: 'Chạm vào chữ "Thêm" (Add) ở góc trên bên phải màn hình để hoàn tất.',
    tip: 'Icon EVN E-Learning sẽ xuất hiện trên màn hình chính, mở trực tiếp tràn viền toàn màn hình cực nhanh!',
  },
  pwaAndroidGuide: {
    heading: 'Hướng dẫn cài đặt trên điện thoại Android',
    badge: 'Android OS',
    intro:
      'Nếu thiết bị chưa hiển thị thông báo cài đặt tự động, bạn chỉ cần thực hiện 3 bước đơn giản trên Chrome hoặc Cốc Cốc:',
    step1: 'Mở ứng dụng trên trình duyệt Google Chrome hoặc Cốc Cốc.',
    step2:
      'Nhấn vào biểu tượng Menu [⋮ (3 dấu chấm)] ở góc trên bên phải màn hình.',
    step3:
      'Chọn mục [Cài đặt ứng dụng (hoặc Thêm vào MH chính)] sau đó nhấn Cài đặt để hoàn tất.',
    tip: 'Biểu tượng EVN E-Learning sẽ xuất hiện ngay trên màn hình chính điện thoại Android của bạn!',
  },
  pwaDesktopGuide: {
    heading: 'Hướng dẫn cài đặt trên Máy tính (PC / Mac)',
    badge: 'Chrome & Edge',
    intro:
      'Cài đặt lên máy tính giúp ứng dụng chạy trong cửa sổ riêng biệt như phần mềm độc lập, không còn thanh địa chỉ trình duyệt:',
    step1: 'Mở ứng dụng bằng trình duyệt Google Chrome hoặc Microsoft Edge.',
    step2:
      'Nhìn lên góc bên phải của thanh địa chỉ URL, nhấn vào biểu tượng [⊕ Cài đặt ứng dụng (Install App)] hoặc biểu tượng máy tính có mũi tên tải xuống.',
    step3: 'Nhấn "Cài đặt" (Install) trên hộp thoại thông báo.',
    tip: 'Icon EVN E-Learning sẽ xuất hiện trên màn hình Desktop và Start Menu để bạn mở làm việc bất kỳ lúc nào!',
  },
  teamScopePromptTitle: 'Chọn đội công tác để hiển thị câu hỏi',
  teamScopePromptSubtitle:
    'Vui lòng chọn Đội Hotline hoặc Đội XLĐ/ Đội QLVH bên dưới để hệ thống tải đúng bộ câu hỏi tương ứng.',
  teamHotlineLabel: 'Đội Hotline',
  teamHotlineDescription: 'Bao gồm cả 3 file trong ngân hàng',
  teamXlQlvhLabel: 'Đội XLĐ/ Đội QLVH',
  teamXlQlvhDescription: 'Không bao gồm câu hỏi Hotline',
  footerText:
    'EVN E-Learning MVP • Ứng dụng ôn tập & thi thử trắc nghiệm nội bộ - NQB',
};

export const DEFAULT_CATEGORIES: string[] = [
  'Hotline',
  'Bài tập - Kỹ thuật bậc 1',
  'Bài tập - Kỹ thuật bậc 2',
  'Bài tập - Kỹ thuật bậc 3',
  'Bài tập - Kỹ thuật bậc 4',
  'Bài tập - Kỹ thuật bậc 5',
  'Bài tập - Kỹ thuật bậc 6',
  'Bài tập - Kỹ thuật bậc 7',
  'Lý thuyết - Kỹ thuật bậc 1',
  'Lý thuyết - Kỹ thuật bậc 2',
  'Lý thuyết - Kỹ thuật bậc 3',
  'Lý thuyết - Kỹ thuật bậc 4',
  'Lý thuyết - Kỹ thuật bậc 5',
  'Lý thuyết - Kỹ thuật bậc 6',
  'Lý thuyết - Kỹ thuật bậc 7',
];

export const DEFAULT_TAGS: string[] = [
  'Giữ bậc',
  'Nâng bậc',
  'Ôn tập',
  'Bậc 1',
  'Bậc 2',
  'Bậc 3',
  'Bậc 4',
  'Bậc 5',
  'Bậc 6',
  'Bậc 7',
];

export const SEED_UPLOADED_FILES: UploadedFileRecord[] = [
  {
    id: 'seed-file-ltkt',
    fileName: 'mau_nhap_cau_hoi_evn_LTKT.xlsx',
    fileType: 'xlsx',
    uploadedAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
    totalRows: 250,
    importedCount: 235,
  },
  {
    id: 'seed-file-btkt',
    fileName: 'mau_nhap_cau_hoi_evn_BTKT.xlsx',
    fileType: 'xlsx',
    uploadedAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
    totalRows: 250,
    importedCount: 245,
  },
  {
    id: 'seed-file-hl',
    fileName: 'mau_nhap_cau_hoi_evn_HL.xlsx',
    fileType: 'xlsx',
    uploadedAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
    totalRows: 100,
    importedCount: 100,
  },
];

export const SEED_QUESTIONS: Question[] = seedQuestionsBank as Question[];

export const SEED_EXAM_CONFIGS: ExamConfig[] = [
  {
    id: 'exam-giu-bac',
    name: 'Thi giữ bậc an toàn & nghề nghiệp',
    description:
      'Đề thi sát hạch định kỳ hàng năm nhằm kiểm tra kiến thức an toàn điện, quy trình vận hành và xử lý tình huống cơ bản.',
    questionCount: 10,
    durationMinutes: 15,
    sourceType: 'filtered',
    sourceCategories: [],
    sourceTags: ['Giữ bậc'],
    tracks: [
      {
        id: 'track-hotline',
        name: 'Đội Thi công sửa chữa điện nóng',
        description:
          'Cuộc thi chia 2 phần: Phần 1 gồm 20 câu Hotline (trộn mỗi lần thi) và Phần 2 gồm Lý thuyết kỹ thuật & Bài tập kỹ thuật.',
        sourceType: 'filtered',
        sourceCategories: ['Hotline'],
        categoryMatchMode: 'any',
        sourceTags: ['Giữ bậc'],
        tagMatchMode: 'any',
        excludeCategories: [],
        sections: [
          {
            id: 'part-hotline',
            title: 'Phần 1: Phần Hotline',
            description:
              '20 câu hỏi chuyên ngành thi công sửa chữa điện nóng (Hotline), trộn ngẫu nhiên mỗi lượt thi.',
            questionCount: 20,
            sourceType: 'filtered',
            sourceCategories: ['Hotline'],
            categoryMatchMode: 'any',
            sourceTags: ['Giữ bậc'],
            tagMatchMode: 'any',
            excludeCategories: [],
            categoryQuotas: [],
          },
          {
            id: 'part-theory-practice',
            title: 'Phần 2: Lý thuyết kỹ thuật & Bài tập kỹ thuật',
            description:
              'Bao gồm lý thuyết kỹ thuật và bài tập kỹ thuật; số lượng câu hỏi do Quản trị viên điều chỉnh.',
            sourceType: 'filtered',
            sourceCategories: [],
            categoryMatchMode: 'any',
            sourceTags: ['Giữ bậc'],
            tagMatchMode: 'any',
            excludeCategories: ['Hotline'],
            categoryQuotas: [],
          },
        ],
      },
      {
        id: 'track-xl-qlvh',
        name: 'Đội Xây lắp/ Quản lý vận hành',
        description:
          'Bộ đề lý thuyết, bài tập kỹ thuật bậc nghề, xây lắp và quản lý vận hành lưới điện.',
        sourceType: 'filtered',
        sourceCategories: [],
        categoryMatchMode: 'any',
        sourceTags: ['Giữ bậc'],
        tagMatchMode: 'any',
        excludeCategories: ['Hotline'],
      },
    ],
    passRuleType: 'percent',
    passValue: 70,
    isActive: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'exam-nang-bac',
    name: 'Thi nâng bậc công nhân / kỹ sư',
    description:
      'Bài thi tổng hợp đánh giá năng lực chuyên môn, quy chuẩn kỹ thuật lưới điện, trạm biến áp và quy trình điều độ toàn diện.',
    questionCount: 15,
    durationMinutes: 20,
    sourceType: 'all',
    sourceCategories: [],
    sourceTags: [],
    tracks: [
      {
        id: 'track-hotline',
        name: 'Đội Thi công sửa chữa điện nóng',
        description:
          'Cuộc thi chia 2 phần: Phần 1 gồm 20 câu Hotline (trộn mỗi lần thi) và Phần 2 gồm Lý thuyết kỹ thuật & Bài tập kỹ thuật.',
        sourceType: 'filtered',
        sourceCategories: ['Hotline'],
        categoryMatchMode: 'any',
        sourceTags: [],
        tagMatchMode: 'any',
        excludeCategories: [],
        sections: [
          {
            id: 'part-hotline',
            title: 'Phần 1: Phần Hotline',
            description:
              '20 câu hỏi chuyên ngành thi công sửa chữa điện nóng (Hotline), trộn ngẫu nhiên mỗi lượt thi.',
            questionCount: 20,
            sourceType: 'filtered',
            sourceCategories: ['Hotline'],
            categoryMatchMode: 'any',
            sourceTags: [],
            tagMatchMode: 'any',
            excludeCategories: [],
            categoryQuotas: [],
          },
          {
            id: 'part-theory-practice',
            title: 'Phần 2: Lý thuyết kỹ thuật & Bài tập kỹ thuật',
            description:
              'Bao gồm lý thuyết kỹ thuật và bài tập kỹ thuật; số lượng câu hỏi do Quản trị viên điều chỉnh.',
            sourceType: 'all',
            sourceCategories: [],
            categoryMatchMode: 'any',
            sourceTags: [],
            tagMatchMode: 'any',
            excludeCategories: ['Hotline'],
            categoryQuotas: [],
          },
        ],
      },
      {
        id: 'track-xl-qlvh',
        name: 'Đội Xây lắp/ Quản lý vận hành',
        description:
          'Bộ đề lý thuyết, bài tập kỹ thuật bậc nghề, xây lắp và quản lý vận hành lưới điện.',
        sourceType: 'all',
        sourceCategories: [],
        categoryMatchMode: 'any',
        sourceTags: [],
        tagMatchMode: 'any',
        excludeCategories: ['Hotline'],
      },
    ],
    passRuleType: 'percent',
    passValue: 80,
    isActive: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];
