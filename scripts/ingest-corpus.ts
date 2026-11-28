import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  computeSourceHash,
  normalizeSourceText,
  validateSpec,
  type Skill,
} from '@ielts-quest/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CORPUS_DIR = path.resolve(ROOT_DIR, 'corpus');

interface CorpusQuestionSeed {
  readonly id: string;
  readonly type: 'tfng' | 'mcq' | 'gap_fill' | 'short_answer';
  readonly prompt: string;
  readonly options?: readonly string[];
  readonly maxWords?: number;
  readonly answer: string;
  readonly ref: string;
  readonly exactQuote: string;
}

interface CorpusSeed {
  readonly id: string;
  readonly skill: Skill;
  readonly bandTier: 'band_4_5' | 'band_5_5' | 'band_6_5' | 'band_7_5_plus';
  readonly targetBand: number;
  readonly title: string;
  readonly publisher: string;
  readonly license: string;
  readonly sourceUrl?: string;
  readonly doi?: string;
  readonly passage: string;
  readonly questions: readonly CorpusQuestionSeed[];
}

const SEED_CORPUS: readonly CorpusSeed[] = [
  // ================= READING =================
  {
    id: 'READING_B45_001',
    skill: 'reading',
    bandTier: 'band_4_5',
    targetBand: 4.5,
    title: 'How Urban Birds Adapt to City Noise',
    publisher: 'PLOS ONE Open Access Adaptation (Inspired by Francis et al., 2011)',
    license: 'CC-BY 4.0',
    doi: '10.1371/journal.pone.0027052',
    sourceUrl: 'https://doi.org/10.1371/journal.pone.0027052',
    passage:
      'Modern cities are filled with low-frequency mechanical sounds from traffic and industrial sites. Field studies show that ambient noise acts as an environmental filter across avian communities. Bird species with low-frequency vocalizations often leave noisy habitats because traffic masks their calls, whereas birds that produce higher-frequency songs continue to persist near busy streets. Public parks and tree corridors help shelter resilient bird populations.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'Birds with higher-frequency songs struggle to survive near busy streets.',
        answer: 'FALSE',
        ref: 'Section 1',
        exactQuote:
          'birds that produce higher-frequency songs continue to persist near busy streets',
      },
      {
        id: 'q2',
        type: 'short_answer',
        prompt: 'What acts as an environmental filter across bird communities? (Max 2 words)',
        maxWords: 2,
        answer: 'ambient noise',
        ref: 'Section 1',
        exactQuote: 'ambient noise acts as an environmental filter across avian communities',
      },
    ],
  },
  {
    id: 'READING_B55_001',
    skill: 'reading',
    bandTier: 'band_5_5',
    targetBand: 5.5,
    title: 'The Ecological Significance of Wetland Peatlands',
    publisher: 'IELTS Quest Curated Open Educational Resource',
    license: 'CC0-1.0',
    passage:
      'Peatlands cover roughly three percent of Earth land area yet store twice as much carbon as all forests combined. Waterlogged anoxic conditions dramatically slow down plant decomposition, building thick layers of organic peat over centuries. However, agricultural drainage exposes subsurface carbon to oxygen and releases stored greenhouse gases back into the atmosphere.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'Peatlands store less carbon than the world forests.',
        answer: 'FALSE',
        ref: 'Paragraph 1',
        exactQuote: 'store twice as much carbon as all forests combined',
      },
      {
        id: 'q2',
        type: 'gap_fill',
        prompt: 'Waterlogged anoxic conditions greatly slow down plant _____.',
        maxWords: 1,
        answer: 'decomposition',
        ref: 'Paragraph 1',
        exactQuote: 'Waterlogged anoxic conditions dramatically slow down plant decomposition',
      },
    ],
  },
  {
    id: 'READING_B65_001',
    skill: 'reading',
    bandTier: 'band_6_5',
    targetBand: 6.5,
    title: 'Cognitive Fatigue and Economic Decision-Making',
    publisher: 'PLOS ONE (Mullette-Gillman et al., 2015)',
    license: 'CC-BY 4.0',
    doi: '10.1371/journal.pone.0132022',
    sourceUrl: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0132022',
    passage:
      'Sustained cognitive exertion alters human risk evaluation in unexpected ways. An empirical study in PLOS ONE evaluated economic choices following intensive working memory tasks. Contrary to the prediction that fatigue systematically produces risk aversion, fatigued subjects exhibited heightened intra-individual choice variability and erratic decision-making strategies across repeated trials.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'Fatigued subjects consistently displayed extreme risk aversion.',
        answer: 'FALSE',
        ref: 'Paragraph 1',
        exactQuote:
          'fatigued subjects exhibited heightened intra-individual choice variability and erratic decision-making strategies',
      },
      {
        id: 'q2',
        type: 'mcq',
        prompt: 'How did cognitive fatigue influence participant decision strategies?',
        options: [
          'A. It increased choice variability across repeated trials',
          'B. It eliminated individual risk preferences entirely',
          'C. It improved short-term memory retention',
        ],
        answer: 'A. It increased choice variability across repeated trials',
        ref: 'Paragraph 1',
        exactQuote:
          'fatigued subjects exhibited heightened intra-individual choice variability and erratic decision-making strategies across repeated trials',
      },
    ],
  },
  {
    id: 'READING_B75_001',
    skill: 'reading',
    bandTier: 'band_7_5_plus',
    targetBand: 7.5,
    title: 'Neuromorphic Architecture and Local Synaptic Plasticity',
    publisher: 'IELTS Quest Curated Open Educational Resource',
    license: 'CC0-1.0',
    passage:
      'Conventional von Neumann computing systems experience severe memory bandwidth bottlenecks when running large neural workloads. By contrast, biological neocortices unify processing and localized synaptic storage. Event-driven neuromorphic chips implement local plasticity rules directly at nanoscale junctions, reducing energy expenditure during parallel sensory processing.',
    questions: [
      {
        id: 'q1',
        type: 'gap_fill',
        prompt: 'Biological neocortices unify processing and localized _____ storage.',
        maxWords: 1,
        answer: 'synaptic',
        ref: 'Paragraph 1',
        exactQuote: 'biological neocortices unify processing and localized synaptic storage',
      },
      {
        id: 'q2',
        type: 'tfng',
        prompt: 'Conventional von Neumann systems avoid memory bandwidth bottlenecks.',
        answer: 'FALSE',
        ref: 'Paragraph 1',
        exactQuote:
          'Conventional von Neumann computing systems experience severe memory bandwidth bottlenecks',
      },
    ],
  },

  // ================= LISTENING =================
  {
    id: 'LISTENING_B45_001',
    skill: 'listening',
    bandTier: 'band_4_5',
    targetBand: 4.5,
    title: 'Campus Central Library Orientation Guide',
    publisher: 'IELTS Quest Curated Open Audio Transcript',
    license: 'CC0-1.0',
    passage:
      'Welcome new students to the Campus Central Library. The main lending desk is located immediately to your right upon passing through the security turnstiles. Automated book return machines operate twenty-four hours a day along the western courtyard wall.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        prompt: 'Where is the main lending desk situated? (Max 3 words)',
        maxWords: 3,
        answer: 'to your right',
        ref: 'Audio Transcript',
        exactQuote: 'The main lending desk is located immediately to your right',
      },
    ],
  },
  {
    id: 'LISTENING_B55_001',
    skill: 'listening',
    bandTier: 'band_5_5',
    targetBand: 5.5,
    title: 'Ancient Manuscripts Wing Orientation Tour',
    publisher: 'IELTS Quest Curated Open Audio Transcript',
    license: 'CC0-1.0',
    passage:
      'Good morning visitors. Directly to the north of the entrance rotunda sits the Conservation Lab where specialists restore medieval parchment scrolls. To the east beside the stone courtyard fountain, you will find the quiet Reading Alcove.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The quiet Reading Alcove sits to the east beside the courtyard fountain.',
        answer: 'TRUE',
        ref: 'Audio Transcript',
        exactQuote:
          'To the east beside the stone courtyard fountain, you will find the quiet Reading Alcove',
      },
    ],
  },
  {
    id: 'LISTENING_B65_001',
    skill: 'listening',
    bandTier: 'band_6_5',
    targetBand: 6.5,
    title: 'Marine Microplastics Field Research Seminar',
    publisher: 'IELTS Quest Curated Open Audio Transcript',
    license: 'CC0-1.0',
    passage:
      'In our coastal survey, particulate polymers under five millimeters were retrieved using specialized neuston manta nets. High-density polyethylene fragments accounted for over sixty percent of sampled particles in the estuarine mixing zone.',
    questions: [
      {
        id: 'q1',
        type: 'gap_fill',
        prompt: 'Microplastic samples were collected using neuston _____ nets.',
        maxWords: 1,
        answer: 'manta',
        ref: 'Audio Transcript',
        exactQuote:
          'particulate polymers under five millimeters were retrieved using specialized neuston manta nets',
      },
    ],
  },
  {
    id: 'LISTENING_B75_001',
    skill: 'listening',
    bandTier: 'band_7_5_plus',
    targetBand: 7.5,
    title: 'Precision Laser Interferometry Colloquium',
    publisher: 'IELTS Quest Curated Open Audio Transcript',
    license: 'CC0-1.0',
    passage:
      'Modern optical interferometers detect microscopic spatial strains on the order of ten to the minus twenty-one. Cryogenic sapphire mirror suspensions and squeezed-light injection help suppress thermal and quantum noise floors during observation.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        prompt: 'What material is used in the cryogenic mirror suspensions? (Max 2 words)',
        maxWords: 2,
        answer: 'cryogenic sapphire',
        ref: 'Audio Transcript',
        exactQuote: 'Cryogenic sapphire mirror suspensions and squeezed-light injection',
      },
    ],
  },

  // ================= WRITING =================
  {
    id: 'WRITING_B45_001',
    skill: 'writing',
    bandTier: 'band_4_5',
    targetBand: 4.5,
    title: 'Public Transport Subsidies vs Road Expansions',
    publisher: 'IELTS Quest Curated Writing Prompt',
    license: 'CC0-1.0',
    passage:
      'Some people believe that municipal governments should invest money in subsidizing public buses and trains to reduce traffic congestion. Other people argue that expanding city roads and highways is more effective. Discuss both views and give your opinion.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The prompt asks candidates to discuss both views and state their opinion.',
        answer: 'TRUE',
        ref: 'Writing Prompt',
        exactQuote: 'Discuss both views and give your opinion',
      },
    ],
  },
  {
    id: 'WRITING_B55_001',
    skill: 'writing',
    bandTier: 'band_5_5',
    targetBand: 5.5,
    title: 'Remote Education and University Degree Value',
    publisher: 'IELTS Quest Curated Writing Prompt',
    license: 'CC0-1.0',
    passage:
      'With advances in digital technology, online universities and remote degree programs are becoming increasingly common. Some argue this democratizes education, while others think campus-based study is vital for social and professional development. Discuss both views and give your opinion.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The prompt mentions that online degree programs are growing more common.',
        answer: 'TRUE',
        ref: 'Writing Prompt',
        exactQuote:
          'online universities and remote degree programs are becoming increasingly common',
      },
    ],
  },
  {
    id: 'WRITING_B65_001',
    skill: 'writing',
    bandTier: 'band_6_5',
    targetBand: 6.5,
    title: 'Workforce Automation and Social Safety Nets',
    publisher: 'IELTS Quest Curated Writing Prompt',
    license: 'CC0-1.0',
    passage:
      'Artificial intelligence and automated robotics are poised to replace traditional human jobs in finance, transport, and manufacturing. Some economists advocate for universal basic income funded by robotics taxation, whereas critics claim market re-skilling is sufficient. Discuss both perspectives and present your considered view.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        prompt: 'What policy do some economists propose funding via robotics taxation? (Max 3 words)',
        maxWords: 3,
        answer: 'universal basic income',
        ref: 'Writing Prompt',
        exactQuote: 'Some economists advocate for universal basic income funded by robotics taxation',
      },
    ],
  },
  {
    id: 'WRITING_B75_001',
    skill: 'writing',
    bandTier: 'band_7_5_plus',
    targetBand: 7.5,
    title: 'State Funding of Pure Scientific Research',
    publisher: 'IELTS Quest Curated Writing Prompt',
    license: 'CC0-1.0',
    passage:
      'Governments allocate substantial taxpayer capital to theoretical astrophysics and quantum computing with no immediate commercial utility. Proponents assert that foundational breakthroughs stimulate unforeseen long-term technological transformations, whereas skeptics insist public funds should exclusively address immediate socioeconomic crises. Evaluate both arguments and state your conclusion.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'Proponents claim foundational breakthroughs drive unexpected long-term changes.',
        answer: 'TRUE',
        ref: 'Writing Prompt',
        exactQuote:
          'foundational breakthroughs stimulate unforeseen long-term technological transformations',
      },
    ],
  },

  // ================= SPEAKING =================
  {
    id: 'SPEAKING_B45_001',
    skill: 'speaking',
    bandTier: 'band_4_5',
    targetBand: 4.5,
    title: 'Hometown Features and Daily Habits',
    publisher: 'IELTS Quest Curated Speaking Cue Card',
    license: 'CC0-1.0',
    passage:
      'Describe your hometown and how it has changed in recent years. You should talk about: where your hometown is situated, what people usually do there, what changes have occurred, and explain whether you prefer living there or in another place.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        prompt: 'What place does this cue card ask you to describe? (Max 2 words)',
        maxWords: 2,
        answer: 'your hometown',
        ref: 'Speaking Prompt',
        exactQuote: 'Describe your hometown and how it has changed in recent years',
      },
    ],
  },
  {
    id: 'SPEAKING_B55_001',
    skill: 'speaking',
    bandTier: 'band_5_5',
    targetBand: 5.5,
    title: 'An Influential Teacher or Mentor',
    publisher: 'IELTS Quest Curated Speaking Cue Card',
    license: 'CC0-1.0',
    passage:
      'Describe a teacher or mentor who had a significant positive influence on your educational journey. You should describe: who the individual was, what subject or skill they taught you, how their teaching style differed from others, and explain why their guidance had a lasting effect on your aspirations.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The topic asks about someone with a positive influence on education.',
        answer: 'TRUE',
        ref: 'Speaking Prompt',
        exactQuote:
          'Describe a teacher or mentor who had a significant positive influence on your educational journey',
      },
    ],
  },
  {
    id: 'SPEAKING_B65_001',
    skill: 'speaking',
    bandTier: 'band_6_5',
    targetBand: 6.5,
    title: 'Community Environmental Initiatives and Renewable Energy',
    publisher: 'IELTS Quest Curated Speaking Discussion',
    license: 'CC0-1.0',
    passage:
      'Discuss how grassroots environmental initiatives impact municipal sustainability. Consider: citizen participation in recycling, municipal incentives for solar energy adoption, and the comparative responsibility of multinational corporations versus individual consumers in reducing carbon footprints.',
    questions: [
      {
        id: 'q1',
        type: 'gap_fill',
        prompt: 'The discussion explores how grassroots initiatives impact municipal _____.',
        maxWords: 1,
        answer: 'sustainability',
        ref: 'Speaking Prompt',
        exactQuote: 'grassroots environmental initiatives impact municipal sustainability',
      },
    ],
  },
  {
    id: 'SPEAKING_B75_001',
    skill: 'speaking',
    bandTier: 'band_7_5_plus',
    targetBand: 7.5,
    title: 'Cultural Preservation vs Global Linguistic Homogenization',
    publisher: 'IELTS Quest Curated Speaking Discussion',
    license: 'CC0-1.0',
    passage:
      'Analyze the tensions between global communication using international lingua francas and the preservation of indigenous linguistic heritage. Explore whether state language revitalization policies are practically sustainable in an increasingly interconnected global digital economy.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The discussion addresses global lingua francas and indigenous language preservation.',
        answer: 'TRUE',
        ref: 'Speaking Prompt',
        exactQuote:
          'Analyze the tensions between global communication using international lingua francas and the preservation of indigenous linguistic heritage',
      },
    ],
  },
];

function loadExtraQueueSeeds(): readonly CorpusSeed[] {
  const queuePath = path.join(CORPUS_DIR, 'sources_queue.json');
  if (!fs.existsSync(queuePath)) {
    return [];
  }
  const raw = JSON.parse(fs.readFileSync(queuePath, 'utf-8')) as unknown;
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'items' in raw &&
    Array.isArray((raw as { readonly items: unknown }).items)
  ) {
    return (raw as { readonly items: readonly CorpusSeed[] }).items;
  }
  return [];
}

function ingestCorpus(): void {
  console.log('Starting IELTS Quest Corpus Ingestion Pipeline...');
  const seeds = [...SEED_CORPUS, ...loadExtraQueueSeeds()];

  const registryItems: Array<{
    id: string;
    skill: Skill;
    targetBand: number;
    title: string;
    sourceHash: string;
    filePath: string;
  }> = [];

  const licenseRegistry: Array<{
    id: string;
    publisher: string;
    license: string;
    doi?: string;
    sourceUrl?: string;
  }> = [];

  let passedCount = 0;

  for (const seed of seeds) {
    const normalized = normalizeSourceText(seed.passage);
    const sourceHash = computeSourceHash(normalized);

    const rawSpec: unknown = {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: seed.skill,
      targetBand: seed.targetBand,
      title: seed.title,
      sourceText: normalized,
      questions: seed.questions.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        ...(q.maxWords ? { maxWords: q.maxWords } : {}),
        answer: q.answer,
        evidence: {
          ref: q.ref,
          exactQuote: q.exactQuote,
        },
      })),
    };

    const validated = validateSpec(rawSpec);
    if (!validated.ok) {
      console.error(`Validation failed for ${seed.id}:`, validated.errors);
      continue;
    }

    const targetDir = path.join(CORPUS_DIR, seed.skill, seed.bandTier);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const fileName = `${seed.id}.json`;
    const fullPath = path.join(targetDir, fileName);

    const outputPayload = {
      corpusId: seed.id,
      skill: seed.skill,
      targetBand: seed.targetBand,
      sourceHash,
      source: {
        title: seed.title,
        publisher: seed.publisher,
        license: seed.license,
        ...(seed.doi ? { doi: seed.doi } : {}),
        ...(seed.sourceUrl ? { sourceUrl: seed.sourceUrl } : {}),
      },
      spec: validated.spec,
    };

    fs.writeFileSync(fullPath, JSON.stringify(outputPayload, null, 2), 'utf-8');

    const relativePath = path.relative(CORPUS_DIR, fullPath).replace(/\\/g, '/');
    registryItems.push({
      id: seed.id,
      skill: seed.skill,
      targetBand: seed.targetBand,
      title: seed.title,
      sourceHash,
      filePath: relativePath,
    });

    licenseRegistry.push({
      id: seed.id,
      publisher: seed.publisher,
      license: seed.license,
      ...(seed.doi ? { doi: seed.doi } : {}),
      ...(seed.sourceUrl ? { sourceUrl: seed.sourceUrl } : {}),
    });

    passedCount += 1;
    console.log(`✓ [${seed.skill.toUpperCase()}] ${seed.id} -> ${relativePath}`);
  }

  const registryPath = path.join(CORPUS_DIR, 'metadata', 'registry.json');
  const registryData = {
    version: 1,
    description: 'IELTS Quest Curated Open Access Corpus Registry',
    totalTarget: 400,
    currentTotal: registryItems.length,
    skills: {
      reading: {
        target: 100,
        current: registryItems.filter((i) => i.skill === 'reading').length,
      },
      listening: {
        target: 100,
        current: registryItems.filter((i) => i.skill === 'listening').length,
      },
      writing: {
        target: 100,
        current: registryItems.filter((i) => i.skill === 'writing').length,
      },
      speaking: {
        target: 100,
        current: registryItems.filter((i) => i.skill === 'speaking').length,
      },
    },
    ingestedItems: registryItems,
  };
  fs.writeFileSync(registryPath, JSON.stringify(registryData, null, 2), 'utf-8');

  const licensePath = path.join(CORPUS_DIR, 'metadata', 'licenses.json');
  fs.writeFileSync(licensePath, JSON.stringify(licenseRegistry, null, 2), 'utf-8');

  console.log(`\nCorpus ingestion finished: ${String(passedCount)} exercises stored.`);
}

ingestCorpus();

