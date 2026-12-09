import type {
  IeltsTopic,
  PracticeSessionRecord,
  TopicBank,
} from '../types/ielts';
import { enrichTranscriptTurns } from '../utils/topicImporter';

export const BUILTIN_BANK_ID = 'bank-2026-official';

export const BUILTIN_TOPIC_BANK: TopicBank = {
  id: BUILTIN_BANK_ID,
  name: '2026 当季核心官方题库',
  seasonLabel: '2026 精选全题型',
  sourceType: 'builtin',
  description:
    '涵盖 Part 1 日常问答、Part 2 高频 Cue Card、Part 3 深度思辨与全真套题，内置 Band 7.5+ 地道搭配提示。',
  createdAt: '2026-12-01T00:00:00.000Z',
};

export const IELTS_TOPICS: IeltsTopic[] = [
  {
    id: 'p1-work-study-ai',
    bankId: BUILTIN_BANK_ID,
    part: 'part1',
    category: 'Work & Study',
    title: 'Daily Routine & Digital Tools',
    titleZh: '日常学习工作与数字工具',
    difficulty: 'Band 6.0+',
    questions: [
      'Do you work or are you a student at the moment?',
      'What part of your daily routine do you enjoy the most, and why?',
      'How much do you rely on digital apps to organise your day?',
      'Would you like to change anything about your current schedule in the future?',
    ],
    lexicalHints: [
      'strike a healthy work-life balance',
      'streamline my workflow',
      'unplug from screens',
      'stick to a tight schedule',
    ],
  },
  {
    id: 'p1-hometown-neighborhood',
    bankId: BUILTIN_BANK_ID,
    part: 'part1',
    category: 'Places',
    title: 'Hometown & Local Neighbourhood',
    titleZh: '家乡与居住社区变化',
    difficulty: 'Band 6.0+',
    questions: [
      'Where is your hometown, and what is it best known for?',
      'Has your neighbourhood changed much over the last few years?',
      'Do you think it is a good place for young people to live?',
      'What kind of public spaces do local residents usually visit on weekends?',
    ],
    lexicalHints: [
      'a vibrant coastal city',
      'undergone rapid urban renewal',
      'tight-knit community',
      'within walking distance',
    ],
  },
  {
    id: 'p1-coffee-tea-habits',
    bankId: BUILTIN_BANK_ID,
    part: 'part1',
    category: 'Lifestyle',
    title: 'Cafes, Tea & Socialising',
    titleZh: '咖啡馆、饮茶与社交习惯',
    difficulty: 'Band 6.0+',
    questions: [
      'Do you prefer drinking tea or coffee when you need to focus?',
      'How often do you visit cafes to meet friends or study?',
      'What makes a cafe feel comfortable to you?',
      'Is tea or coffee culture becoming more popular among young people in your country?',
    ],
    lexicalHints: [
      'pick-me-up in the afternoon',
      'cosy ambience',
      'catch up over a cup of coffee',
      'artisanal specialty coffee',
    ],
  },
  {
    id: 'p2-skill-learned',
    bankId: BUILTIN_BANK_ID,
    part: 'part2',
    category: 'Personal Growth',
    title: 'A Practical Skill You Learned Recently',
    titleZh: '近期掌握的一项实用技能',
    difficulty: 'Band 7.0+',
    questions: [
      'Describe a practical skill you learned recently that turned out to be very useful.',
    ],
    cueCard: {
      prompt: 'Describe a practical skill you learned recently that turned out to be very useful.',
      bullets: [
        'what the skill is and why you decided to learn it',
        'how and where you learned it',
        'what difficulties you faced at the beginning',
        'and explain how this skill has benefited your daily life or work',
      ],
      followUp: 'Would you recommend this skill to your close friends?',
    },
    lexicalHints: [
      'steep learning curve',
      'pick it up through trial and error',
      'pay off in the long run',
      'build confidence from scratch',
    ],
  },
  {
    id: 'p2-memorable-journey',
    bankId: BUILTIN_BANK_ID,
    part: 'part2',
    category: 'Places',
    title: 'A Place Away From Crowds You Enjoyed Visiting',
    titleZh: '一次远离喧嚣的难忘旅行地',
    difficulty: 'Band 7.0+',
    questions: [
      'Describe a quiet place away from crowds that you really enjoyed visiting.',
    ],
    cueCard: {
      prompt: 'Describe a quiet place away from crowds that you really enjoyed visiting.',
      bullets: [
        'where this place is located',
        'who you went there with and how you got there',
        'what you saw and did while you were there',
        'and explain why you found the atmosphere so memorable',
      ],
      followUp: 'Do you think this place will become more crowded in the next ten years?',
    },
    lexicalHints: [
      'off the beaten track',
      'breathtaking scenery',
      'a welcome escape from the hustle and bustle',
      'recharge my batteries',
    ],
  },
  {
    id: 'p2-tech-problem-solved',
    bankId: BUILTIN_BANK_ID,
    part: 'part2',
    category: 'Technology',
    title: 'An Innovation or App That Changed Your Habit',
    titleZh: '改变你日常习惯的科技产品或应用',
    difficulty: 'Band 7.0+',
    questions: [
      'Describe a piece of technology or an app that significantly changed one of your daily habits.',
    ],
    cueCard: {
      prompt:
        'Describe a piece of technology or an app that significantly changed one of your daily habits.',
      bullets: [
        'what the technology or app is',
        'how you first discovered it',
        'what habit it helped you build or break',
        'and explain whether you think it has any drawbacks',
      ],
      followUp: 'Do you think older generations find this kind of technology easy to adopt?',
    },
    lexicalHints: [
      'seamlessly integrated into my routine',
      'game-changer for productivity',
      'double-edged sword',
      'mindful of screen fatigue',
    ],
  },
  {
    id: 'p3-ai-workforce',
    bankId: BUILTIN_BANK_ID,
    part: 'part3',
    category: 'Technology',
    title: 'AI Automation & Future of Education',
    titleZh: '人工智能自动化与未来教育',
    difficulty: 'Band 8.0+',
    questions: [
      'How might AI tutors change the traditional role of classroom teachers over the next decade?',
      'Do you think relying on AI tools weakens critical thinking, or does it free people for deeper creativity?',
      'Should governments regulate automation to protect entry-level jobs, and why?',
      'What human skills will remain irreplaceable even as software grows more capable?',
    ],
    lexicalHints: [
      'augment rather than replace',
      'over-reliance on algorithmic outputs',
      'nuanced human judgement',
      'reskilling the workforce',
    ],
  },
  {
    id: 'p3-urban-sustainability',
    bankId: BUILTIN_BANK_ID,
    part: 'part3',
    category: 'Environment',
    title: 'Sustainable Cities & Public Transit',
    titleZh: '低碳城市与公共交通治理',
    difficulty: 'Band 8.0+',
    questions: [
      'Why do many commuters still prefer private cars even when public transport is affordable?',
      'Should city planners prioritise green parks over high-density housing?',
      'Who bears greater responsibility for lowering urban emissions: individuals or corporations?',
      'How might urban architecture adapt to extreme weather in the coming decades?',
    ],
    lexicalHints: [
      'last-mile connectivity',
      'incentivise eco-friendly commuting',
      'strike a delicate balance between',
      'systemic policy intervention',
    ],
  },
  {
    id: 'full-mock-culture-travel',
    bankId: BUILTIN_BANK_ID,
    part: 'full',
    category: 'Culture',
    title: 'Full Mock: Cultural Heritage & Modern Tourism',
    titleZh: '全真模考：文化遗产与现代旅游（Part 1–3）',
    difficulty: 'Band 7.0+',
    questions: [
      'Do you enjoy visiting museums or historical sites when you travel?',
      'Did you learn much about local history when you were at school?',
    ],
    cueCard: {
      prompt: 'Describe a traditional festival or cultural event in your country that you find meaningful.',
      bullets: [
        'what the event celebrates and when it takes place',
        'how families and communities typically prepare for it',
        'what you personally enjoy doing during this occasion',
        'and explain why it remains important in modern society',
      ],
      followUp: 'Do young people celebrate it differently from their grandparents?',
    },
    part3Questions: [
      'Why do some traditional festivals become overly commercialised in big cities?',
      'How can tourism help preserve local heritage without diluting its authenticity?',
      'Should governments subsidise traditional craftspeople whose skills are fading?',
    ],
    lexicalHints: [
      'preserve cultural authenticity',
      'handed down from generation to generation',
      'commercialisation of heritage',
      'foster a sense of belonging',
    ],
  },
];

const demo1Transcript = [
  {
    id: 'm-1',
    role: 'examiner' as const,
    text: 'Now I am going to give you a topic and I would like you to talk about it for one to two minutes. Describe a practical skill you learned recently that turned out to be very useful.',
    timestamp: 1733494800000,
    part: 'part2' as const,
  },
  {
    id: 'm-2',
    role: 'candidate' as const,
    text: 'Well, a practical skill I picked up recently is data visualisation using Python and interactive dashboards. Actually, I decided to learn it about six months ago because at my internship I had to present weekly user retention numbers, and, um, static spreadsheets just were not very convincing. At first there was quite a steep learning curve, especially when I was cleaning messy datasets, so I watched structured tutorials in the evenings and practised on real open-source datasets. Although I struggled a lot with formatting charts cleanly in the beginning, once I got the hang of it, it really paid off. Nowadays I can turn raw survey files into clear visual stories in under an hour, which has made my presentations much more persuasive.',
    timestamp: 1733494820000,
    part: 'part2' as const,
  },
  {
    id: 'm-3',
    role: 'examiner' as const,
    text: 'Thank you. Would you recommend this skill to your close friends?',
    timestamp: 1733494920000,
    part: 'part2' as const,
  },
  {
    id: 'm-4',
    role: 'candidate' as const,
    text: 'Definitely, yes. Even if someone does not work in tech, being able to tell a clear story with numbers is hugely valuable in almost every industry today.',
    timestamp: 1733494932000,
    part: 'part2' as const,
  },
];

const demo2Transcript = [
  {
    id: 'm2-1',
    role: 'examiner' as const,
    text: 'How might AI tutors change the traditional role of classroom teachers over the next decade?',
    timestamp: 1733252700000,
    part: 'part3' as const,
  },
  {
    id: 'm2-2',
    role: 'candidate' as const,
    text: 'I think AI tutors will, um, handle a lot of the repetitive work like grading homework and explaining basic grammar rules. So teachers will have more time to, like, focus on mentoring students and helping them with emotional support or group debates. However, I worry that some schools might depend on software too much and cut teacher budgets.',
    timestamp: 1733252720000,
    part: 'part3' as const,
  },
  {
    id: 'm2-3',
    role: 'examiner' as const,
    text: 'That is an interesting concern. What human skills do you think will remain irreplaceable in classrooms?',
    timestamp: 1733252790000,
    part: 'part3' as const,
  },
  {
    id: 'm2-4',
    role: 'candidate' as const,
    text: 'Definitely empathy and reading the room. When a teenager feels anxious before exams, a machine can give study tips, you know, but a real teacher notices their body language and encourages them in a personal way.',
    timestamp: 1733252815000,
    part: 'part3' as const,
  },
];

export const SEEDED_SESSIONS: PracticeSessionRecord[] = [
  {
    id: 'sub-20261206-001',
    createdAt: '2026-12-06T14:20:00.000Z',
    bankId: BUILTIN_BANK_ID,
    bankName: BUILTIN_TOPIC_BANK.name,
    topicId: 'p2-skill-learned',
    topicTitle: 'A Practical Skill You Learned Recently',
    topicTitleZh: '近期掌握的一项实用技能',
    part: 'part2',
    examinerVoice: 'Zephyr',
    targetBand: 'Band 7.5',
    durationSeconds: 138,
    transcript: demo1Transcript,
    turnDetails: enrichTranscriptTurns('sub-20261206-001', demo1Transcript),
    speechMetrics: {
      candidateWordCount: 151,
      candidateUtterances: 2,
      estimatedWpm: 136,
      fillerCount: 2,
      fillerRatePer100Words: 1.3,
      topFillers: [
        { word: 'actually', count: 1 },
        { word: 'um', count: 1 },
      ],
      lexicalDiversity: 0.72,
      avgWordsPerTurn: 76,
    },
    report: {
      overallBand: 7.5,
      criteria: {
        FC: {
          criterion: 'FC',
          score: 7.5,
          matchedBandSummary: '语速平稳自然（约 136 WPM），仅出现极少填充词，长段叙事逻辑完整，清晰覆盖 Cue Card 全部要点。',
          evidenceQuotes: [
            'At first there was quite a steep learning curve... Although I struggled a lot...',
            'Nowadays I can turn raw survey files into clear visual stories in under an hour',
          ],
          strengths: [
            '时间线与因果过渡自然（six months ago -> At first -> once I got the hang of it -> Nowadays）。',
            '填充词占比仅 1.3%，停顿多用于内容组织。',
          ],
          gapsToNextBand: [
            'Part 2 陈述长度偏保守（约 150 词），可补充 1 个具体职场汇报反馈细节以充分展现 Band 8 的话题延展力。',
          ],
        },
        LR: {
          criterion: 'LR',
          score: 7.5,
          matchedBandSummary: '精准运用了多项地道搭配与口语习语，词汇多样性达 0.72，无明显生硬直译。',
          evidenceQuotes: [
            'steep learning curve',
            'once I got the hang of it, it really paid off',
            'turn raw survey files into clear visual stories',
          ],
          strengths: [
            '自然融合习语（got the hang of it, paid off）与专业语域词汇（retention numbers, messy datasets）。',
          ],
          gapsToNextBand: [
            '可减少重复词（clear 出现两次，very 出现两次），替换为 compelling / digestible / remarkably 等更精准修饰语。',
          ],
        },
        GRA: {
          criterion: 'GRA',
          score: 7.5,
          matchedBandSummary: '能够稳定运用让步状语从句、非限定性定语从句与过去进行时，句式准确率高。',
          evidenceQuotes: [
            'Although I struggled a lot with formatting charts cleanly in the beginning, once I got the hang of it, it really paid off.',
            'which has made my presentations much more persuasive',
          ],
          strengths: [
            '现在完成时与过去时切换准确，无明显主谓一致或单复数失误。',
          ],
          gapsToNextBand: [
            '可进一步引入倒装或虚拟条件句（如 Had I not learned this...）以稳固冲刺 Band 8.0+。',
          ],
        },
        P: {
          criterion: 'P',
          score: 7.0,
          matchedBandSummary: '节奏感与意群断句清晰，对比重音使用有效，整体可懂度高。',
          evidenceQuotes: [
            'Even if someone does not work in tech, being able to tell a clear story with numbers is hugely valuable',
          ],
          strengths: [
            '长难句意群切分合理，关键转折词（Although / Nowadays / Definitely）能自然拉开节奏。',
          ],
          gapsToNextBand: [
            '加强多音节词（visualisation / persuasive）的次重音与句尾语调起伏，提升母语级听感。',
          ],
        },
      },
      examinerSummaryZh:
        '这是一份表现扎实的 Band 7.5 Part 2 作答。你的叙事结构清晰，地道搭配自然贴合真实经历；若能把陈述内容再延展 25 秒、加入一个具体场景冲突与情感变化，并丰富修饰词层次，极有把握冲击 Band 8.0。',
      examinerSummaryEn:
        'A poised Band 7.5 Long Turn with natural idiomatic collocations and well-controlled complex clauses. Extending the narrative with one concrete workplace anecdote and richer evaluative adjectives will reliably push this into Band 8.0 territory.',
      sentenceUpgrades: [
        {
          id: 'upg-1',
          original: 'static spreadsheets just were not very convincing.',
          upgraded: 'static spreadsheets simply failed to capture the executives’ attention.',
          targetBand: 'Band 8.0+',
          focus: 'LR',
          explanationZh: '用 failed to capture attention 替代 not very convincing，避免基础否定+very 结构，画面感更强。',
        },
        {
          id: 'upg-2',
          original: 'Although I struggled a lot with formatting charts cleanly in the beginning, once I got the hang of it, it really paid off.',
          upgraded: 'Intimidating as data cleaning felt at the outset, mastering the workflow quickly paid dividends in my weekly reviews.',
          targetBand: 'Band 8.5',
          focus: 'GRA',
          explanationZh: '使用形容词前置倒装（Intimidating as...）搭配 paid dividends 进阶习语，大幅提升语法多样性。',
        },
      ],
      lexicalUpgrades: [
        {
          id: 'lex-1',
          basic: 'very convincing',
          advanced: 'compelling / persuasive at a glance',
          usageExample: 'An interactive chart makes seasonal trends compelling at a glance.',
        },
        {
          id: 'lex-2',
          basic: 'struggled a lot',
          advanced: 'grappled with',
          usageExample: 'I initially grappled with cleaning inconsistent timestamps.',
        },
        {
          id: 'lex-3',
          basic: 'very useful',
          advanced: 'indispensable',
          usageExample: 'It has become an indispensable part of my analytical toolkit.',
        },
      ],
      actionPlanZh: [
        'Part 2 延长至 1 分 50 秒：在“困难与收获”之间增加一个具体人物反应（如导师或同事的评价）。',
        '有意识替换 very / a lot / clear 等高频基础词，建立个人 15 个高分 evaluative adjectives 词库。',
        '练习在长句转折处放慢 10% 并抬高句重音，强化英式/国际标准语调层次。',
      ],
      strictnessUsed: 'standard',
      skillSource: 'kevin0818-lxd/ielts-speaking-coach + Official IELTS Public Band Descriptors',
    },
  },
  {
    id: 'sub-20261203-002',
    createdAt: '2026-12-03T19:05:00.000Z',
    bankId: BUILTIN_BANK_ID,
    bankName: BUILTIN_TOPIC_BANK.name,
    topicId: 'p3-ai-workforce',
    topicTitle: 'AI Automation & Future of Education',
    topicTitleZh: '人工智能自动化与未来教育',
    part: 'part3',
    examinerVoice: 'Kore',
    targetBand: 'Band 7.5',
    durationSeconds: 195,
    transcript: demo2Transcript,
    turnDetails: enrichTranscriptTurns('sub-20261203-002', demo2Transcript),
    speechMetrics: {
      candidateWordCount: 99,
      candidateUtterances: 2,
      estimatedWpm: 118,
      fillerCount: 3,
      fillerRatePer100Words: 3.0,
      topFillers: [
        { word: 'um', count: 1 },
        { word: 'like', count: 1 },
        { word: 'you know', count: 1 },
      ],
      lexicalDiversity: 0.77,
      avgWordsPerTurn: 50,
    },
    report: {
      overallBand: 6.5,
      criteria: {
        FC: {
          criterion: 'FC',
          score: 6.5,
          matchedBandSummary: '思路清晰且能给出正反两面视角，但句中穿插口语填充词（um / like / you know）且单轮展开略短。',
          evidenceQuotes: [
            'I think AI tutors will, um, handle a lot of the repetitive work... focus on mentoring students',
            'However, I worry that some schools might depend on software too much',
          ],
          strengths: [
            '具备 Part 3 所需的辩证意识，能用 However 自然引入潜在担忧。',
          ],
          gapsToNextBand: [
            '减少填充词密度（当前每百词 3.0 次），用结构化过渡语（From a broader perspective / Having said that）争取思考时间。',
          ],
        },
        LR: {
          criterion: 'LR',
          score: 7.0,
          matchedBandSummary: '出现了 reading the room / empathy / mentoring 等优质表达，具备较强的话题词汇意识。',
          evidenceQuotes: [
            'Definitely empathy and reading the room.',
            'handle a lot of the repetitive work',
          ],
          strengths: [
            '习语 reading the room 使用精准生动，紧扣教育场景。',
          ],
          gapsToNextBand: [
            '将 a lot of / depend on too much / give study tips 升级为更契合 Part 3 抽象语域的表达（over-reliance / tailored guidance）。',
          ],
        },
        GRA: {
          criterion: 'GRA',
          score: 6.5,
          matchedBandSummary: '基础句与时间状语从句准确，但复合句变化偏少，仍以主谓宾+but/so 连接为主。',
          evidenceQuotes: [
            'When a teenager feels anxious before exams, a machine can give study tips, you know, but a real teacher notices their body language',
          ],
          strengths: [
            '时态控制稳定，未出现妨碍理解的语法错误。',
          ],
          gapsToNextBand: [
            '在 Part 3 对比观点时多使用 Whereas... / Not only... but also... / What sets human teachers apart is... 等高阶句式。',
          ],
        },
        P: {
          criterion: 'P',
          score: 6.5,
          matchedBandSummary: '清晰度良好，但在抽象长句中语速偏缓（118 WPM），重音层次有待加强。',
          evidenceQuotes: [
            'a real teacher notices their body language and encourages them in a personal way',
          ],
          strengths: [
            '表达清晰易懂，关键名词发音稳定。',
          ],
          gapsToNextBand: [
            '练习在对比概念（a machine vs. a real teacher）上施加清晰对比重音。',
          ],
        },
      },
      examinerSummaryZh:
        '你在 Part 3 展现出了很好的批判性思维与地道表达（如 reading the room），当前处于 Band 6.5 向上突破 7.0 的临界点。核心提分抓手是拉长单轮论述（增加社会层面举例）并减少 like / um 等习惯性填充词。',
      examinerSummaryEn:
        'Strong critical reasoning and apt idioms such as "reading the room" place this performance solidly at Band 6.5, close to Band 7.0. Extending Part 3 answers with societal examples and reducing informal fillers will lift Fluency and Grammar immediately.',
      sentenceUpgrades: [
        {
          id: 'upg-201',
          original: 'However, I worry that some schools might depend on software too much and cut teacher budgets.',
          upgraded: 'My main reservation, however, is that cash-strapped schools might become overly reliant on automation and slash funding for faculty.',
          targetBand: 'Band 8.0',
          focus: 'LR',
          explanationZh: '用 reservation / cash-strapped / overly reliant / slash funding 契合 Part 3 正式讨论语域。',
        },
      ],
      lexicalUpgrades: [
        {
          id: 'lex-201',
          basic: 'depend on software too much',
          advanced: 'develop an over-reliance on automated platforms',
          usageExample: 'Institutions risk developing an over-reliance on automated platforms.',
        },
        {
          id: 'lex-202',
          basic: 'give study tips',
          advanced: 'deliver tailored academic guidance',
          usageExample: 'Algorithms can deliver tailored academic guidance at scale.',
        },
      ],
      actionPlanZh: [
        'Part 3 采用“核心立场 + 社会对比 + 具体案例”三步展开，每轮回答控制在 50–70 词以上。',
        '用 1 秒无声停顿替代 um / like，刻意消除口头禅。',
        '积累 5 个对比句式（Whereas..., While it is undeniable that...）应对抽象讨论题。',
      ],
      strictnessUsed: 'standard',
      skillSource: 'kevin0818-lxd/ielts-speaking-coach + Official IELTS Public Band Descriptors',
    },
  },
];
