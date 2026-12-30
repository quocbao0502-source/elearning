import type { ExamConfig, Question, SiteContentConfig } from '../types/quiz';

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
  coverHeaderCredit: 'Được phát triển từ Xí nghiệp Dịch vụ Điện lực Tây Ninh',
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
  showDemoCredentials: true,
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
  footerText:
    'EVN E-Learning MVP • Ứng dụng ôn tập & thi thử trắc nghiệm nội bộ - NQB',
};

export const DEFAULT_CATEGORIES: string[] = [
  'An toàn điện',
  'Vận hành lưới điện',
  'Thiết bị & Trạm biến áp',
  'Quy trình & Pháp chế EVN',
];

export const DEFAULT_TAGS: string[] = [
  'Giữ bậc',
  'Nâng bậc',
  'Bậc 3 lên 4',
  'Bậc 4 lên 5',
];

export const SEED_QUESTIONS: Question[] = [
  {
    id: 'q-01',
    content:
      'Theo Quy trình An toàn điện trong EVN, khoảng cách an toàn tối thiểu khi không có rào chắn đối với cấp điện áp 22 kV là bao nhiêu?',
    options: {
      A: '0,7 mét',
      B: '1,0 mét',
      C: '1,5 mét',
      D: '2,0 mét',
    },
    correctAnswer: 'B',
    explanation:
      'Theo Quy trình An toàn điện EVN, khoảng cách an toàn nhỏ nhất cho phép đến phần có điện không có rào chắn ở cấp điện áp từ trên 15 kV đến 35 kV (bao gồm 22 kV) là 1,0 mét.',
    category: 'An toàn điện',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-02',
    content:
      'Trình tự 5 bước cơ bản khi thực hiện biện pháp kỹ thuật chuẩn bị nơi làm việc cắt điện hoàn toàn hoặc một phần là gì?',
    options: {
      A: 'Cắt điện -> Treo biển báo -> Kiểm tra không còn điện -> Tiếp đất -> Làm rào chắn',
      B: 'Cắt điện và ngăn chặn đóng điện nhầm -> Kiểm tra không còn điện -> Tiếp đất -> Làm rào chắn, treo biển báo',
      C: 'Kiểm tra không còn điện -> Cắt điện -> Tiếp đất -> Treo biển báo -> Cấp phiếu công tác',
      D: 'Tiếp đất -> Cắt điện -> Kiểm tra không còn điện -> Làm rào chắn -> Treo biển báo',
    },
    correctAnswer: 'B',
    explanation:
      'Đúng trình tự kỹ thuật an toàn: (1) Cắt điện và ngăn chặn nguồn điện đóng trở lại; (2) Kiểm tra không còn điện bằng bút thử điện phù hợp; (3) Đặt tiếp đất di động; (4) Làm rào chắn và treo biển báo an toàn.',
    category: 'An toàn điện',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-03',
    content:
      'Khi tháo dây tiếp đất di động sau khi hoàn thành công việc sửa chữa đường dây, nhân viên đơn vị công tác phải thực hiện theo thứ tự nào?',
    options: {
      A: 'Tháo đầu nối đất trước, sau đó tháo đầu kẹp vào dây dẫn',
      B: 'Tháo đồng thời cả hai đầu dây tiếp đất',
      C: 'Tháo đầu kẹp vào dây dẫn trước, sau đó mới tháo đầu nối với hệ thống tiếp đất',
      D: 'Tùy thuộc vào điều kiện địa hình tại hiện trường',
    },
    correctAnswer: 'C',
    explanation:
      'Khi lắp đặt tiếp đất: đấu đầu nối đất trước, kẹp vào dây dẫn sau. Khi tháo tiếp đất: làm ngược lại — tháo đầu kẹp vào dây dẫn trước, tháo đầu nối đất sau cùng để đảm bảo an toàn.',
    category: 'An toàn điện',
    tags: ['Giữ bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-04',
    content:
      'Thời hạn kiểm định định kỳ đối với găng tay cách điện cao áp đang sử dụng là bao lâu một lần?',
    options: {
      A: '3 tháng một lần',
      B: '6 tháng một lần',
      C: '12 tháng một lần',
      D: '24 tháng một lần',
    },
    correctAnswer: 'B',
    explanation:
      'Găng tay cách điện, ủng cách điện và thảm cách điện (tùy loại) thuộc nhóm dụng cụ an toàn có chu kỳ thử nghiệm điện cao áp nghiêm ngặt; riêng găng tay cách điện phải được thử nghiệm định kỳ 6 tháng/lần.',
    category: 'An toàn điện',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-05',
    content:
      'Khi thực hiện công việc ở trên cao từ độ cao bao nhiêu mét trở lên (so với mặt đất hoặc sàn thao tác), người lao động bắt buộc phải đeo dây an toàn?',
    options: {
      A: 'Từ 1,5 mét trở lên',
      B: 'Từ 2,0 mét trở lên',
      C: 'Từ 3,0 mét trở lên',
      D: 'Từ 4,0 mét trở lên',
    },
    correctAnswer: 'B',
    explanation:
      'Theo quy định an toàn làm việc trên cao trong ngành điện, khi làm việc ở độ cao từ 2,0 mét trở lên người lao động phải đeo dây an toàn toàn thân và móc vào vị trí chắc chắn.',
    category: 'An toàn điện',
    tags: ['Giữ bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-06',
    content:
      'Trong cấp cứu người bị điện giật, phương pháp ép tim ngoài lồng ngực kết hợp thổi ngạt cho người lớn theo tỷ lệ chuẩn hiện nay là bao nhiêu?',
    options: {
      A: '15 lần ép tim : 2 lần thổi ngạt',
      B: '30 lần ép tim : 2 lần thổi ngạt',
      C: '10 lần ép tim : 1 lần thổi ngạt',
      D: '5 lần ép tim : 1 lần thổi ngạt',
    },
    correctAnswer: 'B',
    explanation:
      'Theo hướng dẫn cấp cứu hồi sinh tim phổi (CPR), chu kỳ chuẩn cho người lớn là 30 lần ép tim ngoài lồng ngực (tần số 100–120 lần/phút) xen kẽ 2 lần thổi ngạt.',
    category: 'An toàn điện',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-07',
    content:
      'Trong thao tác đóng cắt thiết bị tại trạm biến áp, thứ tự thao tác ĐÚNG khi tách một xuất tuyến đường dây ra sửa chữa là gì?',
    options: {
      A: 'Cắt dao cách ly đường dây -> Cắt dao cách ly thanh cái -> Cắt máy cắt',
      B: 'Cắt máy cắt -> Cắt dao cách ly thanh cái -> Cắt dao cách ly đường dây',
      C: 'Cắt máy cắt -> Cắt dao cách ly đường dây -> Cắt dao cách ly thanh cái',
      D: 'Cắt dao cách ly đường dây -> Cắt máy cắt -> Cắt dao cách ly thanh cái',
    },
    correctAnswer: 'C',
    explanation:
      'Nguyên tắc thao tác cắt: cắt máy cắt trước (để cắt dòng tải/sự cố), sau đó cắt dao cách ly phía đường dây (phía không có nguồn), cuối cùng cắt dao cách ly phía thanh cái.',
    category: 'Vận hành lưới điện',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-08',
    content:
      'Khi đóng điện đưa xuất tuyến đường dây vào vận hành (lưới có 1 thanh cái), thứ tự thao tác nào sau đây là ĐÚNG?',
    options: {
      A: 'Đóng dao cách ly phía thanh cái -> Đóng dao cách ly phía đường dây -> Đóng máy cắt',
      B: 'Đóng máy cắt -> Đóng dao cách ly phía thanh cái -> Đóng dao cách ly phía đường dây',
      C: 'Đóng dao cách ly phía đường dây -> Đóng dao cách ly phía thanh cái -> Đóng máy cắt',
      D: 'Đóng dao cách ly phía thanh cái -> Đóng máy cắt -> Đóng dao cách ly phía đường dây',
    },
    correctAnswer: 'A',
    explanation:
      'Khi đóng điện: đóng dao cách ly phía nguồn (thanh cái) trước, sau đó đóng dao cách ly phía đường dây, cuối cùng mới đóng máy cắt. Nếu xảy ra sự cố khi đóng điện, máy cắt sẽ cắt an toàn.',
    category: 'Vận hành lưới điện',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-09',
    content:
      'Theo Quy định hệ thống điện truyền tải và phân phối, tần số định mức của hệ thống điện quốc gia Việt Nam và dải dao động cho phép trong chế độ vận hành bình thường là bao nhiêu?',
    options: {
      A: '50 Hz ± 0,5 Hz',
      B: '50 Hz ± 0,2 Hz',
      C: '50 Hz ± 1,0 Hz',
      D: '60 Hz ± 0,2 Hz',
    },
    correctAnswer: 'B',
    explanation:
      'Tần số danh định của hệ thống điện quốc gia là 50 Hz. Trong chế độ vận hành bình thường, tần số được phép dao động trong phạm vi ± 0,2 Hz (từ 49,8 Hz đến 50,2 Hz).',
    category: 'Vận hành lưới điện',
    tags: ['Nâng bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-10',
    content:
      'Trong lưới điện phân phối trung áp vận hành bình thường, độ lệch điện áp cho phép tại điểm đấu nối khách hàng so với điện áp danh định là bao nhiêu?',
    options: {
      A: '± 2%',
      B: '± 5%',
      C: '± 10%',
      D: '+10% / -5%',
    },
    correctAnswer: 'B',
    explanation:
      'Theo Thông tư quy định hệ thống điện phân phối (TT 39/2015/TT-BCT và sửa đổi), độ lệch điện áp cho phép trong chế độ vận hành bình thường tại điểm đấu nối khách hàng là ± 5% so với điện áp danh định.',
    category: 'Vận hành lưới điện',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-11',
    content:
      'Khi phát hiện sự cố chạm đất 1 pha trên lưới điện trung áp có trung tính cách ly (hoặc nối đất qua cuộn dập hồ quang), cho phép lưới vận hành tối đa trong bao lâu để tìm và cô lập điểm sự cố?',
    options: {
      A: 'Phải cắt ngay lập tức trong 0,5 giây',
      B: 'Tối đa không quá 15 phút',
      C: 'Tối đa không quá 2 giờ',
      D: 'Vận hành liên tục không giới hạn thời gian',
    },
    correctAnswer: 'C',
    explanation:
      'Đối với lưới điện có trung tính cách ly hoặc nối đất qua cuộn dập hồ quang, khi xảy ra chạm đất 1 pha, dòng điện sự cố nhỏ nên cho phép tiếp tục vận hành tối đa không quá 2 giờ để kịp thời khoanh vùng và xử lý sự cố.',
    category: 'Vận hành lưới điện',
    tags: ['Nâng bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-12',
    content:
      'Trong trạm biến áp, bộ phận nào của máy biến áp dầu có nhiệm vụ bảo vệ chống sự cố phát sinh khí bên trong thùng dầu máy biến áp (sự cố nội bộ)?',
    options: {
      A: 'Rơle so lệch (87T)',
      B: 'Rơle hơi (Buchholz)',
      C: 'Rơle quá dòng (50/51)',
      D: 'Van xả áp lực đột biến',
    },
    correctAnswer: 'B',
    explanation:
      'Rơle hơi (Buchholz) lắp trên ống nối giữa thùng dầu chính và bình dầu phụ dùng để phát hiện khí sinh ra khi có phóng điện cục bộ, quá nhiệt dầu/cách điện (cảnh báo cấp 1) hoặc dòng dầu phụt mạnh khi ngắn mạch nội bộ (cắt máy cắt cấp 2).',
    category: 'Thiết bị & Trạm biến áp',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-13',
    content:
      'Màu sắc của hạt hút ẩm (Silicagel) trong bình thở của máy biến áp khi còn tốt (chưa bị ẩm bão hòa) thường là màu gì?',
    options: {
      A: 'Màu trắng đục hoặc hồng nhạt',
      B: 'Màu xanh lam đậm (hoặc cam tùy loại không chứa Coban)',
      C: 'Màu đen sẫm',
      D: 'Màu xám tro',
    },
    correctAnswer: 'B',
    explanation:
      'Hạt Silicagel truyền thống khi khô có màu xanh lam đậm (khi ngậm ẩm chuyển sang hồng nhạt); loại thân thiện môi trường không chứa Coban khi khô có màu cam (khi ẩm chuyển sang xanh lục nhạt hoặc trắng).',
    category: 'Thiết bị & Trạm biến áp',
    tags: ['Giữ bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-14',
    content:
      'Tại sao KHÔNG BAO GIỜ được phép để hở mạch thứ cấp của máy biến dòng điện (CT/TI) khi phía sơ cấp đang mang tải?',
    options: {
      A: 'Gây mất tín hiệu đo lường công tơ',
      B: 'Lõi thép bão hòa từ, sinh ra điện áp rất cao ở cuộn thứ cấp gây nguy hiểm cho người và hỏng cách điện',
      C: 'Làm giảm dòng điện phía sơ cấp gây mất điện lưới',
      D: 'Làm máy biến áp lực bị quá tải',
    },
    correctAnswer: 'B',
    explanation:
      'Khi hở mạch thứ cấp CT, toàn bộ dòng sơ cấp trở thành dòng từ hóa làm lõi thép bão hòa mạnh, từ thông biến thiên phi sin tạo sức điện động cảm ứng cực lớn (hàng nghìn Volt) trên cuộn thứ cấp, gây cháy nổ thiết bị và nguy hiểm tính mạng.',
    category: 'Thiết bị & Trạm biến áp',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-15',
    content:
      'Trong hệ thống ký hiệu mã ANSI của rơle bảo vệ, mã số 50/51 đại diện cho chức năng bảo vệ nào?',
    options: {
      A: 'Bảo vệ quá áp / kém áp (59/27)',
      B: 'Bảo vệ quá dòng cắt nhanh / quá dòng có thời gian',
      C: 'Bảo vệ khoảng cách (21)',
      D: 'Bảo vệ tần số thấp (81)',
    },
    correctAnswer: 'B',
    explanation:
      'Theo chuẩn ANSI/IEEE C37.2: 50 là quá dòng cắt nhanh (Instantaneous Overcurrent), 51 là quá dòng có thời gian (AC Time Overcurrent).',
    category: 'Thiết bị & Trạm biến áp',
    tags: ['Nâng bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-16',
    content:
      'Nhiệt độ lớp dầu trên cùng của máy biến áp ngâm dầu làm mát tự nhiên (ONAN) trong chế độ vận hành bình thường không được vượt quá mức giới hạn cảnh báo nào theo quy định chung?',
    options: {
      A: '65°C',
      B: '85°C - 95°C (tùy quy định nhà chế tạo, ngưỡng cảnh báo thường 80–85°C)',
      C: '120°C',
      D: '140°C',
    },
    correctAnswer: 'B',
    explanation:
      'Theo tiêu chuẩn IEC 60076 và quy trình vận hành máy biến áp, nhiệt độ lớp dầu trên cùng khi mang tải định mức không vượt quá 95°C (mức tăng 60K so với môi trường 35°C) và thường đặt cảnh báo cấp 1 ở 80–85°C.',
    category: 'Thiết bị & Trạm biến áp',
    tags: ['Nâng bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-17',
    content:
      'Theo Quy trình thao tác hệ thống điện quốc gia, người ra lệnh thao tác và người nhận lệnh thao tác qua điện thoại hoặc bộ đàm phải thực hiện nguyên tắc nào?',
    options: {
      A: 'Chỉ cần nghe hiểu và thực hiện ngay để đảm bảo nhanh chóng',
      B: 'Đọc rõ họ tên, chức danh, ghi chép vào sổ và nhắc lại đầy đủ nội dung lệnh thao tác để người ra lệnh xác nhận đúng',
      C: 'Gửi tin nhắn văn bản thay cho đàm thoại',
      D: 'Chỉ cần xác nhận "Đã rõ" sau khi nghe lệnh',
    },
    correctAnswer: 'B',
    explanation:
      'Quy trình điều độ yêu cầu đàm thoại thao tác phải được ghi âm, xưng rõ họ tên, đơn vị; người nhận lệnh phải ghi chép và đọc nhắc lại nguyên văn lệnh để người ra lệnh xác nhận "Đúng, thực hiện" trước khi thao tác.',
    category: 'Quy trình & Pháp chế EVN',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-18',
    content:
      'Ai là người chịu trách nhiệm trực tiếp về việc kiểm tra đầy đủ các biện pháp an toàn kỹ thuật trước khi cho phép đơn vị công tác vào làm việc theo Phiếu công tác?',
    options: {
      A: 'Người cấp phiếu công tác',
      B: 'Người cho phép (Nhân viên vận hành trực tiếp)',
      C: 'Người cảnh giới an toàn',
      D: 'Lãnh đạo đơn vị quản lý vận hành',
    },
    correctAnswer: 'B',
    explanation:
      'Người cho phép chịu trách nhiệm thực hiện đúng và đủ các biện pháp an toàn thuộc phạm vi quản lý vận hành, chỉ dẫn vùng làm việc, phần mang điện còn lại và bàn giao hiện trường cho Người chỉ huy trực tiếp.',
    category: 'Quy trình & Pháp chế EVN',
    tags: ['Giữ bậc', 'Nâng bậc', 'Bậc 3 lên 4'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-19',
    content:
      'Khi có nhiều đơn vị công tác cùng làm việc trên một đường dây hoặc trạm biến áp đã cắt điện, mỗi đơn vị công tác cần được cấp gì?',
    options: {
      A: 'Dùng chung 1 Phiếu công tác cho tất cả các nhóm để tiện theo dõi',
      B: 'Mỗi đơn vị công tác phải được cấp một Phiếu công tác riêng biệt',
      C: 'Chỉ nhóm trưởng chính mới cần Phiếu công tác',
      D: 'Chỉ cần Lệnh công tác miệng từ điều độ viên',
    },
    correctAnswer: 'B',
    explanation:
      'Mỗi đơn vị công tác độc lập phải được cấp 01 Phiếu công tác riêng, chỉ định rõ Người chỉ huy trực tiếp và phạm vi công tác để tránh đóng điện nhầm khi một nhóm xong trước.',
    category: 'Quy trình & Pháp chế EVN',
    tags: ['Giữ bậc', 'Bậc 4 lên 5'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'q-20',
    content:
      'Theo quy định về Văn hóa an toàn EVN, khi phát hiện đồng nghiệp hoặc nhà thầu vi phạm quy định an toàn điện có nguy cơ dẫn đến tai nạn, nhân viên ngành điện cần làm gì?',
    options: {
      A: 'Chờ kết thúc ca làm việc rồi báo cáo sau',
      B: 'Có quyền và trách nhiệm yêu cầu dừng ngay công việc mất an toàn và báo cáo cấp có thẩm quyền',
      C: 'Chỉ nhắc nhở nhẹ nếu là người cùng đội',
      D: 'Không can thiệp nếu không thuộc phạm vi công việc của mình',
    },
    correctAnswer: 'B',
    explanation:
      'Văn hóa an toàn EVN quy định mọi CBCNV đều có quyền và nghĩa vụ can thiệp, yêu cầu tạm dừng ngay hành vi/công việc vi phạm quy trình an toàn có nguy cơ gây tai nạn lao động.',
    category: 'Quy trình & Pháp chế EVN',
    tags: ['Giữ bậc', 'Nâng bậc'],
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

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
