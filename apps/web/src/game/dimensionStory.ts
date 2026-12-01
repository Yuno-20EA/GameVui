import type { LevelSpec } from '@ielts-quest/shared';
import type { HeroId } from '../managers/EventBus.js';
import { classifyTopicContext, type TopicContextId } from './topicContext.js';

export interface DimensionPhase {
  readonly id: string;
  readonly index: number;
  readonly title: string;
  readonly phenomenonProblem: string;
  readonly heroAction: string;
  readonly phenomenonExplanation: string;
  readonly resolutionCallout: string;
  readonly simStageIndex: 0 | 1;
  readonly recommendedParamValue: number;
}

export interface DimensionChapter {
  readonly contextId: TopicContextId;
  readonly towerDimensionTitle: string;
  readonly eraLabel: string;
  readonly heroRoleTitle: string;
  readonly bossPersonaTitle: string;
  readonly bossCrisisSummary: string;
  readonly arrivalNarrative: string;
  readonly phases: readonly DimensionPhase[];
}

export interface ActiveDimensionState {
  readonly chapter: DimensionChapter;
  readonly activePhaseIndex: number;
  readonly activePhase: DimensionPhase;
  readonly resolvedPhaseCount: number;
  readonly resolvedPhaseIds: readonly string[];
}

const HERO_DISPLAY: Readonly<Record<HeroId, string>> = {
  lexi: 'Lexi',
  veritus: 'Veritus',
  echo: 'Echo',
};

const DIMENSION_CHAPTERS: Readonly<Record<TopicContextId, DimensionChapter>> = {
  shinkansen_maglev: {
    contextId: 'shinkansen_maglev',
    towerDimensionTitle: 'Không gian I · Xưởng Tokaido & Đường ray SCMaglev',
    eraLabel: 'Nhật Bản · Kỷ nguyên Chế tạo Tàu Cao tốc (1964–1997+)',
    heroRoleTitle: 'Kỹ sư trưởng tập sự đồng hành cùng Eiji Nakatsu',
    bossPersonaTitle: 'Bóng Ma Sóng Áp Suất & Ma Sát',
    bossCrisisSummary:
      'Đoàn tàu đang gặp 4 nút thắt vật lý: khung toa nặng, tiếng nổ hầm, ma sát bánh thép và giới hạn lực đẩy.',
    arrivalNarrative:
      'Cánh cổng thời gian đưa bạn vào nhà máy chế tạo Shinkansen! Hãy cùng nhóm kỹ sư giải quyết từng trở ngại kỹ thuật từ vỏ nhôm đến từ trường siêu dẫn.',
    phases: [
      {
        id: 'shinkansen-fsw',
        index: 0,
        title: 'Mảng 1 · Khung Nhôm & Hàn FSW',
        phenomenonProblem:
          'Vấn đề: Đinh tán truyền thống tạo điểm mỏi kim loại và khiến thân tàu quá nặng ở tốc độ >200 km/h.',
        heroAction: 'Kiểm tra mối hàn ma sát khuấy (FSW) trên vách nhôm đùn rỗng 2 lớp.',
        phenomenonExplanation:
          'Hiện tượng: Hàn ma sát khuấy (FSW) làm dẻo và trộn liền khối kim loại dưới áp suất cao mà không cần đinh tán, giúp giảm ~30% khối lượng toa và chống rung động đất.',
        resolutionCallout: 'Mảng 1 thông suốt · Khung nhôm FSW nhẹ hơn 30%!',
        simStageIndex: 0,
        recommendedParamValue: 240,
      },
      {
        id: 'shinkansen-kingfisher',
        index: 1,
        title: 'Mảng 2 · Mũi Chim Bói Cá & Hầm',
        phenomenonProblem:
          'Vấn đề: Khi vượt 300 km/h vào hầm núi hẹp, cột khí nén phóng đi với vận tốc âm thanh gây tiếng nổ "tunnel boom".',
        heroAction: 'Định hình lại mũi tàu 15m mô phỏng mỏ chim bói cá lao xuống nước.',
        phenomenonExplanation:
          'Hiện tượng: Mỏ chim bói cá tách dòng lưu chất mượt mà không tạo sóng bắn. Kéo dài mũi tàu thành 15m giúp dòng khí rẽ dần, giảm >40% đỉnh sóng áp suất hầm.',
        resolutionCallout: 'Mảng 2 thông suốt · Triệt tiêu 40% tiếng nổ hầm!',
        simStageIndex: 0,
        recommendedParamValue: 320,
      },
      {
        id: 'shinkansen-levitation',
        index: 2,
        title: 'Mảng 3 · Siêu dẫn -269°C & Nâng nổi',
        phenomenonProblem:
          'Vấn đề: Để vượt mốc 500 km/h, bánh thép và dây điện trên cao đều chịu ma sát cơ học quá lớn.',
        heroAction: 'Nạp heli lỏng -269°C và tăng tốc vượt ngưỡng 150 km/h kích từ trường nâng.',
        phenomenonExplanation:
          'Hiện tượng: Nam châm niobi-titan làm lạnh bằng heli lỏng ở -269°C tạo dòng cảm ứng trong cuộn dây số 8 bên thành ray, nâng đoàn tàu lơ lửng 10 cm khi vượt 150 km/h.',
        resolutionCallout: 'Mảng 3 thông suốt · Tàu nâng nổi 10 cm không chạm ray!',
        simStageIndex: 1,
        recommendedParamValue: 380,
      },
      {
        id: 'shinkansen-lsm',
        index: 3,
        title: 'Mảng 4 · Đẩy Tuyến tính LSM 603 km/h',
        phenomenonProblem:
          'Vấn đề: Tàu đang lơ lửng hoàn toàn — cần cơ chế kéo và đẩy không tiếp xúc để bứt tốc.',
        heroAction: 'Kích hoạt trạm biến áp đảo cực N–S luân phiên dọc thành dẫn hướng.',
        phenomenonExplanation:
          'Hiện tượng: Dòng xoay chiều 3 pha đảo cực từ liên tục ở cuộn dây tường ray: cực khác dấu kéo mũi tàu tiến lên, cực cùng dấu đẩy phía sau, đưa L0-series vượt 603 km/h.',
        resolutionCallout: 'Mảng 4 thông suốt · Chinh phục kỷ lục Maglev!',
        simStageIndex: 1,
        recommendedParamValue: 500,
      },
    ],
  },
  urban_ecology: {
    contextId: 'urban_ecology',
    towerDimensionTitle: 'Không gian II · Vòm Cây Đô thị & Đại lộ Âm thanh',
    eraLabel: 'Thành phố Hiện đại · Cuộc Sống Trong Tiếng Ồn',
    heroRoleTitle: 'Nhà Sinh thái Âm học Đô thị',
    bossPersonaTitle: 'Ác Linh Tiếng Ồn & Bê Tông Hóa',
    bossCrisisSummary:
      'Đô thị hóa nhanh khiến chim hót bị át tiếng và các mảng công viên bị chia cắt cô lập.',
    arrivalNarrative:
      'Bạn đã bước vào không gian thành phố kính và nhựa đường. Hãy giải mã từng cách loài chim thích nghi từ tần số âm thanh đến hành lang sinh thái!',
    phases: [
      {
        id: 'ecology-resilience',
        index: 0,
        title: 'Mảng 1 · Áp lực Bê tông hóa',
        phenomenonProblem:
          'Vấn đề: Tòa nhà kính và đường nhựa thay thế rừng tự nhiên khiến đa số loài hoang dã chật vật sinh tồn.',
        heroAction: 'Khảo sát khả năng thích nghi đặc biệt của quần thể chim đô thị.',
        phenomenonExplanation:
          'Hiện tượng: Dù phần lớn động vật hoang dã suy giảm trong môi trường nhân tạo, một số loài chim vẫn tồn tại nhờ biến đổi tập tính tìm ăn và làm tổ.',
        resolutionCallout: 'Mảng 1 thông suốt · Giải mã sức bền sinh tồn!',
        simStageIndex: 0,
        recommendedParamValue: 62,
      },
      {
        id: 'ecology-acoustics',
        index: 1,
        title: 'Mảng 2 · Dịch chuyển Tần số & Giờ Hót',
        phenomenonProblem:
          'Vấn đề: Tiếng rì rầm liên tục của xe cộ tần số thấp che lấp tiếng gọi bạn tình và cảnh báo lãnh thổ.',
        heroAction: 'Đo phổ âm để phát hiện chim nâng cao độ và chuyển sang hót ban đêm.',
        phenomenonExplanation:
          'Hiện tượng: Chim hót chủ động đẩy âm sắc lên tần số cao hơn (3.5–5 kHz) hoặc cất tiếng vào giờ đêm yên tĩnh để tín hiệu vượt qua tiếng ồn giao thông.',
        resolutionCallout: 'Mảng 2 thông suốt · Tín hiệu chim hót thoát nhiễu!',
        simStageIndex: 0,
        recommendedParamValue: 78,
      },
      {
        id: 'ecology-corridors',
        index: 2,
        title: 'Mảng 3 · Hành lang Cây xanh & Tổ nhân tạo',
        phenomenonProblem:
          'Vấn đề: Các công viên tách rời khiến chim nhỏ thiếu vật liệu làm tổ và tuyến bay an toàn.',
        heroAction: 'Nối liền các công viên bằng dải thực vật liên tục (green corridors).',
        phenomenonExplanation:
          'Hiện tượng: Chim tận dụng sợi dây, ruy-băng nhựa làm tổ và di chuyển an toàn giữa các công viên tách biệt nhờ hệ thống hành lang cây xanh đô thị.',
        resolutionCallout: 'Mảng 3 thông suốt · Hành lang xanh nối liền!',
        simStageIndex: 1,
        recommendedParamValue: 54,
      },
    ],
  },
  cognitive_neuro: {
    contextId: 'cognitive_neuro',
    towerDimensionTitle: 'Không gian III · Phòng Thí nghiệm Vỏ não & Synapse',
    eraLabel: 'Viện Nghiên cứu Thần kinh & Tính toán Sinh học',
    heroRoleTitle: 'Nhà Khoa học Thần kinh Nhận thức',
    bossPersonaTitle: 'Ảo Ảnh Quá Tải Nhận Thức',
    bossCrisisSummary:
      'Mạch N-back kéo dài làm dao động quyết định kinh tế trong khi thuật toán AI lại quá tốn điện so với vỏ não 20W.',
    arrivalNarrative:
      'Bạn tiến vào chiều không gian bên trong vỏ não trước trán! Hãy lần lượt tháo gỡ cơ chế mệt mỏi quyết định và nguyên lý học cục bộ của synapse.',
    phases: [
      {
        id: 'neuro-design',
        index: 0,
        title: 'Mảng 1 · Thử nghiệm Tải N-back 90 phút',
        phenomenonProblem:
          'Vấn đề: Cần tách bạch tác động của mệt mỏi tinh thần khỏi trạng thái nghỉ ngơi khi đánh giá rủi ro.',
        heroAction: 'So sánh nhóm làm bài tập trí nhớ N-back 90 phút với nhóm xem phim thiên nhiên.',
        phenomenonExplanation:
          'Hiện tượng: Thiết kế đối chứng cho thấy mệt mỏi nhận thức (cognitive exertion) làm bất ổn định chiến lược lựa chọn chứ không đơn thuần là mệt cơ bắp.',
        resolutionCallout: 'Mảng 1 thông suốt · Tách biệt biến số thí nghiệm!',
        simStageIndex: 0,
        recommendedParamValue: 75,
      },
      {
        id: 'neuro-variability',
        index: 1,
        title: 'Mảng 2 · Dao động Lựa chọn Thất thường',
        phenomenonProblem:
          'Vấn đề: Giả thuyết cũ cho rằng người mệt mỏi sẽ luôn chọn phương án an toàn hơn — điều này có đúng?',
        heroAction: 'Kiểm định tính nhất quán qua từng lượt thử của nhóm kiệt sức tinh thần.',
        phenomenonExplanation:
          'Hiện tượng: Dữ liệu thực nghiệm bác bỏ giả thuyết an toàn: người mệt mỏi không thận trọng hơn mà ra quyết định thất thường, thiếu nhất quán (choice variability tăng mạnh).',
        resolutionCallout: 'Mảng 2 thông suốt · Giải mã bẫy mệt mỏi quyết định!',
        simStageIndex: 0,
        recommendedParamValue: 85,
      },
      {
        id: 'neuro-plasticity',
        index: 2,
        title: 'Mảng 3 · Synapse Cục bộ STDP & Tiết kiệm 20W',
        phenomenonProblem:
          'Vấn đề: Vì sao mạng nơ-ron sâu tốn hàng megawatt-giờ trong khi bộ não người chỉ tiêu thụ ~20W?',
        heroAction: 'So sánh truyền ngược phi cục bộ (backpropagation) với học cục bộ STDP & dự đoán tầng bậc.',
        phenomenonExplanation:
          'Hiện tượng: Synapse sinh học dùng quy tắc học cục bộ STDP và mã hóa dự đoán (top-down đối chiếu sai số cảm giác bottom-up), vận hành liên tục chỉ với ~20 watt.',
        resolutionCallout: 'Mảng 3 thông suốt · Mạch synapse 20W khai thông!',
        simStageIndex: 1,
        recommendedParamValue: 45,
      },
    ],
  },
  energy_climate: {
    contextId: 'energy_climate',
    towerDimensionTitle: 'Không gian IV · Lưới điện Ven biển & Đất Than bùn',
    eraLabel: 'Trạm Năng lượng Cộng đồng & Khu Bảo tồn Carbon',
    heroRoleTitle: 'Kỹ sư Năng lượng Tái tạo & Khí hậu',
    bossPersonaTitle: 'Cơn Bão Mất Điện & Thoái Hóa Carbon',
    bossCrisisSummary:
      'Thị trấn ven biển hay mất điện khi có bão, còn đường dây cao thế truyền xa lại thất thoát 8% điện năng.',
    arrivalNarrative:
      'Bạn dịch chuyển tới trạm năng lượng ven biển giữa cơn bão! Hãy lắp ghép lưới điện vi mô (microgrid) và bảo vệ bể chứa carbon tự nhiên.',
    phases: [
      {
        id: 'energy-island',
        index: 0,
        title: 'Mảng 1 · Ngắt Lưới & Inverter Mặt trời',
        phenomenonProblem:
          'Vấn đề: Khi đường dây quốc gia gặp sự cố, các thị trấn vùng xa lập tức rơi vào cảnh sụt áp và mất điện.',
        heroAction: 'Chuyển mạch microgrid vận hành độc lập và đồng bộ bộ nghịch lưu thông minh (inverter).',
        phenomenonExplanation:
          'Hiện tượng: Microgrid tách khỏi lưới trung tâm, dùng smart inverter đổi điện một chiều từ pin áp mái thành điện sinh hoạt ổn định cho hộ dân.',
        resolutionCallout: 'Mảng 1 thông suốt · Microgrid tự chủ nguồn điện!',
        simStageIndex: 0,
        recommendedParamValue: 75,
      },
      {
        id: 'energy-lfp',
        index: 1,
        title: 'Mảng 2 · Pin LFP Chịu nhiệt & Chuyển mạch 20ms',
        phenomenonProblem:
          'Vấn đề: Ắc quy chì-axit cũ dễ quá nhiệt và phản ứng chậm khiến bệnh viện, trạm bơm gián đoạn ban đêm.',
        heroAction: 'Thay thế bằng cụm pin LFP cộng đồng kích hoạt dự phòng trong 20 mili-giây.',
        phenomenonExplanation:
          'Hiện tượng: Pin LFP chịu được hàng nghìn chu kỳ sạc không quá nhiệt, xả điện chỉ sau 20ms khi mất lưới và triệt tiêu 8% hao hụt truyền tải đường dài.',
        resolutionCallout: 'Mảng 2 thông suốt · Pin LFP dự phòng 20ms ổn định!',
        simStageIndex: 1,
        recommendedParamValue: 88,
      },
    ],
  },
  architecture_archive: {
    contextId: 'architecture_archive',
    towerDimensionTitle: 'Không gian V · Sảnh Cổ thư & La bàn Kiến trúc',
    eraLabel: 'Khu Bảo tồn Bản thảo Cổ Đại học',
    heroRoleTitle: 'Kiến trúc sư & Quản thủ Lưu trữ Di sản',
    bossPersonaTitle: 'Mê Cung Phương Hướng Không Gian',
    bossCrisisSummary:
      'Hệ thống phòng phục chế và hốc đọc cổ thư dễ gây lạc lối nếu mất mốc tọa độ từ sảnh chính.',
    arrivalNarrative:
      'Bạn đặt chân vào Sảnh Chính (Entrance Hall) của Khu Bản thảo Cổ! Hãy dùng la bàn định vị từng phân khu để bảo vệ cuộn giấy da nghìn năm.',
    phases: [
      {
        id: 'archive-north',
        index: 0,
        title: 'Mảng 1 · Định vị Cánh Bắc (Conservation Lab)',
        phenomenonProblem:
          'Vấn đề: Cần xác định đúng phòng thí nghiệm phục chế từ sảnh Entrance Hall trước khi chuyển cổ vật.',
        heroAction: 'Khóa kim la bàn về hướng Bắc thẳng từ Entrance Hall.',
        phenomenonExplanation:
          'Hiện tượng: Trên bản đồ kiến trúc chuẩn, Conservation Lab nằm ngay phía Bắc Entrance Hall để tách biệt quy trình phục chế giấy da cổ khỏi khu công cộng.',
        resolutionCallout: 'Mảng 1 thông suốt · Mở khóa Phòng Phục chế Bắc!',
        simStageIndex: 0,
        recommendedParamValue: 0,
      },
      {
        id: 'archive-east',
        index: 1,
        title: 'Mảng 2 · Cánh Đông & Đài Phun Nước',
        phenomenonProblem:
          'Vấn đề: Xác định vị trí khu đọc yên tĩnh (Reading Alcove) cạnh đài phun nước ở sân trong.',
        heroAction: 'Xoay góc quan sát 90° sang hướng Đông để kiểm tra điểm mốc đài phun nước.',
        phenomenonExplanation:
          'Hiện tượng: Hướng Đông cạnh đài phun nước sân trong là Reading Alcove — nơi bố trí bàn học yên tĩnh tránh tiếng ồn hóa chất từ phòng phục chế.',
        resolutionCallout: 'Mảng 2 thông suốt · Hoàn tất bản đồ Di sản!',
        simStageIndex: 1,
        recommendedParamValue: 90,
      },
    ],
  },
  marine_microplastics: {
    contextId: 'marine_microplastics',
    towerDimensionTitle: 'Không gian VI · Vịnh Cửa Sông & Tàu Khảo sát Vi nhựa',
    eraLabel: 'Chuyến Thực địa Hải dương học Ven bờ',
    heroRoleTitle: 'Nhà Hải dương học Thực địa',
    bossPersonaTitle: 'Lốc Xoáy Polymer Vô Hình',
    bossCrisisSummary:
      'Hạt vi nhựa dưới 5mm hòa lẫn vào dòng chảy cửa sông khiến mắt thường không thể định lượng.',
    arrivalNarrative:
      'Con tàu khảo sát đang tiến vào vùng hòa trộn cửa sông! Hãy triển khai lưới neuston manta và phân loại thành phần nhựa HDPE.',
    phases: [
      {
        id: 'marine-net',
        index: 0,
        title: 'Mảng 1 · Thu mẫu Bằng Lưới Manta',
        phenomenonProblem:
          'Vấn đề: Hạt polymer kích thước nhỏ hơn 5mm trôi nổi tầng mặt dễ lọt qua lưới thông thường.',
        heroAction: 'Hạ lưới neuston manta chuyên dụng rà tầng mặt ở tốc độ 3 hải lý/giờ.',
        phenomenonExplanation:
          'Hiện tượng: Miệng lưới chữ nhật của neuston manta lướt sát mặt nước cửa sông, gom chọn vẹn các mảnh polymer siêu nhỏ <5mm.',
        resolutionCallout: 'Mảng 1 thông suốt · Thu đủ mẫu lưới manta!',
        simStageIndex: 0,
        recommendedParamValue: 3,
      },
      {
        id: 'marine-hdpe',
        index: 1,
        title: 'Mảng 2 · Định danh Hạt Nhựa HDPE (>60%)',
        phenomenonProblem:
          'Vấn đề: Cần xác định loại nhựa chiếm tỷ trọng lớn nhất trong mẫu thu tại vùng cửa sông.',
        heroAction: 'Phân loại phổ để tách mảnh polyethylene mật độ cao (HDPE).',
        phenomenonExplanation:
          'Hiện tượng: Hơn 60% số hạt thu tại vùng hòa trộn cửa sông là nhựa HDPE, giúp khoanh vùng nguồn thải bao bì ven bờ.',
        resolutionCallout: 'Mảng 2 thông suốt · Giải mã nguồn thải HDPE!',
        simStageIndex: 1,
        recommendedParamValue: 4,
      },
    ],
  },
  laser_interferometry: {
    contextId: 'laser_interferometry',
    towerDimensionTitle: 'Không gian VII · Đường hầm Chân không Giao thoa kế',
    eraLabel: 'Phòng Thí nghiệm Vật lý Quang học Chính xác',
    heroRoleTitle: 'Nhà Vật lý Quang học Lượng tử',
    bossPersonaTitle: 'Nhiễu Nhiệt & Thăng Giáng Lượng Tử',
    bossCrisisSummary:
      'Biến dạng không gian nhỏ cỡ 10⁻²¹ đang bị nhấn chìm bởi rung động nhiệt và nhiễu photon.',
    arrivalNarrative:
      'Bạn đang đứng trong buồng chân không giao thoa kế laser! Hãy làm lạnh hệ treo gương sapphire và kích hoạt ánh sáng nén để đọc tín hiệu 10⁻²¹.',
    phases: [
      {
        id: 'laser-sapphire',
        index: 0,
        title: 'Mảng 1 · Hệ Treo Gương Sapphire Lạnh sâu',
        phenomenonProblem:
          'Vấn đề: Dao động nhiệt ở nhiệt độ phòng làm mờ biến dạng không gian cực nhỏ cỡ 10⁻²¹.',
        heroAction: 'Lắp hệ treo gương bằng tinh thể sapphire làm lạnh sâu (cryogenic sapphire).',
        phenomenonExplanation:
          'Hiện tượng: Hệ treo gương sapphire ở nhiệt độ siêu lạnh giảm mạnh sàn nhiễu nhiệt Brownian của nguyên tử gương phản xạ.',
        resolutionCallout: 'Mảng 1 thông suốt · Triệt tiêu nhiễu nhiệt gương!',
        simStageIndex: 0,
        recommendedParamValue: 9,
      },
      {
        id: 'laser-squeeze',
        index: 1,
        title: 'Mảng 2 · Bơm Ánh sáng Nén Lượng tử',
        phenomenonProblem:
          'Vấn đề: Ngay cả khi đã làm lạnh gương, nhiễu lượng tử của photon vẫn giới hạn độ nhạy đo.',
        heroAction: 'Bơm chùm ánh sáng nén (squeezed-light injection) vào cổng đầu ra giao thoa kế.',
        phenomenonExplanation:
          'Hiện tượng: Ánh sáng nén tái phân phối độ bất định lượng tử từ pha sang biên độ, hạ sàn nhiễu lượng tử khi quan sát tín hiệu yếu.',
        resolutionCallout: 'Mảng 2 thông suốt · Khóa tín hiệu 10⁻²¹!',
        simStageIndex: 1,
        recommendedParamValue: 12,
      },
    ],
  },
  general_academic: {
    contextId: 'general_academic',
    towerDimensionTitle: 'Không gian VIII · Thánh đường Giải mã Học thuật',
    eraLabel: 'Kho Lưu trữ Tri thức Liên ngành',
    heroRoleTitle: 'Học giả Giải mã Luận điểm',
    bossPersonaTitle: 'Kẻ Đánh Tráo Paraphrase',
    bossCrisisSummary:
      'Thông tin gây nhiễu và bẫy suy diễn đang che giấu câu bằng chứng thật sự trong văn bản.',
    arrivalNarrative:
      'Bạn bước vào không gian học thuật đa tầng! Hãy bóc tách từng luận điểm gốc, phân biệt sai sự thật với điều không nhắc tới để hóa giải thử thách.',
    phases: [
      {
        id: 'academic-claim',
        index: 0,
        title: 'Mảng 1 · Bóc tách Luận điểm Gốc',
        phenomenonProblem:
          'Vấn đề: Câu hỏi thường diễn đạt lại (paraphrase) từ vựng học thuật khiến người đọc bỏ sót câu neo.',
        heroAction: 'Đối chiếu động từ chính và từ định lượng giữa câu hỏi và đoạn văn.',
        phenomenonExplanation:
          'Hiện tượng: Định vị đúng câu nguyên văn trong Passage Codex giúp kiểm chứng xem mệnh đề được xác nhận (TRUE), bị bác bỏ (FALSE) hay không nhắc tới (NOT GIVEN).',
        resolutionCallout: 'Mảng 1 thông suốt · Khóa mạch lập luận gốc!',
        simStageIndex: 0,
        recommendedParamValue: 65,
      },
      {
        id: 'academic-synthesis',
        index: 1,
        title: 'Mảng 2 · Tổng hợp Bằng chứng Trực diện',
        phenomenonProblem:
          'Vấn đề: Các từ chuyển ý tương phản (however, while, rather than) thường đảo ngược hoàn toàn kết luận.',
        heroAction: 'Kết nối quan hệ nguyên nhân – kết quả để rút đúng từ khóa đáp án.',
        phenomenonExplanation:
          'Hiện tượng: Nắm chắc cấu trúc tương phản và giới hạn số từ (Max Words) giúp triệt tiêu 100% bẫy nhiễu của giám khảo IELTS.',
        resolutionCallout: 'Mảng 2 thông suốt · Phá giải cấu trúc đề thi!',
        simStageIndex: 1,
        recommendedParamValue: 90,
      },
    ],
  },
};

export function getDimensionChapter(contextId: TopicContextId): DimensionChapter {
  return DIMENSION_CHAPTERS[contextId];
}

export function getDimensionChapterForSpec(spec: LevelSpec): DimensionChapter {
  const profile = classifyTopicContext(spec);
  return DIMENSION_CHAPTERS[profile.id];
}

export function resolveDimensionProgress(
  spec: LevelSpec,
  heroId: HeroId,
  currentQuestionIndex: number,
  attempts: readonly { readonly questionId: string; readonly isCorrect: boolean }[]
): ActiveDimensionState & {
  readonly heroSpeakerName: string;
  readonly activeHookLine: string;
} {
  const chapter = getDimensionChapterForSpec(spec);
  const phaseCount = chapter.phases.length;
  const totalQuestions = Math.max(1, spec.questions.length);

  const clampedQIdx = Math.max(0, Math.min(totalQuestions - 1, currentQuestionIndex));
  const rawPhaseIdx = Math.floor((clampedQIdx * phaseCount) / totalQuestions);
  const activePhaseIndex = Math.max(0, Math.min(phaseCount - 1, rawPhaseIdx));
  const activePhase = chapter.phases[activePhaseIndex] ?? chapter.phases[0];
  if (!activePhase) {
    throw new Error(`Dimension chapter "${chapter.contextId}" has no phases.`);
  }

  // Count how many distinct phases have at least one correct resolution (or completed question index progression)
  const resolvedSet = new Set<string>();
  attempts.forEach((attempt) => {
    if (!attempt.isCorrect) return;
    const qIdx = spec.questions.findIndex((q) => q.id === attempt.questionId);
    if (qIdx < 0) return;
    const pIdx = Math.max(0, Math.min(phaseCount - 1, Math.floor((qIdx * phaseCount) / totalQuestions)));
    const phase = chapter.phases[pIdx];
    if (phase) {
      resolvedSet.add(phase.id);
    }
  });

  const heroSpeakerName = HERO_DISPLAY[heroId];
  return {
    chapter,
    activePhaseIndex,
    activePhase,
    resolvedPhaseCount: resolvedSet.size,
    resolvedPhaseIds: [...resolvedSet],
    heroSpeakerName,
    activeHookLine: `${heroSpeakerName} (${chapter.heroRoleTitle}): ${activePhase.phenomenonProblem}`,
  };
}
