import type { LevelSpec } from '@ielts-quest/shared';
import { classifyTopicContext, type TopicContextId } from './topicContext.js';

export type SituationMechanicType =
  | 'drag_snap'
  | 'drag_trace'
  | 'dial_calibrate'
  | 'toggle_switch'
  | 'wire_connect';

export type ReadingVisualTheme =
  | 'shinkansen_fsw'
  | 'shinkansen_nose'
  | 'shinkansen_cryo'
  | 'shinkansen_lsm'
  | 'birds_freq'
  | 'birds_night'
  | 'birds_corridor'
  | 'neuro_cohort'
  | 'neuro_variability'
  | 'neuro_recovery'
  | 'solar_island'
  | 'solar_lfp'
  | 'solar_backup'
  | 'ann_stdp'
  | 'ann_predictive'
  | 'ann_20w'
  | 'peat_water'
  | 'peat_moss'
  | 'peat_balance'
  | 'custom_collect'
  | 'custom_link'
  | 'custom_calibrate';

export type PartShape =
  | 'nose_cone'
  | 'tray_card'
  | 'moss_pad'
  | 'loop_chip'
  | 'specimen_orb'
  | 'corridor_strip';

export interface BilingualLine {
  readonly en: string;
  readonly vi: string;
}

export interface DraggablePartSpec {
  readonly id: string;
  readonly label: string;
  readonly subLabel: string;
  readonly colorHex: number;
  readonly startX: number;
  readonly startY: number;
  readonly width: number;
  readonly height: number;
  readonly shape: PartShape;
}

export interface DropTargetSpec {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly acceptPartId: string;
}

export interface SnapStageConfig {
  readonly parts: readonly DraggablePartSpec[];
  readonly targets: readonly DropTargetSpec[];
}

export interface TraceStageConfig {
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
  readonly handleLabel: string;
  readonly seamLabel: string;
  readonly sparkColorHex: number;
}

export interface DialStageConfig {
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly initialValue: number;
  readonly targetMin: number;
  readonly targetMax: number;
  readonly targetLabel: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly accentHex: number;
}

export interface SwitchItemSpec {
  readonly id: string;
  readonly label: string;
  readonly onText: string;
  readonly offText: string;
  readonly x: number;
  readonly y: number;
  readonly initialOn: boolean;
  readonly targetOn: boolean;
}

export interface SwitchStageConfig {
  readonly switches: readonly SwitchItemSpec[];
}

export interface WirePairSpec {
  readonly id: string;
  readonly fromLabel: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toLabel: string;
  readonly toX: number;
  readonly toY: number;
  readonly colorHex: number;
}

export interface WireStageConfig {
  readonly wires: readonly WirePairSpec[];
}

export interface SituationStageSpec {
  readonly id: string;
  readonly index: number;
  readonly titleEn: string;
  readonly titleVi: string;
  readonly mechanicType: SituationMechanicType;
  readonly visualTheme: ReadingVisualTheme;
  readonly instructionBanner: string;
  readonly hintVi: string;
  readonly introSubtitle: BilingualLine;
  readonly solvedSubtitle: BilingualLine;
  readonly vocabUnlocked: {
    readonly word: string;
    readonly meaningVi: string;
  };
  readonly snapConfig?: SnapStageConfig;
  readonly traceConfig?: TraceStageConfig;
  readonly dialConfig?: DialStageConfig;
  readonly switchConfig?: SwitchStageConfig;
  readonly wireConfig?: WireStageConfig;
}

export interface ReadingScenarioPlan {
  readonly scenarioId: string;
  readonly topicContextId: TopicContextId;
  readonly titleEn: string;
  readonly titleVi: string;
  readonly heroRoleEn: string;
  readonly heroRoleVi: string;
  readonly backdrop: {
    readonly topHex: number;
    readonly bottomHex: number;
    readonly floorHex: number;
    readonly accentHex: number;
    readonly glowHex: number;
  };
  readonly openingBeat: {
    readonly titleEn: string;
    readonly titleVi: string;
    readonly subtitle: BilingualLine;
    readonly ctaLabelEn: string;
    readonly ctaLabelVi: string;
  };
  readonly completionBeat: {
    readonly badgeTitle: string;
    readonly subtitle: BilingualLine;
  };
  readonly stages: readonly SituationStageSpec[];
}

export function isPointWithinDropZone(
  px: number,
  py: number,
  zone: DropTargetSpec,
  tolerance = 28
): boolean {
  const halfW = zone.width / 2 + tolerance;
  const halfH = zone.height / 2 + tolerance;
  return Math.abs(px - zone.x) <= halfW && Math.abs(py - zone.y) <= halfH;
}

export function computeTraceProjectionProgress(
  px: number,
  py: number,
  trace: TraceStageConfig
): number {
  const dx = trace.endX - trace.startX;
  const dy = trace.endY - trace.startY;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    return 1;
  }
  const t = ((px - trace.startX) * dx + (py - trace.startY) * dy) / lenSq;
  const distToLine = Math.abs(dy * px - dx * py + trace.endX * trace.startY - trace.endY * trace.startX) / Math.sqrt(lenSq);
  if (distToLine > 72) {
    return Math.max(0, Math.min(1, t)) * 0.65;
  }
  return Math.max(0, Math.min(1, t));
}

export function isDialInTargetRange(value: number, dial: DialStageConfig): boolean {
  return value >= dial.targetMin && value <= dial.targetMax;
}

export function areAllSwitchesMatched(
  states: Readonly<Record<string, boolean>>,
  switches: readonly SwitchItemSpec[]
): boolean {
  return switches.every((sw) => (states[sw.id] ?? sw.initialOn) === sw.targetOn);
}

export function areAllWiresConnected(
  connectedIds: readonly string[],
  wires: readonly WirePairSpec[]
): boolean {
  return wires.every((w) => connectedIds.includes(w.id));
}

function buildShinkansenScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'shinkansen_maglev',
    topicContextId: 'shinkansen_maglev',
    titleEn: "Japan's Shinkansen & SCMaglev Forge",
    titleVi: 'Xưởng Chế tạo Tàu Shinkansen & Từ trường Maglev',
    heroRoleEn: 'Lead Rail Engineer',
    heroRoleVi: 'Kỹ sư trưởng Đường sắt Cao tốc',
    backdrop: {
      topHex: 0x091224,
      bottomHex: 0x132238,
      floorHex: 0x0f1a2e,
      accentHex: 0x38bdf8,
      glowHex: 0xf59e0b,
    },
    openingBeat: {
      titleEn: 'Tokaido Rail Workshop · 200 → 603 km/h',
      titleVi: 'Xưởng Tokaido · Thử thách Vượt ngưỡng 600 km/h',
      subtitle: {
        en: 'Traditional riveted carriages vibrate under high speed, mountain tunnels boom at 300 km/h, and steel wheels hit friction limits. Build your way past every engineering bottleneck!',
        vi: 'Toa tàu đóng đinh tán rung lắc, cửa hầm nổ vang ở 300 km/h và bánh thép chạm giới hạn ma sát. Hãy trực tiếp chế tạo và hóa giải từng sự cố!',
      },
      ctaLabelEn: 'Enter Workshop',
      ctaLabelVi: 'Vào xưởng chế tạo',
    },
    completionBeat: {
      badgeTitle: 'Master of SCMaglev Engineering',
      subtitle: {
        en: 'All 4 engineering breakthroughs cleared! The L0 Maglev glides silently at 603 km/h — now prove your mastery in the IELTS Reading Exam.',
        vi: 'Bạn đã chế tạo thành công 4 bước đột phá từ vỏ nhôm FSW đến từ trường 603 km/h! Sẵn sàng chinh phục Đề thi IELTS Reading.',
      },
    },
    stages: [
      {
        id: 'shinkansen-fsw',
        index: 0,
        titleEn: 'Stage 1 · Friction Stir Welding',
        titleVi: 'Chặng 1 · Hàn Ma sát Khuấy (FSW)',
        mechanicType: 'drag_trace',
        visualTheme: 'shinkansen_fsw',
        instructionBanner: 'DRAG THE FSW WELD HEAD ALONG THE ALUMINUM SEAM',
        hintVi: 'Kéo đầu hàn xoay dọc theo khe ghép nối 2 tấm vỏ nhôm từ trái sang phải',
        introSubtitle: {
          en: 'Traditional rivets create metal fatigue points. Drag the solid-state Friction Stir Welding head across the hollow aluminum seam to cut carriage mass by 30%.',
          vi: 'Đinh tán cũ dễ gây mỏi kim loại. Hãy kéo đầu hàn ma sát khuấy (FSW) dọc theo khe ghép để trộn liền vỏ nhôm rỗng, giảm 30% trọng lượng toa.',
        },
        solvedSubtitle: {
          en: 'Seamless solid-state weld complete! Hollow aluminum alloy panels are locked together with 30% lower carriage weight.',
          vi: 'Mối hàn FSW liền khối hoàn tất! Hai vách hợp kim nhôm rỗng đã khít chặt không cần đinh tán, giảm 30% khối lượng toa.',
        },
        vocabUnlocked: {
          word: 'friction stir welding',
          meaningVi: 'Hàn ma sát khuấy liền khối giúp giảm 30% trọng lượng toa tàu',
        },
        traceConfig: {
          startX: 430,
          startY: 318,
          endX: 850,
          endY: 318,
          handleLabel: 'FSW HEAD',
          seamLabel: 'DOUBLE-SKIN ALUMINUM SEAM',
          sparkColorHex: 0xfbbf24,
        },
      },
      {
        id: 'shinkansen-kingfisher',
        index: 1,
        titleEn: 'Stage 2 · Biomimicry Nose Cone',
        titleVi: 'Chặng 2 · Mũi Chim Bói Cá 15m',
        mechanicType: 'drag_snap',
        visualTheme: 'shinkansen_nose',
        instructionBanner: 'DRAG THE 15M KINGFISHER NOSE ONTO THE TRAIN FRONT',
        hintVi: 'Kéo phần mũi mỏ chim bói cá từ khay linh kiện gắn vào đầu tàu trước cửa hầm',
        introSubtitle: {
          en: 'At 300 km/h, blunt noses slam air into mountain tunnels and trigger a thunderous tunnel boom. Drag Eiji Nakatsu’s kingfisher-beak nose onto the front carriage.',
          vi: 'Ở 300 km/h, mũi tàu tù nén khí gây tiếng nổ hầm (tunnel boom). Hãy kéo mũi tàu mô phỏng mỏ chim bói cá dài 15m lắp vào đầu toa.',
        },
        solvedSubtitle: {
          en: 'Aerodynamic splashless entry locked! The 15m contoured nose parts tunnel air smoothly, slashing pressure spikes by over 40%.',
          vi: 'Khớp mũi khí động học thành công! Dòng khí rẽ mượt như chim bói cá lao xuống nước, giảm trên 40% sóng áp suất hầm.',
        },
        vocabUnlocked: {
          word: 'biomimicry',
          meaningVi: 'Phỏng sinh học — mô phỏng mỏ chim bói cá giảm >40% tiếng nổ hầm',
        },
        snapConfig: {
          parts: [
            {
              id: 'kingfisher_nose',
              label: '15m Kingfisher Nose',
              subLabel: '-40% Tunnel Boom',
              colorHex: 0x38bdf8,
              startX: 300,
              startY: 458,
              width: 196,
              height: 68,
              shape: 'nose_cone',
            },
          ],
          targets: [
            {
              id: 'train_front_mount',
              label: 'NOSE MOUNT',
              x: 742,
              y: 312,
              width: 170,
              height: 76,
              acceptPartId: 'kingfisher_nose',
            },
          ],
        },
      },
      {
        id: 'shinkansen-levitation',
        index: 2,
        titleEn: 'Stage 3 · -269°C Cryo & 150 km/h Lift',
        titleVi: 'Chặng 3 · Siêu dẫn -269°C & Nâng nổi 10cm',
        mechanicType: 'dial_calibrate',
        visualTheme: 'shinkansen_cryo',
        instructionBanner: 'ACCELERATE PAST 150 KM/H WITH -269°C SUPERCONDUCTING COILS',
        hintVi: 'Kéo cần ga từ trường vào vùng xanh (155–220 km/h) để kích nâng toa tàu nổi 10 cm',
        introSubtitle: {
          en: 'Liquid helium cools niobium-titanium magnets to -269°C. Push the launch lever past 150 km/h so figure-eight guideway coils lift the train 10 cm above the track!',
          vi: 'Heli lỏng làm lạnh nam châm xuống -269°C. Kéo cần tăng tốc vượt 150 km/h để cuộn dây số 8 nâng bổng toa tàu cách ray 10 cm!',
        },
        solvedSubtitle: {
          en: 'Maglev lift achieved! Opposing magnetic fields suspend the entire carriage 10 cm in mid-air with zero wheel friction.',
          vi: 'Tàu đã lơ lửng cách ray 10 cm! Từ trường đối kháng loại bỏ hoàn toàn lực ma sát bánh xe.',
        },
        vocabUnlocked: {
          word: 'superconducting magnets',
          meaningVi: 'Nam châm siêu dẫn làm lạnh bằng heli lỏng ở -269°C tạo lực nâng',
        },
        dialConfig: {
          label: 'MAGLEV LAUNCH SPEED',
          unit: 'km/h',
          min: 40,
          max: 240,
          initialValue: 80,
          targetMin: 155,
          targetMax: 225,
          targetLabel: 'LIFT ZONE (>150 km/h)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0x38bdf8,
        },
      },
      {
        id: 'shinkansen-lsm',
        index: 3,
        titleEn: 'Stage 4 · 3-Phase LSM Propulsion (603 km/h)',
        titleVi: 'Chặng 4 · Động cơ Tuyến tính LSM 603 km/h',
        mechanicType: 'toggle_switch',
        visualTheme: 'shinkansen_lsm',
        instructionBanner: 'FLIP ALL 3 GUIDEWAY SUBSTATION BREAKERS TO ENERGIZE LSM',
        hintVi: 'Nhấp bật cả 3 cầu dao pha A, B, C để đảo cực từ luân phiên đẩy tàu đạt 603 km/h',
        introSubtitle: {
          en: 'With the train floating, switch on all three alternating-current substation phases so opposite poles pull the nose while like poles push from behind.',
          vi: 'Tàu đã nổi trên không — hãy bật cả 3 cầu dao dòng xoay chiều để cực khác dấu kéo mũi, cực cùng dấu đẩy đuôi đạt 603 km/h!',
        },
        solvedSubtitle: {
          en: '603 km/h record unlocked! Traveling magnetic waves accelerate the L0-series Maglev with only aerodynamic resistance left.',
          vi: 'Đạt kỷ lục >603 km/h! Sóng từ trường di động đẩy tàu lướt êm, lực cản duy nhất còn lại chỉ là khí động học.',
        },
        vocabUnlocked: {
          word: 'aerodynamic resistance',
          meaningVi: 'Lực cản khí động học — loại ma sát duy nhất còn lại khi tàu bay',
        },
        switchConfig: {
          switches: [
            {
              id: 'lsm_a',
              label: 'PHASE A COILS',
              onText: 'ACTIVE',
              offText: 'IDLE',
              x: 430,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
            {
              id: 'lsm_b',
              label: 'PHASE B COILS',
              onText: 'ACTIVE',
              offText: 'IDLE',
              x: 640,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
            {
              id: 'lsm_c',
              label: 'PHASE C COILS',
              onText: 'ACTIVE',
              offText: 'IDLE',
              x: 850,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
          ],
        },
      },
    ],
  };
}

function buildUrbanBirdsScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'urban_ecology',
    topicContextId: 'urban_ecology',
    titleEn: 'Urban Songbirds · Acoustic & Habitat Adaptation',
    titleVi: 'Chim Đô Thị · Thích nghi Tiếng Ồn & Hành lang Xanh',
    heroRoleEn: 'Urban Bio-Acoustician',
    heroRoleVi: 'Nhà Sinh thái Âm học Đô thị',
    backdrop: {
      topHex: 0x0a1c1a,
      bottomHex: 0x132a2e,
      floorHex: 0x0e2224,
      accentHex: 0x34d399,
      glowHex: 0x38bdf8,
    },
    openingBeat: {
      titleEn: 'Concrete Metropolis · Dawn Chorus Under Threat',
      titleVi: 'Thành phố Bê tông · Tiếng hót bị Tiếng ồn Giao thông Át đi',
      subtitle: {
        en: 'City asphalt and low-frequency traffic rumble drown out wild songbirds while isolated parks trap small flocks. Help the urban birds adapt!',
        vi: 'Đường nhựa và tiếng ồn xe cộ liên tục che lấp tiếng hót kết đôi, còn các công viên lại bị tách rời. Hãy giúp loài chim thích nghi!',
      },
      ctaLabelEn: 'Start Field Aid',
      ctaLabelVi: 'Bắt đầu giải cứu',
    },
    completionBeat: {
      badgeTitle: 'Guardian of Urban Songbirds',
      subtitle: {
        en: 'Urban songbirds can now sing above traffic, thrive at night, and glide safely across green corridors!',
        vi: 'Chim đô thị đã hót vang vượt nhiễu, hoạt động ban đêm và bay an toàn qua hành lang cây xanh. Mở khóa Đề thi IELTS!',
      },
    },
    stages: [
      {
        id: 'birds-freq',
        index: 0,
        titleEn: 'Stage 1 · Higher Audio Frequencies',
        titleVi: 'Chặng 1 · Nâng Cao Độ Tiếng Hót',
        mechanicType: 'dial_calibrate',
        visualTheme: 'birds_freq',
        instructionBanner: 'TUNE SONGBIRD FREQUENCY ABOVE THE TRAFFIC RUMBLE BAND',
        hintVi: 'Kéo thanh tần số giọng hót lên vùng 3.6–4.8 kHz để thoát khỏi dải tiếng ồn xe cộ',
        introSubtitle: {
          en: 'Low-frequency city traffic masks mating calls below 2.5 kHz. Slide the acoustic tuner up into the clear 3.6–4.8 kHz band.',
          vi: 'Tiếng xe rì rầm dưới 2.5 kHz lấn át tiếng gọi bạn tình. Hãy kéo thanh chỉnh cao độ tiếng hót lên vùng 3.6–4.8 kHz.',
        },
        solvedSubtitle: {
          en: 'Signal clear! Singing at higher audio frequencies lets territorial warnings ring cleanly above city traffic.',
          vi: 'Tín hiệu đã thoát nhiễu! Chim đô thị nâng cao tần số tiếng hót để bạn tình nghe rõ vượt tiếng xe cộ.',
        },
        vocabUnlocked: {
          word: 'higher audio frequencies',
          meaningVi: 'Tần số âm thanh cao hơn giúp tiếng hót vượt qua tiếng ồn giao thông',
        },
        dialConfig: {
          label: 'SONGBIRD PITCH',
          unit: 'kHz',
          min: 1.0,
          max: 5.5,
          initialValue: 1.8,
          targetMin: 3.6,
          targetMax: 4.9,
          targetLabel: 'CLEAR BAND (3.6–4.9 kHz)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0x34d399,
        },
      },
      {
        id: 'birds-night',
        index: 1,
        titleEn: 'Stage 2 · Quieter Nighttime Hours',
        titleVi: 'Chặng 2 · Chuyển Khung Giờ Đêm Yên tĩnh',
        mechanicType: 'toggle_switch',
        visualTheme: 'birds_night',
        instructionBanner: 'SWITCH OFF RUSH TRAFFIC & ENABLE QUIETER NIGHTTIME HOURS',
        hintVi: 'Tắt chế độ giờ cao điểm ban ngày và bật khung giờ đêm yên tĩnh để gọi bầy',
        introSubtitle: {
          en: 'Heavy daytime traffic overwhelms delicate songbirds. Toggle the city window to quieter nighttime hours.',
          vi: 'Giờ cao điểm ban ngày quá ồn ào. Hãy tắt ca ban ngày và bật khung giờ ban đêm yên tĩnh cho chim hót.',
        },
        solvedSubtitle: {
          en: 'City calm restored! Singing during quieter nighttime hours carries calls across blocks effortlessly.',
          vi: 'Không gian ban đêm đã lắng dịu! Chim cất tiếng trong khung giờ đêm yên tĩnh để tiếng gọi truyền đi xa.',
        },
        vocabUnlocked: {
          word: 'quieter nighttime hours',
          meaningVi: 'Khung giờ ban đêm yên tĩnh hơn để chim giao tiếp tránh ồn',
        },
        switchConfig: {
          switches: [
            {
              id: 'day_rush',
              label: 'DAY RUSH TRAFFIC',
              onText: 'LOUD',
              offText: 'PAUSED',
              x: 500,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
            {
              id: 'night_window',
              label: 'NIGHTTIME CHORUS',
              onText: 'ACTIVE',
              offText: 'OFF',
              x: 780,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
          ],
        },
      },
      {
        id: 'birds-corridor',
        index: 2,
        titleEn: 'Stage 3 · Green Corridors & Artificial Nests',
        titleVi: 'Chặng 3 · Hành lang Cây xanh & Tổ nhân tạo',
        mechanicType: 'drag_snap',
        visualTheme: 'birds_corridor',
        instructionBanner: 'DRAG GREEN CORRIDOR & NEST FIBERS TO CONNECT THE PARKS',
        hintVi: 'Kéo dải hành lang cây xanh nối hai công viên và đặt vật liệu làm tổ lên tán cây',
        introSubtitle: {
          en: 'Separate parks leave birds stranded across glass towers. Snap the green corridor bridge between parks and place artificial nesting fibers.',
          vi: 'Các công viên bị tòa nhà kính chia cắt. Hãy kéo hành lang cây xanh nối liền 2 công viên và đặt sợi làm tổ lên cành.',
        },
        solvedSubtitle: {
          en: 'Continuous vegetation pathway built! Birds safely cross the urban landscape and weave nests from recycled fibers.',
          vi: 'Hành lang cây xanh đã nối thông hai công viên! Chim di chuyển an toàn và tận dụng sợi nhựa, dây mảnh làm tổ.',
        },
        vocabUnlocked: {
          word: 'green corridors',
          meaningVi: 'Hành lang cây xanh — dải thực vật liên tục nối các công viên đô thị',
        },
        snapConfig: {
          parts: [
            {
              id: 'corridor_bridge',
              label: 'Green Corridor',
              subLabel: 'Continuous Trees',
              colorHex: 0x10b981,
              startX: 290,
              startY: 458,
              width: 175,
              height: 54,
              shape: 'corridor_strip',
            },
            {
              id: 'nest_fibers',
              label: 'Urban Nest Fibers',
              subLabel: 'String & Ribbons',
              colorHex: 0xf59e0b,
              startX: 990,
              startY: 458,
              width: 170,
              height: 54,
              shape: 'tray_card',
            },
          ],
          targets: [
            {
              id: 'park_gap',
              label: 'PARK LINK GAP',
              x: 640,
              y: 300,
              width: 185,
              height: 68,
              acceptPartId: 'corridor_bridge',
            },
            {
              id: 'tree_branch',
              label: 'NEST BRANCH',
              x: 880,
              y: 235,
              width: 145,
              height: 66,
              acceptPartId: 'nest_fibers',
            },
          ],
        },
      },
    ],
  };
}

function buildCognitiveFatigueScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'cognitive_fatigue',
    topicContextId: 'cognitive_neuro',
    titleEn: 'Prefrontal Lab · Cognitive Fatigue Experiment',
    titleVi: 'Phòng Thí nghiệm Vỏ não · Mệt mỏi Nhận thức & Quyết định',
    heroRoleEn: 'Behavioral Neuroscientist',
    heroRoleVi: 'Nhà Khoa học Thần kinh Hành vi',
    backdrop: {
      topHex: 0x120f29,
      bottomHex: 0x1c1742,
      floorHex: 0x141030,
      accentHex: 0xa78bfa,
      glowHex: 0x38bdf8,
    },
    openingBeat: {
      titleEn: 'Mullette-Gillman Decision Lab · 90-Min Stress Test',
      titleVi: 'Phòng Thí nghiệm Kinh tế Thần kinh · Thử thách 90 phút',
      subtitle: {
        en: 'Does mental exhaustion make people cautious, or erratic? Run the 90-minute N-back experiment directly to uncover what the data proves.',
        vi: 'Kiệt sức tinh thần khiến con người chọn an toàn hơn hay trở nên thất thường? Hãy tự tay thiết lập thí nghiệm để kiểm chứng!',
      },
      ctaLabelEn: 'Run Experiment',
      ctaLabelVi: 'Chạy thí nghiệm',
    },
    completionBeat: {
      badgeTitle: 'Decoder of Choice Variability',
      subtitle: {
        en: 'Empirical data confirmed: fatigued minds become erratic rather than conservative. Enter the IELTS Reading Exam!',
        vi: 'Dữ liệu đã rõ: mệt mỏi nhận thức làm tăng tính thất thường chứ không làm người ta thận trọng hơn. Đề thi IELTS đã sẵn sàng!',
      },
    },
    stages: [
      {
        id: 'neuro-cohort',
        index: 0,
        titleEn: 'Stage 1 · Experimental vs Control Cohort',
        titleVi: 'Chặng 1 · Phân Nhóm Thử nghiệm & Đối chứng',
        mechanicType: 'drag_snap',
        visualTheme: 'neuro_cohort',
        instructionBanner: 'DRAG EACH GROUP INTO ITS MATCHING LAB CHAMBER',
        hintVi: 'Kéo nhóm làm N-back 90 phút vào buồng quá tải và nhóm đối chứng vào phòng xem phim thiên nhiên',
        introSubtitle: {
          en: 'Assign the test cohort to the demanding 90-minute N-back working-memory task and the control group to passive nature documentaries.',
          vi: 'Phân nhóm thử nghiệm vào bài tập trí nhớ N-back 90 phút căng thẳng và nhóm đối chứng vào phòng xem phim tài liệu thiên nhiên.',
        },
        solvedSubtitle: {
          en: 'Experiment cohorts isolated! Now we can cleanly measure how cognitive exertion shifts economic risk preferences.',
          vi: 'Hai nhóm thí nghiệm đã tách bạch chuẩn xác để đo biến thiên quyết định do mệt mỏi nhận thức!',
        },
        vocabUnlocked: {
          word: 'control group',
          meaningVi: 'Nhóm đối chứng tham gia hoạt động nhẹ nhàng (xem phim thiên nhiên)',
        },
        snapConfig: {
          parts: [
            {
              id: 'nback_cohort',
              label: '90-Min N-back',
              subLabel: 'Taxing Memory Task',
              colorHex: 0xa78bfa,
              startX: 300,
              startY: 458,
              width: 175,
              height: 58,
              shape: 'tray_card',
            },
            {
              id: 'nature_control',
              label: 'Nature Docs',
              subLabel: 'Passive Control',
              colorHex: 0x34d399,
              startX: 980,
              startY: 458,
              width: 175,
              height: 58,
              shape: 'tray_card',
            },
          ],
          targets: [
            {
              id: 'test_bay',
              label: 'FATIGUE COHORT LAB',
              x: 470,
              y: 280,
              width: 190,
              height: 76,
              acceptPartId: 'nback_cohort',
            },
            {
              id: 'control_bay',
              label: 'CONTROL ROOM',
              x: 810,
              y: 280,
              width: 190,
              height: 76,
              acceptPartId: 'nature_control',
            },
          ],
        },
      },
      {
        id: 'neuro-variability',
        index: 1,
        titleEn: 'Stage 2 · Choice Variability Spike',
        titleVi: 'Chặng 2 · Biến thiên Lựa chọn Thất thường',
        mechanicType: 'dial_calibrate',
        visualTheme: 'neuro_variability',
        instructionBanner: 'PUSH N-BACK LOAD TO 75–95% TO OBSERVE CHOICE VARIABILITY',
        hintVi: 'Kéo thanh tải nhận thức lên mức 75–95% để quan sát đường quyết định dao động thất thường',
        introSubtitle: {
          en: 'Push working-memory exertion up to 75–95% and watch whether choices turn steadily cautious or jump erratically.',
          vi: 'Tăng cường độ gắng sức trí nhớ lên 75–95% để xem người mệt mỏi có chọn an toàn hay dao động thất thường.',
        },
        solvedSubtitle: {
          en: 'Hypothesis overturned! Empirical trials show erratic, inconsistent choices—escalating intra-individual choice variability.',
          vi: 'Bác bỏ giả thuyết cũ! Người mệt mỏi không thận trọng hơn mà ra quyết định thất thường, thiếu nhất quán qua từng lượt.',
        },
        vocabUnlocked: {
          word: 'erratic and inconsistent',
          meaningVi: 'Thất thường và thiếu nhất quán — hệ quả thực sự của mệt mỏi nhận thức',
        },
        dialConfig: {
          label: 'COGNITIVE EXERTION',
          unit: '%',
          min: 10,
          max: 100,
          initialValue: 30,
          targetMin: 75,
          targetMax: 95,
          targetLabel: 'FATIGUE DATA (75–95%)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0xa78bfa,
        },
      },
      {
        id: 'neuro-recovery',
        index: 2,
        titleEn: 'Stage 3 · Prefrontal Recovery Switch',
        titleVi: 'Chặng 3 · Phục hồi Ổn định Chiến lược',
        mechanicType: 'toggle_switch',
        visualTheme: 'neuro_recovery',
        instructionBanner: 'HALT CONTINUOUS N-BACK & ENABLE PREFRONTAL REST BREAK',
        hintVi: 'Tắt công tắc quá tải N-back và bật chế độ nghỉ phục hồi để ổn định quyết định',
        introSubtitle: {
          en: 'Sustained exertion destabilizes rational choices. Switch off continuous N-back overload and activate prefrontal rest.',
          vi: 'Làm việc trí óc liên tục gây rối loạn phán đoán. Hãy ngắt tải N-back và bật chế độ nghỉ phục hồi cho vỏ não.',
        },
        solvedSubtitle: {
          en: 'Executive stability restored! Trial-to-trial variability drops back to baseline.',
          vi: 'Độ ổn định lựa chọn đã hồi phục! Hiểu rõ thí nghiệm này giúp bạn tránh bẫy "initial hypothesis" trong đề thi.',
        },
        vocabUnlocked: {
          word: 'choice variability',
          meaningVi: 'Mức độ dao động giữa các lựa chọn kinh tế khi não mệt mỏi',
        },
        switchConfig: {
          switches: [
            {
              id: 'overload_switch',
              label: 'N-BACK STRAIN',
              onText: 'OVERLOAD',
              offText: 'PAUSED',
              x: 500,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
            {
              id: 'recovery_switch',
              label: 'REST PROTOCOL',
              onText: 'ACTIVE',
              offText: 'OFF',
              x: 780,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
          ],
        },
      },
    ],
  };
}

function buildNeuromorphicScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'neuromorphic_ann',
    topicContextId: 'cognitive_neuro',
    titleEn: 'Cortical Synapse Lab · STDP & 20W Inference',
    titleVi: 'Phòng Mạch Vỏ Não · Học Cục bộ STDP & 20W',
    heroRoleEn: 'Neuromorphic Architect',
    heroRoleVi: 'Kiến trúc sư Tính toán Thần kinh',
    backdrop: {
      topHex: 0x0f102b,
      bottomHex: 0x1a1e44,
      floorHex: 0x131636,
      accentHex: 0x818cf8,
      glowHex: 0x22d3ee,
    },
    openingBeat: {
      titleEn: 'Silicon Transformer vs Mammalian Neocortex',
      titleVi: 'Cụm GPU Hàng Megawatt đối đầu Bộ Não 20 Watt',
      subtitle: {
        en: 'Deep backpropagation burns megawatt-hours globally across layers. Rewire the circuit using biological local STDP, predictive coding, and 20W inference!',
        vi: 'Lan truyền ngược truyền trọng số phi cục bộ và ngốn hàng megawatt điện. Hãy nối lại mạch sinh học theo cơ chế vỏ não 20W!',
      },
      ctaLabelEn: 'Rewire Cortex',
      ctaLabelVi: 'Thiết kế mạch não',
    },
    completionBeat: {
      badgeTitle: 'Cortical Architect',
      subtitle: {
        en: 'Local STDP synapses and predictive coding loops are humming on just 20 watts! Ready for the IELTS Reading Exam.',
        vi: 'Mạch synapse cục bộ STDP và mã hóa dự đoán đã vận hành chỉ với 20 watt! Đề thi IELTS đã mở khóa.',
      },
    },
    stages: [
      {
        id: 'ann-stdp',
        index: 0,
        titleEn: 'Stage 1 · Decentralized Local STDP Wiring',
        titleVi: 'Chặng 1 · Nối Khớp Synapse Cục bộ STDP',
        mechanicType: 'wire_connect',
        visualTheme: 'ann_stdp',
        instructionBanner: 'CONNECT LOCAL STDP SYNAPSE LINKS BETWEEN ADJACENT NEURONS',
        hintVi: 'Kéo dây nối trực tiếp từ Nơ-ron cảm giác qua khớp STDP tới Nơ-ron vỏ não lân cận',
        introSubtitle: {
          en: 'Biology rejects non-local global backpropagation. Drag direct local STDP connections between neighboring pre- and post-synaptic neurons.',
          vi: 'Vỏ não không dùng truyền ngược phi cục bộ. Hãy kéo dây nối trực tiếp khớp STDP giữa hai nơ-ron lân cận.',
        },
        solvedSubtitle: {
          en: 'Decentralized local plasticity active! Synapses update right at the junction based on spike timing.',
          vi: 'Cơ chế học cục bộ STDP đã kích hoạt! Trọng số synapse tự điều chỉnh tại chỗ dựa theo độ lệch thời gian xung.',
        },
        vocabUnlocked: {
          word: 'biologically implausible',
          meaningVi: 'Không khả thi về mặt sinh học (nhận định về backpropagation phi cục bộ)',
        },
        wireConfig: {
          wires: [
            {
              id: 'stdp_link_1',
              fromLabel: 'PRE-SYNAPSE',
              fromX: 360,
              fromY: 290,
              toLabel: 'LOCAL STDP',
              toX: 640,
              toY: 250,
              colorHex: 0x38bdf8,
            },
            {
              id: 'stdp_link_2',
              fromLabel: 'LOCAL STDP',
              fromX: 640,
              fromY: 250,
              toLabel: 'POST-CORTEX',
              toX: 920,
              toY: 290,
              colorHex: 0xa78bfa,
            },
          ],
        },
      },
      {
        id: 'ann-predictive',
        index: 1,
        titleEn: 'Stage 2 · Predictive Coding Loop',
        titleVi: 'Chặng 2 · Vòng Mã hóa Dự đoán',
        mechanicType: 'drag_snap',
        visualTheme: 'ann_predictive',
        instructionBanner: 'SNAP TOP-DOWN PREDICTION & BOTTOM-UP ERROR MODULES',
        hintVi: 'Kéo khối Dự đoán từ trên xuống và Tín hiệu sai lệch từ dưới lên vào bộ đối chiếu vỏ não',
        introSubtitle: {
          en: 'Cortical hierarchies reconcile top-down predictions against bottom-up sensory discrepancy signals. Snap both loops onto the comparator.',
          vi: 'Các tầng vỏ não đối chiếu dự đoán từ trên xuống với tín hiệu sai lệch cảm giác từ dưới lên. Hãy lắp 2 khối vào bộ đối chiếu.',
        },
        solvedSubtitle: {
          en: 'Predictive coding loop closed! Only unexpected sensory discrepancies propagate upward, slashing wasted computation.',
          vi: 'Vòng mã hóa dự đoán khép kín! Chỉ sai lệch cảm giác bất ngờ mới truyền lên trên giúp giảm tải tính toán.',
        },
        vocabUnlocked: {
          word: 'predictive coding',
          meaningVi: 'Mã hóa dự đoán — đối chiếu dự đoán trên-xuống với sai lệch cảm giác dưới-lên',
        },
        snapConfig: {
          parts: [
            {
              id: 'top_down_pred',
              label: 'Top-Down Predict',
              subLabel: 'Cortical Model',
              colorHex: 0x38bdf8,
              startX: 300,
              startY: 458,
              width: 180,
              height: 56,
              shape: 'loop_chip',
            },
            {
              id: 'bottom_up_err',
              label: 'Sensory Error',
              subLabel: 'Discrepancy Signal',
              colorHex: 0xf59e0b,
              startX: 980,
              startY: 458,
              width: 180,
              height: 56,
              shape: 'loop_chip',
            },
          ],
          targets: [
            {
              id: 'top_slot',
              label: 'TOP-DOWN SLOT',
              x: 640,
              y: 215,
              width: 196,
              height: 66,
              acceptPartId: 'top_down_pred',
            },
            {
              id: 'bottom_slot',
              label: 'BOTTOM-UP SLOT',
              x: 640,
              y: 350,
              width: 196,
              height: 66,
              acceptPartId: 'bottom_up_err',
            },
          ],
        },
      },
      {
        id: 'ann-20w',
        index: 2,
        titleEn: 'Stage 3 · Twenty-Watt Multimodal Inference',
        titleVi: 'Chặng 3 · Suy luận Chỉ Với 20 Watt',
        mechanicType: 'toggle_switch',
        visualTheme: 'ann_20w',
        instructionBanner: 'SHUT DOWN MEGAWATT GPU CLUSTER & ENGAGE 20W NEOCORTEX CORE',
        hintVi: 'Tắt cụm GPU ngốn hàng megawatt và bật lõi mô phỏng vỏ não 20W',
        introSubtitle: {
          en: 'Training transformers consumes megawatt-hours, while the human neocortex runs continuous inference on ~20 watts. Flip the power selector!',
          vi: 'Huấn luyện AI tiêu thụ hàng megawatt-giờ trong khi vỏ não người chỉ dùng ~20 watt. Hãy chuyển nguồn sang lõi vỏ não 20W!',
        },
        solvedSubtitle: {
          en: 'Running smoothly on 20 watts—less than a single household bulb! Every neural mechanism is now crystal clear.',
          vi: 'Hệ thống chạy êm chỉ với 20 watt — ít hơn một bóng đèn sợi đốt gia đình!',
        },
        vocabUnlocked: {
          word: 'twenty watts',
          meaningVi: 'Mức tiêu thụ điện năng cực thấp (~20W) của vỏ não người khi suy luận liên tục',
        },
        switchConfig: {
          switches: [
            {
              id: 'gpu_mw',
              label: 'GPU CLUSTER (MWh)',
              onText: 'BURNING',
              offText: 'OFFLINE',
              x: 500,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
            {
              id: 'cortex_20w',
              label: '20W NEOCORTEX',
              onText: 'ACTIVE',
              offText: 'STANDBY',
              x: 780,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
          ],
        },
      },
    ],
  };
}

function buildSolarMicrogridScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'solar_microgrids',
    topicContextId: 'energy_climate',
    titleEn: 'Coastal Storm · Solar Microgrid & LFP Storage',
    titleVi: 'Thị trấn Ven biển · Lưới Điện Mặt trời & Pin LFP',
    heroRoleEn: 'Microgrid Power Engineer',
    heroRoleVi: 'Kỹ sư Lưới điện Tái tạo',
    backdrop: {
      topHex: 0x071a1e,
      bottomHex: 0x102b30,
      floorHex: 0x0a2026,
      accentHex: 0x10b981,
      glowHex: 0xf59e0b,
    },
    openingBeat: {
      titleEn: 'Coastal Blackout Alert · Hospital Reserve Low',
      titleVi: 'Cảnh báo Bão Mất Điện · Bệnh viện & Trạm bơm Đe dọa Ngừng Chạy',
      subtitle: {
        en: 'Storm winds snapped the distant high-voltage line. Isolate the town microgrid, wire rooftop solar into LFP batteries, and hit 20-millisecond backup speed!',
        vi: 'Bão làm đứt đường dây cao thế từ xa. Hãy ngắt lưới quốc gia, nối pin mặt trời vào cụm LFP và kích chuyển mạch dưới 20 ms!',
      },
      ctaLabelEn: 'Restore Power',
      ctaLabelVi: 'Khôi phục lưới điện',
    },
    completionBeat: {
      badgeTitle: 'Microgrid Resilience Lead',
      subtitle: {
        en: 'Town power stays rock-steady with zero overheating and zero 8% transmission loss. Enter the IELTS Reading Exam!',
        vi: 'Thị trấn sáng đèn ổn định, pin LFP không quá nhiệt và loại bỏ 8% thất thoát truyền tải! Sẵn sàng làm Đề thi IELTS.',
      },
    },
    stages: [
      {
        id: 'solar-island',
        index: 0,
        titleEn: 'Stage 1 · Island-Mode Grid Isolation',
        titleVi: 'Chặng 1 · Ngắt Lưới Quốc gia Chạy Độc lập',
        mechanicType: 'toggle_switch',
        visualTheme: 'solar_island',
        instructionBanner: 'DISCONNECT FAULTED CENTRAL GRID & ENABLE ISLAND MICROGRID',
        hintVi: 'Gạt ngắt đường dây trung tâm đang sập và bật chế độ Microgrid vận hành độc lập',
        introSubtitle: {
          en: 'A storm-damaged central grid drags voltage down. Flip the main breaker OFF and switch the microgrid to independent island operation.',
          vi: 'Lưới điện trung tâm gặp bão gây sụt áp. Hãy ngắt cầu dao lưới chính và bật chế độ microgrid vận hành độc lập.',
        },
        solvedSubtitle: {
          en: 'Microgrid safely islanded! Local circuits operate independently without national blackout interference.',
          vi: 'Đã cô lập lưới vi mô an toàn! Mạng điện địa phương vận hành độc lập không phụ thuộc đường dây xa.',
        },
        vocabUnlocked: {
          word: 'operating independently',
          meaningVi: 'Vận hành độc lập sau khi ngắt khỏi lưới điện trung tâm',
        },
        switchConfig: {
          switches: [
            {
              id: 'central_utility',
              label: 'CENTRAL UTILITY',
              onText: 'FAULTED',
              offText: 'ISOLATED',
              x: 500,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
            {
              id: 'island_mode',
              label: 'MICROGRID ISLAND',
              onText: 'ONLINE',
              offText: 'OFF',
              x: 780,
              y: 455,
              initialOn: false,
              targetOn: true,
            },
          ],
        },
      },
      {
        id: 'solar-lfp',
        index: 1,
        titleEn: 'Stage 2 · Smart Inverter & LFP Storage Wiring',
        titleVi: 'Chặng 2 · Đấu nối Inverter & Cụm Pin LFP',
        mechanicType: 'wire_connect',
        visualTheme: 'solar_lfp',
        instructionBanner: 'WIRE SOLAR PANELS → SMART INVERTER → LFP BATTERY BANK',
        hintVi: 'Kéo dây từ Pin Mặt trời sang Smart Inverter, rồi nối tiếp vào cụm pin LFP chống quá nhiệt',
        introSubtitle: {
          en: 'Route rooftop DC electricity through Smart Inverters and into heat-tolerant Lithium-Iron-Phosphate (LFP) batteries instead of older lead-acid units.',
          vi: 'Nối dòng một chiều từ tấm pin mái nhà qua Smart Inverter và nạp vào cụm pin LFP chịu nhiệt thay cho ắc quy chì-axit cũ.',
        },
        solvedSubtitle: {
          en: 'Clean power routed! Smart inverters supply appliances while LFP banks store daytime surplus across thousands of cycles without overheating.',
          vi: 'Đấu nối hoàn hảo! Bộ nghịch lưu cấp điện sinh hoạt còn cụm pin LFP tích trữ điện dư không bị quá nhiệt.',
        },
        vocabUnlocked: {
          word: 'smart inverters',
          meaningVi: 'Bộ nghịch lưu thông minh chuyển đổi dòng DC từ pin mặt trời cho hộ gia đình',
        },
        wireConfig: {
          wires: [
            {
              id: 'pv_to_inverter',
              fromLabel: 'ROOFTOP PV',
              fromX: 340,
              fromY: 285,
              toLabel: 'SMART INVERTER',
              toX: 640,
              toY: 285,
              colorHex: 0xf59e0b,
            },
            {
              id: 'inverter_to_lfp',
              fromLabel: 'SMART INVERTER',
              fromX: 640,
              fromY: 285,
              toLabel: 'LFP BATTERY',
              toX: 940,
              toY: 285,
              colorHex: 0x10b981,
            },
          ],
        },
      },
      {
        id: 'solar-backup',
        index: 2,
        titleEn: 'Stage 3 · 20-Millisecond Night Backup',
        titleVi: 'Chặng 3 · Phản hồi Dự phòng Dưới 20ms',
        mechanicType: 'dial_calibrate',
        visualTheme: 'solar_backup',
        instructionBanner: 'CALIBRATE CONTROLLER TRANSFER DELAY TO 20 MS OR FASTER',
        hintVi: 'Kéo bộ điều chỉnh thời gian chuyển mạch về vùng ≤ 20 ms để giữ sáng bệnh viện ban đêm',
        introSubtitle: {
          en: 'After sunset, hospitals and water pumps cannot tolerate power flickers. Tune controller response down to 20 milliseconds or faster and eliminate 8% rural line loss.',
          vi: 'Ban đêm bệnh viện và trạm bơm không được gián đoạn. Hãy chỉnh bộ điều khiển kích hoạt dự phòng ≤ 20 mili-giây và bỏ 8% hao hụt dây xa.',
        },
        solvedSubtitle: {
          en: 'Seamless 20 ms discharge locked! Critical town pumps glow steadily with zero high-voltage rural transmission waste.',
          vi: 'Chuyển mạch 20 ms hoàn tất! Bệnh viện và trạm bơm sáng đèn liền mạch, tiết kiệm trọn 8% điện hao hụt đường dài.',
        },
        vocabUnlocked: {
          word: 'twenty milliseconds',
          meaningVi: '20 mili-giây — tốc độ xả pin dự phòng tức thời khi lưới chính sập',
        },
        dialConfig: {
          label: 'TRANSFER DELAY',
          unit: 'ms',
          min: 5,
          max: 100,
          initialValue: 75,
          targetMin: 5,
          targetMax: 22,
          targetLabel: 'SEAMLESS (≤ 20 ms)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0x10b981,
        },
      },
    ],
  };
}

function buildPeatlandsScenario(): ReadingScenarioPlan {
  return {
    scenarioId: 'wetland_peatlands',
    topicContextId: 'energy_climate',
    titleEn: 'Wetland Peatlands · Anoxic Carbon Vault',
    titleVi: 'Đầm lầy Than bùn · Khóa Chặt Kho Carbon Tự nhiên',
    heroRoleEn: 'Peatland Conservationist',
    heroRoleVi: 'Kỹ sư Phục hồi Đất ngập nước',
    backdrop: {
      topHex: 0x091a16,
      bottomHex: 0x122b23,
      floorHex: 0x0c211b,
      accentHex: 0x10b981,
      glowHex: 0x38bdf8,
    },
    openingBeat: {
      titleEn: 'Drained Mire Alert · Greenhouse Carbon Escaping',
      titleVi: 'Báo động Thoát nước · Tầng Than bùn Đang Giải phóng Khí Nhà kính',
      subtitle: {
        en: 'Peatlands store twice as much carbon as all forests combined, but drainage ditches let oxygen in. Seal the drains and restore Sphagnum mosses!',
        vi: 'Đất than bùn giữ lượng carbon gấp đôi toàn bộ rừng thế giới, nhưng mương thoát nước đang làm oxy xâm nhập. Hãy phục hồi đầm lầy ngay!',
      },
      ctaLabelEn: 'Restore Mire',
      ctaLabelVi: 'Phục hồi đầm lầy',
    },
    completionBeat: {
      badgeTitle: 'Steward of Anoxic Peatlands',
      subtitle: {
        en: 'Waterlogged anoxic stability is restored and double forest carbon remains safely buried. Enter the IELTS Reading Exam!',
        vi: 'Môi trường ngập yếm khí đã khóa chặt kho carbon dưới lớp rêu Sphagnum! Sẵn sàng bước vào Đề thi IELTS Reading.',
      },
    },
    stages: [
      {
        id: 'peat-water',
        index: 0,
        titleEn: 'Stage 1 · Seal Agricultural Drainage Ditches',
        titleVi: 'Chặng 1 · Đóng Cống Ngăn Thoát thủy',
        mechanicType: 'toggle_switch',
        visualTheme: 'peat_water',
        instructionBanner: 'CLOSE BOTH DRAINAGE GATES TO RE-FLOOD THE PEATLAND',
        hintVi: 'Gạt cả 2 cửa xả mương nông nghiệp về trạng thái ĐÓNG để giữ nước lại đầm lầy',
        introSubtitle: {
          en: 'Open agricultural drains expose buried carbon to oxygen. Flip both sluice gates closed to re-wet the drained peat mire.',
          vi: 'Mương thoát nước nông nghiệp khiến carbon tiếp xúc với oxy và bay lên khí quyển. Hãy đóng cả 2 cống xả để làm ngập lại đầm lầy.',
        },
        solvedSubtitle: {
          en: 'Drains sealed! Rising groundwater shuts out oxygen and creates waterlogged anoxic conditions.',
          vi: 'Đã bịt kín mương thoát nước! Nước dâng trở lại tạo điều kiện ngập nước thiếu oxy (anoxic).',
        },
        vocabUnlocked: {
          word: 'waterlogged anoxic conditions',
          meaningVi: 'Điều kiện ngập nước thiếu oxy giúp làm chậm phân hủy thực vật',
        },
        switchConfig: {
          switches: [
            {
              id: 'north_drain',
              label: 'NORTH DRAIN GATE',
              onText: 'DRAINING',
              offText: 'SEALED',
              x: 500,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
            {
              id: 'east_drain',
              label: 'EAST DRAIN GATE',
              onText: 'DRAINING',
              offText: 'SEALED',
              x: 780,
              y: 455,
              initialOn: true,
              targetOn: false,
            },
          ],
        },
      },
      {
        id: 'peat-moss',
        index: 1,
        titleEn: 'Stage 2 · Sphagnum Moss Living Carpet',
        titleVi: 'Chặng 2 · Phủ Thảm Rêu Sphagnum Giữ nước',
        mechanicType: 'drag_snap',
        visualTheme: 'peat_moss',
        instructionBanner: 'DRAG SPHAGNUM MOSS PADS ONTO THE FLOODED PEAT BEDS',
        hintVi: 'Kéo hai thảm rêu Sphagnum đặt lên bề mặt đất than bùn đang ngập nước',
        introSubtitle: {
          en: 'Sphagnum mosses hold twenty times their dry weight in water and seal acidic peat layers beneath. Drag both moss carpets onto the mire.',
          vi: 'Rêu Sphagnum giữ lượng nước gấp 20 lần trọng lượng khô và tạo tầng axit ít oxy bên dưới. Hãy phủ 2 thảm rêu lên vùng bùn ngập.',
        },
        solvedSubtitle: {
          en: 'Living Sphagnum sponge established! Plant decomposition slows to a crawl, locking thick organic peat over centuries.',
          vi: 'Thảm rêu Sphagnum đã bám rễ! Tốc độ phân hủy thực vật chậm lại tối đa, tích tụ tầng than bùn dày qua nhiều thế kỷ.',
        },
        vocabUnlocked: {
          word: 'decomposition',
          meaningVi: 'Sự phân hủy thực vật — bị làm chậm tối đa trong điều kiện ngập yếm khí',
        },
        snapConfig: {
          parts: [
            {
              id: 'moss_west',
              label: 'Sphagnum Pad A',
              subLabel: '20x Water Sponge',
              colorHex: 0x10b981,
              startX: 290,
              startY: 458,
              width: 170,
              height: 56,
              shape: 'moss_pad',
            },
            {
              id: 'moss_east',
              label: 'Sphagnum Pad B',
              subLabel: 'Acidic Seal',
              colorHex: 0x34d399,
              startX: 990,
              startY: 458,
              width: 170,
              height: 56,
              shape: 'moss_pad',
            },
          ],
          targets: [
            {
              id: 'mire_left',
              label: 'PEAT BED WEST',
              x: 495,
              y: 318,
              width: 180,
              height: 68,
              acceptPartId: 'moss_west',
            },
            {
              id: 'mire_right',
              label: 'PEAT BED EAST',
              x: 785,
              y: 318,
              width: 180,
              height: 68,
              acceptPartId: 'moss_east',
            },
          ],
        },
      },
      {
        id: 'peat-balance',
        index: 2,
        titleEn: 'Stage 3 · Twice Forest Carbon Lock',
        titleVi: 'Chặng 3 · Cân bằng Mực Nước Giữ Carbon',
        mechanicType: 'dial_calibrate',
        visualTheme: 'peat_balance',
        instructionBanner: 'CALIBRATE WATER SATURATION TO 80–95% TO LOCK CARBON',
        hintVi: 'Kéo thanh mực nước bão hòa vào vùng 80–95% để ngăn hoàn toàn oxy hóa carbon',
        introSubtitle: {
          en: 'Set water-table saturation between 80% and 95% so the 3% of land covered by peatlands continues holding twice as much carbon as all forests combined.',
          vi: 'Giữ độ bão hòa mực nước ở mức 80–95% để 3% đất than bùn tiếp tục khóa lượng carbon gấp đôi mọi khu rừng cộng lại.',
        },
        solvedSubtitle: {
          en: 'Anaerobic carbon vault locked! Greenhouse emissions halted.',
          vi: 'Kho lưu trữ carbon yếm khí đã ổn định vĩnh viễn! Ngừng hoàn toàn phát thải khí nhà kính.',
        },
        vocabUnlocked: {
          word: 'twice as much carbon',
          meaningVi: 'Lượng carbon gấp đôi toàn bộ rừng thế giới được dự trữ trong đất than bùn',
        },
        dialConfig: {
          label: 'WATER SATURATION',
          unit: '%',
          min: 20,
          max: 100,
          initialValue: 35,
          targetMin: 80,
          targetMax: 96,
          targetLabel: 'ANOXIC VAULT (80–96%)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0x10b981,
        },
      },
    ],
  };
}

function extractShortTerm(text: string, fallback: string, offset = 0): string {
  const cleaned = text.replace(/\[[^\]]+\]/g, ' ');
  const matches = cleaned.match(/\b[a-zA-Z]{6,}\b/g) ?? [];
  const unique = [...new Set(matches.map((m) => m.toLowerCase()))].filter(
    (w) => !['through', 'between', 'however', 'during', 'because', 'without'].includes(w)
  );
  return unique[offset] ?? fallback;
}

function buildCustomFallbackScenario(
  spec: LevelSpec,
  topicContextId: TopicContextId
): ReadingScenarioPlan {
  const kw1 = extractShortTerm(spec.sourceText, 'mechanism', 0);
  const kw2 = extractShortTerm(spec.sourceText, 'evidence', 1);
  const kw3 = extractShortTerm(spec.sourceText, 'outcome', 2);

  return {
    scenarioId: `custom_${spec.sourceHash.slice(0, 8)}`,
    topicContextId,
    titleEn: spec.title,
    titleVi: `Phân tích Tình huống · ${spec.title}`,
    heroRoleEn: 'Field Context Analyst',
    heroRoleVi: 'Chuyên gia Giải mã Ngữ cảnh',
    backdrop: {
      topHex: 0x0b1224,
      bottomHex: 0x17243f,
      floorHex: 0x101a30,
      accentHex: 0x38bdf8,
      glowHex: 0xa78bfa,
    },
    openingBeat: {
      titleEn: `Field Workbench · ${spec.title}`,
      titleVi: `Bàn Thí nghiệm Ngữ cảnh · ${spec.title}`,
      subtitle: {
        en: 'Before entering the IELTS Reading Exam, assemble the passage’s core specimens, wire its cause-and-effect link, and calibrate evidence confidence directly on the Canvas.',
        vi: 'Trước khi vào Đề thi IELTS Reading, hãy tự tay thu thập từ khóa mẫu vật, nối mạch nhân–quả và hiệu chỉnh độ tin cậy ngay trên Canvas!',
      },
      ctaLabelEn: 'Inspect Evidence',
      ctaLabelVi: 'Khám phá ngữ cảnh',
    },
    completionBeat: {
      badgeTitle: 'Context Field Master',
      subtitle: {
        en: 'All passage mechanisms assembled on the workbench! You are ready to tackle the IELTS Reading Exam.',
        vi: 'Bạn đã lắp ghép xong toàn bộ mạch lập luận của bài đọc! Sẵn sàng chinh phục Đề thi IELTS Reading.',
      },
    },
    stages: [
      {
        id: 'custom-collect',
        index: 0,
        titleEn: 'Stage 1 · Evidence Specimen Placement',
        titleVi: 'Chặng 1 · Thu thập Mẫu vật Trọng tâm',
        mechanicType: 'drag_snap',
        visualTheme: 'custom_collect',
        instructionBanner: 'DRAG BOTH PASSAGE SPECIMENS INTO THE ANALYZER DOCK',
        hintVi: 'Kéo hai mảnh khái niệm trích từ bài đọc đặt vào khay phân tích ở giữa',
        introSubtitle: {
          en: `Drag the core concepts ("${kw1}" & "${kw2}") extracted from your passage into the central analyzer slots.`,
          vi: `Kéo hai mẫu khái niệm cốt lõi ("${kw1}" & "${kw2}") trích từ bài đọc vào đúng ô phân tích trung tâm.`,
        },
        solvedSubtitle: {
          en: `Specimens locked! Both "${kw1}" and "${kw2}" anchor the passage's opening premise.`,
          vi: `Đã khóa mẫu vật! Hai khái niệm "${kw1}" và "${kw2}" là nền tảng dẫn chứng của đoạn văn.`,
        },
        vocabUnlocked: {
          word: kw1,
          meaningVi: `Thuật ngữ trọng tâm xuất hiện trực tiếp trong bài "${spec.title}"`,
        },
        snapConfig: {
          parts: [
            {
              id: 'spec_a',
              label: kw1,
              subLabel: 'Core Concept A',
              colorHex: 0x38bdf8,
              startX: 290,
              startY: 458,
              width: 170,
              height: 56,
              shape: 'specimen_orb',
            },
            {
              id: 'spec_b',
              label: kw2,
              subLabel: 'Core Concept B',
              colorHex: 0xa78bfa,
              startX: 990,
              startY: 458,
              width: 170,
              height: 56,
              shape: 'specimen_orb',
            },
          ],
          targets: [
            {
              id: 'dock_a',
              label: 'SLOT A',
              x: 495,
              y: 295,
              width: 180,
              height: 68,
              acceptPartId: 'spec_a',
            },
            {
              id: 'dock_b',
              label: 'SLOT B',
              x: 785,
              y: 295,
              width: 180,
              height: 68,
              acceptPartId: 'spec_b',
            },
          ],
        },
      },
      {
        id: 'custom-link',
        index: 1,
        titleEn: 'Stage 2 · Cause & Effect Link',
        titleVi: 'Chặng 2 · Nối Mạch Nguyên nhân – Kết quả',
        mechanicType: 'wire_connect',
        visualTheme: 'custom_link',
        instructionBanner: 'WIRE THE CAUSE NODE TO ITS OBSERVED OUTCOME',
        hintVi: 'Kéo dây nối từ nút Nguyên nhân sang nút Hệ quả tương ứng trên sơ đồ',
        introSubtitle: {
          en: `Connect the underlying mechanism ("${kw1}") to its documented outcome ("${kw3}").`,
          vi: `Kéo dây nối cơ chế gốc ("${kw1}") sang kết quả được ghi nhận trong bài ("${kw3}").`,
        },
        solvedSubtitle: {
          en: 'Causal pathway linked! Recognizing cause-and-effect paraphrases prevents FALSE vs NOT GIVEN traps.',
          vi: 'Đã nối xong mạch nhân–quả! Nắm rõ chuỗi này giúp bạn không bị bẫy paraphrase khi làm đề.',
        },
        vocabUnlocked: {
          word: kw3,
          meaningVi: 'Hệ quả cốt lõi liên kết trực tiếp với luận điểm chính của bài đọc',
        },
        wireConfig: {
          wires: [
            {
              id: 'causal_1',
              fromLabel: kw1.toUpperCase(),
              fromX: 370,
              fromY: 290,
              toLabel: kw3.toUpperCase(),
              toX: 910,
              toY: 290,
              colorHex: 0x38bdf8,
            },
          ],
        },
      },
      {
        id: 'custom-calibrate',
        index: 2,
        titleEn: 'Stage 3 · Evidence Verification Lock',
        titleVi: 'Chặng 3 · Khóa Độ Tin cậy Bằng chứng',
        mechanicType: 'dial_calibrate',
        visualTheme: 'custom_calibrate',
        instructionBanner: 'CALIBRATE VERIFICATION PRECISION TO 80–100%',
        hintVi: 'Kéo thanh kiểm chứng vào vùng 80–100% để mở khóa Đề thi IELTS Reading',
        introSubtitle: {
          en: 'Lock exact-quote verification accuracy above 80% before facing the IELTS questions.',
          vi: 'Hiệu chỉnh độ chính xác đối chiếu câu dẫn chứng lên 80–100% trước khi bước vào Đề thi IELTS.',
        },
        solvedSubtitle: {
          en: 'Evidence scanner calibrated! Proceed to the IELTS Reading Exam.',
          vi: 'Máy quét bằng chứng đã chuẩn hóa! Sẵn sàng bước vào Đề thi IELTS Reading.',
        },
        vocabUnlocked: {
          word: kw2,
          meaningVi: 'Từ khóa kiểm chứng cấu trúc câu trong đoạn văn',
        },
        dialConfig: {
          label: 'VERIFICATION LOCK',
          unit: '%',
          min: 20,
          max: 100,
          initialValue: 35,
          targetMin: 80,
          targetMax: 100,
          targetLabel: 'VERIFIED (80–100%)',
          x: 640,
          y: 468,
          width: 480,
          accentHex: 0x38bdf8,
        },
      },
    ],
  };
}

export function buildReadingScenarioPlan(spec: LevelSpec): ReadingScenarioPlan {
  const profile = classifyTopicContext(spec);
  const haystack = `${spec.title} ${spec.sourceText}`.toLowerCase();

  if (profile.id === 'shinkansen_maglev') {
    return buildShinkansenScenario();
  }
  if (profile.id === 'urban_ecology') {
    return buildUrbanBirdsScenario();
  }
  if (profile.id === 'cognitive_neuro') {
    if (
      /\b(neural|cortical|synaptic|stdp|backpropagation|neuromorphic|predictive coding|twenty watts)\b/.test(
        haystack
      )
    ) {
      return buildNeuromorphicScenario();
    }
    return buildCognitiveFatigueScenario();
  }
  if (profile.id === 'energy_climate') {
    if (/\b(peatland|peatlands|sphagnum|anoxic|wetland|mire|decomposition)\b/.test(haystack)) {
      return buildPeatlandsScenario();
    }
    return buildSolarMicrogridScenario();
  }

  return buildCustomFallbackScenario(spec, profile.id);
}
