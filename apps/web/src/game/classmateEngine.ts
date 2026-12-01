import type { LevelSpec, WritingTaskType } from '@ielts-quest/shared';
import { getDimensionChapterForSpec } from './dimensionStory.js';
import { computeComboBonus } from './progressionEngine.js';

export interface StoryVocabScene {
  readonly index: number;
  readonly phaseId: string;
  readonly title: string;
  readonly phenomenonProblem: string;
  readonly heroAction: string;
  readonly phenomenonExplanation: string;
  readonly vocabWord: string;
  readonly vocabMeaningVi: string;
  readonly microQuestion: string;
  readonly options: readonly string[];
  readonly correctOption: string;
  readonly simStageIndex: 0 | 1;
  readonly recommendedParamValue: number;
}

export interface ListeningCinematicCue {
  readonly index: number;
  readonly actIndex: number;
  readonly actTitle: string;
  readonly zoneLabel: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly speakerSide: 'left' | 'right';
  readonly pitch: number;
  readonly line: string;
  readonly startPercent: number;
  readonly endPercent: number;
}

export interface ChartSeries {
  readonly id: string;
  readonly label: string;
  readonly color: string;
  readonly marker: 'circle' | 'diamond' | 'square';
  readonly values: readonly number[];
}

export interface WritingChartSpec {
  readonly title: string;
  readonly subtitle: string;
  readonly unit: string;
  readonly yMin: number;
  readonly yMax: number;
  readonly xLabels: readonly string[];
  readonly series: readonly ChartSeries[];
}

export interface TranslationChallengeRound {
  readonly id: string;
  readonly label: string;
  readonly vietnamesePrompt: string;
  readonly targetSentence: string;
  readonly expectedTokens: readonly string[];
  readonly choiceTokens: readonly string[];
  readonly grammarTip: string;
}

export interface WritingIdeaCard {
  readonly id: string;
  readonly section: string;
  readonly outlinePoint: string;
  readonly c1Synonyms: readonly string[];
}

export interface WritingTaskConfig {
  readonly taskType: WritingTaskType;
  readonly minWords: number;
  readonly timerSeconds: number;
  readonly chartSpec: WritingChartSpec | null;
  readonly translationRounds: readonly TranslationChallengeRound[];
  readonly ideaCards: readonly WritingIdeaCard[];
}

export interface SpeakingPowerUp {
  readonly phrase: string;
  readonly meaningVi: string;
}

export interface SpeakingPartGuide {
  readonly part: 'part1' | 'part2' | 'part3';
  readonly title: string;
  readonly cuePrompt: string;
  readonly powerUps: readonly SpeakingPowerUp[];
}

export interface SpeakingDuelProfile {
  readonly examinerName: string;
  readonly duelTitle: string;
  readonly parts: readonly SpeakingPartGuide[];
}

export interface SpeakingTurnComboOutcome {
  readonly nextCombo: number;
  readonly damageToComposure: number;
  readonly matchedBoosters: readonly string[];
  readonly isCritical: boolean;
  readonly comboLabel: string;
}

const READING_VOCAB_BY_PHASE: Readonly<
  Record<
    string,
    {
      readonly vocabWord: string;
      readonly vocabMeaningVi: string;
      readonly microQuestion: string;
      readonly options: readonly string[];
      readonly correctOption: string;
    }
  >
> = {
  'shinkansen-fsw': {
    vocabWord: 'friction stir welding',
    vocabMeaningVi: 'hàn ma sát khuấy liền khối, loại bỏ đinh tán gây mỏi kim loại (-30% trọng lượng)',
    microQuestion: 'Kỹ thuật nối vỏ nhôm giúp giảm ~30% khối lượng toa Shinkansen là gì?',
    options: ['friction stir welding', 'traditional steel rivets', 'overhead catenary wires'],
    correctOption: 'friction stir welding',
  },
  'shinkansen-kingfisher': {
    vocabWord: 'biomimicry',
    vocabMeaningVi: 'phỏng sinh học (mô phỏng mỏ chim bói cá tách dòng khí mượt, giảm 40% tiếng nổ hầm)',
    microQuestion: 'Phương pháp lấy cảm hứng từ mỏ chim bói cá để triệt tiêu "tunnel boom" gọi là gì?',
    options: ['biomimicry', 'thermal expansion', 'metal fatigue'],
    correctOption: 'biomimicry',
  },
  'shinkansen-levitation': {
    vocabWord: 'electromagnetic levitation',
    vocabMeaningVi: 'lơ lửng điện từ (nam châm siêu dẫn -269°C nâng tàu cách ray 10 cm khi >150 km/h)',
    microQuestion: 'Cơ chế nào giữ đoàn tàu SCMaglev nổi cách mặt ray bê tông 10 cm không chạm bánh?',
    options: ['electromagnetic levitation', 'rubber tire traction', 'hydraulic damping'],
    correctOption: 'electromagnetic levitation',
  },
  'shinkansen-lsm': {
    vocabWord: 'alternating polarity',
    vocabMeaningVi: 'đảo cực từ luân phiên (dòng xoay chiều 3 pha vừa kéo mũi vừa đẩy đuôi tàu >600 km/h)',
    microQuestion: 'Cuộn dây dọc tường ray dùng nguyên lý nào để kéo & đẩy tàu tăng tốc tới 603 km/h?',
    options: ['alternating polarity', 'manual gear shifting', 'steam compression'],
    correctOption: 'alternating polarity',
  },
  'ecology-resilience': {
    vocabWord: 'acoustic adaptation',
    vocabMeaningVi: 'thích nghi âm học (chim hát tần số cao hơn hoặc vào ban đêm để vượt tiếng ồn xe)',
    microQuestion: 'Chim thành thị đối phó với tiếng ồn giao thông liên tục bằng cách nào?',
    options: [
      'singing at higher frequencies',
      'migrating permanently to deserts',
      'building deeper underground nests',
    ],
    correctOption: 'singing at higher frequencies',
  },
  'ecology-corridors': {
    vocabWord: 'green corridors',
    vocabMeaningVi: 'hành lang xanh (dải thảm thực vật liên thông giữa các công viên đô thị)',
    microQuestion: 'Thuật ngữ chỉ tuyến cây xanh nối liền các công viên tách rời nhau là gì?',
    options: ['green corridors', 'asphalt junctions', 'concrete towers'],
    correctOption: 'green corridors',
  },
  'energy-storage': {
    vocabWord: 'dispatchable storage',
    vocabMeaningVi: 'lưu trữ điều phối (cụm pin chuyển mạch trong 20 ms khi lưới điện chính mất nguồn)',
    microQuestion: 'Bộ điều khiển dùng thành phần nào để cấp điện liền mạch trong 20 ms khi lưới sập?',
    options: ['stored battery reserves', 'high-voltage rural pylons', 'coal steam turbines'],
    correctOption: 'stored battery reserves',
  },
  'energy-peatland': {
    vocabWord: 'transmission loss',
    vocabMeaningVi: 'tổn thất truyền tải (~8% điện năng hao hụt trên đường dây cao thế đi xa)',
    microQuestion: 'Phát điện tại chỗ giúp loại bỏ vấn đề gì của đường dây cao thế truyền tải xa?',
    options: ['eight-percent energy loss', 'solar panel overheating', 'nighttime rainfall'],
    correctOption: 'eight-percent energy loss',
  },
  'neuro-backprop': {
    vocabWord: 'biologically implausible',
    vocabMeaningVi: 'phi khả thi về mặt sinh học (lan truyền ngược AI cần truyền trọng số phi cục bộ)',
    microQuestion: 'Vì sao nhà sinh học nhận định deep backpropagation khác với vỏ não thật?',
    options: [
      'non-local transmission of weight updates',
      'excessive liquid helium cooling',
      'lack of graphical processors',
    ],
    correctOption: 'non-local transmission of weight updates',
  },
  'neuro-stdp': {
    vocabWord: 'predictive coding',
    vocabMeaningVi: 'mã hóa dự đoán (vỏ não đối chiếu dự đoán từ trên xuống với sai lệch cảm giác)',
    microQuestion: 'Kiến trúc nào mô tả vỏ não so sánh dự đoán trên-xuống với tín hiệu sai lệch dưới-lên?',
    options: ['predictive coding', 'global weight broadcasting', 'static clock synchronization'],
    correctOption: 'predictive coding',
  },
};

export function buildReadingStoryScenes(spec: LevelSpec): readonly StoryVocabScene[] {
  const chapter = getDimensionChapterForSpec(spec);
  return chapter.phases.map((phase, idx) => {
    const preset = READING_VOCAB_BY_PHASE[phase.id];
    if (preset) {
      return {
        index: idx,
        phaseId: phase.id,
        title: phase.title,
        phenomenonProblem: phase.phenomenonProblem,
        heroAction: phase.heroAction,
        phenomenonExplanation: phase.phenomenonExplanation,
        vocabWord: preset.vocabWord,
        vocabMeaningVi: preset.vocabMeaningVi,
        microQuestion: preset.microQuestion,
        options: preset.options,
        correctOption: preset.correctOption,
        simStageIndex: phase.simStageIndex,
        recommendedParamValue: phase.recommendedParamValue,
      };
    }

    const words: readonly string[] = spec.sourceText.match(/\b[a-zA-Z]{7,}\b/g) ?? [];
    const fallbackWord = (words[idx * 3] ?? words[0] ?? 'evidence').toLowerCase();
    return {
      index: idx,
      phaseId: phase.id,
      title: phase.title,
      phenomenonProblem: phase.phenomenonProblem,
      heroAction: phase.heroAction,
      phenomenonExplanation: phase.phenomenonExplanation,
      vocabWord: fallbackWord,
      vocabMeaningVi: `Từ khóa học thuật trọng tâm gắn với "${phase.title}"`,
      microQuestion: `Từ khóa học thuật nào phản ánh đúng cơ chế trong "${phase.title}"?`,
      options: [fallbackWord, 'unverified assumption', 'random fluctuation'],
      correctOption: fallbackWord,
      simStageIndex: phase.simStageIndex,
      recommendedParamValue: phase.recommendedParamValue,
    };
  });
}

export function buildListeningCinematicCues(spec: LevelSpec): readonly ListeningCinematicCue[] {
  const lowerTitle = spec.title.toLowerCase();

  if (lowerTitle.includes('maglev') || lowerTitle.includes('tokyo')) {
    const script: readonly Omit<ListeningCinematicCue, 'index' | 'startPercent' | 'endPercent'>[] = [
      {
        actIndex: 0,
        actTitle: 'Act 1 · North Bay Aerodynamics',
        zoneLabel: 'NORTH BAY',
        speakerName: 'Dr. Kenji Sato',
        speakerRole: 'Chief Rail Engineer',
        speakerSide: 'right',
        pitch: 0.92,
        line: 'Good morning engineers and visitors, welcome to the Tokyo High-Speed Rail Exhibit.',
      },
      {
        actIndex: 0,
        actTitle: 'Act 1 · North Bay Aerodynamics',
        zoneLabel: 'NORTH BAY',
        speakerName: 'Dr. Kenji Sato',
        speakerRole: 'Chief Rail Engineer',
        speakerSide: 'right',
        pitch: 0.92,
        line: 'Directly ahead in the North Bay stands our full-scale aluminum nose cone model, sculpted like a kingfisher beak to cut tunnel air-pressure noise.',
      },
      {
        actIndex: 1,
        actTitle: 'Act 2 · West Wing Cryogenics',
        zoneLabel: 'WEST WING',
        speakerName: 'Scholar Echo',
        speakerRole: 'Field Chronicler',
        speakerSide: 'left',
        pitch: 1.12,
        line: 'Over in the West Wing, you can inspect the cryogenic chamber that cools superconducting magnets down to minus 269 degrees Celsius using liquid helium.',
      },
      {
        actIndex: 1,
        actTitle: 'Act 2 · West Wing Cryogenics',
        zoneLabel: 'WEST WING',
        speakerName: 'Dr. Kenji Sato',
        speakerRole: 'Chief Rail Engineer',
        speakerSide: 'right',
        pitch: 0.92,
        line: 'Remember that below 150 kilometers per hour, the train relies on rubber wheels; once it passes 150, opposing magnetic fields lift the carriage ten centimeters above the concrete guideway.',
      },
      {
        actIndex: 2,
        actTitle: 'Act 3 · East Wall Propulsion',
        zoneLabel: 'EAST WALL',
        speakerName: 'Console Operator Maya',
        speakerRole: 'LSM Substation Lead',
        speakerSide: 'right',
        pitch: 1.08,
        line: 'Finally, stop by the Interactive Console on the East Wall to test how three-phase alternating current flips coil polarity and accelerates the train smoothly to 500 kilometers per hour.',
      },
    ];
    return assignPercentages(script);
  }

  if (lowerTitle.includes('manuscript') || lowerTitle.includes('archive')) {
    const script: readonly Omit<ListeningCinematicCue, 'index' | 'startPercent' | 'endPercent'>[] = [
      {
        actIndex: 0,
        actTitle: 'Act 1 · Entrance Hall Briefing',
        zoneLabel: 'ENTRANCE HALL',
        speakerName: 'Chief Archivist Clara',
        speakerRole: 'Curator',
        speakerSide: 'right',
        pitch: 1.04,
        line: 'Welcome everyone to the Ancient Manuscripts Wing.',
      },
      {
        actIndex: 1,
        actTitle: 'Act 2 · North Conservation Wing',
        zoneLabel: 'NORTH HALL',
        speakerName: 'Chief Archivist Clara',
        speakerRole: 'Curator',
        speakerSide: 'right',
        pitch: 1.04,
        line: 'Directly to the north of the entrance hall sits the Conservation Lab, where delicate parchment scrolls are restored.',
      },
      {
        actIndex: 2,
        actTitle: 'Act 3 · East Courtyard Study',
        zoneLabel: 'EAST COURTYARD',
        speakerName: 'Scholar Echo',
        speakerRole: 'Visiting Researcher',
        speakerSide: 'left',
        pitch: 1.12,
        line: 'To the east beside the courtyard fountain, you will find the Reading Alcove equipped with quiet study desks.',
      },
    ];
    return assignPercentages(script);
  }

  const cleanedTranscript = spec.sourceText.replace(/^\[Audio Transcript\]\s*/i, '').trim();
  const sentences = cleanedTranscript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const rawList = sentences.length > 0 ? sentences : [cleanedTranscript];

  const script: readonly Omit<ListeningCinematicCue, 'index' | 'startPercent' | 'endPercent'>[] =
    rawList.map((line, idx) => {
      const actIndex =
        rawList.length <= 2 ? idx : Math.min(2, Math.floor((idx / rawList.length) * 3));
      const isLeft = idx % 2 === 1;
      return {
        actIndex,
        actTitle: `Act ${String(actIndex + 1)} · Stage Sequence`,
        zoneLabel: actIndex === 0 ? 'ZONE A' : actIndex === 1 ? 'ZONE B' : 'ZONE C',
        speakerName: isLeft ? 'Scholar' : 'Exhibit Guide',
        speakerRole: isLeft ? 'Candidate' : 'Presenter',
        speakerSide: isLeft ? 'left' : 'right',
        pitch: isLeft ? 1.1 : 0.96,
        line,
      };
    });
  return assignPercentages(script);
}

function assignPercentages(
  items: readonly Omit<ListeningCinematicCue, 'index' | 'startPercent' | 'endPercent'>[]
): readonly ListeningCinematicCue[] {
  const totalWords = Math.max(
    1,
    items.reduce((sum, item) => sum + Math.max(1, item.line.split(/\s+/).filter(Boolean).length), 0)
  );
  let cursor = 0;
  return items.map((item, index) => {
    const w = Math.max(1, item.line.split(/\s+/).filter(Boolean).length);
    const span = (w / totalWords) * 100;
    const startPercent = cursor;
    const endPercent = index === items.length - 1 ? 100 : Math.min(100, cursor + span);
    cursor = endPercent;
    return {
      ...item,
      index,
      startPercent,
      endPercent,
    };
  });
}

export function findCinematicCueAtProgress(
  cues: readonly ListeningCinematicCue[],
  progressPercent: number
): ListeningCinematicCue | null {
  if (cues.length === 0) return null;
  const clamped = Math.max(0, Math.min(100, progressPercent));
  const found = cues.find((c) => clamped >= c.startPercent && clamped <= c.endPercent);
  return found ?? cues[cues.length - 1] ?? null;
}

export function resolveWritingTaskType(spec: LevelSpec): WritingTaskType {
  if (spec.writingTaskType === 'task1' || spec.writingTaskType === 'task2') {
    return spec.writingTaskType;
  }
  const lower = `${spec.title} ${spec.sourceText}`.toLowerCase();
  if (
    lower.includes('task 1') ||
    lower.includes('line chart') ||
    lower.includes('bar chart') ||
    lower.includes('at least 150 words')
  ) {
    return 'task1';
  }
  return 'task2';
}

const TASK1_RENEWABLE_CHART: WritingChartSpec = {
  title: 'OECD Renewable Electricity Share by Source (2015–2025)',
  subtitle: 'Percentage (%) of total grid generation across Solar PV, Wind Power & Hydropower',
  unit: '%',
  yMin: 0,
  yMax: 50,
  xLabels: ['2015', '2017', '2019', '2021', '2023', '2025'],
  series: [
    {
      id: 'solar',
      label: 'Solar PV',
      color: '#f59e0b',
      marker: 'circle',
      values: [12, 17, 23, 30, 38, 44],
    },
    {
      id: 'wind',
      label: 'Wind Power',
      color: '#38bdf8',
      marker: 'diamond',
      values: [18, 22, 26, 31, 34, 37],
    },
    {
      id: 'hydro',
      label: 'Hydropower',
      color: '#10b981',
      marker: 'square',
      values: [29, 28, 28, 27, 26, 26],
    },
  ],
};

export function getWritingTaskConfig(spec: LevelSpec): WritingTaskConfig {
  const taskType = resolveWritingTaskType(spec);

  if (taskType === 'task1') {
    return {
      taskType: 'task1',
      minWords: 150,
      timerSeconds: 20 * 60,
      chartSpec: TASK1_RENEWABLE_CHART,
      translationRounds: [
        {
          id: 't1-r1',
          label: 'Round 1 · Overview Statement',
          vietnamesePrompt:
            'Nhìn chung, tỷ trọng điện mặt trời và điện gió đều tăng mạnh, trong khi thủy điện giảm nhẹ.',
          targetSentence:
            'Overall, the shares of solar and wind power rose markedly, whereas hydropower experienced a slight decline.',
          expectedTokens: [
            'Overall,',
            'the shares of solar and wind power',
            'rose markedly,',
            'whereas hydropower',
            'experienced a slight decline.',
          ],
          choiceTokens: [
            'rose markedly,',
            'experienced a slight decline.',
            'Overall,',
            'whereas hydropower',
            'the shares of solar and wind power',
            'dropped dramatically',
          ],
          grammarTip:
            'Dùng "Overall," mở đầu đoạn tổng quan và liên từ tương phản "whereas" để đối chiếu 2 xu hướng ngược nhau.',
        },
        {
          id: 't1-r2',
          label: 'Round 2 · Surge Comparison',
          vietnamesePrompt:
            'Từ 2015 đến 2025, sản lượng điện mặt trời tăng vọt từ 12% lên mức đỉnh 44%.',
          targetSentence:
            'Between 2015 and 2025, solar PV generation surged sharply from 12% to a peak of 44%.',
          expectedTokens: [
            'Between 2015 and 2025,',
            'solar PV generation',
            'surged sharply',
            'from 12%',
            'to a peak of 44%.',
          ],
          choiceTokens: [
            'from 12%',
            'Between 2015 and 2025,',
            'surged sharply',
            'to a peak of 44%.',
            'solar PV generation',
            'remained stagnant',
          ],
          grammarTip:
            'Collocation chuẩn Band 7.0+: "surged sharply from X to a peak of Y".',
        },
        {
          id: 't1-r3',
          label: 'Round 3 · Overtaking Milestone',
          vietnamesePrompt:
            'Điện gió đã vượt qua thủy điện vào năm 2021 trước khi đạt 37% vào năm 2025.',
          targetSentence:
            'Wind power overtook hydropower in 2021 before reaching 37% in 2025.',
          expectedTokens: [
            'Wind power',
            'overtook hydropower',
            'in 2021',
            'before reaching 37%',
            'in 2025.',
          ],
          choiceTokens: [
            'in 2021',
            'overtook hydropower',
            'in 2025.',
            'Wind power',
            'before reaching 37%',
            'fell behind solar',
          ],
          grammarTip:
            'Cấu trúc rút gọn "before + V-ing" giúp câu mô tả chuỗi mốc thời gian tự nhiên và súc tích.',
        },
      ],
      ideaCards: [
        {
          id: 't1-intro',
          section: '1. Introduction (Paraphrase)',
          outlinePoint: 'Diễn đạt lại đề: biểu đồ đường so sánh tỷ lệ % điện năng tái tạo từ 3 nguồn (2015–2025).',
          c1Synonyms: ['The line graph compares', 'the proportion of electricity', 'over a ten-year period'],
        },
        {
          id: 't1-overview',
          section: '2. Overview (No raw numbers)',
          outlinePoint: 'Nêu 2 xu hướng chính: Solar & Wind tăng trưởng mạnh (Solar vươn lên dẫn đầu); Hydro ổn định/giảm nhẹ.',
          c1Synonyms: ['Overall, it is evident that', 'upward trajectory', 'surpassed all other sources'],
        },
        {
          id: 't1-body',
          section: '3. Body Data Grouping',
          outlinePoint: 'Đoạn 1: Solar (12% → 44%) & Wind (18% → 37%, vượt Hydro năm 2021). Đoạn 2: Hydro dao động hẹp 29% → 26%.',
          c1Synonyms: ['surged more than threefold', 'remained relatively steady', 'widened the gap'],
        },
      ],
    };
  }

  return {
    taskType: 'task2',
    minWords: 250,
    timerSeconds: 40 * 60,
    chartSpec: null,
    translationRounds: [
      {
        id: 't2-r1',
        label: 'Round 1 · Balanced Concession',
        vietnamesePrompt:
          'Mặc dù tự động hóa nâng cao hiệu suất công nghiệp, việc thay thế nhân lực đe dọa làm sâu sắc bất bình đẳng.',
        targetSentence:
          'Although automation enhances industrial productivity, workforce displacement threatens to deepen inequality.',
        expectedTokens: [
          'Although automation',
          'enhances industrial productivity,',
          'workforce displacement',
          'threatens to deepen',
          'inequality.',
        ],
        choiceTokens: [
          'workforce displacement',
          'Although automation',
          'inequality.',
          'threatens to deepen',
          'enhances industrial productivity,',
          'eliminates every job',
        ],
        grammarTip:
          'Câu phức nhượng bộ ("Although A, B") giúp ghi điểm cao ở tiêu chí Grammatical Range & Cohesion.',
      },
      {
        id: 't2-r2',
        label: 'Round 2 · Economic Growth Mechanism',
        vietnamesePrompt:
          'Việc ứng dụng AI tạo ra những ngành nghề kỹ thuật mới và thúc đẩy tăng trưởng kinh tế dài hạn.',
        targetSentence:
          'Adopting AI spawns specialized technical sectors and fosters long-term economic growth.',
        expectedTokens: [
          'Adopting AI',
          'spawns specialized technical sectors',
          'and fosters',
          'long-term economic growth.',
        ],
        choiceTokens: [
          'and fosters',
          'Adopting AI',
          'long-term economic growth.',
          'spawns specialized technical sectors',
          'reduces industrial output',
        ],
        grammarTip:
          'Dùng cụm danh động từ làm chủ ngữ ("Adopting AI...") kèm động từ học thuật "spawns" & "fosters".',
      },
      {
        id: 't2-r3',
        label: 'Round 3 · Policy Recommendation',
        vietnamesePrompt:
          'Chính phủ nên đầu tư vào đào tạo lại kỹ năng nhằm trang bị cho người lao động thích nghi chuyển đổi số.',
        targetSentence:
          'Governments ought to invest in reskilling programs to equip workers for digital transitions.',
        expectedTokens: [
          'Governments ought to invest',
          'in reskilling programs',
          'to equip workers',
          'for digital transitions.',
        ],
        choiceTokens: [
          'to equip workers',
          'in reskilling programs',
          'Governments ought to invest',
          'for digital transitions.',
          'to ban robotics',
        ],
        grammarTip:
          'Cụm "invest in reskilling programs to equip workers for..." rất hiệu quả cho đoạn giải pháp/kết luận.',
      },
    ],
    ideaCards: [
      {
        id: 't2-intro',
        section: '1. Introduction & Thesis',
        outlinePoint: 'Paraphrase vấn đề AI/Robotics thay thế lao động + nêu lập trường cân bằng (cần chính sách chuyển đổi).',
        c1Synonyms: ['technological displacement', 'catalyze economic growth', 'striking a balance'],
      },
      {
        id: 't2-body1',
        section: '2. Body 1 · Optimistic View',
        outlinePoint: 'Tăng năng suất, giảm sai sót, tạo việc làm mới trong kỹ thuật phần mềm, bảo trì & phân tích dữ liệu.',
        c1Synonyms: ['operational efficiency', 'spawn high-skilled roles', 'stimulate innovation'],
      },
      {
        id: 't2-body2',
        section: '3. Body 2 · Risks & Opinion',
        outlinePoint: 'Nguy cơ mất việc ở nhóm lao động phổ thông -> gia tăng khoảng cách giàu nghèo nếu thiếu chương trình đào tạo lại.',
        c1Synonyms: ['exacerbate wealth disparity', 'vocational retraining', 'social safety net'],
      },
    ],
  };
}

export function evaluateTranslationTokens(
  selectedTokens: readonly string[],
  expectedTokens: readonly string[]
): { readonly isCorrect: boolean; readonly accuracyPercent: number } {
  if (expectedTokens.length === 0) {
    return { isCorrect: false, accuracyPercent: 0 };
  }
  let matchedPositions = 0;
  for (let i = 0; i < expectedTokens.length; i += 1) {
    if (selectedTokens[i] === expectedTokens[i]) {
      matchedPositions += 1;
    }
  }
  const isCorrect =
    selectedTokens.length === expectedTokens.length &&
    matchedPositions === expectedTokens.length;
  const accuracyPercent = Math.round((matchedPositions / expectedTokens.length) * 100);
  return { isCorrect, accuracyPercent };
}

export function getSpeakingDuelProfile(spec: LevelSpec): SpeakingDuelProfile {
  const lower = spec.title.toLowerCase();
  const isClimate = lower.includes('environment') || lower.includes('conservation') || lower.includes('climate');

  return {
    examinerName: 'Echo Arbiter',
    duelTitle: `Verbal Duel · ${spec.title}`,
    parts: [
      {
        part: 'part1',
        title: 'Part 1 · Intro Clash',
        cuePrompt: isClimate
          ? 'Do people in your neighborhood care about local green spaces and recycling?'
          : `What are your daily experiences with "${spec.title}"?`,
        powerUps: isClimate
          ? [
              { phrase: 'grassroots initiative', meaningVi: 'sáng kiến cộng đồng tự phát' },
              { phrase: 'environmental awareness', meaningVi: 'nhận thức bảo vệ môi trường' },
              { phrase: 'tangible impact', meaningVi: 'tác động rõ rệt' },
            ]
          : [
              { phrase: 'on a regular basis', meaningVi: 'một cách thường xuyên' },
              { phrase: 'personally speaking', meaningVi: 'xét từ góc độ cá nhân' },
              { phrase: 'notable shift', meaningVi: 'sự chuyển biến đáng chú ý' },
            ],
      },
      {
        part: 'part2',
        title: 'Part 2 · Cue Card Barrage',
        cuePrompt: spec.sourceText,
        powerUps: isClimate
          ? [
              { phrase: 'galvanize local volunteers', meaningVi: 'huy động tình nguyện viên địa phương' },
              { phrase: 'initial logistical hurdles', meaningVi: 'trở ngại hậu cần ban đầu' },
              { phrase: 'long-term sustainability', meaningVi: 'tính bền vững dài hạn' },
            ]
          : [
              { phrase: 'turning point', meaningVi: 'bước ngoặt quan trọng' },
              { phrase: 'overcome initial obstacles', meaningVi: 'vượt qua trở ngại ban đầu' },
              { phrase: 'lasting significance', meaningVi: 'ý nghĩa lâu dài' },
            ],
      },
      {
        part: 'part3',
        title: 'Part 3 · Deep Defense',
        cuePrompt: isClimate
          ? 'Should local governments fund community green projects or rely on citizen volunteers?'
          : `How might policies around "${spec.title}" evolve over the next decade?`,
        powerUps: isClimate
          ? [
              { phrase: 'public-private partnership', meaningVi: 'hợp tác công – tư' },
              { phrase: 'institutional funding', meaningVi: 'nguồn vốn cấp từ chính quyền' },
              { phrase: 'collective responsibility', meaningVi: 'trách nhiệm chung của cộng đồng' },
            ]
          : [
              { phrase: 'regulatory framework', meaningVi: 'khung pháp lý điều tiết' },
              { phrase: 'unintended consequences', meaningVi: 'hệ quả ngoài ý muốn' },
              { phrase: 'consequently', meaningVi: 'hệ quả là' },
            ],
      },
    ],
  };
}

export function evaluateSpeakingTurnCombo(input: {
  readonly transcript: string;
  readonly currentCombo: number;
  readonly estimatedBand: number;
  readonly targetBand: number;
  readonly powerUps: readonly SpeakingPowerUp[];
}): SpeakingTurnComboOutcome {
  const lower = input.transcript.toLowerCase();
  const matchedBoosters = input.powerUps
    .map((p) => p.phrase)
    .filter((phrase) => lower.includes(phrase.toLowerCase()));

  const wordCount = input.transcript.trim().split(/\s+/).filter(Boolean).length;
  const isStrong =
    input.estimatedBand >= input.targetBand ||
    (matchedBoosters.length > 0 && wordCount >= 8) ||
    wordCount >= 24;

  if (!isStrong) {
    return {
      nextCombo: 0,
      damageToComposure: 10,
      matchedBoosters,
      isCritical: false,
      comboLabel: '',
    };
  }

  const comboGain = matchedBoosters.length > 0 ? 2 : 1;
  const nextCombo = input.currentCombo + comboGain;
  const bonusInfo = computeComboBonus(nextCombo);
  const damageToComposure = Math.min(45, 22 + matchedBoosters.length * 10);

  return {
    nextCombo,
    damageToComposure,
    matchedBoosters,
    isCritical: matchedBoosters.length > 0,
    comboLabel: bonusInfo.label || `COMBO x${String(nextCombo)}`,
  };
}
