import type { LevelSpec, QuestionType, Skill } from '@ielts-quest/shared';
import type { HeroId } from '../managers/EventBus.js';
import type { TopicContextId } from './topicContext.js';

export type BadgeId =
  | 'first_clear'
  | 'shinkansen_engineer'
  | 'combo_master_5'
  | 'focus_scholar'
  | 'band_7_climber'
  | 'multi_skill_adept';

export interface BadgeDefinition {
  readonly id: BadgeId;
  readonly name: string;
  readonly description: string;
  readonly criteria: string;
}

export const BADGE_CATALOG: readonly BadgeDefinition[] = [
  {
    id: 'first_clear',
    name: 'First Gatekeeper',
    description: 'Mở khóa cổng thoát đầu tiên trong tháp Band IELTS.',
    criteria: 'Hoàn thành 1 màn chơi bất kỳ',
  },
  {
    id: 'shinkansen_engineer',
    name: 'Shinkansen & Maglev Engineer',
    description: 'Làm chủ quy trình hàn FSW, mũi chim bói cá và lực nâng từ siêu dẫn.',
    criteria: 'Hoàn thành màn Shinkansen Forge hoặc Sound Hall',
  },
  {
    id: 'combo_master_5',
    name: 'Arcane Combo Sovereign',
    description: 'Duy trì chuỗi phản xạ chính xác 5 câu liên tiếp không gãy nhịp.',
    criteria: 'Đạt Combo x5 trong một màn chơi',
  },
  {
    id: 'focus_scholar',
    name: 'Focus Mode Scholar',
    description: 'Hoàn thành bài tập trọn vẹn trong chế độ tập trung và chấm hàng loạt.',
    criteria: 'Nộp và vượt qua 1 màn ở Focus Mode',
  },
  {
    id: 'band_7_climber',
    name: 'Band 7.0+ Pathfinder',
    description: 'Chạm ngưỡng hiệu suất học thuật Band 7.0 trở lên.',
    criteria: 'Đạt ước lượng Band >= 7.0 ở bất kỳ màn nào',
  },
  {
    id: 'multi_skill_adept',
    name: 'Multi-Skill Polymath',
    description: 'Chinh phục thử thách ở nhiều kỹ năng IELTS khác nhau.',
    criteria: 'Hoàn thành ít nhất 2 kỹ năng khác nhau',
  },
];

export interface TopicStoryBeat {
  readonly chapterTitle: string;
  readonly introHook: string;
  readonly stageActions: readonly [string, string];
  readonly hitReactions: readonly string[];
  readonly hurtReaction: string;
}

export interface ComboBonusInfo {
  readonly multiplier: number;
  readonly label: string;
  readonly boltTintHex: number;
}

export interface MistakeVaultEntry {
  readonly key: string;
  readonly questTitle: string;
  readonly skill: Skill;
  readonly questionId: string;
  readonly prompt: string;
  readonly type: QuestionType;
  readonly userAnswer: string;
  readonly expectedAnswer: string;
  readonly evidenceRef: string;
  readonly exactQuote: string;
  readonly explanation: string;
  readonly mistakeTip: string;
  readonly recordedAt: string;
}

const HERO_PREFIX: Readonly<Record<HeroId, string>> = {
  lexi: 'Lexi',
  veritus: 'Veritus',
  echo: 'Echo',
};

const TOPIC_STORIES: Readonly<Record<TopicContextId, TopicStoryBeat>> = {
  shinkansen_maglev: {
    chapterTitle: 'Xưởng Chế tạo Tokaido & Đường ray Maglev',
    introHook:
      'Khoang thử nghiệm JR vừa kích hoạt! Điều chỉnh tốc độ từ trường và nối hàn FSW để vượt qua Heading Golem.',
    stageActions: [
      'Kích hoạt tia hàn ma sát khuấy (FSW) gia cố vỏ nhôm 2 lớp & định hướng luồng khí mũi tàu!',
      'Nạp heli lỏng -269°C vào cuộn siêu dẫn, kích xung nâng từ trường 10 cm khỏi đường ray!',
    ],
    hitReactions: [
      'Mối hàn FSW khít hoàn hảo — giảm 30% khối lượng toa!',
      'Mũi chim bói cá xé mượt sóng áp suất đường hầm (-40% boom)!',
      'Sóng từ LSM đảo cực chuẩn xác — tàu Maglev bứt tốc!',
    ],
    hurtReaction: 'Nhiễu từ đường hầm! Sóng áp suất dội ngược về phía bạn.',
  },
  urban_ecology: {
    chapterTitle: 'Vòm Cây Đô thị & Hành lang Âm thanh',
    introHook:
      'Tiếng ồn giao thông đang át tiếng hót của đàn chim. Hãy kết nối hành lang cây xanh và giải mã bằng chứng!',
    stageActions: [
      'Điều chỉnh tần số sóng âm giúp tín hiệu chim hót vượt trên dải ồn xe cộ!',
      'Mở rộng hành lang thực vật nối liền hai công viên đô thị!',
    ],
    hitReactions: [
      'Âm sắc vượt nhiễu thành công — đàn chim định vị rõ tuyến bay!',
      'Hành lang xanh thông suốt giữa các tòa nhà kính!',
    ],
    hurtReaction: 'Tiếng ồn tần số thấp gây nhiễu làm lệch phán đoán!',
  },
  cognitive_neuro: {
    chapterTitle: 'Phòng Thí nghiệm Vỏ não & Synapse Cục bộ',
    introHook:
      'Mạch N-back đang tăng tải trí nhớ làm việc. Giữ sự tỉnh táo trước các bẫy nhiễu nhận thức!',
    stageActions: [
      'Cân bằng ngưỡng mệt mỏi nhận thức để ổn định đường chọn rủi ro!',
      'Kích hoạt xung STDP cục bộ truyền tín hiệu qua các nút synapse!',
    ],
    hitReactions: [
      'Xung synapse khớp pha chính xác — giữ vững độ ổn định!',
      'Loại bỏ bẫy mệt mỏi nhận thức ở vỏ não trước trán!',
    ],
    hurtReaction: 'Quá tải trí nhớ làm việc khiến phán đoán dao động!',
  },
  energy_climate: {
    chapterTitle: 'Trạm Điều phối Năng lượng Tái tạo & Carbon',
    introHook:
      'Mặt trời sắp lặn trên lưới điện vi mô. Nạp đầy cụm pin LFP và giữ cân bằng phát thải!',
    stageActions: [
      'Điều hướng quang năng mặt trời nạp vào hệ thống lưu trữ ban đêm!',
      'Kích hoạt chu trình hấp thụ carbon bảo vệ vùng đất than bùn!',
    ],
    hitReactions: [
      'Cụm pin lưu trữ đạt ngưỡng tối ưu — chuyển mạch trong 20 ms!',
      'Bể chứa carbon tự nhiên được khóa an toàn!',
    ],
    hurtReaction: 'Sụt áp lưới điện vi mô do bỏ sót chi tiết điều phối!',
  },
  architecture_archive: {
    chapterTitle: 'Sảnh Lưu trữ Cổ thư & La bàn Không gian',
    introHook:
      'Bạn đang đứng tại Entrance Hall. Quan sát kỹ hướng Bắc–Đông–Tây trên sơ đồ để mở khóa các phòng!',
    stageActions: [
      'Xoay la bàn định vị chính xác phòng Bảo quản ở phía Bắc!',
      'Kiểm soát độ ẩm và luồng tham quan bảo vệ cuộn giấy da cổ!',
    ],
    hitReactions: [
      'Định vị chuẩn xác tọa độ cánh Bắc trên bản đồ!',
      'Khóa niêm phong độ ẩm cho kho lưu trữ cổ vật!',
    ],
    hurtReaction: 'Lệch hướng la bàn không gian so với mốc Entrance Hall!',
  },
  marine_microplastics: {
    chapterTitle: 'Vịnh Cửa Sông & Tàu Khảo sát Vi nhựa',
    introHook:
      'Con tàu khảo sát đang đi qua vùng hòa trộn cửa sông. Hạ lưới manta thu mẫu hạt <5mm và tách phổ HDPE!',
    stageActions: [
      'Hạ lưới neuston manta tầng mặt ở vận tốc 3 hải lý/giờ để lọc hạt vi nhựa!',
      'Quét phổ phân tách hạt polyethylene mật độ cao (HDPE >60%)!',
    ],
    hitReactions: [
      'Thu trọn vẹn mảnh polymer <5mm vào túi mẫu neuston manta!',
      'Định danh chính xác tỷ trọng >60% hạt nhựa HDPE tại cửa sông!',
    ],
    hurtReaction: 'Dòng chảy rối cửa sông làm trôi mẫu hạt polymer nhỏ!',
  },
  laser_interferometry: {
    chapterTitle: 'Đường hầm Chân không Giao thoa kế Laser',
    introHook:
      'Buồng chân không đang đo biến dạng không gian cỡ 10⁻²¹. Làm lạnh hệ treo sapphire và nén nhiễu lượng tử!',
    stageActions: [
      'Hạ nhiệt hệ treo gương sapphire sâu xuống mức cryogenic triệt tiêu nhiễu nhiệt!',
      'Bơm chùm ánh sáng nén (squeezed-light) hạ sàn nhiễu photon!',
    ],
    hitReactions: [
      'Nhiễu nhiệt trên gương sapphire đã được triệt tiêu!',
      'Ánh sáng nén khóa tín hiệu giao thoa cực yếu 10⁻²¹ thành công!',
    ],
    hurtReaction: 'Thăng giáng nhiệt và photon che khuất vạch giao thoa!',
  },
  general_academic: {
    chapterTitle: 'Thánh đường Giải mã Ngữ cảnh Học thuật',
    introHook:
      'Phân tách luận điểm chủ đạo khỏi chi tiết gây nhiễu để làm chủ từng câu bằng chứng.',
    stageActions: [
      'Quét cấu trúc đoạn văn và đánh dấu các từ chuyển ý tương phản!',
      'Liên kết luận điểm gốc với cụm paraphrase chuẩn IELTS!',
    ],
    hitReactions: [
      'Neo chính xác câu bằng chứng trong Passage Codex!',
      'Bóc tách thành công cấu trúc paraphrase của đề thi!',
    ],
    hurtReaction: 'Bị đánh lừa bởi bẫy từ khóa giống nhau ở đoạn khác!',
  },
};

export function buildTopicStoryBeat(
  contextId: TopicContextId,
  heroId: HeroId,
  stageIndex: number
): {
  readonly chapterTitle: string;
  readonly introHook: string;
  readonly activeStageAction: string;
  readonly hitReactions: readonly string[];
  readonly hurtReaction: string;
} {
  const story = TOPIC_STORIES[contextId];
  const hero = HERO_PREFIX[heroId];
  const clampedIdx = stageIndex === 1 ? 1 : 0;
  return {
    chapterTitle: story.chapterTitle,
    introHook: `${hero}: ${story.introHook}`,
    activeStageAction: story.stageActions[clampedIdx],
    hitReactions: story.hitReactions,
    hurtReaction: story.hurtReaction,
  };
}

export function computeComboBonus(comboCount: number): ComboBonusInfo {
  if (comboCount >= 5) {
    return { multiplier: 2.5, label: `COMBO x${String(comboCount)} · OVERDRIVE`, boltTintHex: 0xfbbf24 };
  }
  if (comboCount >= 3) {
    return { multiplier: 2.0, label: `COMBO x${String(comboCount)} · SURGE`, boltTintHex: 0xf59e0b };
  }
  if (comboCount >= 2) {
    return { multiplier: 1.5, label: `COMBO x${String(comboCount)}`, boltTintHex: 0x2dd4bf };
  }
  return { multiplier: 1.0, label: '', boltTintHex: 0x38bdf8 };
}

export function evaluateUnlockedBadges(input: {
  readonly existingBadges: readonly BadgeId[];
  readonly completedQuestsCount: number;
  readonly clearedSkills: readonly Skill[];
  readonly isVictory: boolean;
  readonly spec: LevelSpec;
  readonly maxCombo: number;
  readonly usedFocusMode: boolean;
  readonly estimatedBand: number;
}): {
  readonly allBadges: readonly BadgeId[];
  readonly newlyUnlocked: readonly BadgeId[];
} {
  const nextSet = new Set<BadgeId>(input.existingBadges);
  const unlockedNow: BadgeId[] = [];

  const grant = (id: BadgeId): void => {
    if (!nextSet.has(id)) {
      nextSet.add(id);
      unlockedNow.push(id);
    }
  };

  if (input.isVictory && input.completedQuestsCount >= 1) {
    grant('first_clear');
  }

  const lowerTitle = input.spec.title.toLowerCase();
  if (
    input.isVictory &&
    (lowerTitle.includes('shinkansen') || lowerTitle.includes('maglev'))
  ) {
    grant('shinkansen_engineer');
  }

  if (input.maxCombo >= 5) {
    grant('combo_master_5');
  }

  if (input.isVictory && input.usedFocusMode) {
    grant('focus_scholar');
  }

  if (input.isVictory && input.estimatedBand >= 7.0) {
    grant('band_7_climber');
  }

  if (input.clearedSkills.length >= 2) {
    grant('multi_skill_adept');
  }

  return {
    allBadges: [...nextSet],
    newlyUnlocked: unlockedNow,
  };
}

export function mergeMistakeVault(
  existing: readonly MistakeVaultEntry[],
  spec: LevelSpec,
  attempts: readonly {
    readonly questionId: string;
    readonly isCorrect: boolean;
    readonly userAnswer: string | readonly string[];
  }[]
): readonly MistakeVaultEntry[] {
  const byKey = new Map<string, MistakeVaultEntry>();
  for (const entry of existing) {
    byKey.set(entry.key, entry);
  }

  for (const attempt of attempts) {
    const q = spec.questions.find((item) => item.id === attempt.questionId);
    if (!q) continue;
    const key = `${spec.sourceHash}::${q.id}`;
    if (attempt.isCorrect) {
      byKey.delete(key);
      continue;
    }

    const userAns =
      typeof attempt.userAnswer === 'string'
        ? attempt.userAnswer
        : attempt.userAnswer.join(', ');
    const expectedAns =
      typeof q.answer === 'string' ? q.answer : q.answer.join(', ');

    byKey.set(key, {
      key,
      questTitle: spec.title,
      skill: spec.skill,
      questionId: q.id,
      prompt: q.prompt,
      type: q.type,
      userAnswer: q.type === 'tfng' && userAns ? userAns.toUpperCase() : userAns || '(trống)',
      expectedAnswer: expectedAns,
      evidenceRef: q.evidence.ref,
      exactQuote: q.evidence.exactQuote,
      explanation:
        q.explanation ??
        `Đối chiếu [${q.evidence.ref}] cho thấy đáp án đúng là "${expectedAns}".`,
      mistakeTip: q.mistakeTip ?? 'Kiểm tra kỹ từ khóa paraphrase trong đoạn chứa dẫn chứng.',
      recordedAt: new Date().toISOString().slice(0, 10),
    });
  }

  return [...byKey.values()].slice(0, 30);
}
