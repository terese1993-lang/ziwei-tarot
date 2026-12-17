export type AskType = 'choice' | 'yesno' | 'outcome' | 'timing' | 'mindset' | 'howto' | 'open';
export type TimeBucket = 'immediate' | 'near' | 'long';

export interface TimeAnchor {
  phrase: string;
  bucket: TimeBucket;
}

export type ConstraintKind =
  | 'budget'
  | 'time'
  | 'energy'
  | 'relationship'
  | 'status'
  | 'evidence'
  | 'risk'
  | 'location'
  | 'other';

export interface ExtractedFact {
  text: string;
  kind: 'background' | 'prior_attempt' | 'leverage' | 'goal' | 'deadline';
}

export interface ExtractedConstraint {
  text: string;
  kind: ConstraintKind;
  negated?: boolean;
}

export interface SubQuestion {
  text: string;
  askType: AskType;
  actionPhrase: string | null;
  options: [string, string] | null;
}

export type OptionNature = 'leave' | 'keep' | 'switch' | 'act' | 'hold' | 'negotiate' | 'neutral';

export interface OptionProfile {
  label: string;
  nature: OptionNature;
  linkedUpsides: string[];
  linkedConstraints: string[];
  linkedFacts: string[];
}

export interface QuestionAnalysis {
  raw: string;
  clauses: string[];
  primarySubject: string | null;
  actionPhrase: string | null;
  subQuestions: SubQuestion[];
  backgroundFacts: ExtractedFact[];
  constraints: ExtractedConstraint[];
  positiveAssets: string[];
  desiredOutcome: string | null;
  stakeholders: string[];
  preference: string | null;
  optionProfiles: [OptionProfile, OptionProfile] | null;
  hasRichContext: boolean;
}

export const NON_CALENDAR_TIME_RE = /^(?:眼前|马上|立刻|现在|近期|最近|长期|长远|未来|以后)$/;

const TIME_PATTERNS: readonly { bucket: TimeBucket; pattern: RegExp }[] = [
  {
    bucket: 'immediate',
    pattern:
      /(今天|今晚|今早|明天|明早|后天|眼前|马上|立刻|现在|这两天|这几天|这周末|本周末|周末|本周|这周|这星期|周[一二三四五六日天]|星期[一二三四五六日天])/,
  },
  {
    bucket: 'near',
    pattern:
      /(下下周|下周|下星期|半个月|两周|这个月|本月|月底前|月底|下个月|下月|近期|最近|过年前|开学前|毕业前|截止前|ddl前|(?:1[0-2]|[1-9])月(?:\d{1,2}[日号])?|十[一二]?月|[一二三四五六七八九]月)/i,
  },
  {
    bucket: 'long',
    pattern: /(这季度|三个月|下半年|上半年|半年内|半年|今年|年底前|年底|明年|后年|这一年|长期|长远|未来|以后)/,
  },
];

const ADVERBIAL_STILL_PREFIX =
  /^(?:算了|有点|觉得|感觉|担心|害怕|放不下|不行|没|不怎么|不太|很|太|老是|一直|比较|挺|像|一样|照旧|原本|之前|以前|这么|那样|挺难)/;

const QUESTION_SIGNAL_RE =
  /要不要|该不该|值不值得|适不适合|应不应该|能不能|会不会|可不可以|是不是该|是不是要|怎么|如何|怎样|什么时候|几时|多久|哪[个边种天月套家条]|还是|或者|选哪|怎么办|行不行|好不好|有戏吗|有希望吗|顺利吗|过没过|能成吗|能过吗|[吗呢？?]$/;

const CONTRAST_SPLIT_RE = /(?:但是|但(?!是)|可是|不过|然而|只是|偏偏)/;

const NEGATED_CONSTRAINT_RE =
  /(?:不差钱|预算(?:充足|够|没问题|宽裕)|不缺钱|钱(?:够|不是问题)|时间(?:充裕|够|宽裕|不是问题)|不缺时间|不急着|家人(?:支持|同意)|父母(?:支持|同意)|有退路|有备选)/;

const LEVERAGE_RE =
  /(?:拍了[^，,。！？?!；;]{0,10}(?:视频|照片|图)|留了[^，,。！？?!；;]{0,8}(?:证据|记录|凭证|底)|有(?:证据|凭证|合同|协议|录音|截图|退路|备选|存款|积蓄|把握|经验|人脉)|刚升(?:职|主管|经理|组长)|主导过|从零搭|一个人[^，,。！？?!；;]{0,6}(?:做完|搭起|扛下|完成)|已经拿到)/;

const PRIOR_ATTEMPT_RE =
  /(?:管过[^，,。！？?!；;]{0,6}又|谈过[^，,。！？?!；;]{0,8}(?:没|还是|又)|聊过[^，,。！？?!；;]{0,8}(?:没|还是|又)|提过[^，,。！？?!；;]{0,8}(?:没|还是|又)|试过[^，,。！？?!；;]{0,8}(?:没|还是|又)|沟通过[^，,。！？?!；;]{0,8}(?:没|还是|又)|找过[^，,。！？?!；;]{0,8}(?:没|还是|又)|催过[^，,。！？?!；;]{0,8}(?:没|还是|又)|劝过[^，,。！？?!；;]{0,8}(?:没|还是|又)|已经(?:找|问|提|谈|催|改)过)/;

const CONSTRAINT_MARKER_RE =
  /(?:担心|怕|害怕|顾虑|发愁|舍不得|放不下|不敢|不好意思|太贵|太远|太累|太忙|太急|太紧|只够|不够|没留|忘了拍|忘了|没证据|没数据|没指标|没约到|没回复|没回|不同意|反对|不配合|不愿意|占地方|软便|拉肚子|过敏|漏水|发霉|睡不好|焦虑|写得太简略|只有.{1,6}分钟|还要(?:准备|照顾|还|交|留|考|忙)|还得|需要(?:周末|经常|常|照顾|留|交)|截止日期)/;

const STAKEHOLDER_RE =
  /(?:直属领导|指导老师|前男友|前女友|面试官|合作方|男朋友|女朋友|合伙人|小团队|大厂|物业|邻居|房东|中介|买家|卖家|甲方|客户|老板|主管|领导|上司|同事|下属|团队|HR|hr|前任|伴侣|老公|老婆|父母|爸妈|家人|外婆|奶奶|爷爷|亲戚|朋友|闺蜜|室友|同学|导师|教授|老师|鼓手|队友|搭档|医生|主治医生|对方)/g;

const CONSTRAINT_CLASSIFIERS: readonly { kind: ConstraintKind; re: RegExp }[] = [
  {
    kind: 'evidence',
    re: /没留|忘了拍|没证据|没数据|没指标|没回|没消息|不确定|不知道|含糊|看不清|太简略|没谈拢|没写清|没确认|没凭据|说不清|没约到/,
  },
  {
    kind: 'budget',
    re: /房租|租金|贵|预算|存款|备用金|现金流|开销|费用|成本|贷款|欠款|太穷|手头紧|花销|不差钱|不缺钱/,
  },
  {
    kind: 'time',
    re: /时间|来不及|截止|ddl|倒计时|下周|下个月|月底|年底|周末|只有.{1,5}分钟|赶|排期|同时|还要准备|软考|考试|演出|面谈|总迟到|迟到|撞期/i,
  },
  {
    kind: 'location',
    re: /占地方|空间|距离|通勤|地铁|外地|城市|搬家|老家|远|近|常回家|回家|同城|去他城市|去她城市/,
  },
  {
    kind: 'relationship',
    re: /撕破脸|伤感情|得罪|不好意思|不配合|显得|家人|父母|反对|不同意|想卖|吵架|冷战|面子|人情|关系|劝住|生气|尴尬|委屈|嫌弃|怕对方/,
  },
  {
    kind: 'status',
    re: /试用期|刚入职|刚毕业|刚升|没经验|非全职|在职|应届|实习|转正|裸辞|没退路|单身|异地|一个人/,
  },
  {
    kind: 'energy',
    re: /累|睡不好|失眠|精力|透支|焦虑|内耗|撑不住|扛不住|太忙|压力大|崩溃|身心|喘不过气|磨合/,
  },
  {
    kind: 'risk',
    re: /消防|安全|恶化|手术|穿刺|复发|软便|违约|被砍|踩坑|失败|后悔|风险|损失|划痕|退一半|纠纷|投诉|举报|身体不好/,
  },
];

export function cleanFragment(text: string): string {
  return text
    .trim()
    .replace(/^[，,。！？?!；;：:\s“”"'《》【】()（）]+/, '')
    .replace(/[，,。！？?!；;：:\s“”"'《》【】()（）]+$/, '')
    .replace(
      /^(?:请问|想问下|想问一下|想问|顺便问下|顺便问一下|顺便|另外|还有|帮我看看|帮我看下|我想知道|现在在纠结|现在纠结|一直在纠结|一直纠结|最近纠结|最近在想|纠结|犹豫|不知道|到底|究竟|我该|应该|是不是应该|是不是要|我要不要|要不要|该不该|该(?!不该)|是选|选|在|是(?!否))\s*/g,
      '',
    )
    .replace(/(?:更好|比较好|好一些|好一点|合适|划算|更合适|更稳妥|呢|吗|啊|呀|吧|好呢|好吗|好|么)$/g, '')
    .trim();
}

export function cleanFactClause(text: string): string {
  return text
    .trim()
    .replace(/^[，,。！？?!；;：:、\s“”"'《》【】()（）]+/, '')
    .replace(/[，,。！？?!；;：:、\s“”"'《》【】()（）]+$/, '')
    .replace(/^(?:(?:但是|但(?!是)|可是|不过|然而|只是|而且|并且|同时|另外|然后|其实|偏偏|无奈|结果|关键是|问题是|难点是|又)\s*)+/g, '')
    .replace(
      /^我(?=(?:刚|最近|目前|现在|手里|手头|这边|担心|怕|害怕|纠结|想|养|发货|不差钱|已经|一直|比较|挺|很|下个月|下周|这周|本周|今天|明天|今年|年底|还要|还得))/,
      '',
    )
    .trim();
}

function isMirrorNegation(a: string, b: string): boolean {
  if (!a || !b) return false;
  const cleanB = b.replace(/^再/, '');
  if (
    /^(?:不|没|别|算了|放弃|不要|不去|不买|不分|不换|不留|不做|不走|不谈|不借|不投|不联系|不表白|不复合|不辞职|不结婚|不搬)$/.test(
      cleanB,
    )
  ) {
    return true;
  }
  if (cleanB === '不' + a || cleanB === '没' + a || cleanB === '别' + a) return true;
  if (a.length >= 1 && (cleanB === '不' + a[0] || cleanB === '没' + a[0])) return true;
  return false;
}

export function extractTimeframe(text: string): TimeAnchor | null {
  // Ignore recurring habitual time mentions like "总在周五晚上" or "需要周末常回家"
  const filtered = text.replace(
    /(?:总在|经常|每次|每逢|每周|老在|老是|需要)(?:周[一二三四五六日天]|星期[一二三四五六日天]|周末)(?:晚上|早上|上午|下午|常)?/g,
    ' ',
  );
  const weekday = filtered.match(/(?:下下周|下周|本周|这周|下星期|这星期|本星期)[一二三四五六日天]/);
  if (weekday) return { phrase: weekday[0], bucket: weekday[0].startsWith('下') ? 'near' : 'immediate' };
  let fallback: TimeAnchor | null = null;
  for (const item of TIME_PATTERNS) {
    const match = item.pattern.exec(filtered);
    if (match) {
      if (!NON_CALENDAR_TIME_RE.test(match[1])) {
        return { phrase: match[1], bucket: item.bucket };
      }
      if (!fallback) fallback = { phrase: match[1], bucket: item.bucket };
    }
  }
  return fallback;
}

function hasCalendarTime(text: string): boolean {
  for (const item of TIME_PATTERNS) {
    const m = item.pattern.exec(text);
    if (m && !NON_CALENDAR_TIME_RE.test(m[1])) return true;
  }
  return false;
}

function stripSharedLeadingTime(a: string, b: string, timeframe: TimeAnchor | null): [string, string] {
  if (!timeframe) return [a, b];
  const bHasTime = hasCalendarTime(b);
  if (!bHasTime && a.startsWith(timeframe.phrase)) {
    const rest = cleanFragment(a.slice(timeframe.phrase.length));
    if (rest.length >= 2) return [rest, b];
  }
  return [a, b];
}

function cleanOptionSide(raw: string): string {
  return cleanFragment(
    raw
      .replace(/^(?:拿到|收到|面对|现在有|手头有|目前有|一方面是|一边是|一个是|一个是选|选|走|用|听医生的(?=先|直接)?)/g, '')
      .replace(/(?:这两个|这两家|这两份|这两条|这两套|两个|两家|两份|两条|两套)(?:offer|岗位|公司|城市|方案|选择|房源|房子|机会|选项)?$/i, '')
      .trim(),
  );
}

function extractOptionsFromSegment(
  text: string,
  timeframe: TimeAnchor | null,
): { options: [string, string] | null; mirrorYesNo: string | null } {
  const labeledAB = text.match(
    /(?:方案|选项|路)?\s*[Aa]\s*(?:是|为|指|代表|[:：、])\s*([^，,。！？?!；;\n]{1,22}?)\s*[，,；;。/\s]+\s*(?:方案|选项|路)?\s*[Bb]\s*(?:是|为|指|代表|[:：、])\s*([^，,。！？?!；;\n]{1,22})/,
  );
  if (labeledAB) {
    const [a, b] = stripSharedLeadingTime(cleanOptionSide(labeledAB[1]), cleanOptionSide(labeledAB[2]), timeframe);
    if (a && b && a !== b) return { options: [a, b], mirrorYesNo: null };
  }

  const between = text.match(/在\s*([^，。！？?!；;]{1,22}?)\s*(?:和|与|跟)\s*([^，。！？?!；;]{1,22}?)\s*(?:之间|中|里|怎么选|选哪个)/);
  if (between) {
    const [a, b] = stripSharedLeadingTime(cleanOptionSide(between[1]), cleanOptionSide(between[2]), timeframe);
    if (a && b && a !== b) return { options: [a, b], mirrorYesNo: null };
  }

  const versus = text.match(/([^，。！？?!；;]{1,22}?)\s*(?:vs|VS|Vs)\s*([^，。！？?!；;]{1,22})/);
  if (versus) {
    const [a, b] = stripSharedLeadingTime(cleanOptionSide(versus[1]), cleanOptionSide(versus[2]), timeframe);
    if (a && b && a !== b) return { options: [a, b], mirrorYesNo: null };
  }

  const orMatch = text.match(/^(.+?)[，,、]?\s*(?:还是|或者)\s*(.+)$/);
  if (orMatch) {
    const rawRight = orMatch[2].trim();
    if (!ADVERBIAL_STILL_PREFIX.test(rawRight)) {
      let left = orMatch[1].trim();
      const lastClause = left.split(/[，,；;：:]/).pop() ?? left;
      if (lastClause.trim().length >= 2) left = lastClause.trim();
      const right = rawRight.split(/[，,；;。！？?!]/)[0]?.trim() ?? rawRight;
      const [a, b] = stripSharedLeadingTime(cleanOptionSide(left), cleanOptionSide(right), timeframe);
      if (a && b) {
        if (isMirrorNegation(a, b)) return { options: null, mirrorYesNo: a };
        if (a !== b && a.length <= 24 && b.length <= 24) return { options: [a, b], mirrorYesNo: null };
      }
    }
  }

  const compare = text.match(/([^，。！？?!；;]{1,20}?)\s*(?:和|跟|与)\s*([^，。！？?!；;]{1,20}?)\s*(?:哪个|哪一个|选哪|怎么选|谁更)/);
  if (compare) {
    const [a, b] = stripSharedLeadingTime(cleanOptionSide(compare[1]), cleanOptionSide(compare[2]), timeframe);
    if (a && b && a !== b) return { options: [a, b], mirrorYesNo: null };
  }

  return { options: null, mirrorYesNo: null };
}

export function extractOptions(
  text: string,
  timeframe: TimeAnchor | null,
): { options: [string, string] | null; mirrorYesNo: string | null } {
  // 1. Check sentence-by-sentence first (prioritizing choice/question sentences)
  const sentences = text
    .split(/[。！？?!；;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sent of sentences) {
    const hit = extractOptionsFromSegment(sent, timeframe);
    if (hit.options || hit.mirrorYesNo) return hit;
  }

  // 2. Fallback across full text
  const whole = extractOptionsFromSegment(text, timeframe);
  if (whole.options || whole.mirrorYesNo) return whole;

  // 3. Cross-clause pattern: "拿到X和Y两个offer，……，选哪个？"
  if (/选哪个|选哪一个|选哪边|选哪套|选哪家|怎么选|二选一|哪一个更|哪个更/.test(text)) {
    const pairOffer = text.match(
      /(?:拿到|收到|有|面对|在)?([^，,。！？?!；;]{2,14}?)\s*(?:和|与|跟)\s*([^，,。！？?!；;]{2,14}?)\s*(?:这两个|这两家|这两份|这两条|这两套|两个|两家|两份|两条|两套)/,
    );
    if (pairOffer) {
      const [a, b] = stripSharedLeadingTime(cleanOptionSide(pairOffer[1]), cleanOptionSide(pairOffer[2]), timeframe);
      if (a && b && a !== b && a.length >= 2 && b.length >= 2) {
        return { options: [a, b], mirrorYesNo: null };
      }
    }
  }

  return { options: null, mirrorYesNo: null };
}

export function detectAskType(text: string, hasOptions: boolean, hasMirrorYesNo: boolean): AskType {
  if (hasOptions || /二选一|选哪个|哪一个更|怎么选|挑哪个|选哪[边家套条]/.test(text)) return 'choice';
  if (hasMirrorYesNo) return 'yesno';
  if (/什么时候|几时|多久|时机|早不早|晚不晚|来得及|哪天|几月适合/.test(text)) return 'timing';
  if (
    /怎么想|怎么看我|什么态度|什么想法|心里.*有我|喜不喜欢|爱不爱|真心|在意我|为什么.*这样|什么意思|对我.*感觉/.test(text) &&
    !/怎么开口|怎么说|怎么聊|怎么问|怎么处理|要不要|该不该|还是|怎么劝|怎么回/.test(text)
  ) {
    return 'mindset';
  }
  if (
    /要不要|该不该|值不值得|适不适合|应不应该|是不是该|好不好|行不行|能不能去|能不能买|能不能谈|能不能借|可不可以|可以.*吗|适合.*吗|值得.*吗|该.*吗|要.*吗/.test(
      text,
    )
  ) {
    return 'yesno';
  }
  if (
    /怎么(?!样)|怎么办|怎么做|怎么处理|怎么沟通|怎么破|怎么推进|怎么谈|怎么开口|怎么劝|怎么回|如何|怎样|从哪开始|注意什么|第一步|有什么办法/.test(
      text,
    )
  ) {
    return 'howto';
  }
  if (
    /会不会|能不能|能过吗|能成吗|能拿到|有戏吗|有希望吗|顺利吗|结果|走向|发展|怎么样|会怎样|行得通吗|好不好过|会成功吗|会回复吗|能结果吗|能实现吗/.test(
      text,
    )
  ) {
    return 'outcome';
  }
  return 'open';
}

function splitIntoClauses(raw: string): { text: string; isSentenceEndQuestion: boolean; afterContrast: boolean }[] {
  const results: { text: string; isSentenceEndQuestion: boolean; afterContrast: boolean }[] = [];
  // Keep sentence-ending punctuation so we know which sentence is a question
  const sentences = raw.match(/[^。！？?!；;\n]+[。！？?!；;\n]*/g) ?? [raw];

  for (const sentRaw of sentences) {
    const trimmed = sentRaw.trim();
    if (!trimmed) continue;
    const isQ = /[？?]$/.test(trimmed);
    const body = trimmed.replace(/[。！？?!；;\n]+$/, '').trim();
    if (!body) continue;

    // Split on comma unless comma directly precedes 还是/或者
    const commaParts: string[] = [];
    let current = '';
    const rawParts = body.split(/[，,]/);
    for (let i = 0; i < rawParts.length; i++) {
      const part = rawParts[i].trim();
      if (!part) continue;
      if (current && /^(?:还是|或者)/.test(part)) {
        current = `${current}，${part}`;
      } else {
        if (current) commaParts.push(current);
        current = part;
      }
    }
    if (current) commaParts.push(current);

    for (let ci = 0; ci < commaParts.length; ci++) {
      const part = commaParts[ci];
      const isLastInSent = ci === commaParts.length - 1;
      // Split embedded contrast markers like "想去深圳但房租太贵" or "担心消防安全但又怕撕破脸"
      const m = CONTRAST_SPLIT_RE.exec(part);
      if (m && m.index >= 3 && part.length - (m.index + m[0].length) >= 3) {
        const left = part.slice(0, m.index).trim();
        const right = part.slice(m.index).trim();
        if (left) {
          results.push({ text: left, isSentenceEndQuestion: false, afterContrast: false });
        }
        if (right) {
          results.push({ text: right, isSentenceEndQuestion: isLastInSent && isQ, afterContrast: true });
        }
      } else {
        const startsContrast = /^(?:但是|但(?!是)|可是|不过|然而|只是|偏偏)/.test(part);
        results.push({
          text: part,
          isSentenceEndQuestion: isLastInSent && isQ,
          afterContrast: startsContrast,
        });
      }
    }
  }

  return results;
}

function classifyConstraint(text: string): ConstraintKind {
  for (const item of CONSTRAINT_CLASSIFIERS) {
    if (item.re.test(text)) return item.kind;
  }
  return 'other';
}

function extractActionFromQuestion(clause: string, askType: AskType): string | null {
  const cleaned = clause.replace(/[？?！!。]+$/g, '').trim();

  if (askType === 'yesno') {
    // e.g. "顺便问下旧猫砂盆要不要换全封闭的" -> capture subject + verb ("旧猫砂盆换全封闭的")
    const pre = cleaned.match(/([^，,；;]{2,14}?)(?:要不要|该不该|值不值得|能不能)(.{2,20})/);
    if (pre) {
      const left = cleanFactClause(pre[1])
        .replace(/^(?:顺便问下|顺便问一下|顺便问|另外问下|另外问|我(?:现在|最近)?在纠结|我在纠结|在纠结|纠结|现在|到底|究竟|请问|想问下|想问)/g, '')
        .replace(/^(?:我|他|她|它|这|那)$/, '')
        .trim();
      const right = pre[2].replace(/(?:呢|吗|啊|呀|吧|好不好|行不行|合适吗|可以吗|值得吗)$/, '').trim();
      if (left.length >= 2 && right.length >= 2 && !/^(?:纠结|在纠结|不知道|犹豫|问下|想问)$/.test(left)) {
        return `${left}${right}`.slice(0, 26);
      }
      if (right.length >= 2) return right;
    }
    const m = cleaned.match(
      /(?:要不要|该不该|值不值得|适不适合|应不应该|是不是该|是不是要|能不能|可不可以)\s*(.{2,28})/,
    );
    if (m) {
      const candidate = m[1].replace(/(?:呢|吗|啊|呀|吧|好不好|行不行|合适吗|可以吗|值得吗)$/, '').trim();
      if (candidate.length >= 2) return candidate;
    }
  }

  if (askType === 'howto') {
    const m = cleaned.match(/(?:该怎么|怎么|如何|怎样)\s*(.{2,28})/);
    if (m) {
      const candidate = m[1].replace(/(?:才好|比较好|更好|呢|啊|呀|吧)$/, '').trim();
      if (candidate.length >= 2 && !/^(?:办|样|选|做)$/.test(candidate)) return candidate;
    }
  }

  if (askType === 'outcome' || askType === 'timing' || askType === 'open') {
    const goal = cleaned.match(/(?:我想|想要|打算|准备|计划|申请|想把)(.{2,26})/);
    if (goal) return goal[1].replace(/(?:呢|吗|啊|呀|吧)$/, '').trim();
  }

  return null;
}

function extractDesiredOutcome(raw: string): string | null {
  const patterns: RegExp[] = [
    /(?:怎么|如何|怎样)[^，,。！？?!；;]{1,12}?(?:才能|才|能)(不[^，,。！？?!；;]{2,14}|把[^，,。！？?!；;]{2,14}|让[^，,。！？?!；;]{2,14}|既[^，,。！？?!；;]{4,20})/,
    /又(把[^，,。！？?!；;]{2,14}|不[^，,。！？?!；;]{2,14})/,
    /(?:希望)(不[^，,。！？?!；;]{2,14}|把[^，,。！？?!；;]{2,14}|既[^，,。！？?!；;]{4,20})/,
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m && m[1]) {
      const val = m[1].replace(/[？?！!。，,]+$/g, '').trim();
      if (val.length >= 3) return val;
    }
  }
  return null;
}

function extractStakeholders(raw: string): string[] {
  // Exclude passive memory/heritage mentions like "外婆留下的"
  const activeText = raw.replace(/(?:外婆|奶奶|爷爷|外公|已故[^，,。]{0,4})(?:留下|送|给|传下)的?/g, ' ');
  const found: string[] = [];
  const matches = activeText.match(STAKEHOLDER_RE) ?? [];
  for (const rawWord of matches) {
    const word = rawWord === 'hr' ? 'HR' : rawWord;
    if (word === '对方' && found.length > 0) continue;
    // Skip substring duplicates like 领导 when 直属领导 is already present
    if (found.some((existing) => existing === word || existing.includes(word))) continue;
    found.push(word);
    if (found.length >= 4) break;
  }
  return found;
}

function classifyOptionNature(label: string): OptionNature {
  if (/辞职|离职|裸辞|分手|离婚|拒绝|断联|放弃|退出|卖|卖废品|举报|12345|停掉|不干|离开|换掉|撤/.test(label)) {
    return 'leave';
  }
  if (/留|忍|继续|维持|磨合|硬着头皮|待在|保留|改造|先复查|听医生|原样|守着|坚持/.test(label)) {
    return 'keep';
  }
  if (/换|转|改|代打|另找|跳槽|搬|折中|春季|秋季|穿刺|分批|定投|外包|试点/.test(label)) {
    return 'switch';
  }
  if (/等|观望|暂缓|再看|延后|推迟|先不|冷静/.test(label)) {
    return 'hold';
  }
  if (/聊|谈|劝|商量|沟通|问|道歉|说明/.test(label)) {
    return 'negotiate';
  }
  if (/去|买|囤|报|投|表白|约|发|做|签|借|提|申|一次|赌/.test(label)) {
    return 'act';
  }
  return 'neutral';
}

function optionKeywords(label: string, otherLabel: string): string[] {
  const tokens: string[] = [];
  const ascii = label.match(/[a-zA-Z0-9]{2,}/g) ?? [];
  for (const w of ascii) {
    if (!otherLabel.toLowerCase().includes(w.toLowerCase())) tokens.push(w);
  }
  const cjkRuns = label.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  for (const run of cjkRuns) {
    if (!otherLabel.includes(run)) tokens.push(run);
    // Add 2-char prefixes/suffixes (e.g. "深圳大厂" -> "深圳", "大厂"; "杭州小团队" -> "杭州", "团队")
    if (run.length >= 3) {
      for (let i = 0; i <= run.length - 2; i += 2) {
        const chunk = run.slice(i, i + 2);
        if (chunk.length === 2 && !otherLabel.includes(chunk) && !/^(?:直接|先|再|去|的|一个|一次|这个|那个)$/.test(chunk)) {
          tokens.push(chunk);
        }
      }
      const tail = run.slice(-2);
      if (!otherLabel.includes(tail) && !/^(?:直接|先|再|去|的|一个|一次|这个|那个)$/.test(tail)) {
        tokens.push(tail);
      }
    }
  }
  return Array.from(new Set(tokens));
}

function buildOptionProfiles(
  options: [string, string],
  rawClauses: { text: string; afterContrast: boolean }[],
  constraints: ExtractedConstraint[],
  backgroundFacts: ExtractedFact[],
): [OptionProfile, OptionProfile] {
  const [a, b] = options;
  const kwA = optionKeywords(a, b);
  const kwB = optionKeywords(b, a);

  const profA: OptionProfile = {
    label: a,
    nature: classifyOptionNature(a),
    linkedUpsides: [],
    linkedConstraints: [],
    linkedFacts: [],
  };
  const profB: OptionProfile = {
    label: b,
    nature: classifyOptionNature(b),
    linkedUpsides: [],
    linkedConstraints: [],
    linkedFacts: [],
  };

  const matchSide = (text: string): 'a' | 'b' | null => {
    const hitA = kwA.some((k) => text.includes(k));
    const hitB = kwB.some((k) => text.includes(k));
    if (hitA && !hitB) return 'a';
    if (hitB && !hitA) return 'b';
    return null;
  };

  let lastMatchedSide: 'a' | 'b' | null = null;
  for (const c of rawClauses) {
    const clean = cleanFactClause(c.text);
    if (!clean || clean === a || clean === b) continue;
    // Skip pure option-listing clause
    if (clean.includes(a) && clean.includes(b)) continue;

    let side = matchSide(clean);
    if (!side && c.afterContrast && lastMatchedSide) {
      side = lastMatchedSide;
    }

    if (side) {
      const target = side === 'a' ? profA : profB;
      if (c.afterContrast || CONSTRAINT_MARKER_RE.test(c.text)) {
        if (!NEGATED_CONSTRAINT_RE.test(clean) && !target.linkedConstraints.includes(clean)) {
          target.linkedConstraints.push(clean);
        }
      } else if (/想去|喜欢|偏向|看好|舍不得|心动|更有|工资高|平台大|机会多|近|方便/.test(clean)) {
        if (!target.linkedUpsides.includes(clean)) target.linkedUpsides.push(clean);
      } else if (!target.linkedFacts.includes(clean)) {
        target.linkedFacts.push(clean);
      }
      lastMatchedSide = side;
    } else {
      lastMatchedSide = null;
    }
  }

  // Also link standalone constraints/facts that mention one option's keyword
  for (const con of constraints) {
    if (con.negated) continue;
    const side = matchSide(con.text);
    if (side === 'a' && !profA.linkedConstraints.includes(con.text)) profA.linkedConstraints.push(con.text);
    if (side === 'b' && !profB.linkedConstraints.includes(con.text)) profB.linkedConstraints.push(con.text);
  }
  for (const fact of backgroundFacts) {
    const side = matchSide(fact.text);
    if (side === 'a' && !profA.linkedFacts.includes(fact.text)) profA.linkedFacts.push(fact.text);
    if (side === 'b' && !profB.linkedFacts.includes(fact.text)) profB.linkedFacts.push(fact.text);
  }

  return [profA, profB];
}

function isGenericFillerSubject(s: string): boolean {
  return /^(?:这件事|这个事|这件事能成|这个事能成|这件事会成|这件事行不行|这个|那个|最近|现在|以后|运势|今日运势|看看|抽牌|随便看看|问一下|怎么办|怎么做|怎么样|选哪个|怎么选|哪一个|给个建议)$/.test(
    s,
  );
}

function hasValidTextContent(s: string): boolean {
  const cjkChars = s.match(/[\u4e00-\u9fa5]/g)?.length ?? 0;
  const asciiWords = s.match(/[a-zA-Z]{2,}/g) ?? [];
  const hasRealEnglish =
    asciiWords.length >= 2 ||
    (asciiWords.length === 1 &&
      /[aeiouyAEIOUY]/.test(asciiWords[0]) &&
      asciiWords[0].length >= 4 &&
      !/^(?:asdf|qwer|zxcv|test|aaaa|xxxx)/i.test(asciiWords[0]));
  return cjkChars >= 2 || hasRealEnglish;
}

export function extractPrimarySubject(
  raw: string,
  timeframe: TimeAnchor | null,
  subQuestions: SubQuestion[],
  actionPhrase: string | null,
  options: [string, string] | null,
): string | null {
  if (actionPhrase && hasValidTextContent(actionPhrase) && !isGenericFillerSubject(actionPhrase)) {
    return actionPhrase.length > 26 ? actionPhrase.slice(0, 26) + '…' : actionPhrase;
  }

  if (options) {
    const combined = `${options[0]}还是${options[1]}`;
    return combined.length > 26 ? combined.slice(0, 26) + '…' : combined;
  }

  // Prefer the first substantive sub-question over raw sentence 1!
  const candidateSource = subQuestions[0]?.text ?? raw;
  let s = candidateSource
    .replace(/[？?！!。]+$/g, '')
    .replace(/^(?:请问|想问下|想问一下|想问|顺便问下|帮我看看|帮我看下|我想知道|最近在想|最近纠结|一直纠结|我纠结|现在纠结|现在不知道)\s*/g, '');
  if (timeframe) {
    s = s.replace(timeframe.phrase, '');
  }
  s = s
    .replace(/^(?:我该不该|我要不要|要不要|该不该|值不值得|适不适合|应不应该|能不能|会不会|可不可以|是不是该|什么时候|我该怎么|该怎么|怎么|如何|怎样)\s*/g, '')
    .replace(/(?:要不要|该不该|值不值得|适不适合|能不能|会不会|怎么样|好不好|行不行|顺不顺利|顺利吗|有戏吗|合适吗|可以吗|吗|呢|啊|呀|吧)$/g, '')
    .replace(/^[，,；;：:\s]+|[，,；;：:\s]+$/g, '');

  if (!hasValidTextContent(s) || isGenericFillerSubject(s)) {
    // Try stripping raw if subQuestion was too short (e.g., "选哪个？")
    let fallback = raw
      .replace(/[？?！!。]+$/g, '')
      .replace(/^(?:请问|想问下|想问一下|想问|帮我看看|我想知道|最近在想|最近纠结|一直纠结|我纠结)\s*/g, '');
    if (timeframe) fallback = fallback.replace(timeframe.phrase, '');
    fallback = fallback
      .replace(/^(?:要不要|该不该|值不值得|适不适合|能不能|会不会|怎么|如何|怎样)\s*/g, '')
      .replace(/(?:选哪个|怎么选|怎么办|怎么样|好不好|行不行|吗|呢|啊|呀|吧)$/g, '')
      .replace(/^[，,；;：:\s]+|[，,；;：:\s]+$/g, '');
    if (!hasValidTextContent(fallback) || isGenericFillerSubject(fallback)) return null;
    return fallback.length > 26 ? fallback.slice(0, 26) + '…' : fallback;
  }
  return s.length > 26 ? s.slice(0, 26) + '…' : s;
}

export function analyzeTarotQuestion(
  raw: string,
  timeframe: TimeAnchor | null,
  options: [string, string] | null,
  mirrorYesNo: string | null,
): QuestionAnalysis {
  const rawClauses = splitIntoClauses(raw);
  const clauses = rawClauses.map((c) => c.text);

  const subQuestions: SubQuestion[] = [];
  const backgroundFacts: ExtractedFact[] = [];
  const constraints: ExtractedConstraint[] = [];
  const positiveAssets: string[] = [];
  let preference: string | null = null;

  let pendingCondition: string | null = null;

  for (let i = 0; i < rawClauses.length; i++) {
    const item = rawClauses[i];
    const clause = item.text;
    const clean = cleanFactClause(clause);
    if (!clean) continue;

    // Hold conditional lead-in ("如果暂时不过去") to attach to the immediately following question
    if (/^(?:如果|要是|万一|假如)/.test(clause) && !QUESTION_SIGNAL_RE.test(clause)) {
      pendingCondition = clean;
      continue;
    }

    const segOpt = extractOptionsFromSegment(clause, timeframe);
    const isInterrogative =
      item.isSentenceEndQuestion ||
      QUESTION_SIGNAL_RE.test(clause) ||
      Boolean(segOpt.options) ||
      Boolean(segOpt.mirrorYesNo) ||
      /^(?:顺便问|另外问|还有就是.*(?:要不要|该不该|怎么))/.test(clause);

    if (isInterrogative) {
      const fullQText = pendingCondition ? `${pendingCondition}，${clean}` : clean;
      pendingCondition = null;

      // Avoid pushing a bare "选哪个" as a separate sub-question if we already captured the choice options
      const isBareChoiceTail = /^(?:选哪个|怎么选|哪一个|选哪边|二选一|怎么办|该怎么选)$/.test(
        clean.replace(/[？?！!。]+$/g, ''),
      );
      if (isBareChoiceTail && (options !== null || subQuestions.some((q) => q.askType === 'choice'))) {
        continue;
      }

      const qType = detectAskType(fullQText, segOpt.options !== null, segOpt.mirrorYesNo !== null);
      const qAction = segOpt.mirrorYesNo ?? extractActionFromQuestion(fullQText, qType);
      if (!subQuestions.some((q) => q.text === fullQText)) {
        subQuestions.push({
          text: fullQText,
          askType: qType,
          actionPhrase: qAction,
          options: segOpt.options,
        });
      }

      // A question clause can STILL carry an embedded goal or constraint (e.g. "怎么开口才不显得不配合")
      if (/(?:不显得|不会伤|不伤|不撕破脸|不尴尬)/.test(clause)) {
        const worry = clause.match(/(?:才|能)(不[^，,。！？?!；;]{2,10})/);
        if (worry?.[1] && !constraints.some((c) => c.text.includes(worry[1]))) {
          constraints.push({ text: `希望${worry[1]}`, kind: 'relationship' });
        }
      }
      continue;
    }

    // Flush unused conditional clause as a constraint/scenario fact
    if (pendingCondition) {
      backgroundFacts.push({ text: pendingCondition, kind: 'background' });
      pendingCondition = null;
    }

    // Classify declarative clause into positive assets, constraints, or background facts
    if (NEGATED_CONSTRAINT_RE.test(clean)) {
      if (!positiveAssets.includes(clean)) positiveAssets.push(clean);
      constraints.push({ text: clean, kind: classifyConstraint(clean), negated: true });
      continue;
    }

    if (LEVERAGE_RE.test(clean)) {
      if (!positiveAssets.includes(clean)) positiveAssets.push(clean);
      backgroundFacts.push({ text: clean, kind: 'leverage' });
      // Some clauses carry BOTH asset and reluctance, e.g. "这边刚升主管舍不得放弃"
      if (/舍不得|放不下/.test(clean)) {
        constraints.push({ text: clean, kind: 'status' });
      }
      continue;
    }

    if (PRIOR_ATTEMPT_RE.test(clean)) {
      backgroundFacts.push({ text: clean, kind: 'prior_attempt' });
      continue;
    }

    if (/^(?:我想|我打算|我准备|想要|打算|计划|想把)/.test(clause) && !/纠结|犹豫|不知道/.test(clause)) {
      const stripped = clean.replace(/^(?:想|想要|打算|准备|计划)/, '').trim();
      if (/^去/.test(stripped) && options) {
        preference = clean;
      } else {
        backgroundFacts.push({ text: clean, kind: 'goal' });
      }
      continue;
    }

    if (/^(?:想去|更想|偏向|挺想|本来想|其实想|心动)/.test(clean)) {
      preference = clean;
      continue;
    }

    const hasConstraintSignal = item.afterContrast || CONSTRAINT_MARKER_RE.test(clause);
    if (hasConstraintSignal) {
      if (!constraints.some((c) => c.text === clean)) {
        const entry: ExtractedConstraint = { text: clean, kind: classifyConstraint(clean) };
        // Prioritize contrast-introduced ("但是/但/可是/不过...") constraints first
        if (item.afterContrast) {
          constraints.unshift(entry);
        } else {
          constraints.push(entry);
        }
      }
      continue;
    }

    // Check deadline fact ("下周六就要去Livehouse演出了", "截止日期在7月15日")
    if (/(?:就要|截止|到期|开考|演出|答辩|入职|开学|发版)/.test(clean) && hasCalendarTime(clean)) {
      backgroundFacts.push({ text: clean, kind: 'deadline' });
      continue;
    }

    // Otherwise regular background fact (skip pure filler like "我纠结")
    if (clean.length >= 3 && !/^(?:纠结|犹豫|不知道|请问|想问|问一下|最近)$/.test(clean)) {
      if (!backgroundFacts.some((f) => f.text === clean)) {
        backgroundFacts.push({ text: clean, kind: 'background' });
      }
    }
  }

  // If the whole input had a clear goal inside a background fact (e.g. "我想把外婆留下的老缝纫机改造成书桌")
  const goalFact = backgroundFacts.find((f) => f.kind === 'goal');
  // When options are explicitly present, don't let a secondary sub-question hijack the primary actionPhrase
  const primarySubQ = subQuestions[0];
  const primarySubAction =
    options && primarySubQ?.askType === 'choice'
      ? null
      : (primarySubQ?.actionPhrase ?? subQuestions.find((q) => q.actionPhrase)?.actionPhrase ?? null);
  const actionPhrase =
    mirrorYesNo ??
    (goalFact && (!primarySubAction || primarySubAction.length < 6)
      ? goalFact.text.replace(/^(?:想|想要|打算|准备|计划)/, '').trim()
      : primarySubAction) ??
    (goalFact ? goalFact.text.replace(/^(?:想|想要|打算|准备|计划)/, '').trim() : null);

  const desiredOutcome = extractDesiredOutcome(raw);
  const stakeholders = extractStakeholders(raw);
  const optionProfiles = options ? buildOptionProfiles(options, rawClauses, constraints, backgroundFacts) : null;
  const primarySubject = extractPrimarySubject(raw, timeframe, subQuestions, actionPhrase, options);

  const activeConstraints = constraints.filter((c) => !c.negated);
  const hasRichContext =
    backgroundFacts.length > 0 ||
    activeConstraints.length > 0 ||
    positiveAssets.length > 0 ||
    subQuestions.length > 1 ||
    options !== null ||
    Boolean(desiredOutcome) ||
    raw.length >= 22;

  return {
    raw,
    clauses,
    primarySubject,
    actionPhrase,
    subQuestions: subQuestions.slice(0, 3),
    backgroundFacts: backgroundFacts.slice(0, 3),
    constraints: constraints.slice(0, 4),
    positiveAssets: positiveAssets.slice(0, 2),
    desiredOutcome,
    stakeholders,
    preference,
    optionProfiles,
    hasRichContext,
  };
}
