import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  validateSpec,
  type LevelSpec,
  type Skill,
} from '@ielts-quest/shared';

export interface BuiltInQuestMeta {
  readonly id: string;
  readonly bandTierLabel: string;
  readonly realmName: string;
  readonly guardianName: string;
  readonly rawSpec: unknown;
}

const RAW_FIXTURE_QUESTS: readonly BuiltInQuestMeta[] = [
  {
    id: 'B45_URBAN_BIRDS',
    bandTierLabel: 'Band 4.5 - 5.0',
    realmName: 'Novice Citadel',
    guardianName: 'Distractor Imp',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 4.5,
      title: 'How Birds Survive and Adapt in Modern Cities',
      sourceText:
        '[A] Cities around the world are growing faster than ever before. Concrete buildings, busy asphalt roads, and tall glass towers are replacing natural green forests and open grasslands. While many wild animal species struggle to survive in these artificial human environments, certain bird species have shown surprising resilience and ability to adapt.\n\n[B] Recent scientific studies conducted in major metropolitan areas show that urban green spaces, such as public parks, community gardens, and tree-lined streets, play a crucial role in supporting local avian populations. Birds in urban centers often modify their natural behaviors to overcome new challenges. For instance, several songbird species have been observed singing at higher audio frequencies or during quieter nighttime hours to ensure their mating calls and territorial warnings are heard above the loud, continuous rumble of city traffic.\n\n[C] In addition to noise pollution, city birds must find dependable food sources and safe nesting locations. Urban birds frequently build nests using artificial materials, such as string, plastic ribbons, and insulation fibers. Urban planners and architects are now recognizing the ecological importance of green corridors—continuous pathways of vegetation that connect separate parks—allowing birds to travel safely across the urban landscape.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Most wild animal species find it easy to live in large modern cities.',
          answer: 'FALSE',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'While many wild animal species struggle to survive in these artificial human environments, certain bird species have shown surprising resilience and ability to adapt.',
          },
        },
        {
          id: 'q2',
          type: 'short_answer',
          prompt:
            'What do continuous pathways of vegetation connecting city parks provide for birds? (Max 2 words)',
          maxWords: 2,
          answer: 'green corridors',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'Urban planners and architects are now recognizing the ecological importance of green corridors—continuous pathways of vegetation that connect separate parks',
          },
        },
        {
          id: 'q3',
          type: 'gap_fill',
          prompt:
            'Some songbirds sing during quieter _____ hours so their calls can be heard over traffic.',
          maxWords: 1,
          answer: 'nighttime',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'several songbird species have been observed singing at higher audio frequencies or during quieter nighttime hours',
          },
        },
      ],
    },
  },
  {
    id: 'B65_COGNITIVE_FATIGUE',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Adept Sanctuary',
    guardianName: 'Heading Golem',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 6.5,
      title: 'Cognitive Fatigue and Economic Decision-Making',
      sourceText:
        '[A] In contemporary knowledge-based economies, professionals are regularly required to sustain high levels of focused mental effort over prolonged periods. While physical exhaustion has been extensively cataloged, the subtle mechanisms through which sustained cognitive exertion destabilizes rational decision-making remain an active domain of inquiry.\n\n[B] An empirical investigation published in PLOS ONE by Mullette-Gillman and colleagues sought to examine how prolonged mental engagement modulates economic risk preferences. One cohort completed ninety minutes of intensive working memory challenges (the demanding N-back task), while a control group engaged in passive, non-taxing activities, such as viewing nature documentaries.\n\n[C] Contrary to the initial hypothesis that cognitive exhaustion would systematically induce extreme risk aversion, the empirical data revealed that cognitive fatigue significantly escalated intra-individual choice variability. Fatigued subjects did not simply make more conservative choices; rather, their decision-making strategies became erratic and inconsistent across repeated trials.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'The study found that mentally fatigued participants consistently made safer, more conservative choices.',
          answer: 'FALSE',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'Fatigued subjects did not simply make more conservative choices; rather, their decision-making strategies became erratic and inconsistent across repeated trials.',
          },
        },
        {
          id: 'q2',
          type: 'mcq',
          prompt: 'What activity was assigned to the control group during the experiment?',
          options: [
            'A. Performing the ninety-minute N-back task',
            'B. Viewing nature documentaries',
            'C. Diagnosing complex medical cases',
            'D. Evaluating stock fluctuations',
          ],
          answer: 'B. Viewing nature documentaries',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'while a control group engaged in passive, non-taxing activities, such as viewing nature documentaries.',
          },
        },
        {
          id: 'q3',
          type: 'match_heading',
          prompt: 'Select the best heading for Paragraph B.',
          paragraphRef: 'Paragraph B',
          headings: [
            'i. Experimental design and group tasks',
            'ii. Financial markets in modern economies',
            'iii. Unexpected inconsistency in fatigued choices',
          ],
          answer: 'i. Experimental design and group tasks',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'One cohort completed ninety minutes of intensive working memory challenges (the demanding N-back task), while a control group engaged in passive, non-taxing activities',
          },
        },
        {
          id: 'q4',
          type: 'match_info',
          prompt: 'Which paragraph mentions a contrast between physical exhaustion and mental exertion?',
          paragraphLabels: ['Paragraph A', 'Paragraph B', 'Paragraph C'],
          answer: 'Paragraph A',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'While physical exhaustion has been extensively cataloged, the subtle mechanisms through which sustained cognitive exertion destabilizes rational decision-making remain an active domain of inquiry.',
          },
        },
      ],
    },
  },
  {
    id: 'B75_NEURAL_NETWORKS',
    bandTierLabel: 'Band 7.5 - 8.0+',
    realmName: 'Grandmaster Spire',
    guardianName: 'Titan of Syntax',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 8.0,
      title: 'Artificial Neural Networks & Cortical Computation',
      sourceText:
        '[A] Deep artificial neural networks exhibit remarkable proficiency in narrow pattern recognition tasks, yet substantial divergence persists between computational deep learning paradigms and biological cortical computation. Biologists emphasize that deep backpropagation is biologically implausible due to the non-local transmission of weight updates and strict temporal symmetry between forward and backward passes.\n\n[B] In mammalian neocortices, synaptic plasticity operates under decentralized, local learning rules such as Spike-Timing-Dependent Plasticity (STDP). Recent interdisciplinary investigations explore predictive coding architectures as biologically feasible alternatives, postulating that cortical hierarchies generate top-down predictions reconciled against bottom-up sensory discrepancy signals.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'Backpropagation closely replicates how human brain synapses transmit weight updates.',
          answer: 'FALSE',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'Biologists emphasize that deep backpropagation is biologically implausible due to the non-local transmission of weight updates',
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt:
            'In mammalian neocortices, synaptic plasticity relies on decentralized and _____ learning rules.',
          maxWords: 1,
          answer: 'local',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'synaptic plasticity operates under decentralized, local learning rules such as Spike-Timing-Dependent Plasticity (STDP)',
          },
        },
      ],
    },
  },
  {
    id: 'B55_CAMPUS_ARCHIVE_MAP',
    bandTierLabel: 'Band 5.5 - 6.0',
    realmName: 'Apprentice Groves',
    guardianName: 'Void of Not Given',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'listening',
      targetBand: 5.5,
      title: 'Orientation Tour: The Ancient Manuscripts Wing',
      sourceText:
        '[Audio Transcript] Welcome everyone to the Ancient Manuscripts Wing. Directly to the north of the entrance hall sits the Conservation Lab, where delicate parchment scrolls are restored. To the east beside the courtyard fountain, you will find the Reading Alcove equipped with quiet study desks.',
      questions: [
        {
          id: 'q1',
          type: 'map_label',
          prompt: 'Which room is located directly to the north of the entrance hall?',
          hotspotId: 'NORTH_HALL',
          options: ['Conservation Lab', 'Reading Alcove', 'Rare Books Vault'],
          answer: 'Conservation Lab',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote: 'Directly to the north of the entrance hall sits the Conservation Lab',
          },
        },
        {
          id: 'q2',
          type: 'tfng',
          prompt: 'The Reading Alcove is situated beside a courtyard fountain.',
          answer: 'TRUE',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote:
              'To the east beside the courtyard fountain, you will find the Reading Alcove',
          },
        },
      ],
    },
  },
  {
    id: 'B60_WRITING_AUTOMATION',
    bandTierLabel: 'Band 6.0 - 6.5',
    realmName: 'Tower of Rhetoric',
    guardianName: 'Syntax Sovereign',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'writing',
      targetBand: 6.0,
      title: 'Automation and Future Employment',
      sourceText:
        'In many nations, artificial intelligence and robotics are rapidly replacing traditional human labor in manufacturing, logistics, and data analysis. Some economists argue that this shift will stimulate broader economic growth and spawn new industries, whereas others caution that widespread technological displacement threatens to deepen social inequality. Discuss both views and give your own opinion.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'The prompt notes that artificial intelligence and robotics are replacing traditional human labor.',
          answer: 'TRUE',
          evidence: {
            ref: 'Writing Task 2 Prompt',
            exactQuote:
              'artificial intelligence and robotics are rapidly replacing traditional human labor in manufacturing, logistics, and data analysis',
          },
        },
      ],
    },
  },
  {
    id: 'B65_SPEAKING_CLIMATE_ACTION',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Colosseum of Resonance',
    guardianName: 'Echo Arbiter',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'speaking',
      targetBand: 6.5,
      title: 'Local Environmental Conservation Initiatives',
      sourceText:
        'Describe an environmental project or community initiative that has made a positive impact in your hometown or neighborhood. You should say: what the initiative was, who organized it, what challenges were encountered, and explain why this project was significant for the community.',
      questions: [
        {
          id: 'q1',
          type: 'short_answer',
          prompt:
            'What kind of community initiative does this cue card ask you to describe? (Max 3 words)',
          maxWords: 3,
          answer: 'an environmental project',
          evidence: {
            ref: 'Speaking Cue Card',
            exactQuote: 'Describe an environmental project or community initiative',
          },
        },
      ],
    },
  },
];

export interface ValidatedBuiltInQuest {
  readonly meta: Omit<BuiltInQuestMeta, 'rawSpec'>;
  readonly spec: LevelSpec;
}

export function deriveQuestMeta(spec: LevelSpec, id: string): Omit<BuiltInQuestMeta, 'rawSpec'> {
  const band = spec.targetBand;
  const bandTierLabel =
    band >= 7.5
      ? 'Band 7.5 - 8.0+'
      : band >= 6.5
        ? 'Band 6.5 - 7.0'
        : band >= 5.5
          ? 'Band 5.5 - 6.0'
          : 'Band 4.5 - 5.0';

  if (spec.skill === 'writing') {
    return {
      id,
      bandTierLabel,
      realmName: 'Tower of Rhetoric',
      guardianName: band >= 7.5 ? 'Titan of Syntax' : 'Syntax Sovereign',
    };
  }
  if (spec.skill === 'speaking') {
    return {
      id,
      bandTierLabel,
      realmName: 'Colosseum of Resonance',
      guardianName: 'Echo Arbiter',
    };
  }

  const realmName =
    band >= 7.5
      ? 'Grandmaster Spire'
      : band >= 6.5
        ? 'Adept Sanctuary'
        : band >= 5.5
          ? 'Apprentice Groves'
          : 'Novice Citadel';

  const guardianName =
    band >= 7.5
      ? 'Titan of Syntax'
      : band >= 6.5
        ? 'Heading Golem'
        : band >= 5.5
          ? 'Void of Not Given'
          : 'Distractor Imp';

  return {
    id,
    bandTierLabel,
    realmName,
    guardianName,
  };
}

export function getValidatedBuiltInQuests(skill?: Skill): readonly ValidatedBuiltInQuest[] {
  const results: ValidatedBuiltInQuest[] = [];
  for (const item of RAW_FIXTURE_QUESTS) {
    const validated = validateSpec(item.rawSpec);
    if (!validated.ok) {
      continue;
    }
    if (skill !== undefined && validated.spec.skill !== skill) {
      continue;
    }
    results.push({
      meta: {
        id: item.id,
        bandTierLabel: item.bandTierLabel,
        realmName: item.realmName,
        guardianName: item.guardianName,
      },
      spec: validated.spec,
    });
  }
  return results;
}
