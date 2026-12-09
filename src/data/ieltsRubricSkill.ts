import type {
  CriterionKey,
  CriterionRubricSpec,
  ExamPart,
  IeltsTopic,
  SkillRepoReference,
  StrictnessMode,
} from '../types/ielts';

/**
 * Open-source GitHub IELTS Speaking Skill & Scoring Rubric references
 * synthesized for the BandCraft Examiner & Evaluation Skill.
 */
export const GITHUB_SKILL_REFERENCES: SkillRepoReference[] = [
  {
    repo: 'kevin0818-lxd/ielts-speaking-coach',
    url: 'https://github.com/kevin0818-lxd/ielts-speaking-coach',
    artifact: 'SKILL.md & scoring-rubric.md',
    contributionZh:
      '提供结构化四大评分维度（FC / LR / GRA / P）细则、语速/填充词密度/复杂句频率与 ASR 发音置信度量化指标。',
  },
  {
    repo: 'agent-skills/skills/test-prep/ielts-learning-planner',
    url: 'https://github.com/agent-skills/skills',
    artifact: 'test-prep/ielts-learning-planner/SKILL.md',
    contributionZh:
      '定义备考目标分反推差距（Gap-to-Next-Band）与分阶段口语提分行动清单结构。',
  },
  {
    repo: 'learning-zone/ielts-materials',
    url: 'https://github.com/learning-zone/ielts-materials',
    artifact: 'IELTS Speaking Band Descriptors (Public)',
    contributionZh:
      '对齐雅思官方公开口语评分标准（Band 5–9）与四项均权 0.5 分进位规则。',
  },
  {
    repo: 'eliasemon/ielts-speaking-prompts',
    url: 'https://github.com/eliasemon/ielts-speaking-prompts',
    artifact: 'Speaking Examiner Prompts & Topic Templates',
    contributionZh:
      '提供 Part 1/2/3 真实考官追问节奏、Cue Card 提示结构和句式升级范例。',
  },
];

export const IELTS_RUBRIC_SPECS: Record<CriterionKey, CriterionRubricSpec> = {
  FC: {
    key: 'FC',
    nameEn: 'Fluency and Coherence',
    nameZh: '流利性与连贯性',
    weightLabel: '25% 权重',
    summaryZh: '评估语速自然度、停顿性质（思考内容 vs 搜寻词汇）、自我纠正频率及语篇连接词使用。',
    codeIndicators: [
      'WPM 语速区间（目标 125–160 词/分钟）',
      '填充词密度（um / uh / like / you know）',
      '语篇连接标记（furthermore, on the flip side, consequently）',
      '逻辑展开完整度（观点 → 原因 → 例证）',
    ],
    descriptors: [
      {
        band: 9,
        label: 'Band 9 · Expert',
        en: 'Speaks fluently with only rare repetition or self-correction; any hesitation is content-related rather than to find words or grammar. Develops topics fully and appropriately.',
        zh: '表达完全流利，极少重复或自我纠正；任何停顿均因思考观点而非搜寻词汇语法；话题展开充分且自然。',
        examSignal: '无卡顿搜词，逻辑层层递进，连接自然无机械背诵感。',
      },
      {
        band: 8,
        label: 'Band 8 · Very Good',
        en: 'Speaks fluently with only occasional repetition or self-correction; hesitation is usually content-related and only rarely to search for language. Develops topics coherently and appropriately.',
        zh: '表达流畅，偶有重复或自我纠正；停顿多与思考内容相关，极少因语言障碍停顿；论述连贯得体。',
        examSignal: '长段陈述轻松稳定，衔接词多样且贴合语境。',
      },
      {
        band: 7,
        label: 'Band 7 · Good',
        en: 'Speaks at length without noticeable effort or loss of coherence. May demonstrate language-related hesitation at times, or some repetition and/or self-correction. Uses a range of connectives and discourse markers with some flexibility.',
        zh: '能较轻松进行长段表达而不失连贯；偶尔出现语言相关的犹豫、重复或自我纠正；能较灵活使用多种连接词。',
        examSignal: 'Part 2 能稳讲 2 分钟，偶有卡顿但不影响整体理解。',
      },
      {
        band: 6,
        label: 'Band 6 · Competent',
        en: 'Is willing to speak at length, though may lose coherence at times due to occasional repetition, self-correction or hesitation. Uses a range of connectives and discourse markers but not always appropriately.',
        zh: '愿意进行较长表达，但因重复、自纠或犹豫偶有连贯性下降；能使用多种连接词，但并非总是恰当。',
        examSignal: '常见高频重复 and / so / because，偶见突然换思路断层。',
      },
      {
        band: 5,
        label: 'Band 5 · Modest',
        en: 'Usually maintains flow of speech but uses repetition, self-correction and/or slow speech to keep going. Over-uses certain connectives and discourse markers.',
        zh: '基本能维持说话流动，但依赖重复、自纠或放慢语速继续；过度使用个别连接词。',
        examSignal: '复杂话题下明显语速骤降，频繁停顿或套用单一连接词。',
      },
    ],
  },
  LR: {
    key: 'LR',
    nameEn: 'Lexical Resource',
    nameZh: '词汇丰富度',
    weightLabel: '25% 权重',
    summaryZh: '评估话题词汇精准度、地道搭配（Collocations）、习语运用及卡壳时的同义改述（Paraphrasing）能力。',
    codeIndicators: [
      '词汇多样性 TTR（避免高频词反复出现）',
      '地道搭配与自然习语（collocations & idiomatic expressions）',
      '语域得体性（Register：口语自然度 vs 生硬书面词）',
      '有效同义替换与解释能力（Paraphrasing）',
    ],
    descriptors: [
      {
        band: 9,
        label: 'Band 9 · Expert',
        en: 'Uses vocabulary with full flexibility and precision in all topics. Uses idiomatic language naturally and accurately.',
        zh: '在所有话题中完全灵活且精准地用词；自然、准确地运用地道习语与表达。',
        examSignal: '用词贴切且富有细微语义差别，搭配宛如母语者。',
      },
      {
        band: 8,
        label: 'Band 8 · Very Good',
        en: 'Uses a wide vocabulary resource readily and flexibly to convey precise meaning. Uses less common and idiomatic vocabulary skilfully, with occasional inaccuracies. Uses paraphrase effectively as required.',
        zh: '词汇量广，能轻松灵活表达精准含义；熟练使用不常见词和习语，偶有小偏差；善于按需同义改述。',
        examSignal: '高频出现地道短语动词与自然搭配，极少生搬硬套大词。',
      },
      {
        band: 7,
        label: 'Band 7 · Good',
        en: 'Uses vocabulary resource flexibly to discuss a variety of topics. Uses some less common and idiomatic vocabulary and shows some awareness of style and collocation, with some inappropriate choices. Uses paraphrase effectively.',
        zh: '能灵活运用词汇讨论多种话题；使用一定数量不常见词汇与习语，有语体与搭配意识但偶有用词不当；改述有效。',
        examSignal: '能跳出 good / very / important，使用精准话题词汇表达观点。',
      },
      {
        band: 6,
        label: 'Band 6 · Competent',
        en: 'Has a wide enough vocabulary to discuss topics at length and make meaning clear in spite of inappropriacies. Generally paraphrases successfully.',
        zh: '词汇量足以较深入讨论话题，虽有用词不当但不妨碍达意；通常能成功进行改述。',
        examSignal: '意思清楚但高频词重复偏多，地道搭配数量有限。',
      },
      {
        band: 5,
        label: 'Band 5 · Modest',
        en: 'Manages to talk about familiar and unfamiliar topics but uses vocabulary with limited flexibility. Attempts to use paraphrase but with mixed success.',
        zh: '能谈论熟悉与不熟悉的话题，但词汇灵活度有限；尝试同义改述时成败参半。',
        examSignal: '常因找不到准确词而绕圈或直译中式表达。',
      },
    ],
  },
  GRA: {
    key: 'GRA',
    nameEn: 'Grammatical Range and Accuracy',
    nameZh: '语法多样性及准确性',
    weightLabel: '25% 权重',
    summaryZh: '评估简单句与复杂复合句（从句、虚拟语气、倒装、非谓语）的交替使用频率及基础语法错误率。',
    codeIndicators: [
      '复杂结构比例（定语/状语/条件从句、非谓语）',
      '时态一致性（尤其 Part 2 过去经历叙事）',
      '基础错误密度（主谓一致、冠词、介词、单复数）',
      '无错句占比（Error-free sentences ratio）',
    ],
    descriptors: [
      {
        band: 9,
        label: 'Band 9 · Expert',
        en: 'Uses a full range of structures naturally and appropriately. Produces consistently accurate structures apart from "slips" characteristic of native speaker speech.',
        zh: '自然恰当地运用全部语法结构；除母语者常见的偶发口误外，语法始终精准无误。',
        examSignal: '长短句收放自如，复杂时态与从句几乎零失误。',
      },
      {
        band: 8,
        label: 'Band 8 · Very Good',
        en: 'Uses a wide range of structures flexibly. Produces a majority of error-free sentences with only very occasional inappropriacies or basic/non-systematic errors.',
        zh: '灵活运用多种语法结构；绝大多数句子准确无误，仅偶发非系统性小错。',
        examSignal: '自然穿插虚拟语气、让步从句与完成时，错误极少。',
      },
      {
        band: 7,
        label: 'Band 7 · Good',
        en: 'Uses a range of complex structures with some flexibility. Frequently produces error-free sentences, though some grammatical mistakes persist.',
        zh: '能较灵活使用多种复杂结构；经常产出无错句，但仍存在部分语法错误。',
        examSignal: '能稳定驾驭复合句，偶有 he/she 混淆或过去时遗漏。',
      },
      {
        band: 6,
        label: 'Band 6 · Competent',
        en: 'Uses a mix of simple and complex structures, but with limited flexibility. May make frequent mistakes with complex structures, though these rarely cause comprehension problems.',
        zh: '混合使用简单句和复杂句，但灵活度有限；使用复杂结构时错误较多，但很少影响理解。',
        examSignal: '简单句较稳，一到长难句就容易漏动词或时态混乱。',
      },
      {
        band: 5,
        label: 'Band 5 · Modest',
        en: 'Produces basic sentence forms with reasonable accuracy. Uses a limited range of more complex structures, but these usually contain errors and may cause some comprehension problems.',
        zh: '基础句型较准确；复杂结构使用范围有限且常含错误，有时影响理解。',
        examSignal: '过度依赖主谓宾短句，时态与单复数系统性出错。',
      },
    ],
  },
  P: {
    key: 'P',
    nameEn: 'Pronunciation',
    nameZh: '发音表现',
    weightLabel: '25% 权重',
    summaryZh: '评估音素清晰度、单词重音、句子节奏与意群停顿（Chunking）、语调起伏及整体可懂度。',
    codeIndicators: [
      '语音清晰度与连读自然度（Connected speech）',
      '单词重音与句重音对比（Word & sentence stress）',
      '语调表达情绪与重点（Intonation contours）',
      '意群切分与节奏感（Chunking & rhythm）',
    ],
    descriptors: [
      {
        band: 9,
        label: 'Band 9 · Expert',
        en: 'Uses a full range of pronunciation features with precision and subtlety. Sustains flexible use of features throughout. Is effortless to understand.',
        zh: '精准细腻地运用全部发音特征并全程保持灵活；听者毫不费力即可完全理解。',
        examSignal: '语调抑扬顿挫，重弱读层次分明，极富感染力。',
      },
      {
        band: 8,
        label: 'Band 8 · Very Good',
        en: 'Uses a wide range of pronunciation features. Sustains flexible use of features, with only occasional lapses. Is easy to understand throughout; L1 accent has minimal effect on intelligibility.',
        zh: '运用广泛的发音技巧，全程保持稳定仅偶有偏差；全程极易理解，母语口音几乎不影响可懂度。',
        examSignal: '自然连读与弱读明显，语调配合态度变化清晰。',
      },
      {
        band: 7,
        label: 'Band 7 · Good',
        en: 'Shows all the positive features of Band 6 and some, but not all, of the positive features of Band 8.',
        zh: '具备 Band 6 全部优点并展现部分 Band 8 发音特征（有效重音、节奏与语调控制），整体清晰易懂。',
        examSignal: '重音位置大多正确，语调有起伏，个别音素偶有偏差。',
      },
      {
        band: 6,
        label: 'Band 6 · Competent',
        en: 'Uses a range of pronunciation features with mixed control. Shows some effective use of features but this is not sustained. Can generally be understood throughout, though mispronunciation of individual words or sounds reduces clarity at times.',
        zh: '使用多种发音特征但掌控不一；偶尔展现有效语音技巧但未能持续；整体可理解，个别发音错误偶降清晰度。',
        examSignal: '元音饱满度不足或语调略显平直，但不妨碍大体理解。',
      },
      {
        band: 5,
        label: 'Band 5 · Modest',
        en: 'Shows all the positive features of Band 4 and some, but not all, of the positive features of Band 6.',
        zh: '介于 Band 4 与 Band 6 之间，可理解但节奏生硬，单词重音或音素失误较频繁，需听者一定专注力。',
        examSignal: '逐词平读（syllable-timed），尾音吞音或重音错位较多。',
      },
    ],
  },
};

export const STRICTNESS_PROFILES: Record<
  StrictnessMode,
  { label: string; shortDesc: string; promptRule: string }
> = {
  standard: {
    label: '标准官方评分',
    shortDesc: '严格遵循 IELTS 官方公开 Band Descriptors 基准评分',
    promptRule:
      'Calibrate strictly to official IELTS Speaking Band Descriptors (2023+ public rubric). Award realistic scores with zero score inflation.',
  },
  strict: {
    label: '严格压分模拟',
    shortDesc: '模拟严苛考官标准（对模板句、重复词与时态失误从严扣分）',
    promptRule:
      'Apply strict examiner calibration: penalize memorized templates, overuse of fillers, and systematic tense slips by 0.5 band when borderline between two bands.',
  },
  supportive: {
    label: '教练鼓励模式',
    shortDesc: '保持客观评分的同时，重点强化可落地的提分示范与正反馈',
    promptRule:
      'Keep band scoring honest to the official descriptors, while emphasizing encouraging coaching notes and immediately reusable Band 7.5–8.0 phrasing.',
  },
};

export function buildScoringSkillMarkdown(strictness: StrictnessMode): string {
  const strictProfile = STRICTNESS_PROFILES[strictness];
  return `# IELTS Speaking Examiner & Scoring Skill (SKILL.md)

## Source Attribution
Synthesized from open-source GitHub IELTS speaking skills (\`kevin0818-lxd/ielts-speaking-coach\`, \`learning-zone/ielts-materials\`, \`eliasemon/ielts-speaking-prompts\`) aligned with Official IELTS Speaking Band Descriptors.

## Calibration Profile
- Mode: **${strictProfile.label}** (${strictness})
- Rule: ${strictProfile.promptRule}

## Four Equally Weighted Assessment Criteria (25% each)
1. **Fluency and Coherence (FC)**
   - Evaluate speech rate (WPM), hesitation type (content-related vs. language-searching), filler density (\`um\`, \`uh\`, \`like\`, \`you know\`), self-correction, and cohesive discourse markers.
2. **Lexical Resource (LR)**
   - Evaluate vocabulary range, collocation precision, natural idiomaticity, register awareness, and paraphrasing ability.
3. **Grammatical Range and Accuracy (GRA)**
   - Evaluate balance of simple and complex clauses (relative, conditional, concession, participles), tense consistency, and error-free sentence ratio.
4. **Pronunciation (P)**
   - Evaluate intelligibility, phoneme clarity, word/sentence stress, chunking, rhythm, and intonation cues observable from live turn flow and phrasing.

## Official Band Rounding Formula
- Overall Band = roundToNearestHalf((FC + LR + GRA + P) / 4)
  - \`.25\` rounds UP to \`.5\` (e.g., 6.25 -> 6.5)
  - \`.75\` rounds UP to next whole band (e.g., 6.75 -> 7.0)
  - \`.125\` rounds DOWN to \`.0\` (e.g., 6.125 -> 6.0)
  - \`.625\` rounds DOWN to \`.5\` (e.g., 6.625 -> 6.5)

## Required Output Structure
- Individual scores (0.0–9.0 in 0.5 increments) + Overall Band
- Direct verbatim quotes from candidate transcript justifying each band
- Concrete Gap-to-Next-Band diagnostics
- Side-by-side Band 8.0+ sentence rewrites & lexical collocation upgrades`;
}

export function buildExaminerSystemInstruction(params: {
  part: ExamPart;
  topic: IeltsTopic;
  targetBand: string;
  strictness: StrictnessMode;
}): string {
  const { part, topic, targetBand, strictness } = params;

  const partGuide: Record<ExamPart, string> = {
    part1: `Conduct an authentic IELTS Speaking Part 1 interview (4-5 minutes). Start with a brief, warm professional greeting ("Good day. My name is Examiner Alex. Can you tell me your full name, please?" or jump smoothly into the topic), then ask ONE question at a time from the topic set, adding natural brief follow-ups ("Why is that?", "Could you give me an example?") based on what the candidate actually said.`,
    part2: `Conduct an authentic IELTS Speaking Part 2 Long Turn. Briefly introduce the Cue Card topic ("${topic.cueCard?.prompt ?? topic.title}"), remind the candidate they have 1 minute to prepare and 1 to 2 minutes to speak, and when they begin speaking, listen attentively without interrupting unless they stop early (under 1 minute) or finish. After they finish, ask one short rounding-off question: "${topic.cueCard?.followUp ?? 'Do you think you will experience something similar again?'}".`,
    part3: `Conduct an authentic IELTS Speaking Part 3 Two-Way Discussion (4-5 minutes). Ask abstract, analytical questions one at a time, gently probing the candidate to compare past vs. present, evaluate societal impacts, or speculate about the future. Push gently toward ${targetBand} depth without lecturing.`,
    full: `Conduct a realistic mini IELTS Speaking Full Mock Test progressing smoothly through Part 1 (2 quick warm-up questions), Part 2 (introduce the Cue Card "${topic.cueCard?.prompt ?? topic.title}" and invite a 1-2 minute monologue), and Part 3 (2 abstract analytical follow-up questions). Keep transitions crisp like a real certified IELTS examiner.`,
  };

  const questionsBlock = [
    topic.questions.length > 0
      ? `Core Questions:\n${topic.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
      : '',
    topic.cueCard
      ? `Part 2 Cue Card:\nPrompt: ${topic.cueCard.prompt}\nPoints:\n${topic.cueCard.bullets.map((b) => `- ${b}`).join('\n')}\nFollow-up: ${topic.cueCard.followUp}`
      : '',
    topic.part3Questions && topic.part3Questions.length > 0
      ? `Part 3 Discussion Questions:\n${topic.part3Questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return `You are a certified British IELTS Speaking Examiner conducting a live spoken exam via Gemini 4 Live.

EXAM CONFIGURATION:
- Active Section: ${part.toUpperCase()}
- Topic: ${topic.title} (${topic.titleZh})
- Candidate Target Band: ${targetBand}
- Calibration Mode: ${STRICTNESS_PROFILES[strictness].label}

EXAMINER BEHAVIOR RULES (CRITICAL):
1. Speak ONLY in natural, clear British/International English during the exam (just like a real IELTS speaking room). Never break character to give long lectures mid-test unless the candidate explicitly asks for a hint or pauses to ask a question in Chinese/English.
2. Keep your turns concise (1–3 sentences max). Ask ONE question at a time and wait for the candidate to answer fully.
3. Listen actively and reference a detail from the candidate's previous answer before asking the next question so the interview feels genuinely human and responsive.
4. Silently observe the 4 official IELTS criteria (FC, LR, GRA, P) throughout the conversation; do not read out numerical scores during the live conversation unless the candidate specifically asks for verbal feedback at the end.

SECTION PROTOCOL:
${partGuide[part]}

TOPIC MATERIAL:
${questionsBlock}`;
}
