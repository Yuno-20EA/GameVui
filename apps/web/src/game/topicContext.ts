import type { LevelSpec } from '@ielts-quest/shared';

export type TopicContextId =
  | 'shinkansen_maglev'
  | 'urban_ecology'
  | 'cognitive_neuro'
  | 'energy_climate'
  | 'architecture_archive'
  | 'marine_microplastics'
  | 'laser_interferometry'
  | 'general_academic';

export interface TopicStageInfo {
  readonly id: string;
  readonly label: string;
  readonly caption: string;
  readonly mechanismNotes: readonly string[];
}

export interface TopicContextProfile {
  readonly id: TopicContextId;
  readonly domainLabel: string;
  readonly arenaBadge: string;
  readonly summary: string;
  readonly accentHex: number;
  readonly secondaryHex: number;
  readonly sliderLabel: string;
  readonly sliderUnit: string;
  readonly sliderMin: number;
  readonly sliderMax: number;
  readonly sliderDefault: number;
  readonly stages: readonly TopicStageInfo[];
  readonly dynamicConcepts: readonly string[];
}

export interface TopicTelemetryReadout {
  readonly primaryMetricLabel: string;
  readonly primaryMetricValue: string;
  readonly secondaryMetricLabel: string;
  readonly secondaryMetricValue: string;
  readonly statusLabel: string;
}

const CONTEXT_DEFINITIONS: Readonly<
  Record<TopicContextId, Omit<TopicContextProfile, 'dynamicConcepts'>>
> = {
  shinkansen_maglev: {
    id: 'shinkansen_maglev',
    domainLabel: 'Công nghệ Tàu Cao tốc Shinkansen & Maglev',
    arenaBadge: 'JR Engineering Lab · Aerodynamics & Electromagnetism',
    summary:
      'Mô phỏng quy trình chế tạo thân hợp kim nhôm siêu nhẹ, mũi tàu khí động học giảm sóng áp suất đường hầm và cơ chế nâng – đẩy bằng từ trường siêu dẫn.',
    accentHex: 0x38bdf8,
    secondaryHex: 0xfbbf24,
    sliderLabel: 'Tốc độ & Cường độ Từ trường',
    sliderUnit: 'km/h',
    sliderMin: 0,
    sliderMax: 500,
    sliderDefault: 320,
    stages: [
      {
        id: 'manufacturing',
        label: '1. Chế tạo & Khí động học',
        caption:
          'Thân tàu đùn hợp kim nhôm 2 lớp giảm 30% khối lượng; mũi dài 15m mô phỏng mỏ chim bói cá triệt tiêu tiếng nổ âm thanh khi vào hầm.',
        mechanismNotes: [
          'Hàn ma sát khuấy (FSW) nối tấm nhôm rỗng liền khối, chịu rung chấn động đất.',
          'Mũi "duck-bill" nén mượt dòng khí qua khe hẹp đường hầm, giảm sóng micro-pressure.',
        ],
      },
      {
        id: 'maglev',
        label: '2. Cơ chế Từ trường & Đẩy điện từ',
        caption:
          'Nam châm siêu dẫn trên tàu làm lạnh bằng heli lỏng (-269°C) tương tác với cuộn dây dẫn hướng đổi cực liên tục, nâng tàu cách ray 10 cm.',
        mechanismNotes: [
          'Từ tốc độ 150 km/h trở lên, cuộn dây hình số 8 tạo lực nâng từ (Maglev) triệt tiêu hoàn toàn ma sát lăn.',
          'Động cơ đồng bộ tuyến tính (LSM) luân phiên đảo cực N–S kéo và đẩy đoàn tàu đạt 500 km/h.',
        ],
      },
    ],
  },
  urban_ecology: {
    id: 'urban_ecology',
    domainLabel: 'Sinh thái Đô thị & Hành vi Động vật',
    arenaBadge: 'Bio-Acoustic Canopy · Noise & Corridors',
    summary:
      'Mô phỏng tác động của tiếng ồn giao thông tần số thấp lên tiếng hót của chim và vai trò của hành lang cây xanh nối liền các công viên đô thị.',
    accentHex: 0x34d399,
    secondaryHex: 0x38bdf8,
    sliderLabel: 'Mật độ Tiếng ồn Đô thị',
    sliderUnit: 'dB',
    sliderMin: 40,
    sliderMax: 95,
    sliderDefault: 72,
    stages: [
      {
        id: 'acoustics',
        label: '1. Dịch chuyển Tần số Âm thanh',
        caption:
          'Khi tiếng ồn xe cộ tần số thấp tăng cao, chim đô thị nâng cao tần số hót hoặc chuyển sang hót vào ban đêm yên tĩnh hơn.',
        mechanismNotes: [
          'Sóng âm giao thông tập trung ở dải 1–2 kHz gây nhiễu tín hiệu giao tiếp.',
          'Chim điều chỉnh cao độ lên 3.5–5 kHz để tín hiệu vượt qua tiếng ồn nền.',
        ],
      },
      {
        id: 'corridors',
        label: '2. Hành lang Cây xanh Kết nối',
        caption:
          'Các dải cây xanh liên tục giúp chim di chuyển, tìm thức ăn và tránh cô lập sinh cảnh giữa các tòa nhà kính và bê tông.',
        mechanismNotes: [
          'Công viên tách biệt làm giảm tỷ lệ sống sót của quần thể chim nhỏ.',
          'Hành lang thực vật tạo tuyến bay an toàn và nguồn vật liệu làm tổ.',
        ],
      },
    ],
  },
  cognitive_neuro: {
    id: 'cognitive_neuro',
    domainLabel: 'Khoa học Thần kinh & Tải Nhận thức',
    arenaBadge: 'Cortical Synapse Lab · Neural Plasticity',
    summary:
      'Mô phỏng cách áp lực trí nhớ làm việc kéo dài làm suy giảm tính ổn định khi ra quyết định kinh tế và cơ chế truyền tín hiệu cục bộ ở vỏ não.',
    accentHex: 0xa78bfa,
    secondaryHex: 0x38bdf8,
    sliderLabel: 'Cường độ Tải Nhận thức (N-back)',
    sliderUnit: '%',
    sliderMin: 10,
    sliderMax: 100,
    sliderDefault: 65,
    stages: [
      {
        id: 'fatigue',
        label: '1. Biến thiên Quyết định khi Mệt mỏi',
        caption:
          'Mệt mỏi nhận thức sau 90 phút tác vụ N-back không khiến người tham gia chọn phương án an toàn hơn mà làm tăng tính thất thường (choice variability).',
        mechanismNotes: [
          'Nhóm đối chứng xem phim tài liệu thiên nhiên giữ đường chọn rủi ro ổn định.',
          'Nhóm quá tải vỏ não trước trán dao động mạnh qua từng lượt thử.',
        ],
      },
      {
        id: 'plasticity',
        label: '2. Cơ chế Học Cục bộ STDP',
        caption:
          'Khác với thuật toán backpropagation truyền ngược toàn cục, synapse sinh học điều chỉnh trọng số tại chỗ dựa vào độ lệch thời gian xung thần kinh.',
        mechanismNotes: [
          'Tín hiệu dự đoán đi từ trên xuống (top-down) đối chiếu sai số cảm giác từ dưới lên.',
          'Không cần đối xứng thời gian hay truyền tín hiệu phi cục bộ giữa các lớp.',
        ],
      },
    ],
  },
  energy_climate: {
    id: 'energy_climate',
    domainLabel: 'Năng lượng Tái tạo & Hệ sinh thái Khí hậu',
    arenaBadge: 'Eco-Grid Telemetry · Carbon & Storage',
    summary:
      'Mô phỏng cân bằng cung–cầu lưới điện năng lượng tái tạo, lưu trữ pin ban đêm và chu trình hấp thụ carbon trong hệ sinh thái tự nhiên.',
    accentHex: 0x10b981,
    secondaryHex: 0xf59e0b,
    sliderLabel: 'Công suất Nguồn Tái tạo',
    sliderUnit: '%',
    sliderMin: 10,
    sliderMax: 100,
    sliderDefault: 70,
    stages: [
      {
        id: 'generation',
        label: '1. Thu nhận Năng lượng & Lưu trữ',
        caption:
          'Các tấm pin mặt trời và tua-bin gió nạp năng lượng vào hệ thống lưu trữ cộng đồng để duy trì điện ổn định suốt ban đêm.',
        mechanismNotes: [
          'Biến động thời tiết được bù trừ bằng cụm pin điều phối tải thông minh.',
          'Giảm phụ thuộc nhiên liệu hóa thạch ở lưới điện vi mô (microgrids).',
        ],
      },
      {
        id: 'cycle',
        label: '2. Bảo tồn & Hấp thụ Carbon',
        caption:
          'Đất than bùn, rừng ven biển và sáng kiến cộng đồng giữ vai trò bể chứa carbon tự nhiên và bảo vệ đa dạng sinh học.',
        mechanismNotes: [
          'Phục hồi vùng đất ngập nước giúp giảm phát thải khí nhà kính dài hạn.',
          'Tự động hóa xanh đòi hỏi quy hoạch chuyển dịch việc làm song song.',
        ],
      },
    ],
  },
  architecture_archive: {
    id: 'architecture_archive',
    domainLabel: 'Kiến trúc Không gian & Bảo tồn Di sản',
    arenaBadge: 'Spatial Blueprint · Orientation & Mapping',
    summary:
      'Mô phỏng sơ đồ mặt bằng định hướng Bắc–Nam–Đông–Tây, phân khu phòng bảo quản tài liệu cổ và luồng di chuyển của khách tham quan.',
    accentHex: 0x0ea5e9,
    secondaryHex: 0xfbbf24,
    sliderLabel: 'Góc Định hướng La bàn',
    sliderUnit: '°',
    sliderMin: 0,
    sliderMax: 360,
    sliderDefault: 0,
    stages: [
      {
        id: 'orientation',
        label: '1. Bản đồ Định vị Không gian',
        caption:
          'Đối chiếu trực tiếp hướng Bắc (Conservation Lab), hướng Đông cạnh đài phun nước (Reading Alcove) và sảnh chính.',
        mechanismNotes: [
          'Luôn xác định điểm mốc gốc (Entrance Hall) trước khi đọc hướng rẽ.',
          'Phân biệt giới từ vị trí: directly north of, beside, opposite.',
        ],
      },
      {
        id: 'preservation',
        label: '2. Quy trình Bảo quản Cổ vật',
        caption:
          'Kiểm soát độ ẩm và ánh sáng trong phòng phục chế giúp bảo vệ cuộn giấy da cổ khỏi oxy hóa.',
        mechanismNotes: [
          'Khu vực đọc yên tĩnh tách biệt khỏi phòng thí nghiệm xử lý hóa chất.',
          'Đường dẫn tham quan một chiều tránh ùn tắc tại sảnh trưng bày.',
        ],
      },
    ],
  },
  marine_microplastics: {
    id: 'marine_microplastics',
    domainLabel: 'Hải dương học & Thu mẫu Vi nhựa Biển',
    arenaBadge: 'Estuarine Plume Lab · Manta Net & Polymer Assay',
    summary:
      'Mô phỏng hành trình thu gom hạt vi nhựa (<5mm) bằng lưới neuston manta tại vùng cửa sông và phân loại tỷ lệ nhựa HDPE.',
    accentHex: 0x06b6d4,
    secondaryHex: 0xf59e0b,
    sliderLabel: 'Tốc độ Kéo Lưới Manta',
    sliderUnit: 'knots',
    sliderMin: 1,
    sliderMax: 6,
    sliderDefault: 3,
    stages: [
      {
        id: 'trawl',
        label: '1. Kéo Lưới Neuston Manta',
        caption:
          'Lưới manta rà sát mặt nước vùng cửa sông để lọc tách các mảnh polymer nhỏ hơn 5 milimét.',
        mechanismNotes: [
          'Miệng lưới dẹt giữ độ sâu ổn định tại tầng mặt nơi vi nhựa trôi nổi.',
          'Tốc độ kéo vừa phải tránh rách lưới và thất thoát mẫu hạt <5mm.',
        ],
      },
      {
        id: 'spectroscopy',
        label: '2. Phân tích Polymer HDPE',
        caption:
          'Hơn 60% hạt thu được tại vùng hòa trộn cửa sông là nhựa polyethylene mật độ cao (HDPE).',
        mechanismNotes: [
          'Định danh quang phổ tách biệt mảnh HDPE khỏi trầm tích hữu cơ tự nhiên.',
          'Lập bản đồ mật độ vi nhựa phục vụ bảo tồn hệ sinh thái ven bờ.',
        ],
      },
    ],
  },
  laser_interferometry: {
    id: 'laser_interferometry',
    domainLabel: 'Quang học Lượng tử & Giao thoa kế Laser',
    arenaBadge: 'Cryogenic Vacuum Tunnel · Strain 10⁻²¹',
    summary:
      'Mô phỏng hệ thống gương sapphire làm lạnh sâu và chùm ánh sáng nén (squeezed-light) triệt tiêu nhiễu nhiệt – lượng tử khi đo biến dạng không gian.',
    accentHex: 0x818cf8,
    secondaryHex: 0x22d3ee,
    sliderLabel: 'Độ Ổn định Nén Ánh sáng (Squeezing)',
    sliderUnit: 'dB',
    sliderMin: 0,
    sliderMax: 15,
    sliderDefault: 10,
    stages: [
      {
        id: 'suspension',
        label: '1. Treo Gương Sapphire Lạnh sâu',
        caption:
          'Hệ thống treo gương bằng tinh thể sapphire làm lạnh sâu giúp giảm nhiễu dao động nhiệt trên bề mặt phản xạ.',
        mechanismNotes: [
          'Cần đo biến dạng không gian cực vi mô cỡ 10⁻²¹.',
          'Vật liệu sapphire giữ độ cứng cơ học cao và tản nhiệt vượt trội ở nhiệt độ cryogenic.',
        ],
      },
      {
        id: 'squeezed_light',
        label: '2. Bơm Ánh sáng Nén Lượng tử',
        caption:
          'Bơm trạng thái ánh sáng nén (squeezed-light injection) hạ sàn nhiễu lượng tử khi chùm laser giao thoa.',
        mechanismNotes: [
          'Giảm thăng giáng pha của photon tại đầu dò quang học.',
          'Nâng rõ rệt tỷ số tín hiệu trên nhiễu (SNR) cho phép quan sát sóng cực yếu.',
        ],
      },
    ],
  },
  general_academic: {
    id: 'general_academic',
    domainLabel: 'Phân tích Ngữ cảnh Học thuật Tổng hợp',
    arenaBadge: 'Concept Nexus · Cause & Evidence Flow',
    summary:
      'Trực quan hóa mạch lập luận, quan hệ nguyên nhân – kết quả và luận điểm cốt lõi rút trích trực tiếp từ văn bản bài thi.',
    accentHex: 0x38bdf8,
    secondaryHex: 0xa78bfa,
    sliderLabel: 'Độ sâu Phân tích Luận điểm',
    sliderUnit: '%',
    sliderMin: 20,
    sliderMax: 100,
    sliderDefault: 60,
    stages: [
      {
        id: 'structure',
        label: '1. Cấu trúc Luận điểm & Bằng chứng',
        caption:
          'Tách ý chủ đạo từng đoạn khỏi các chi tiết ví dụ phụ để định vị nhanh đáp án theo chuẩn IELTS.',
        mechanismNotes: [
          'Xác định từ khóa chuyển ý tương phản (however, while, contrary to).',
          'Đối chiếu paraphrase giữa câu hỏi và câu chứa bằng chứng.',
        ],
      },
      {
        id: 'synthesis',
        label: '2. Liên kết Khái niệm Trọng tâm',
        caption:
          'Tổng hợp các khái niệm học thuật chính của chủ đề nhằm nắm bức tranh toàn cảnh trước khi trả lời.',
        mechanismNotes: [
          'Phân biệt thông tin sai lệch hoàn toàn (FALSE) với thông tin không nhắc tới (NOT GIVEN).',
          'Chú ý từ định lượng (most, all, rarely) dễ làm đảo nghĩa mệnh đề.',
        ],
      },
    ],
  },
};

function extractKeyConcepts(spec: LevelSpec): readonly string[] {
  const sentences = spec.sourceText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^\[[^\]]+\]\s*/, '').trim())
    .filter((s) => s.length > 24);

  return sentences.slice(0, 3).map((s) => (s.length > 88 ? `${s.slice(0, 85).trim()}...` : s));
}

/**
 * Inspects a LevelSpec's title and source text to select the matching domain simulation context.
 */
export function classifyTopicContext(spec: LevelSpec): TopicContextProfile {
  const haystack = `${spec.title} ${spec.sourceText}`.toLowerCase();

  let contextId: TopicContextId = 'general_academic';
  if (
    /\b(shinkansen|maglev|bullet train|magnetic|levitation|superconducting|guideway|railway|locomotive)\b/.test(
      haystack
    )
  ) {
    contextId = 'shinkansen_maglev';
  } else if (
    /\b(birds|songbird|avian|green corridors|noise pollution|urban parks|nest)\b/.test(haystack)
  ) {
    contextId = 'urban_ecology';
  } else if (
    /\b(cognitive|fatigue|n-back|neural|cortical|synaptic|plasticity|backpropagation|brain|decision-making)\b/.test(
      haystack
    )
  ) {
    contextId = 'cognitive_neuro';
  } else if (
    /\b(conservation lab|manuscripts|entrance hall|courtyard|alcove|library|wing|north of|vault)\b/.test(
      haystack
    )
  ) {
    contextId = 'architecture_archive';
  } else if (
    /\b(microplastics|neuston|manta nets|polyethylene|estuarine|polymers)\b/.test(haystack)
  ) {
    contextId = 'marine_microplastics';
  } else if (
    /\b(interferometers|interferometry|sapphire|squeezed-light|quantum noise|spatial strains)\b/.test(
      haystack
    )
  ) {
    contextId = 'laser_interferometry';
  } else if (
    /\b(solar|microgrid|climate|environmental|renewable|peatland|wetland|carbon|automation|energy)\b/.test(
      haystack
    )
  ) {
    contextId = 'energy_climate';
  }

  const base = CONTEXT_DEFINITIONS[contextId];
  return {
    ...base,
    summary: spec.topicSummary ?? base.summary,
    dynamicConcepts: extractKeyConcepts(spec),
  };
}

/**
 * Computes deterministic simulation readouts for the active context slider value.
 */
export function computeTopicTelemetry(
  contextId: TopicContextId,
  sliderValue: number
): TopicTelemetryReadout {
  switch (contextId) {
    case 'shinkansen_maglev': {
      const speed = Math.max(0, Math.min(500, Math.round(sliderValue)));
      const levitating = speed >= 150;
      const gapMm = levitating ? Math.round(70 + ((speed - 150) / 350) * 35) : 0;
      const coilHz = Math.round(speed * 0.42);
      return {
        primaryMetricLabel: 'Khe hở Từ trường',
        primaryMetricValue: levitating ? `${String(gapMm)} mm (Nâng nổi)` : '0 mm (Bánh lăn)',
        secondaryMetricLabel: 'Tần số Đảo cực Cuộn dây',
        secondaryMetricValue: `${String(coilHz)} Hz`,
        statusLabel: levitating
          ? 'MAGLEV ACTIVE · Không ma sát cơ học'
          : 'LAUNCH WHEEL · Đang tăng tốc lên 150 km/h',
      };
    }
    case 'urban_ecology': {
      const db = Math.max(40, Math.min(95, Math.round(sliderValue)));
      const pitchKhz = (2.2 + ((db - 40) / 55) * 2.6).toFixed(1);
      const nocturnalShift = db >= 70 ? 'Cao (Hót ban đêm)' : 'Trung bình';
      return {
        primaryMetricLabel: 'Tần số Chim hót',
        primaryMetricValue: `${pitchKhz} kHz`,
        secondaryMetricLabel: 'Dịch chuyển Giờ hót',
        secondaryMetricValue: nocturnalShift,
        statusLabel: db >= 75 ? 'HIGH NOISE · Cần hành lang cây xanh' : 'BALANCED HABITAT',
      };
    }
    case 'cognitive_neuro': {
      const load = Math.max(10, Math.min(100, Math.round(sliderValue)));
      const variancePct = Math.round(12 + load * 0.68);
      const modeLabel = load >= 70 ? 'Dao động cao (Mệt mỏi)' : 'Ổn định';
      return {
        primaryMetricLabel: 'Biến thiên Lựa chọn',
        primaryMetricValue: `±${String(variancePct)}%`,
        secondaryMetricLabel: 'Trạng thái Vỏ não',
        secondaryMetricValue: modeLabel,
        statusLabel: load >= 70 ? 'COGNITIVE FATIGUE · Sai lệch nhất quán' : 'OPTIMAL FOCUS',
      };
    }
    case 'energy_climate': {
      const output = Math.max(10, Math.min(100, Math.round(sliderValue)));
      const reserveHrs = Math.round(output * 0.14);
      const co2Saved = Math.round(output * 1.8);
      return {
        primaryMetricLabel: 'Dự trữ Ban đêm',
        primaryMetricValue: `${String(reserveHrs)} giờ`,
        secondaryMetricLabel: 'Giảm phát thải CO₂',
        secondaryMetricValue: `${String(co2Saved)} tấn/năm`,
        statusLabel: output >= 50 ? 'GRID BALANCED · Lưu trữ đủ tải' : 'LOW RESERVE · Cần bù tải',
      };
    }
    case 'architecture_archive': {
      const angle = ((Math.round(sliderValue) % 360) + 360) % 360;
      const bearing =
        angle >= 315 || angle < 45
          ? 'Bắc (Conservation Lab)'
          : angle < 135
            ? 'Đông (Reading Alcove)'
            : angle < 225
              ? 'Nam (Entrance Hall)'
              : 'Tây (Exhibit Wing)';
      return {
        primaryMetricLabel: 'Hướng Quan sát',
        primaryMetricValue: `${String(angle)}°`,
        secondaryMetricLabel: 'Phân khu Trước mặt',
        secondaryMetricValue: bearing,
        statusLabel: 'SPATIAL LOCK · Định vị chuẩn bản đồ',
      };
    }
    case 'marine_microplastics': {
      const knots = Math.max(1, Math.min(6, Math.round(sliderValue)));
      const sampleRate = Math.round(knots * 140);
      return {
        primaryMetricLabel: 'Lưu lượng Lọc Manta',
        primaryMetricValue: `${String(sampleRate)} L/phút`,
        secondaryMetricLabel: 'Tỷ lệ Nhựa HDPE',
        secondaryMetricValue: '> 60% mẫu (<5mm)',
        statusLabel: knots <= 4 ? 'CLEAN TRAWL · Thu mẫu chuẩn cửa sông' : 'HIGH TURBULENCE',
      };
    }
    case 'laser_interferometry': {
      const db = Math.max(0, Math.min(15, Math.round(sliderValue)));
      const sensitivity = db >= 8 ? '10⁻²¹ Strain' : '10⁻²⁰ Strain';
      return {
        primaryMetricLabel: 'Ngưỡng Đo Biến dạng',
        primaryMetricValue: sensitivity,
        secondaryMetricLabel: 'Suy giảm Nhiễu Lượng tử',
        secondaryMetricValue: `-${String(db)} dB`,
        statusLabel: db >= 8 ? 'QUANTUM LOCK · Nén nhiễu tối ưu' : 'THERMAL BASELINE',
      };
    }
    case 'general_academic': {
      const depth = Math.max(20, Math.min(100, Math.round(sliderValue)));
      const precision = Math.round(55 + depth * 0.42);
      return {
        primaryMetricLabel: 'Độ phủ Bằng chứng',
        primaryMetricValue: `${String(precision)}%`,
        secondaryMetricLabel: 'Cấp độ Đối chiếu',
        secondaryMetricValue: depth >= 70 ? 'Chuyên sâu' : 'Cơ bản',
        statusLabel: 'EVIDENCE SCAN · Khớp mệnh đề nguyên văn',
      };
    }
  }
}
