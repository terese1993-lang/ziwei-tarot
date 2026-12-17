import { minorArcana } from './minor-arcana';
import { minorPositionNotes } from './tarot-outlook';
import {
  analyzeTarotQuestion,
  detectAskType,
  extractOptions,
  extractTimeframe,
  NON_CALENDAR_TIME_RE,
  type AskType,
  type ConstraintKind,
  type ExtractedConstraint,
  type OptionProfile,
  type QuestionAnalysis,
  type SubQuestion,
  type TimeAnchor,
  type TimeBucket,
} from './tarot-question-analysis';
import { specificQuestionContext, type SpecificReadingContext } from './tarot-specific';
import type { TarotCard } from './tarot';

export type QuestionStance = 'go' | 'cautious' | 'hold' | 'shift' | 'close';
export type { AskType, TimeBucket, TimeAnchor, QuestionAnalysis };

export interface ParsedQuestion {
  raw: string;
  askType: AskType;
  actionId: string | null;
  subject: string | null;
  options: [string, string] | null;
  timeframe: TimeAnchor | null;
  analysis: QuestionAnalysis;
}

export interface CardFaceProfile {
  stance: QuestionStance;
  archetype: string;
  presentLens: string;
  blockLens: string;
  moveLens: string;
  originLens: string;
  gainLens: string;
  costLens: string;
  verifyLens: string;
  step: string;
}

export interface MinorArcanaLike {
  readonly name: string;
  readonly symbol: string;
  readonly upright: string;
  readonly reversed: string;
  readonly upAction: string;
  readonly revAction: string;
  readonly upReflect: string;
  readonly revReflect: string;
  readonly upStance: QuestionStance;
  readonly revStance: QuestionStance;
}

export interface DrawnFace {
  card: TarotCard;
  name: string;
  label: string;
  face: CardFaceProfile;
  isMinor?: boolean;
}

interface CardProfile {
  name: string;
  up: CardFaceProfile;
  rev: CardFaceProfile;
}

interface ActionSpec {
  id: string;
  label: string;
  pattern: RegExp;
  obstacle: string;
  advice: Record<QuestionStance, string>;
  verify: string;
}

const FINANCE_GUARD_RE =
  /股票|基金|期货|炒股|币圈|比特币|以太坊|虚拟币|合约交易|做多|做空|抄底|追高|加仓|减仓|清仓|满仓|止损|止盈|买黄金|买基金|买股票|理财产品|定投|大盘|行情买卖|买涨|买跌/;

const MEDICAL_GUARD_RE =
  /(?:体检|结节|囊肿|肿块|肿瘤|癌症|病变|化验单|报告单|诊断|确诊|手术|开刀|穿刺|吃什么药|停药|换药|用药|治疗方案|病情|痊愈|恶化|复发|住院|拍片|核磁|活检|保胎|胎停|孕酮|抑郁症|焦虑症|发烧不退|胸闷|心悸|咳血|指标异常|指标偏高|指标偏低)/i;

const LEAVE_CONTEXT_RE = /(?:请假|请年假|请病假|请事假|请长假|请.{1,3}假|休年假|休几天|调休|批假)/;
const OFFER_CONTEXT_RE = /面试|offer|谈薪|总包|入职|校招|社招|春招|秋招|复面|终面|hr/i;

const cardProfiles: readonly CardProfile[] = [
  // 0 愚人
  {
    name: '愚人',
    up: {
      stance: 'go',
      archetype: '轻装试水、小步验证',
      presentLens: '这件事包袱还不重，不必等每条细节都算满才动，先用输得起的一小步拿到真实反馈',
      blockLens: '步子起得轻，容易把时间、预算或退路这类硬条件直接略过',
      moveLens: '拆出一个成本最低、当天就能试探的小动作先走出去，看真实回应再决定要不要加码',
      originLens: '你更在意留出试错空间和自由度，不想被旧套路锁死',
      gainLens: '拿到轻装尝试的余地，有机会跳出旧做法撞见新切口',
      costLens: '缺少现成范本兜底，很多细节要自己边走边补并留好退路',
      verifyLens: '做一个最小成本的试探动作，看真实反馈是顺着往前走还是立刻暴露硬伤',
      step: '把第一步拆成输得起的小动作，先试一次看真实反馈',
    },
    rev: {
      stance: 'cautious',
      archetype: '先核硬条件、莫草率迈步',
      presentLens: '你正卡在“怕准备不全踩坑”和“怕想太多错失窗口”之间，脚下还没踩实',
      blockLens: '把没准备当洒脱，或把怯场包装成谨慎，漏掉最容易翻车的一条硬约束',
      moveLens: '先逐条核清时间、成本或退路里最容易漏掉的那一项，确认没有硬伤再出手',
      originLens: '你最怕一步迈空不好收场，更想先确认退路稳不稳',
      gainLens: '趁早把原本可能跳过的准备漏洞和退路补齐',
      costLens: '容错率偏低，没查清前提就动手很容易刚开头就返工',
      verifyLens: '写下最怕漏看的一条现实风险并核对清楚，确认兜得住再动身',
      step: '动手前先写下最容易漏看的一条风险并核对完再走',
    },
  },
  // 1 魔术师
  {
    name: '魔术师',
    up: {
      stance: 'go',
      archetype: '条件在手、重在落出实物',
      presentLens: '你手里并非毫无抓手，眼下真正管用的不是继续观望，而是把已有条件落成对方看得见的方案或凭证',
      blockLens: '停在“想得不错”却迟迟不拿出具体第一版，让已有优势白白空转',
      moveLens: '直接拿手边现成条件做出一版能摆上桌的方案、样例或明确说法，把主动权握实',
      originLens: '你更看重掌握主动权，靠自己能控住的条件尽快做出结果',
      gainLens: '把手里已有的能力或筹码直接兑现成看得见的进展',
      costLens: '关键环节都得自己亲自盯紧，没法靠口头预期省力',
      verifyLens: '拿出具体的第一版成果或清晰表述摆上桌，看对方能不能立刻对上重点',
      step: '定下一个具体产出，用手边已有条件先做出第一版',
    },
    rev: {
      stance: 'cautious',
      archetype: '收拢摊子、先做实核心',
      presentLens: '眼下想兼顾的线头偏多，条件看着齐但力气散开了，哪一头都还没真正压实',
      blockLens: '摊子铺得太宽或话说在实绩前面，一被追问细节就容易露怯',
      moveLens: '先停掉次要支线，只挑最经得起检验的一小块做扎实再对外拿出来谈',
      originLens: '你怕一上手支撑不住承诺，想先确认底气和落点够不够实',
      gainLens: '挤掉虚浮支线，把力气集中到真能站得住的核心部分',
      costLens: '继续多线并进容易顾此失彼，还得花力气收拾多余承诺',
      verifyLens: '只拿最核心、经得起追问的一小块去试探，看反馈是不是明显更聚焦',
      step: '先停掉多余支线，把最核心的一小块做扎实再对外展示',
    },
  },
  // 2 女祭司
  {
    name: '女祭司',
    up: {
      stance: 'hold',
      archetype: '台面未全、先观实情',
      presentLens: '眼下露在明面上的只是一半情况，关键信息或对方真实态度还没全端上桌，抢着拍板容易看偏',
      blockLens: '急着马上要个干脆答复，但在底细没摸齐前催太急反而可能把真话挡回去',
      moveLens: '暂缓一步给死结论，先记下观察到的言行反差和缺口信息，补齐关键线索再拍板',
      originLens: '你想先看清台面下的真实状况，信息齐全再做决定',
      gainLens: '留出观察窗口，避开被表面客套或片面信息误导',
      costLens: '短期拿不到痛快的明面答复，得耐住一段信息不透明的等待',
      verifyLens: '把观察到的反差和缺口线索写清，看接下来实际发生的事能不能补齐拼图',
      step: '暂缓马上拍板，把观察到的反差和缺口信息先记下来',
    },
    rev: {
      stance: 'cautious',
      archetype: '停下瞎猜、摊开核实',
      presentLens: '你心里其实已经察觉哪里不对劲，但一直压在猜测里没去正面核实',
      blockLens: '把零碎迹象脑补成定论，或怕麻烦把已经露出的疑点糊弄过去',
      moveLens: '把“亲眼见到的事实”和“自己担心的猜测”拆开，挑最缺依据的那一条直接问清核实',
      originLens: '你受够了心里悬着没底，宁可问明白也不想继续猜',
      gainLens: '把闷在心里的疑点摊开核实，免得带着误判往下走',
      costLens: '不能再靠感觉糊弄，得花力气逐条去核对事实',
      verifyLens: '针对最没依据的那一条疑点去拿一手事实，确认它是真问题还是虚惊',
      step: '把亲眼见过的事实和猜测分开，先去核实缺依据的那一条',
    },
  },
  // 3 皇后
  {
    name: '皇后',
    up: {
      stance: 'go',
      archetype: '稳步经营、重在节奏',
      presentLens: '这件事靠的不是一口气硬催，而是按稳当节奏持续投入，留出日常照料就会慢慢见厚',
      blockLens: '急着要立竿见影的大爆发，一催反而打乱原本顺手的节奏',
      moveLens: '定一个每天或每周都能稳稳坚持的小节奏持续推进，把基础和关系打理舒坦',
      originLens: '你看重长久舒服的状态和稳步积累，不想把自己逼得太紧绷',
      gainLens: '越往后越厚实的积累，以及相对舒坦、可持续的过程',
      costLens: '见效不靠一时冲刺，需要稳定留出时间和耐心去打理',
      verifyLens: '按固定小节奏持续做上一两周，看状态与实际产出是不是在稳步抬升',
      step: '别求一次到位，先定一个能稳定坚持的小节奏推进',
    },
    rev: {
      stance: 'hold',
      archetype: '先止透支、守住精力界线',
      presentLens: '你在单方面撑场面或过度操心里已经偏累，精力与边界开始失衡',
      blockLens: '总觉得再多扛一点局面就会好，却没先堵住单方面掏空自己的口子',
      moveLens: '先把最消耗你的一块额外付出停下来，把休息和底线留回来再谈继续投入',
      originLens: '你已经明显吃力，最怕再掉进越付出越委屈的单向消耗',
      gainLens: '先守住个人精力和边界，状态稳回来了再决定值不值得继续投',
      costLens: '透支状态下继续硬撑，越投入越容易疲惫和攒怨气',
      verifyLens: '停掉一项最耗神的额外付出，看精力回升后再评估这件事值不值得续投',
      step: '先把单方面掏空你的额外付出停一停，留出休息与底线',
    },
  },
  // 4 皇帝
  {
    name: '皇帝',
    up: {
      stance: 'go',
      archetype: '立清规则、白纸黑字',
      presentLens: '这件事靠口头默契和临场发挥已经撑不住，必须把规则、分工、期限和底线立到明处',
      blockLens: '条件没写成明账、责任归属含糊，或者条框太死没留好执行口径',
      moveLens: '把谁负责、何时交付、底线在哪白纸黑字对齐清楚，照规则推进而不是靠人情硬扛',
      originLens: '你看重稳定可控，希望权责、边界和预期都明明白白',
      gainLens: '可控度高，规则和预期说清后不容易反复扯皮',
      costLens: '必须按规矩和节点兑现，少了随性变通的余地',
      verifyLens: '把关键分工、标准或时间写成文字发出，看各方能不能对着同一份内容对齐',
      step: '把分工、期限和底线提前写清楚，别靠口头默契硬扛',
    },
    rev: {
      stance: 'shift',
      archetype: '松开僵规、理清拍板人',
      presentLens: '现有秩序已经拧巴——要么被不合身的老规矩卡死，要么关键处没人真正拍板负责',
      blockLens: '继续硬套不合用的做法，或在管太死与互相推责之间反复耗神',
      moveLens: '先确认真正能拍板的人，把最常起摩擦的那条旧做法改松或重写成可行边界',
      originLens: '你不想再被僵化规则或推责拉扯，想把主动权理顺回来',
      gainLens: '松开早就不合用的旧框子，谈出更贴合实际的新分工',
      costLens: '前期少不了摩擦和重新磨合，自己不立底线就会继续内耗',
      verifyLens: '明确拍板人并改掉最卡手的那一条旧做法，看执行阻力有没有明显下降',
      step: '先确认谁能真正拍板，把最常起摩擦的那条规矩改松或改明',
    },
  },
  // 5 教皇
  {
    name: '教皇',
    up: {
      stance: 'cautious',
      archetype: '循成熟法、借过来人经验',
      presentLens: '这件事处在讲究流程、标准或行规的轨道上，不必从零盲试',
      blockLens: '凭感觉绕开通行规矩容易撞上暗门槛，同时也要防着被陈旧流程拖慢',
      moveLens: '先摸清通行标准或请教真正做成过这件事的过来人，按成熟路径稳稳落地',
      originLens: '你看重稳妥合规，想选一条有章可循、少踩暗坑的路',
      gainLens: '有成熟方法可借、少走弯路，也更容易得到体系或旁人认可',
      costLens: '规矩与门槛偏多，得按既定步骤来、急不得',
      verifyLens: '找一位真正做过这件事的人核对你的方案，确认没有漏掉隐性行规',
      step: '先摸清通行流程和标准，找真正做过这件事的人核对一遍',
    },
    rev: {
      stance: 'shift',
      archetype: '拆掉旧模板、按实况改法',
      presentLens: '“大家都这么做”的通用模板套在你身上已经明显别扭，硬抄只会更拧巴',
      blockLens: '为了合群或省事继续沿用不合身的老套路，忽略了自己眼下的特殊条件',
      moveLens: '把别人给的惯例逐条对着你的真实条件筛一遍，直接换掉最别扭的那一环小范围试跑',
      originLens: '你不想再照搬别人的标准答案，更在意做法贴不贴自己的实情',
      gainLens: '摆脱不合身的模板，按自身条件改出更顺手的打法',
      costLens: '不按常规出牌，前期少了现成背书，每步都得自己核实扛责',
      verifyLens: '改掉最别扭的一条惯例先小范围试一次，看实际推进是不是立刻顺手',
      step: '把通行惯例对着自己实情核一遍，不合用的直接拆改',
    },
  },
  // 6 恋人
  {
    name: '恋人',
    up: {
      stance: 'go',
      archetype: '对齐核心、干脆取舍',
      presentLens: '局面到了摊开核心标准、干脆站定一边的路口，两边都想留反而落不深',
      blockLens: '舍不得放弃另一边的备选余地，或者还没把最在乎的一条核心条件讲透',
      moveLens: '把你最不能妥协的核心条件摊开对齐，确认方向一致后干脆选定并投入',
      originLens: '你看重真实合拍与内心认同，不想委屈自己勉强凑合',
      gainLens: '标准对齐后的顺畅配合，以及选定方向后的踏实感',
      costLens: '认准这一边就必须明确放掉另一边的退路和备选余地',
      verifyLens: '把最看重的一条核心条件摊开确认，看对方或现实条件是否真朝同一方向走',
      step: '把最在乎的核心条件摊开讲清，确认一致再定下来',
    },
    rev: {
      stance: 'hold',
      archetype: '先补漏条件、别勉强应下',
      presentLens: '表面看似还能接着走，但心里其实藏着没谈拢的底线或期待错位',
      blockLens: '图省事或怕冷场漏说了关键顾虑，勉强答应后越走越委屈',
      moveLens: '先别急着一口答应或强行定死，把一直没直说的顾虑和条件补到桌面上核清',
      originLens: '你怕一时心软又答应了委屈自己的安排，想先把分歧讲明白',
      gainLens: '趁早把条件不合之处摊明，免得以后带着委屈长期拉扯',
      costLens: '短期会多一轮磨合或直面落差，不补谈清楚后面更易闹僵',
      verifyLens: '把没直说的那条条件或顾虑补讲清楚，看对方能不能认真接住并给出回应',
      step: '先别为了省事一口答应，把没说出口的顾虑和条件补清楚',
    },
  },
  // 7 战车
  {
    name: '战车',
    up: {
      stance: 'go',
      archetype: '收拢精力、单线快推',
      presentLens: '方向已经有眉目，眼下适合把分散的心思收回来往一处压，很快能拉出进展',
      blockLens: '中途又想兼顾枝节或冲太急碾过需要沟通的环节，容易把聚起的劲散掉',
      moveLens: '锁死眼下最要紧的一个阶段目标，把干扰杂事往后挪，集中精力直接打穿',
      originLens: '你受够了原地拖延，最看重干脆利落的推进与实际进展',
      gainLens: '行动干脆、见效快，能迅速甩开停滞和内耗',
      costLens: '节奏绷得紧、需要高度专注，期间容不下太多旁支分神',
      verifyLens: '挪开杂事专心盯住这一个目标做上几天，看关键进度是不是立刻往前推了一截',
      step: '定下最要紧的一个阶段目标，挪开分心杂事直接做完',
    },
    rev: {
      stance: 'shift',
      archetype: '先停一拍、排清先后',
      presentLens: '推不动不是你不够拼，而是两头目标或两套安排正在互相抢时间、拆彼此的台',
      blockLens: '越想两头兼顾、越想快点出结果，越容易原地空转甚至返工',
      moveLens: '先踩一下刹车，把互相冲突的两件事分出先后，明确把次要那一项改期或缩减',
      originLens: '你既怕一直空转没进展，又怕硬冲失控导致返工',
      gainLens: '理清互相打架的优先级，省掉盲目硬冲造成的白忙返工',
      costLens: '短期必须忍痛把另一条线往后放，没法两头同时拿满',
      verifyLens: '把互相抢时间的两件事挑出一件明确改期，看改为单线后推进是不是明显变顺',
      step: '先停一下，把互相拉扯的两件事分出先后并决定哪项改期',
    },
  },
  // 8 力量
  {
    name: '力量',
    up: {
      stance: 'cautious',
      archetype: '稳住火气、慢拍立底线',
      presentLens: '这件事不好硬碰硬，但你手里有靠定力、耐心和清晰底线一点点谈开的余地',
      blockLens: '一急就把话顶死引起对方防备，或为了好脾气把自己的底线全咽回去',
      moveLens: '放慢回应半拍，不带火气但毫不含糊地把你的核心诉求和底线完整说完',
      originLens: '你看重长期耐力与局面平稳，不想把关系或心态逼到焦躁失控',
      gainLens: '靠稳劲把难啃的事慢慢磨开，同时留住信任与后劲',
      costLens: '急不得，很考验情绪克制与反复耐心沟通',
      verifyLens: '不带火气完整亮明一次核心诉求，看对方防备有没有松动并进入实质商量',
      step: '放慢回应速度，不带火气把最核心的那句话稳稳说完整',
    },
    rev: {
      stance: 'hold',
      archetype: '承认吃力、先减负再谈',
      presentLens: '你的耐心和精力已经快见底，正在自我怀疑和突然上火之间来回摆动',
      blockLens: '不好意思示弱或求助，一个人硬扛到最后连正常沟通都会变形',
      moveLens: '先承认眼下确实吃力，把能延后或分出去的一小块卸下来，状态回稳后再正面谈',
      originLens: '你怕长期硬撑把最后一点心力磨干，想先保住自身状态',
      gainLens: '及时卸掉不必独扛的担子，避免带着暗火把事情谈僵',
      costLens: '继续咬牙硬顶很容易中途情绪失控或彻底透支',
      verifyLens: '把可延后或可分担的一块先放手，缓过一口气后再看自己能否平静沟通',
      step: '把能延后或分出去的一小块先放手，缓过状态再谈',
    },
  },
  // 9 隐士
  {
    name: '隐士',
    up: {
      stance: 'hold',
      archetype: '退后半步、先理清脚下',
      presentLens: '外头杂音和催促帮不上忙，眼下更适合退半步安静盘清你最核心的底线和眼前这一步',
      blockLens: '想一口气看透全部长远结果只会越想越乱，或者退太久迟迟不回现实验证',
      moveLens: '屏蔽外界催促留出安静复盘，只把脚下最实在的那一步算清并核实',
      originLens: '你想把事真正想明白，不被周围的热闹或焦虑推着走',
      gainLens: '难得的清醒与独立判断，少被外界噪音带偏',
      costLens: '前期节奏偏慢、少人附和，得耐得住一段独自沉淀',
      verifyLens: '不受打扰地重算一遍初衷与硬条件，确认你对脚下这一步有了清楚判断',
      step: '留出不被打扰的空档重看初衷，先看清脚下这一步',
    },
    rev: {
      stance: 'shift',
      archetype: '跳出闷想、借清醒外眼',
      presentLens: '你已经一个人把同一件事反复翻来覆去想了太久，容易在脑子里越想越窄',
      blockLens: '关起门钻牛角尖、不肯开口核实或请教，把原本可解的问题想成死局',
      moveLens: '停掉独自反刍，找一位靠谱且不偏袒的局外人把事实讲五分钟，直接听盲区反馈',
      originLens: '你既怕闷头做错决定，又别扭着不想轻易开口求助',
      gainLens: '打破独自内耗的死循环，借外部视角照出自己的盲点',
      costLens: '继续一个人闷想只会越陷越窄、白耗情绪',
      verifyLens: '把事实讲给一位清醒外人听，对照对方指出的盲区和自己原先想的差在哪',
      step: '别再一个人反复琢磨，找一位靠谱不偏袒的人听不同看法',
    },
  },
  // 10 命运之轮
  {
    name: '命运之轮',
    up: {
      stance: 'shift',
      archetype: '顺势换挡、借新变化',
      presentLens: '原先卡死的地方已经开始松动，外部条件和前阵子不同了，死守旧计划反而不划算',
      blockLens: '变化来得快、还按旧日程死扛，或者光盼运气好忘了顺手跟进',
      moveLens: '把最近已经变化的新条件重新算进盘里，顺势调整做法或重启原先搁置的选项',
      originLens: '你更看重顺势借力，趁眼前的新变化把僵局转活',
      gainLens: '踩上外部变化的节拍，打开原先走不通的新窗口',
      costLens: '走势变动快，计划没法一劳永逸，得随时跟着微调',
      verifyLens: '对照最新变化做一次小幅调整并跟进，看回应和推进是不是明显顺了起来',
      step: '盘清最近变化的新条件，顺势调整原计划并灵活跟进',
    },
    rev: {
      stance: 'hold',
      archetype: '分清可控、给变数留备选',
      presentLens: '眼下正撞上不太顺的波折或熟悉老问题反复，硬跟外部变数拧着干最耗力',
      blockLens: '把不受自己控制的变量当成必须硬顶的关卡，又没给易出岔子的环节留退路',
      moveLens: '把“自己能控的”和“控不了的”划开，给易变环节补一份备选并定好下次复查日',
      originLens: '你受够了反复波动，更想找一个少折腾、留有余地的稳妥方案',
      gainLens: '提前看清脆弱环节，补上防波折的备选与缓冲',
      costLens: '逆风期延期和变动概率偏高，硬按原时间表走很耗神',
      verifyLens: '单列出不受控变量、配好备选并约好复查日期，到点按新事实决定',
      step: '分清哪些不在掌控内，给易变环节留备选并约好复查日',
    },
  },
  // 11 正义
  {
    name: '正义',
    up: {
      stance: 'cautious',
      archetype: '摆实据、按同一把尺核对',
      presentLens: '事情已经走到摆事实、看凭据、按实际投入兑现的时候，感情分和侥幸都顶不上用',
      blockLens: '护短含糊或没把各方承诺落成可核对的条款，埋下日后翻账的雷',
      moveLens: '把已有事实、双方承诺和成本收益逐条列平，按同一把尺子核清再落定',
      originLens: '你看重公平透明、付出与回报对等，不想留糊涂账',
      gainLens: '标准透明、实据站得住，以后不怕翻旧账扯皮',
      costLens: '容不得含糊和人情通融，自己也得按同样严的标准兑现',
      verifyLens: '把关键承诺与实据逐条列平确认，看双方是不是认同一套衡量标准',
      step: '把各方答应的条件和事实逐条列出来，按同一标准核对再定',
    },
    rev: {
      stance: 'hold',
      archetype: '补全另一半实情、防吃暗亏',
      presentLens: '眼下信息不对称或天平已经歪了，在细节没问清前下结论很容易吃暗亏',
      blockLens: '只听一面之词急着定性，或明明察觉条件失衡却忍着没点破',
      moveLens: '拍板前先把另一方没说透的细则补问清楚，检查分工或条款里有没有隐性吃亏处',
      originLens: '你心里存着不平感，最怕稀里糊涂签下或认下不划算的安排',
      gainLens: '趁早揪出藏在细节里的失衡与漏洞，免得日后吃暗亏',
      costLens: '带着糊涂账或失衡条件往前走，后续大概率翻账起摩擦',
      verifyLens: '把最含糊的一条细则或另一方说法核清，确认没有隐性失衡再推进',
      step: '下结论前先补问清另一半实情，检查细则有没有吃暗亏',
    },
  },
  // 12 倒吊人
  {
    name: '倒吊人',
    up: {
      stance: 'hold',
      archetype: '暂缓硬推、换位重算',
      presentLens: '顺着老方向硬推现在费力不讨好，主动按一下暂停、换个站位重看反而能露出缝隙',
      blockLens: '只盯着眼前进度催着出结果，或者观望太久迟迟不落地',
      moveLens: '暂缓急着拍板的动作，站到对方或旁观者立场把条件重算一遍，抓出漏掉的新切口再动',
      originLens: '你愿意用短期慢半拍换更清醒的视角，不想沿错路白使劲',
      gainLens: '换角度看见之前漏掉的筹码与缝隙，省下白费力气',
      costLens: '短期要让出眼前进度，外头看着像按了暂停键',
      verifyLens: '站在对方角度把这件事重讲一遍，看是不是立刻冒出之前没算进去的关键条件',
      step: '暂缓急着拍板，站到对方或旁观者位置把整件事重算一遍',
    },
    rev: {
      stance: 'shift',
      archetype: '结束干耗、定截止换法',
      presentLens: '表面像在耐心等待，实际已经滑成被动干耗，既没新线索又越等越委屈',
      blockLens: '把拖延当成忍耐、舍不得打破僵局，结果一直悬在半空消耗精力',
      moveLens: '给自己定一个明确的截止日期——如果再等下去拿不到任何新信息，到点直接换打法',
      originLens: '你受够了悬而未决的煎熬，既想抽身又怕之前白等',
      gainLens: '从被动耗时间里抽身出来，把主动权拿回手里',
      costLens: '继续干耗既换不来新线索，还把耐心和机会一起磨空',
      verifyLens: '问自己“再等一周能多拿到哪一条新事实”；答不出来就按截止日直接换做法',
      step: '确认再等到底能多知道什么，给自己定下明确的截止日期',
    },
  },
  // 13 死神
  {
    name: '死神',
    up: {
      stance: 'close',
      archetype: '旧局收口、轻装转身',
      presentLens: '原有的做法、角色或旧平衡已经走到头，再打补丁只是靠习惯续命',
      blockLens: '舍不得留着的旧尾巴、不愿做一次干脆的收尾或割舍，挡住了新局面展开',
      moveLens: '认清已经失效的那一环，把交接、归还或收口办利落，腾出空间进入下一阶段',
      originLens: '你想彻底清掉长期耗神的旧局，宁可短痛也要正式翻篇',
      gainLens: '一次卸掉失效消耗，轻装进入更清爽的新阶段',
      costLens: '必须接受实实在在的告别或清零，不能再半开半关留尾巴',
      verifyLens: '把已经失效的那一环正式收口或交接，感受精力和空间是不是立刻松了一截',
      step: '认出已经结束的那部分，利落做好交接或收尾，不再修补',
    },
    rev: {
      stance: 'close',
      archetype: '止住惯性、拆掉旧消耗',
      presentLens: '精力正不断耗在早就失灵的旧安排上，不先松手，就算新机会到了也没空档接',
      blockLens: '舍不得沉没成本、把告别拖成长拉锯，结果越拖赔进越多新时间',
      moveLens: '挑一件如今只剩习惯还在续着的环节先叫停，从小处开始果断止损',
      originLens: '你明知旧路不管用，纠结怎么既止损又不觉得前功尽弃',
      gainLens: '从反复拉扯的残局里及时抽身，止住慢性消耗',
      costLens: '越舍不得关掉旧门，精力与新窗口越容易被拉锯耗干',
      verifyLens: '停掉一件只剩习惯在撑着的安排观察一周，看自己是不是反而松了口气',
      step: '挑一件只剩习惯撑着的旧安排，先从这一件正式收尾',
    },
  },
  // 14 节制
  {
    name: '节制',
    up: {
      stance: 'cautious',
      archetype: '调好配比、避免非黑即白',
      presentLens: '这件事最忌走极端或一步压满，把快慢、投入与留白调出合适比例才会真正顺手',
      blockLens: '想一口吃成胖子把两头弄翻，或事事折中把关键重点磨平',
      moveLens: '避开非黑即白的硬选，把两种做法各拿一小块配合试跑，调出最不累的配比',
      originLens: '你看重能长久运转的平衡节奏，不想顾此失彼',
      gainLens: '把看似冲突的两头需求磨合到一起，节奏稳当长久',
      costLens: '见效偏温和渐进，需要耐心微调，不会一下子大爆发',
      verifyLens: '拿兼容配比试跑几天，看是不是既稳得住核心目标又不至于透支',
      step: '避开非黑即白，把两种做法各试一小块调出顺手配比',
    },
    rev: {
      stance: 'shift',
      archetype: '回减过头、重排失衡节奏',
      presentLens: '眼下节奏和投入已经失衡——要么用力过猛后继无力，要么两头撞车都没落稳',
      blockLens: '怕松一点就落后、继续往日程或要求上加码，结果更快泄气',
      moveLens: '先把用力最过头的那一端缩减三成，替真正要紧的核心事腾出空档',
      originLens: '你受够了顾此失彼和忽冷忽热，急着把跑偏的节奏拉正',
      gainLens: '把透支的分配拉回正轨，避免两边一起崩盘',
      costLens: '继续猛冲硬熬很快就没后劲，必须先减掉过量投入',
      verifyLens: '把排得最满或用力最过头的一块主动缩减三成，看接下来几天稳度有没有回升',
      step: '把用力最过头的那一端往回减一格，替核心事腾出空档',
    },
  },
  // 15 恶魔
  {
    name: '恶魔',
    up: {
      stance: 'cautious',
      archetype: '看清甜头背后的隐性代价',
      presentLens: '牵住你的往往不是真的没得选，而是眼前的短期甜头、面子焦虑或顺手旧习惯',
      blockLens: '被眼前好处或怕吃亏的心理反过来牵着走，低估了后面要付的长期代价',
      moveLens: '老实算清“拿掉眼前甜头或面子后还值不值”，把隐性绑定和代价写明再拍板',
      originLens: '你被眼前的现实筹码或安全感焦虑牵住，怕一松手就丢好处',
      gainLens: '短期内看得见、摸得着的直接好处或现实筹码',
      costLens: '容易被条件、面子或依赖习惯套住，越往后脱身成本越高',
      verifyLens: '把拿掉短期甜头后的真实得失算一遍，确认自己不是被焦虑或习惯推着选',
      step: '先看清是什么在勾着你停不下来，算清真实代价再决定',
    },
    rev: {
      stance: 'close',
      archetype: '趁清醒断诱因、拿回主动',
      presentLens: '你理智上已经看清这份消耗不值，原本牵住你的旧习惯正在松动',
      blockLens: '只停在嘴上嫌烦却不撤掉老触发点，过两天一有压力又滑回老路',
      moveLens: '趁现在头脑清醒，直接撤掉最顺手的那个诱因或退路活口，把抽身变成具体规矩',
      originLens: '你受够了被牵着鼻子走，想干脆摘掉束缚拿回选择权',
      gainLens: '挣脱长期消耗自己的旧绑定，重新拿回主动余地',
      costLens: '刚开始要扛住不习惯和短期好处减少，不能留半扇回头门',
      verifyLens: '今天就撤掉一个最常诱发老反应的触发点，观察几天看冲动有没有明显减弱',
      step: '挑一个当下有余地的环节，直接撤掉老诱因换掉习惯反应',
    },
  },
  // 16 高塔
  {
    name: '高塔',
    up: {
      stance: 'close',
      archetype: '旧前提已破、保底线重搭',
      presentLens: '原本指望的表面平衡或脆弱前提已经站不住，问题正被摊到明面上',
      blockLens: '还花力气去糊已经裂透的旧安排，结果在突发震动里越救越乱',
      moveLens: '停止修补已经失效的前提，立刻盘清手里还靠得住的硬条件，在实地上重新排局',
      originLens: '你察觉旧安排撑不住了，宁可一次摊明也不想活在假安稳里',
      gainLens: '把藏了很久的脆弱前提一次清掉，后面重搭起来更结实',
      costLens: '短期震动大，原计划和表面体面多半保不住，得先备好底线',
      verifyLens: '把仍可靠的条件和已失效的假设分成两栏，只基于可靠那一栏重排下一步',
      step: '停止修补失效前提，先盘点真正靠得住的条件再重排',
    },
    rev: {
      stance: 'shift',
      archetype: '趁还能控、先补已露裂缝',
      presentLens: '隐患其实已经冒头，只是还在靠忍耐凑合维持，眼下还留着主动修补的窗口',
      blockLens: '怕破坏表面平静一再拖着，可裂缝不会自己合上，越拖代价越高',
      moveLens: '趁现在还能自己决定怎么改，把反复冒头的那个漏洞直接摆上桌动手修补',
      originLens: '你怕大震荡打乱全局，想用更可控的局部大修先补住漏洞',
      gainLens: '把潜在的大翻车化成可控修补，保住整体底盘不散架',
      costLens: '必须直面问题并花时间改旧安排，再心软凑合隐患还会回来',
      verifyLens: '把反复冒头的漏洞直接摊开修掉一处，看心里悬着的警报有没有真正落地',
      step: '把最近反复冒头的小问题直接摆上桌，现在就动手修补',
    },
  },
  // 17 星星
  {
    name: '星星',
    up: {
      stance: 'go',
      archetype: '方向已清、细水长流',
      presentLens: '前阵子的杂乱正在退去，大方向其实已经变清，适合按长远心意稳步浇灌',
      blockLens: '期待一步到位的大回响，反而忽略眼前细水长流的平实积累',
      moveLens: '顺着已经看清的方向，每天落实一件低门槛小动作，给它一段平实的积累期',
      originLens: '你看重长远盼头和心里踏实，想走一条后劲足的路',
      gainLens: '心里笃定、方向越走越顺，后劲扎实',
      costLens: '不是立竿见影的快效，前期要耐得住平淡的积累期',
      verifyLens: '按看准的方向连做一两周日常小步，看踏实感和微小进展是不是在稳步增加',
      step: '按长远方向挑一件日常小事稳稳续下去',
    },
    rev: {
      stance: 'hold',
      archetype: '调低虚高期待、先稳手感',
      presentLens: '眼下泄气未必是方向全错，更像是把期待挂得太远、眼前又听不见回音压垮了自己',
      blockLens: '死盯着遥远终点衡量当下，一点延迟就自我怀疑甚至想半途放弃',
      moveLens: '把目标降回这周就够得着的具体小事，先恢复做完就有踏实感的手感',
      originLens: '你怕再次落空失望，很想先看到一点实在回音才安心',
      gainLens: '把悬在半空的期待拉回地面，重新找回踏实节奏',
      costLens: '前期缺少掌声与即时回音，需要自己定好小阶段里程碑',
      verifyLens: '今天只落地一件够得着的小动作，看情绪和做事手感是不是先稳回来',
      step: '别盯遥远终点焦虑，今天先恢复一件够得着的日常小动作',
    },
  },
  // 18 月亮
  {
    name: '月亮',
    up: {
      stance: 'hold',
      archetype: '信息有雾、查证前不重注',
      presentLens: '眼下信息还不透明，传言、直觉和旧不安搅在一起，看不清底牌时下重注最容易踩偏',
      blockLens: '越模棱两可越想急着做了断图安心，被没查证的焦虑放大了风险或误会',
      moveLens: '先别做改不了的大决定，把最不放心的两三个疑点写成具体问题逐一查实再加码',
      originLens: '你心里悬着隐忧，最怕消息不全踩进暗坑',
      gainLens: '放慢半拍去核实细节，避开凭感觉下注踩雷',
      costLens: '不确定性偏高，中途容易反复怀疑和内耗',
      verifyLens: '针对最担心的两个疑点拿到一手核实结果，再决定要不要继续投入',
      step: '把最不放心的两三个疑点写清逐一查证，看清再做大决定',
    },
    rev: {
      stance: 'cautious',
      archetype: '雾在散开、按实情定调',
      presentLens: '原本含糊的疑点正在陆续露出真相，再靠自我安慰糊弄过去已经很难',
      blockLens: '真相露头却因为怕失望不肯认账，继续抓着旧滤镜犹豫',
      moveLens: '拿已经浮出水面的事实逐条对照旧担心——虚惊划掉，真的问题照实重排步调',
      originLens: '你受够了模棱两可的猜测，宁可面对扎心实情也要让石头落地',
      gainLens: '误会和虚惊得以澄清，后续每一步都踩在确凿事实上',
      costLens: '真相未必句句顺耳，得接受一部分现实落差',
      verifyLens: '拿已查明的事实逐条划掉虚惊、圈出真问题，按实情重定下一步',
      step: '拿已露出的事实对照旧担心，划掉虚惊、按实情定步调',
    },
  },
  // 19 太阳
  {
    name: '太阳',
    up: {
      stance: 'go',
      archetype: '敞亮直谈、亮出实绩',
      presentLens: '局面相对敞亮、少有暗弯，你的诚意与做过的实绩放明面上更容易直接被看见',
      blockLens: '顾虑过多拐弯试探，或者看着顺手就低估了细节扎实度',
      moveLens: '把你的真实想法、底线或已做成的实绩大方摆上台面直接沟通，比迂回试探有效得多',
      originLens: '你看重坦荡舒畅和清清楚楚的正向回应，不想天天猜人心',
      gainLens: '反馈清晰直接、少弯绕消耗，推进起来更痛快',
      costLens: '一切都在明面上藏不住敷衍，拿出的东西必须实在经看',
      verifyLens: '大方摊开核心想法或实绩直谈一次，看对方回应是不是爽快明确',
      step: '大方亮出想法和实绩，直接沟通比拐弯试探有效',
    },
    rev: {
      stance: 'cautious',
      archetype: '调平预期、补齐收尾检查',
      presentLens: '大方向依然没偏，但节奏比预想慢半拍，或者最后收尾环节还藏着小疏漏',
      blockLens: '把八九不离十提前当成落袋为安，在最后一步和负责人核对上松了劲',
      moveLens: '把预期调平一格，给看着最稳的那一环补一道收尾核查，确认日期、数字与责任人',
      originLens: '你很想稳稳拿到肯定，怕前期费劲却在最后一步掉链子',
      gainLens: '大方向仍向好，补齐收尾细节后依然能稳稳拿到好结果',
      costLens: '回报晚到半拍，中途要耐心做完几处琐碎复核',
      verifyLens: '把最容易松劲的收尾环节复核一遍，确认时间与责任人无误再定心',
      step: '把预期调平一格，给看似稳妥的环节补一道收尾检查',
    },
  },
  // 20 审判
  {
    name: '审判',
    up: {
      stance: 'shift',
      archetype: '清醒复盘、顺势换档',
      presentLens: '眼下到了把过去经验教训一起认领下来、借清醒复盘迈上新台阶的关口',
      blockLens: '怕面对旧局限想糊弄翻篇，结果把老毛病原封不动带进下一局',
      moveLens: '把现在才知道的新事实补进原先判断里重算一遍，直接按更清醒的新标准调整做法',
      originLens: '你希望借这次决定真正跨上一个台阶，不再重复老套路',
      gainLens: '把过往积累和教训一起转化为新标准，站得更清醒笃定',
      costLens: '必须直面先前的疏漏或旧问题，没法靠糊弄轻松翻篇',
      verifyLens: '把新事实补进原判断重估一次，看调整后的做法是不是自然解开了旧卡点',
      step: '把现在才知道的新情况算进去，重估原决定并顺势调整',
    },
    rev: {
      stance: 'cautious',
      archetype: '停下自责、先做一处实补',
      presentLens: '你把太多力气耗在了懊恼过去或自我否定上，反而拖慢了眼前的补救动作',
      blockLens: '一边反复责怪自己、一边迟迟不迈出修正第一步，眼看调整窗口溜走',
      moveLens: '停掉空转的自我数落，挑一处今天就能实际修补或改动的小环节立刻动手',
      originLens: '你怕再犯旧错，很想先把心里那份亏欠或懊恼补平',
      gainLens: '停下内耗式自责，把精力拉回眼前真正能改动的实处',
      costLens: '继续反复懊恼或装作没听见，只会白白错失实际补救窗口',
      verifyLens: '今天完成一处实际补救动作，看行动落地后内耗感有没有明显回落',
      step: '别再空责怪自己，挑一处现在就能实际补救的环节先动手',
    },
  },
  // 21 世界
  {
    name: '世界',
    up: {
      stance: 'go',
      archetype: '阶段合拢、收稳启新',
      presentLens: '这一段投入已经走到收官合拢处，把眼前成果整理确认稳，就能轻装开启下一段',
      blockLens: '越临近完成越容易草草收尾，急着开新局反而漏掉归档和交接',
      moveLens: '认真把正在收尾的交付、确认和复盘做完整，把这次管用的做法沉淀下来再启新章',
      originLens: '你看重完整收官与稳妥交接，想把前期投入实打实落袋',
      gainLens: '完整度高，把先前的积累稳稳收成拿得出手的阶段成果',
      costLens: '收尾阶段需要耐心核对与交接，不能虎头蛇尾',
      verifyLens: '把收尾交付与确认项逐条打勾，确认不留遗留尾巴再开下一件事',
      step: '给正在收尾的事做好整理与确认，把管用的做法记下来',
    },
    rev: {
      stance: 'cautious',
      archetype: '清完最后尾巴、莫急开新摊',
      presentLens: '总觉得差半口气，多半不是前面白忙，而是最后那一小截收口还没做干净',
      blockLens: '大头做完就犯懒想跳去碰新鲜事，把没闭环的尾巴留到后面反复绊脚',
      moveLens: '先别急着铺新摊子，把离彻底结束还差的那最后一步列出并扎扎实实清完',
      originLens: '你不想前功尽弃，想把卡在临门一脚的那点缺口彻底补齐',
      gainLens: '补齐最后缺口后，整件事才能真正闭环落袋',
      costLens: '急着开新摊只会让半截尾巴继续牵扯精力、反复返工',
      verifyLens: '把离彻底结束还差的最后一步做完并拿到确认，再开启下一项安排',
      step: '先别急着铺下一件，把眼前还差的那最后一步收干净',
    },
  },
] as const;

type MinorSuit = 'wands' | 'cups' | 'swords' | 'pentacles';

const SUIT_META: Record<
  MinorSuit,
  {
    domain: string;
    gainCore: string;
    costCore: string;
    originCore: string;
  }
> = {
  wands: {
    domain: '行动节奏、推进热情和精力分配',
    gainCore: '更直接的推进势头与动手后的实时反馈',
    costCore: '对精力、执行带宽和节奏把控的持续消耗',
    originCore: '你更在意能不能把事真正推起来，不想继续停在原地空转',
  },
  cups: {
    domain: '情绪体感、人际分寸和彼此心意',
    gainCore: '更舒坦的相处体感与关系上的真实靠近',
    costCore: '情绪牵扯与关系边界上的反复拉锯',
    originCore: '你看重心里舒不舒服以及彼此是否真诚相待',
  },
  swords: {
    domain: '信息判断、口头边界和矛盾切分',
    gainCore: '把糊涂账和分歧彻底说清后的清醒判断',
    costCore: '直面尖锐分歧时的沟通摩擦与心理压力',
    originCore: '你看重把事实和边界理清，不愿再被含糊和内耗拖着',
  },
  pentacles: {
    domain: '现实成本、时间预算和落地回报',
    gainCore: '看得见的现实积累、稳定回报与踏实底盘',
    costCore: '真金白银、工时投入或较长的兑现周期',
    originCore: '你看重现实条件站不站得住，不愿拿安稳底盘冒险',
  },
};

const VALID_STANCES: readonly QuestionStance[] = ['go', 'cautious', 'hold', 'shift', 'close'];

function normalizeStance(raw: string | undefined): QuestionStance {
  if (raw && (VALID_STANCES as readonly string[]).includes(raw)) {
    return raw as QuestionStance;
  }
  return 'cautious';
}

function detectMinorSuit(name: string): MinorSuit {
  if (name.includes('权杖')) return 'wands';
  if (name.includes('圣杯')) return 'cups';
  if (name.includes('宝剑')) return 'swords';
  return 'pentacles';
}

function firstCrispSentence(text: string, maxLen = 46): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const first = cleaned.split(/[。！？?!]/)[0]?.trim() ?? cleaned;
  if (first.length <= maxLen) return first;
  const sub = first.split(/[；;，,]/).slice(0, 2).join('，').trim();
  return sub.length <= maxLen + 8 ? sub : sub.slice(0, maxLen) + '…';
}

export function faceFromMinorEntry(card: TarotCard, entry: MinorArcanaLike): DrawnFace {
  const stance = normalizeStance(card.reversed ? entry.revStance : entry.upStance);
  const suit = detectMinorSuit(entry.name);
  const meta = SUIT_META[suit];
  const rawMeaning = card.reversed ? entry.reversed : entry.upright;
  const position=minorPositionNotes(card.index,card.reversed);

  const coreMeaning = trimPunct(firstCrispSentence(rawMeaning, 44));
  const coreAction = position.action;

  const stanceArchetype: Record<QuestionStance, string> = {
    go: '顺势推进',
    cautious: '核实边界',
    hold: '暂缓观察',
    shift: '换法调整',
    close: '及时收口',
  };

  const stanceCostTail: Record<QuestionStance, string> = {
    go: `${meta.costCore}需要同步跟上，不能只靠一时兴起`,
    cautious: `前期必须花精力把${meta.domain}里的细节逐条核实，没法省事跳过`,
    hold: `短期推进偏慢，得顶住等待与不确定感`,
    shift: `不能沿用旧惯性，必须主动改法并承担一段磨合成本`,
    close: `要果断割舍已经失效的部分，接受阶段性的取舍与收尾`,
  };

  const face: CardFaceProfile = {
    stance,
    archetype: `${stanceArchetype[stance]} · ${meta.domain.slice(0, 4)}`,
    presentLens: coreMeaning || `重心落在${meta.domain}上，先看清眼前最实际的落点`,
    blockLens: position.obstacle,
    moveLens: coreAction || `围绕${meta.domain}先落实一件具体可检验的小动作`,
    originLens: meta.originCore,
    gainLens: coreMeaning ? `${meta.gainCore}——${coreMeaning}` : meta.gainCore,
    costLens: `${stanceCostTail[stance]}，也要留意${position.obstacle}`,
    verifyLens: position.check,
    step: coreAction || `先围绕${meta.domain}完成一个可检验的具体动作`,
  };

  return {
    card,
    name: entry.name,
    label: `「${entry.name}」${card.reversed ? '逆位' : '正位'}`,
    face,
    isMinor: true,
  };
}

export function getFace(card: TarotCard): DrawnFace {
  if (card.index >= 0 && card.index < cardProfiles.length) {
    const profile = cardProfiles[card.index];
    const face = card.reversed ? profile.rev : profile.up;
    return {
      card,
      name: profile.name,
      label: `「${profile.name}」${card.reversed ? '逆位' : '正位'}`,
      face,
      isMinor: false,
    };
  }

  const minorIdx = card.index - cardProfiles.length;
  const minor = minorArcana?.[minorIdx] as MinorArcanaLike | undefined;
  if (minor) {
    return faceFromMinorEntry(card, minor);
  }

  // Defensive fallback for out-of-range index
  const fallback = cardProfiles[0];
  const face = card.reversed ? fallback.rev : fallback.up;
  return {
    card,
    name: fallback.name,
    label: `「${fallback.name}」${card.reversed ? '逆位' : '正位'}`,
    face,
    isMinor: false,
  };
}

const actionCatalog: readonly ActionSpec[] = [
  // Work / Career
  {
    id: 'job_pivot',
    label: '转行、创业或做副业',
    pattern: /转行|创业|副业|单干|自由职业|接单|开店|自己做|做自媒体|做博主|做账号|搞钱项目|全职做/,
    obstacle: '最容易绊倒的不是热情不够，而是前期投入太重、还没验证有没有真实的人愿意付钱',
    advice: {
      go: '两周内做出一个最小可售版本或公开作品，先让真实用户和订单给你反馈。',
      cautious: '定好这轮试水最多花多少钱和时间，在保住主收入的前提下先跑通第一单。',
      hold: '先找三个真干过这一行的人聊清日常开销和获客难度，别只看网上的成功故事。',
      shift: '砍掉大而全的设想，只留你最顺手的一个单点服务试着对外报价。',
      close: '把没起色的摊子做个账目复盘，留住攒下的手艺和客户，及时停掉烧钱的部分。',
    },
    verify: '在限定时间和成本内，看陌生人愿不愿意为你这个小产品或服务掏钱，有真实付费或稳定咨询再考虑加码',
  },
  {
    id: 'job_raise',
    label: '谈涨薪或晋升',
    pattern: /涨薪|加薪|谈薪|调薪|涨工资|升职|晋升|提薪|评职级/,
    obstacle: '阻力常在“自己觉得忙，对方却没看见可衡量的结果”，或刚好撞上团队预算收紧',
    advice: {
      go: '挑出三件能拿出结果的贡献写成一页要点，直接约一场正式的一对一沟通。',
      cautious: '先侧面摸清今年的调薪窗口和评定标准，再带着具体成果和市场参照去谈。',
      hold: '先和直属负责人对齐下一季度的核心考核指标，把“做到什么能涨”问成明白话。',
      shift: '准备两套方案：直接调薪行不通时，顺势谈更高职责、奖金挂钩或明确复议日期。',
      close: '谈一次透底的话，如果对方仍给不出清晰路径，就把精力转回外部机会，不再原地耗。',
    },
    verify: '谈完看有没有落下一项可核对的答复——具体的调薪时间，或下一季度达成就能调薪的明确指标',
  },
  {
    id: 'job_leave',
    label: '离职或跳槽',
    pattern: /辞职|离职|裸辞|跳槽|换工作|跑路|离开.*公司|不干了|提离职/,
    obstacle: '让人犹豫的往往不是舍不得现状，而是还没摸清外头真实行情，或者漏算了空窗期开销',
    advice: {
      go: '先更新简历、约两三个真实岗位聊一聊，把“想走”变成手里有实打实的备选。',
      cautious: '先算清能撑几个月的存款并偷偷跑通一两场面试，拿到靠谱线索再提离职。',
      hold: '把让你想走的具体原因列成三条，先看外部市场给不给得出更好的解，再定去留日期。',
      shift: '先试着内部调岗、换合作方式或缩减无谓消耗，同时悄悄看外头，不必把自己逼进死角。',
      close: '给自己定个明确的交接和离场时间表，把作品、人脉和资料整理好，干脆转身。',
    },
    verify: '投出几份对口岗位看真实约面率和薪资反馈，再对照手头能撑几个月的备用金再定提离职日子',
  },
  {
    id: 'job_interview',
    label: '求职与面试',
    pattern: /面试|投简历|找工作|笔试|拿\s*offer|offer|秋招|春招|求职|复面|终面/i,
    obstacle: '最容易掉分的环节往往是准备太泛，没把过往经历对准对方当下最急着解决的问题',
    advice: {
      go: '精选两段最能证明你解决问题的案例练顺，面谈时主动问清岗位前三个月要交什么活。',
      cautious: '把岗位描述逐条拆开对应到自己的经历上，顺手准备好薪资底线和反问清单。',
      hold: '先停两天复盘前几轮卡壳的问题，挑三家最匹配的岗位把简历改透再投。',
      shift: '换个切入点讲你的亮点，或者扩大一圈相近行业的岗位池，别死磕单一路径。',
      close: '把没下文或条件明显压价的流程清出心里，专注准备下一场真正想去的面试。',
    },
    verify: '面完复盘两件事：对方追问最多的环节自己有没有答实，以及岗位实际要做的活和你的强项对不对得上',
  },
  {
    id: 'job_pitch',
    label: '汇报、提案或接手项目',
    pattern: /汇报|提.{0,4}方案|提案|向上沟通|找老板|和老板|跟老板|找领导|和领导|跟领导|找上司|跟上司|争取资源|带团队|管人|接.{0,4}项目|推进项目/,
    obstacle: '常见阻力是各方目标没对齐，你关心执行边界，拍板的人却只关心风险、排期和结果',
    advice: {
      go: '把方案压缩成“目标、做法、需要谁配合、什么时候见效”四句，直接推下一步。',
      cautious: '沟通前把范围、排期冲突和可替代交付时间提前写明，不口头模糊应承。',
      hold: '先补问清楚拍板人最在乎的优先级和硬截止点，底牌摸清前不把承诺说死。',
      shift: '把大包大揽改成小步试点或分阶段交付，先保住最核心的一块再谈扩展。',
      close: '如实把冲突成本和继续硬扛的风险摊开，申请重排优先级或缩减范围。',
    },
    verify: '沟通后看对方有没有明确认领优先级与具体排期；若只给口头安抚却不调排期，边界必须守住',
  },
  {
    id: 'job_stay',
    label: '留任或续签',
    pattern: /留下来|留任|续签|继续待|继续干|熬下去|要不要留/,
    obstacle: '容易把“熟悉、省事”错当成“值得”，或者没算清再留一年到底能攒下什么硬筹码',
    advice: {
      go: '给自己定个半年内要在当前岗位拿下的硬技能或项目成绩，把留任时间用出实在积累。',
      cautious: '续签或答应留任前，把薪资、职责范围和晋升时间问清楚，别留口头模糊账。',
      hold: '给自己留一两个月观察期，看管理层承诺的改善有没有动真格，再做长期打算。',
      shift: '主动提出调整最消耗你的那块杂活，把时间腾给真正能长本事的核心任务。',
      close: '如果明知再待一年也只是原地重复，趁现在有退路就开始规划体面退场。',
    },
    verify: '设一个 30 到 60 天的观察点，核对承诺的资源、职责或薪资调整有没有真正落实',
  },
  // Love / Relationship
  {
    id: 'love_reconcile',
    label: '复合或挽回旧关系',
    pattern: /复合|挽回|前任|前男友|前女友|回头找|重新在一起|和好/,
    obstacle: '真正的拦路虎通常不是还想不想念，而是当初让两人散掉的那个老结换没换过解法',
    advice: {
      go: '如果要联系，就发一段简短坦诚的话，只聊当下愿不愿意心平气和见一面，不翻旧账。',
      cautious: '动身前先写下“当初分开最根本的一条原因”，想清如今怎么避免重演再决定开不开口。',
      hold: '先暂停冲动联系一周，把“想念那个人”和“想念被陪伴的感觉”分开想清楚。',
      shift: '先确认彼此对未来的边界和期待有没有真正变化，若只有你一个人在改，就别急着拉近。',
      close: '把反复触发情绪的旧聊天和物件收起来，认真道别，不再拿回忆拖住现在的生活。',
    },
    verify: '如果再接触，只看一件事：遇到当初那个老分歧时，双方是不是都拿出了和以前不同的做法',
  },
  {
    id: 'love_breakup',
    label: '分手或断联收尾',
    pattern: /分手|离婚|断联|拉黑|放手|结束这段|退回朋友|不再联系/,
    obstacle: '拖住脚的往往不是现在过得多舒心，而是舍不得投入过的时间，或者怕面对分开后的空档',
    advice: {
      go: '选一个平静的时间把话说清楚、不互相指责，交接好共同物品和账目，利落分开。',
      cautious: '把让你想离开的三件事写下来，区分哪些能通过约定改掉、哪些触了底线，再决定。',
      hold: '给自己约三到七天冷静期，不吵架也不讨好，看看安静下来后自己真实松了口气还是舍不得。',
      shift: '别拿“提分手”当试探对方在不在乎的手段，要么认真谈改法，要么真按分开来办。',
      close: '停止反复查看对方动态和留半扇门，把日常重心移回自己的作息、朋友和计划上。',
    },
    verify: '把情绪放平几天后回看：想到维持现状时，先冒出来的是安心还是沉重',
  },
  {
    id: 'love_talk',
    label: '化解冷战或摊牌聊开',
    pattern: /冷战|吵架|道歉|先低头|摊牌|聊清楚|说开|哄|闹别扭|别扭/,
    obstacle: '最容易谈崩的不是这件事本身，而是双方都急着证明“错的是你”，把核心需求埋在了赌气底下',
    advice: {
      go: '直接约个不受打扰的时间，用“我在意的是……”开头，把心里话平平整整说完。',
      cautious: '开口前先定好这次沟通只谈哪一个具体问题，说完诉求也留出时间听对方把话说完。',
      hold: '先发一句温和的缓和信号约个明天再聊，别在气头上连发长段情绪消息。',
      shift: '把“你总是……”换成“下次遇到这种情况我希望我们……”，把争输赢改成定约定。',
      close: '把最不能退让的底线平静摆明一次，看对方愿不愿意一起修，不愿修就不必独自硬撑。',
    },
    verify: '聊完看双方有没有落下一条具体可做的小约定，以及接下来几天对方是不是真照着做',
  },
  {
    id: 'love_commit',
    label: '确认关系或进入下阶段',
    pattern: /结婚|领证|同居|见家长|订婚|定下来|公开关系|确认关系|求婚/,
    obstacle: '最怕因为气氛到了或外头催促就跳过现实分工，把钱、住处和家庭边界留到以后再碰',
    advice: {
      go: '把下一步的具体安排（时间、方式、通知谁）一起列出来，共同敲定第一件要办的事。',
      cautious: '把财务分工、居住安排和各自最在乎的习惯逐项聊透再定下来。',
      hold: '先多经历几次共同处理琐事或短途出行的磨合，看看遇到分歧时彼此怎么应对。',
      shift: '把一步到位的大跨越拆成更可控的过渡步，比如先短住磨合或先小范围沟通。',
      close: '别用“迈进下一阶段”来修补原本就有裂痕的关系，先直面没谈拢的核心问题。',
    },
    verify: '挑一件涉及花钱、分工或双方家庭边界的实事一起商量，看分歧时彼此是共同解题还是回避',
  },
  {
    id: 'love_confess',
    label: '主动表白或靠近',
    pattern: /表白|告白|主动联系|主动发消息|约他|约她|约对方|追求|拉近距离|搭讪|捅破窗户纸/,
    obstacle: '常见阻力是把一次普通靠近想得太隆重，还没迈步就先在脑子里演完了拒绝戏码',
    advice: {
      go: '找一件你们聊起过的具体小事自然发出邀请，或者把好感大方说出来，不扭捏。',
      cautious: '先发一条轻松、好接话的消息或约顿短饭，看对方愿不愿意顺着往下接再决定加码。',
      hold: '先多制造两次自然碰面观察对方平时的态度，等双向信号更清楚了再挑明。',
      shift: '别再发“在干嘛”式的客套话，分享一件真让你开心的事，看彼此聊不聊得到一块。',
      close: '把主动权收回来几天，如果对方毫无回应，就把这份心意体面地留给自己。',
    },
    verify: '发出这一次清晰的靠近信号后，只看对方有没有认真回应并顺着往下聊',
  },
  {
    id: 'love_wait',
    label: '感情现状与对方态度',
    pattern: /喜不喜欢|爱不爱|真心|有戏吗|暧昧|暗恋|脱单|桃花|相亲|对方怎么|等他|等她|等消息|有没有结果|正缘/,
    obstacle: '最耗人的往往是把对方零碎的举动反复放大解读，却迟迟不肯用一次直白互动去验证',
    advice: {
      go: '创造一次轻松的线下相处或共同活动，在真实见面里感受彼此舒不舒服，比隔着屏幕猜准得多。',
      cautious: '只看“有没有实际行动和稳定回应”，别替对方的冷淡找过多借口。',
      hold: '先按自己的日常节奏走，留出两周自然观察，看对方会不会主动向你靠拢。',
      shift: '别把全部注意力盯在一个人身上，多见见新朋友或拾起自己的兴趣，心态自然稳下来。',
      close: '给自己定个不再干等的期限，到期仍含糊不清就干脆收心，把位置留给清楚的人。',
    },
    verify: '把判断落到看得见的行为上：两周内对方有没有主动约见面或兑现说过的小事',
  },
  // Money / Finance
  {
    id: 'money_debt',
    label: '借钱、催款或分账',
    pattern: /借钱|还钱|催债|要账|欠款|分账|垫钱|担保|借给/,
    obstacle: '最难开口的是怕伤感情，结果账越拖越糊涂，最后钱和交情两头受损',
    advice: {
      go: '发一条礼貌但明确的消息，直接列出金额和期望结清的时间，不绕弯子。',
      cautious: '不管借出还是收回，都留好转账备注和书面约定；借钱只借丢了也不伤筋骨的数。',
      hold: '先如实说明自己手头也有固定开销，暂缓答应，给自己留出核实和拒绝的缓冲。',
      shift: '把模糊的“有钱就还”改成具体分期日历，每次到点轻声提醒一次。',
      close: '停掉新的垫付和人情周转，整理好聊天与转账凭证，按现实规则处理旧账。',
    },
    verify: '看对方愿不愿意把金额和还款时间落成书面文字并按约兑现',
  },
  {
    id: 'money_invest',
    label: '资金配置与风险边界',
    pattern: /投资|理财|股票|基金|加仓|减仓|抄底|入场|买币|买黄金|黄金|定投|投钱/,
    obstacle: '最容易失控的不是看错消息，而是追高心痒、跌了硬扛，事前没写清这笔钱的期限与承受上限',
    advice: {
      go: '把这笔钱打算闲置多久、最多能承受亏损多少、急用时能否顺利取出先写清，只在承受线内小步安排。',
      cautious: '把最大可能亏损换算成具体金额对照日常开销，哪一项条款或费用说不清就先查明。',
      hold: '先按兵不动，把看中的品种放进观察列表，弄明白收益来源、费用和锁定期再谈配置。',
      shift: '检查有没有把过多资金压在单一高波动项上，把影响生活安全感的那一块先调回稳健现金流。',
      close: '先停掉让你睡不好觉的高压操作，按事先定好的仓位上限分步降压，把现金流稳回来。',
    },
    verify: '对照书面清单核三件事：多久用不到、跌掉多少不影响正常生活、赎回条款怎么写',
  },
  {
    id: 'money_price',
    label: '报价、变现或攒钱',
    pattern: /报价|涨价|砍价|变现|接商单|谈价格|回款|攒钱|存钱|开源|赚钱/,
    obstacle: '常卡在自己心里先发虚，要么报低了干完后悔，要么没定好交付范围被反复加活',
    advice: {
      go: '给出清晰的分档报价和交付清单，大方讲清每一项对应的价值，稳稳等对方选。',
      cautious: '签约前明确预付款比例、验收标准和加项计费，防止干到一半无限返工。',
      hold: '先盘点上个月的时间和支出流向，找出漏钱或耗时最多的一块再定价格底线。',
      shift: '把零散定制改成两三个明码标价的套餐，或先固定一笔发薪即存的强制储蓄。',
      close: '对长期拖款或明显倒贴精力的客户礼貌收尾，不再接同类低效单。',
    },
    verify: '发出分档报价和交付范围后，观察对方是否按档沟通并接受预付款',
  },
  {
    id: 'money_buy',
    label: '购买或大额花销',
    pattern: /买.{0,4}(?:房|车(?!票)|手机|电脑|包|相机|耳机|平板)|下单|入手|剁手|花这笔钱|买不买|值不值得买|要不要买|囤/,
    obstacle: '冲动消费常输在“当下越看越顺眼”，却漏算了后续适配度、真实使用频率和现金流余地',
    advice: {
      go: '确认总价不伤应急存款、适用条件没硬伤后直接拿下，买完就好好用起来。',
      cautious: '列清真实使用频次、适配前提和后续开销，和备选比完两项再付款。',
      hold: '先放购物车冷静两三天，等眼前前提稳下来再决定买不买或买多大份量。',
      shift: '先买最小试错份量或试租体验，确认真合适再考虑大额入手。',
      close: '直接划掉这次冲动购物，把预算留给真正急需或更稳妥的项。',
    },
    verify: '算清这笔开销占备用金的比例以及当前适配前提有没有确认，确认不是一时上头再付款',
  },
  // Study / Exam
  {
    id: 'study_exam',
    label: '备考、考试或答辩',
    pattern: /考试|考研|考公|考编|考证|软考|雅思|托福|四六级|法考|教资|答辩|复试|上岸|挂科/,
    obstacle: '临近节点最怕到处换资料或被杂事切碎时间，却躲着真正失分的薄弱题型不啃',
    advice: {
      go: '用历年真题按真实考试时间完整模拟一两套，把熟练题稳稳拿到手。',
      cautious: '只抓近一月的错题本和核心框架，留出固定整块复习时间不被杂事挤占。',
      hold: '花半天做一次自测摸底，按分值高低排出前三块短板，一次只补一块。',
      shift: '砍掉冗长听课时间，把七成精力改到动笔做题、开口模拟和复盘错题上。',
      close: '别再临时加新参考书了，收拢到一套主资料反复啃透，保住睡眠比熬夜强。',
    },
    verify: '按真实考试时间限时做一套真题或模拟一遍，看错题是不是真的变少了',
  },
  {
    id: 'study_apply',
    label: '深造、选方向或报班',
    pattern: /报班|换专业|转专业|留学|读研|硕士|申博|选校|选导师|进修|考不考研|APS/i,
    obstacle: '容易把时间线和硬门槛估得太乐观，没把前置材料周期和保底退路排进同一张表',
    advice: {
      go: '列出申请的关键截止日期和前置门槛，按周倒推排定材料节点并立即推进最卡脖子的那一环。',
      cautious: '直接联系两位真实走过同路径的过来人，问清最容易卡住的时间点与替代方案再定。',
      hold: '先核实核心前置条件的真实排队周期，拿准时间再决定冲哪一季。',
      shift: '对比两条路径的时间成本和最坏后果，优先保住哪怕错过主窗口也能无缝衔接的方案。',
      close: '把跟风收集的杂乱选项清掉，聚焦眼下时间线上真正赶得上的路径。',
    },
    verify: '核清最关键那一项前置材料的真实耗时和截止日，确认时间余量够不够再锁死申请季',
  },
  {
    id: 'study_paper',
    label: '论文、课题或赶进度',
    pattern: /论文|毕设|赶\s*ddl|ddl|作业|课题|投稿|实验|开题|复习计划/i,
    obstacle: '最常见的拖延不是不会写，而是总想第一稿就写得漂亮，结果一直停在空白页',
    advice: {
      go: '今天先不追求措辞完美，按小标题一口气写出粗糙初稿，明天再回头修。',
      cautious: '把评分标准或审稿意见逐条列成检查表，每完成一节就对着勾一项。',
      hold: '先花一小时把核心问题和三段论证骨架画成一页提纲，发给指导人确认方向再展开。',
      shift: '把大任务拆成每天五百字或一个实验小步，卡住超过半小时就换段落或主动请教。',
      close: '大刀砍掉偏题段落，留出完整时间做终稿校对、图表核查和引用格式整理。',
    },
    verify: '今天结束前看手里有没有多出一段写实的提纲或粗糙初稿',
  },
  // Collaboration / Life / Self
  {
    id: 'life_partner',
    label: '合伙或签约合作',
    pattern: /合伙|合作|签约|签合同|加盟|一起做|组队|搭伙/,
    obstacle: '前期光聊愿景很热乎，真正容易翻车的是没提前谈好“出了岔子谁来扛、怎么结算”',
    advice: {
      go: '把分工表、时间节点和收益分配落成书面纪要，双方确认后再正式启动。',
      cautious: '重点把“中途有人退出或爽约怎么处理”和“最坏亏损上限”写进协议，不留口头默契。',
      hold: '先做一次小额、短周期的试合作，观察对方遇到分歧和催进度时的真实表现。',
      shift: '把长期绑定拆成阶段性外包或项目制分成，等跑出结果再谈深度绑定。',
      close: '条件明显失衡就礼貌婉拒，保住自己的时间和本金比硬凑一场合作划算得多。',
    },
    verify: '把分工、分成和退出办法写成书面纪要发给对方确认，看对方是否爽快对齐',
  },
  {
    id: 'life_boundary',
    label: '拒绝或划清界限',
    pattern: /不好意思拒绝|怎么拒绝|如何拒绝|说不|推掉|划清界限|帮不帮|答应帮忙|退群|不想去/,
    obstacle: '犹豫多半不是这件事真非你不可，而是怕开口拒绝显得不近人情或不配合',
    advice: {
      go: '用简短平静的一句话直接说明边界和原因，不编复杂借口也不反复道歉。',
      cautious: '如果要答应，顺口把你能承接的具体范围和交付时间一起说清，守住底线。',
      hold: '先缓半小时回复，想清楚“答应了会挤掉我哪件硬安排”再决定接不接。',
      shift: '改成力所能及的小支持或给出替代排期，明确告诉对方超出的部分现在接不了。',
      close: '果断退出只剩消耗的安排，守住自己的时间和精力底线。',
    },
    verify: '平静说清界线后看对方是否顺势调整预期，以及你自己是否保住了最关键的那件事',
  },
  {
    id: 'life_relocate',
    label: '换城市或定居选择',
    pattern: /换城市|去外地|回老家|回国|出国|定居|落户|留在大城市|留在北京|留在上海|留在深圳|留在广州|留在杭州|去他城市|去她城市/,
    obstacle: '容易只盯着某一边的美好想象，漏算岗位承接、生活成本和日常支持圈的实际落差',
    advice: {
      go: '把两座城市的岗位机会、每月刚性开销和日常支持圈并排列平，选定就排迁移时间表。',
      cautious: '先核清目标城市的真实岗位行情、租房成本和往返频次再拍板，不凭想象下注。',
      hold: '先稳住现有工作和退路，花一个月远程投递或打听那边真实机会，拿到实锤线索再启程。',
      shift: '给自己安排一次不带旅游滤镜的实地试住或阶段性往返方案，先测真实体感。',
      close: '把拖着走不了的零碎杂事逐项结清，轻装换个真正撑得住你日常的地方落脚。',
    },
    verify: '用两件实据对照想象：目标城市真实对口岗位回复，加上算实后的月开销与往返耗时',
  },
  {
    id: 'life_move',
    label: '搬家或租房',
    pattern: /搬家|租房|换房子|合租|退租|找房子/,
    obstacle: '看房时容易被表面条件吸引，漏看隔音、采光、通勤和退押金条款',
    advice: {
      go: '列出硬指标（通勤上限、预算、采光安全），看中符合条件的就果断敲定搬迁日程。',
      cautious: '签约前拍清房屋原状、核对水电物业和押金退还条款，留好书面记录。',
      hold: '多约两套同价位房源白天晚上各看一次，对比完周边噪音和采光再签字。',
      shift: '优先挑租期或转租更灵活的房源，先住舒服，留出后续调整空间。',
      close: '趁打包清理一批不用的旧物，把退租交接清干净，轻装搬进新屋。',
    },
    verify: '白天和傍晚各实看一次采光与噪音，并确认水电单价和退租条款都能写进合同',
  },
  {
    id: 'life_friend',
    label: '亲友或人际相处',
    pattern: /(?:朋友|闺蜜|室友|同事|家人|父母|亲戚)(?:关系|相处|矛盾|闹翻|疏远|冷淡|不合|怎么相处)|修复关系|求助|托人帮忙|人际/,
    obstacle: '熟人之间最容易卡在“觉得对方应该懂我”，结果都不明说，各自攒了一肚子委屈',
    advice: {
      go: '挑件具体的小事主动沟通或给出实在方案，关系往往在坦诚落地的互动里变稳。',
      cautious: '涉及生活习惯或空间分工矛盾时，直接讲具体事情怎么安排，不对人贴标签。',
      hold: '先给彼此一点缓冲空间，等情绪降下来再带着具体方案坐下来把分歧捋平。',
      shift: '把“希望对方改变想法”换成“先解决对方最介意的那一点”，找双方都不累的相处方式。',
      close: '减少无效消耗和勉强迎合，把边界划清、把真心留给能互相体谅的人。',
    },
    verify: '按更舒坦的分寸互动一次，观察聊完之后矛盾是真松动了还是仍在原地打转',
  },
  {
    id: 'life_create',
    label: '发布或公开作品',
    pattern: /发布|上线|发作品|写书|拍视频|做播客|开账号|公开分享|投稿作品|画画发布/,
    obstacle: '最常见的阻力不是作品不够好，而是越临近发布越想反复微调，迟迟按不下发送键',
    advice: {
      go: '定一个具体发布时间，到点直接发出，把这件作品当作下一件的起跑线。',
      cautious: '发前通读一遍查清基础硬伤，发完就关掉频繁刷数据的页面，把注意力转回创作。',
      hold: '先发给一两位审美靠谱、敢说真话的朋友看，问清“哪一段最抓人、哪一段看晕了”。',
      shift: '把宏大主题拆成三分钟能看完的小篇幅先发第一期，建立持续更新的手感。',
      close: '把拖了太久的半成品归档封存，挑一个今天真想表达的小点子重新动笔。',
    },
    verify: '发出去或小范围试读后，记下两三条指向具体段落的真实反馈',
  },
  {
    id: 'life_rest',
    label: '休整、作息与习惯调整',
    pattern: /休息|请假|躺平|暂停|调整作息|失眠|睡不好|戒掉|减肥|运动|养身体|早睡|焦虑|内耗/,
    obstacle: '最容易落空的是刚下决心就排满魔鬼计划，撑三天一破功干脆彻底放弃',
    advice: {
      go: '定一个几乎零门槛的每日动作先连做七天，靠稳定小习惯把状态拉回来。',
      cautious: '把本周最耗神的一件非必要安排划掉，留出完整半天什么正事都不干。',
      hold: '今晚先别复盘人生也别列新清单，早点洗漱睡觉，精力回升了再看眼前事。',
      shift: '把容易诱发熬夜或内耗的环境诱因挪远一点，靠顺手环境而不是硬忍来改习惯。',
      close: '直接请一天假或关掉制造焦虑的信息流，先止住继续透支再谈效率。',
    },
    verify: '把这一个低门槛动作连做三到七天，只核对醒来时的精力状态有没有比上周稳一点',
  },
  {
    id: 'life_travel',
    label: '出行或旅行安排',
    pattern: /出行|旅游|旅行|出差|自驾|机票|去玩|看演唱会|度假/,
    obstacle: '容易把行程塞得太满，或者临出发才发现交通衔接、天气和证件漏了确认',
    advice: {
      go: '每天只锁一两个核心目的地，其余时间留给随机逛吃和休息，别把自己跑累。',
      cautious: '出发前一天把证件、交通换乘、天气和退改规则过一遍清单，踏实出门。',
      hold: '先订可免费取消的交通住宿方案，等日期和同行人都确定后再锁死细节。',
      shift: '把紧绷的打卡行程减掉三分之一，给突发排队或临时想多待一会儿的地方留余地。',
      close: '如果条件实在拧巴就爽快改期，省下奔波劲留在家里舒舒服服歇两天。',
    },
    verify: '出发前把交通衔接、天气和退改规则核完一遍，确保临时变动也有顺手替补',
  },
];

const microActionCatalog: readonly ActionSpec[] = [
  {
    id: 'micro_inquire',
    label: '开口打听与核实',
    pattern: /(?:怎么|如何|怎样|能不能|可以|该不该|要不要)(?:问|打听|了解|核实|试探|套话|确认|摸清|查清楚)/,
    obstacle: '打听实情时对方多半不会把短板直接端上桌，真正要紧的线索常藏在具体例子和含糊处',
    advice: {
      go: '别只抛容易被客套糊弄的是非题，把最在意的真实频率、惯例和规则拆成两三个具体场景直接问。',
      cautious: '提前把最关心的两三个硬问题写顺，先从日常运作切入，再顺势核清边界与对应规则。',
      hold: '提问时语气温和但留心细节，对方避重就轻的地方先记下来，会后交叉印证。',
      shift: '把抽象提问改成“能举个最近实际发生的例子吗”，具体例子比空口承诺更能照出实情。',
      close: '定好不可妥协的一条红线，一旦问出的实情踩线或对方明显敷衍，就不必勉强往下凑。',
    },
    verify: '问完留意对方能不能举出具体时间、频率或最近实例；如果只给笼统客套，回避本身就是线索',
  },
  {
    id: 'micro_present',
    label: '介绍与展示说明',
    pattern: /(?:怎么|如何|怎样|该怎么)(?:介绍|讲|展示|说明|表达|汇报|阐述|概括|突出|陈述|回答|交代|解释)/,
    obstacle: '做介绍或展示时，最容易掉进流水账或铺垫太长的坑，让听的人抓不住你真正起作用的那一块',
    advice: {
      go: '按“卡点是什么、你具体做了什么取舍、最后带来什么变化”三段立稳结构，限时试讲一遍把最亮眼的一句放开头。',
      cautious: '把核心事实、你的具体分工以及最可能被深挖的一两个问题提前写好说法，讲起来扎实不心虚。',
      hold: '先准备一版一分钟精简概括，讲完停半拍看对方追问哪一块，再按需展开细节。',
      shift: '跳出平铺直叙的套话，直接挑最能体现你判断力和解决问题能力的一个切面讲透。',
      close: '狠心删掉无关背景和修饰语，把整段表达压缩到核心三点，说完干脆停住。',
    },
    verify: '限时试讲一遍，看听者能不能复述出你的核心贡献和关键取舍，而不是只记住一串背景铺垫',
  },
  {
    id: 'micro_prepare',
    label: '准备与安排步骤',
    pattern: /(?:怎么|如何|怎样)(?:准备|复习|练习|规划|安排|整理|开头|入手)/,
    obstacle: '准备阶段最耗精力的往往是清单列太长、东摸一下西看一眼，核心反倒没练熟',
    advice: {
      go: '挑出最重要的两件事排进固定整块时间，今天就动手跑完第一轮实操。',
      cautious: '列一张不超过五条的核对清单，把关键材料、时间衔接和备选方案逐项打勾。',
      hold: '先静下来做一次小范围自查，找出真正拖后腿的那一个环节集中攻克，别四面开花。',
      shift: '把“只看只想”改成“动笔写出来、开口练一遍”，用真实演练代替干焦虑。',
      close: '停止再加新材料和新计划，把手里已经备好的核心内容打磨顺即可。',
    },
    verify: '跑完第一轮小演练或核对清单，看原本最发虚的那一个环节是不是已经心里有底',
  },
];

export function parseTarotQuestion(question?: string): ParsedQuestion | null {
  if (typeof question !== 'string') return null;
  const raw = question.replace(/\s+/g, ' ').trim();
  const meaningful = raw.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
  if (meaningful.length < 2) return null;

  const timeframe = extractTimeframe(raw);
  const { options, mirrorYesNo } = extractOptions(raw, timeframe);
  const askType = detectAskType(raw, options !== null, mirrorYesNo !== null);
  const matchedAction =
    actionCatalog.find((spec) => spec.pattern.test(raw)) ??
    microActionCatalog.find((spec) => spec.pattern.test(raw));
  const analysis = analyzeTarotQuestion(raw, timeframe, options, mirrorYesNo);
  const subject = mirrorYesNo ?? analysis.primarySubject;

  return {
    raw,
    askType,
    actionId: matchedAction ? matchedAction.id : null,
    subject,
    options,
    timeframe,
    analysis,
  };
}

function getActionSpec(id: string | null): ActionSpec | null {
  if (!id) return null;
  return actionCatalog.find((spec) => spec.id === id) ?? microActionCatalog.find((spec) => spec.id === id) ?? null;
}

function trimPunct(text: string): string {
  return text.trim().replace(/[。！？?!；;，,]+$/, '');
}

function endSentence(text: string): string {
  const cleaned = text.trim();
  if (!cleaned) return '';
  if (/[。！？?!][”"」』）)]?$/.test(cleaned)) return cleaned;
  return cleaned.replace(/[，,；;：:]+$/, '') + '。';
}

function calendarTimePhrase(timeframe: TimeAnchor | null): string | null {
  if (!timeframe) return null;
  if (NON_CALENDAR_TIME_RE.test(timeframe.phrase)) return null;
  return timeframe.phrase;
}

function formatTimeVerifyLead(calTime: string): string {
  if (calTime.endsWith('前') || calTime.endsWith('内')) {
    return `在${calTime}可以这样检验`;
  }
  return `在${calTime}前后可以这样检验`;
}

type DomainGuard = 'medical' | 'finance' | 'mindset' | null;

function detectDomainGuard(parsed: ParsedQuestion, specific: SpecificReadingContext | null): DomainGuard {
  if (MEDICAL_GUARD_RE.test(parsed.raw) && !LEAVE_CONTEXT_RE.test(parsed.raw)) {
    return 'medical';
  }
  if (FINANCE_GUARD_RE.test(parsed.raw) && !OFFER_CONTEXT_RE.test(parsed.raw)) {
    return 'finance';
  }
  if (parsed.askType === 'mindset' && !specific) {
    return 'mindset';
  }
  return null;
}

const stanceVerb: Record<QuestionStance, string> = {
  go: '主动推进、把关键动作落地',
  cautious: '先核实硬条件、稳住边界再拍板',
  hold: '先缓一拍补齐信息或缓冲，不急着定死',
  shift: '换一套拆解方式或重排先后，别沿老办法硬拧',
  close: '把失效或纯消耗的环节果断收口，及时止损',
};

const stanceMedicalAdvice: Record<QuestionStance, string> = {
  go: '把最近出现不适的时间线、检查单重点和最想问清的两三个问题列成一页，尽快约正规专科面诊或按医嘱推进复查。',
  cautious: '带齐既往检查单和用药记录当面跟医生核对“下一步需做哪项检查、什么变化需要立刻复诊”，不凭零碎网帖自己下结论。',
  hold: '先停掉深夜反复搜病症加重焦虑的动作，按天记录体感与作息，等复查指标或医生当面评估出来再定后续安排。',
  shift: '如果对当前解释仍拿不准，整理完整检查资料再听一位专科医生的第二意见，同时把近期能减掉的熬夜和劳累先减下来。',
  close: '不再把精力耗在反复脑补最坏结果上，锁定明确就诊或复查日期，其余时间先顾好睡眠与日常照料。',
};

const stanceFinanceAdvice: Record<QuestionStance, string> = {
  go: '只动用明确闲置的资金，动作前先写清最多能承受亏损多少元、准备放多久，只在承受线内小步安排。',
  cautious: '把这笔钱的闲置期限、最大可承受回撤和赎回规则逐项核对清楚，哪一项还在凭感觉估就先别加码。',
  hold: '先按兵不动，把看中的方向放进观察清单，弄清收益来源、费用和锁定期后再决定动不动仓位。',
  shift: '检查有没有把过多资金压在单一高波动项上，先把影响生活安全感和刚性开销的那一块留回稳健现金流。',
  close: '如果这一笔已经让你睡不好觉或挤压刚性开支，按既定上限先降压，把生活现金流和心态稳回来。',
};

const stanceMindsetAdvice: Record<QuestionStance, string> = {
  go: '与其隔着屏幕揣测，不如就一件具体小事自然发出一次清晰互动，直接看对方怎么回应、愿不愿意顺着往下接。',
  cautious: '把对方最近说过的一句话和实际做过的一件事并排对照，哪里对得上、哪里落空，一眼比猜准得多。',
  hold: '先别急着替对方的沉默或态度编故事，按自己的节奏观察一两周，看对方有没有主动联系和实际行动。',
  shift: '把注意力从“对方到底怎么想”转回“这样的互动让我舒不舒服”，有疑问就挑一件具体的事平和问清。',
  close: '如果长期只剩你在单方面揣摩、对方既不澄清也不行动，就给自己定个不再继续等的日期，不再耗在猜谜里。',
};

function applyConstraintGuidance(
  constraint: ExtractedConstraint,
  stance: QuestionStance,
  targetLabel: string,
): string {
  const c = constraint.text;
  const map: Record<ConstraintKind, Record<QuestionStance, string>> = {
    budget: {
      go: `围绕「${c}」，先把每月硬开销和最低应急底线算成具体数字，确认「${targetLabel}」不击穿红线再推进`,
      cautious: `因为有「${c}」这道硬约束，推进「${targetLabel}」前必须把总花费、隐性开销和最坏情况能扛几个月列平再拍板`,
      hold: `「${c}」把现金流压得较紧，先留足缓冲或改用更低成本的试探方式，别在预算绷紧时一口压满`,
      shift: `针对「${c}」，别按最烧钱的一步到位来算，把「${targetLabel}」改成更轻的过渡方案或分阶段投入`,
      close: `「${c}」已经划出硬底线，凡是会直接拉爆日常现金流的做法干脆先划掉，不靠侥幸硬扛`,
    },
    time: {
      go: `紧扣「${c}」倒排日程，把推进「${targetLabel}」最核心的那一两步锁进固定整块时间，其余枝节直接往后放`,
      cautious: `对照「${c}」把必须达成的硬节点和可压缩的次要项分清，别让临近截止的仓促毁掉质量`,
      hold: `「${c}」让时间窗口很紧，先明确哪一件事绝不能让位，腾出保护时段后再定其余安排`,
      shift: `围绕「${c}」重新排一次先后顺序——把互相抢时间的那一块改成精简版或明确延期，别两头同时硬挤`,
      close: `时间上「${c}」已经容不下多余支线，干脆砍掉低优先级环节，把有限精力全保最要紧的一件事`,
    },
    relationship: {
      go: `顾及「${c}」不等于憋着不说，而是对事不对人：把现实情况和具体方案摆上桌面，用明确办法代替情绪对抗`,
      cautious: `考虑到「${c}」，沟通「${targetLabel}」时先接住对方在意的点，再把你的现实边界和替代做法讲清，把摩擦降到最低`,
      hold: `既然「${c}」让你投鼠忌器，先别硬碰硬摊牌，把要商量的事拆成对方更容易接受的一小步试探反应`,
      shift: `绕开正面争输赢，针对「${c}」换一套兼顾双方痛点的折中法——先解掉对方最介意的那一点，再争取你要的空间`,
      close: `「${c}」不该变成单方面无限退让的理由；把底线平静讲清一次，把选择权交回对方，不再独自硬扛`,
    },
    status: {
      go: `立足「${c}」这个现实位置，推进「${targetLabel}」时顺手护住眼前的核心筹码，把能证明价值的关键动作做在明处`,
      cautious: `因为「${c}」，这一步的容错空间偏窄，做「${targetLabel}」前先把最坏后果和保底退路留稳，不一把赌死`,
      hold: `处在「${c}」的节点上，先稳住现有底盘并攒够下一阶段的谈判筹码，位置更稳后再做大动作`,
      shift: `别被「${c}」框死成非此即彼，先找一个既不立刻放弃既有积累、又能试探新空间的过渡步`,
      close: `分清「${c}」现在是在保护你还是在拖住你；如果留着旧位置已经换不来想要的结果，就按时间表果断止损`,
    },
    evidence: {
      go: `针对「${c}」，立刻把能站得住的一手依据或前后对照事实补齐，拿可核验细节去推进「${targetLabel}」而不是空口争辩`,
      cautious: `既然存在「${c}」，就别把话说得过满或急着硬顶，先核清手里还剩哪些旁证、聊天记录或可复现过程再定打法`,
      hold: `「${c}」说明底牌还不够实，先停一拍把能补证、能查实的细节凑齐，拿到实情前不草率拍板`,
      shift: `正面凭证卡在「${c}」时，换个维度立住说服力——用过程取舍、前后变化或小成本实测替代缺失的那一环`,
      close: `承认「${c}」带来的劣势，把继续拉锯要耗掉的时间精力算进账里，能以可控小代价收口就早点翻篇`,
    },
    energy: {
      go: `围绕「${c}」，先落地一件今天就能消掉最大不确定性的具体小事，把悬着的心先放下来`,
      cautious: `既然「${c}」，别把计划排太满，只盯住「${targetLabel}」里最关键的一条去核实，先止住反复空想耗神`,
      hold: `「${c}」已经说明精力吃紧，先停掉无意义的反复消耗，留出恢复窗口再做长远拍板`,
      shift: `针对「${c}」主动做减法，把最耗神的一块拆小或分担出去，先把日常节奏稳住`,
      close: `别再让「${c}」继续透支下去，把明确耗人又换不来结果的安排先叫停`,
    },
    location: {
      go: `针对「${c}」，直接用实测尺寸、真实路程耗时或具体改造/往返安排把空间和距离算透，拿实数推动「${targetLabel}」`,
      cautious: `围绕「${c}」实地量清空间或按工作日节奏跑一趟真实路线，确认长期执行不会变成日常折磨再敲定`,
      hold: `别凭纸面想象估「${c}」的影响，先做一次短周期试跑或画出真实占地与动线再决定`,
      shift: `围绕「${c}」找折中落位——比如压缩占地、调整往返频次或改选更顺路的替代方案，把核心诉求和现实空间同时照顾到`,
      close: `如果「${c}」带来的空间或距离摩擦长期无解，直接淘汰勉强凑合的做法，免得日后天天添堵`,
    },
    risk: {
      go: `「${c}」是不能含糊的硬底线，围绕「${targetLabel}」直接按规则和实据处理，别指望拖着它自己消失`,
      cautious: `围绕「${c}」先定清不可退让的底线和应急预案，确认最坏情况兜得住再往下推「${targetLabel}」`,
      hold: `既然「${c}」还没彻底排除，先做一次低风险核查或小规模观察，隐患没清前别一次性加码`,
      shift: `把「${c}」拆成可隔离的小问题——先解决眼前最急迫的那一处隐患，再决定外围安排怎么调整`,
      close: `面对「${c}」，把止损线划死，该停手、该走正式规则渠道就果断处理，不再靠侥幸拖延`,
    },
    other: {
      go: `把「${c}」直接纳入「${targetLabel}」的方案里正面解掉，别绕开它空推`,
      cautious: `推进「${targetLabel}」前先把「${c}」这条现实限制核实透、留好缓冲再定`,
      hold: `「${c}」还没理顺前先缓半拍，把受它影响最重的那一环摸清再拍板`,
      shift: `别对着「${c}」硬撞，把「${targetLabel}」改拆成能绕开或缓解这条限制的做法`,
      close: `既然「${c}」已经把空间锁死，就果断收掉走不通的部分，别继续白耗精力`,
    },
  };
  return map[constraint.kind][stance];
}

function summarizeFacts(analysis: QuestionAnalysis): string {
  const pieces: string[] = [];
  for (const f of analysis.backgroundFacts) {
    if (pieces.length < 2) pieces.push(f.text);
  }
  if (pieces.length === 0 && analysis.positiveAssets.length > 0) {
    pieces.push(analysis.positiveAssets[0]);
  }
  return pieces.join('、');
}

function activeConstraints(analysis: QuestionAnalysis): ExtractedConstraint[] {
  return analysis.constraints.filter((c) => !c.negated);
}

function summarizeConstraints(analysis: QuestionAnalysis): string {
  const list = activeConstraints(analysis).slice(0, 2).map((c) => `「${c.text}」`);
  return list.join('和');
}

function buildQuestionFocus(
  parsed: ParsedQuestion,
  specific: SpecificReadingContext | null,
  action: ActionSpec | null,
  guard: DomainGuard,
): string {
  const calTime = calendarTimePhrase(parsed.timeframe);
  if (parsed.options) {
    const [a, b] = parsed.options;
    return `${calTime ? `${calTime}在` : ''}「${a}」和「${b}」之间的取舍`;
  }
  if (specific) {
    if (calTime && !specific.topic.includes(calTime)) {
      return `${calTime}「${specific.topic}」`;
    }
    return `「${specific.topic}」`;
  }
  if (guard === 'medical') {
    return parsed.subject ? `你问的「${parsed.subject}」` : '你问的这项身体与就医安排';
  }
  if (guard === 'finance') {
    return parsed.subject ? `你问的「${parsed.subject}」` : '你问的这笔资金安排';
  }
  if (parsed.subject) {
    const quoted = `「${parsed.subject}」`;
    if (calTime && !parsed.subject.includes(calTime)) {
      return `${calTime}的${quoted}`;
    }
    return quoted;
  }
  if (action) {
    return `${calTime ? `${calTime}` : ''}「${action.label}」`;
  }
  return calTime ? `${calTime}这件事` : '你眼下记挂的这件事';
}

function renderSecondaryQuestions(
  subQuestions: SubQuestion[],
  stanceFace: CardFaceProfile,
  analysis: QuestionAnalysis,
  guard: DomainGuard,
): string {
  if (subQuestions.length <= 1) return '';
  const extras = subQuestions.slice(1, 3);
  const parts: string[] = [];

  for (const sq of extras) {
    const label = trimPunct(sq.actionPhrase || sq.text);
    if (!label) continue;

    if (guard === 'medical') {
      parts.push(`针对你顺带问的「${label}」：同样记到就诊提问清单里，一并请主治医生按你的检查指标给出明确答复，不自行拍板。`);
      continue;
    }
    if (guard === 'finance') {
      parts.push(`针对你顺带问的「${label}」：依然按同一套闲置期限与最大亏损上限去核，不额外放宽风险底线。`);
      continue;
    }

    if (sq.askType === 'howto') {
      const outcomeHint = analysis.desiredOutcome ? `想做到「${analysis.desiredOutcome}」，` : '';
      const stakeholderHint = analysis.stakeholders[0] ? `跟${analysis.stakeholders[0]}沟通时，` : '';
      const topCon = activeConstraints(analysis)[0];
      const conHint = topCon ? `先正面交代「${topCon.text}」这个客观限制，` : '';
      const scriptByStance: Record<QuestionStance, string> = {
        go: `${outcomeHint}${stakeholderHint}别绕弯铺垫，${conHint}先认可这件事本身，再直接给出你能落实的时间或替代方案，把主动权放在“共同找解法”上。`,
        cautious: `${outcomeHint}${stakeholderHint}${conHint}把话缩成“现实困难＋具体替代办法”两句，语气平稳不带指责，让对方看清你不是敷衍而是按实况协商。`,
        hold: `${outcomeHint}${stakeholderHint}先别在情绪顶峰长篇大论，先发一句温和缓冲把沟通约到双方冷静的时段，再拿具体方案谈。`,
        shift: `${outcomeHint}${stakeholderHint}跳开“行还是不行”的对立句式，${conHint}改成“先按一个小折中试一次”的提法，更容易被接住。`,
        close: `${outcomeHint}${stakeholderHint}把不可退让的底线平和讲明一次即可，不编多余借口，把后续选择权交给对方。`,
      };
      parts.push(`针对你另外问的「${label}」：${scriptByStance[stanceFace.stance]}`);
    } else if (sq.askType === 'yesno') {
      const topCon = activeConstraints(analysis)[0];
      const byStance: Record<QuestionStance, string> = {
        go: topCon
          ? `只要确认它不会和「${topCon.text}」互相加重负担，就可以顺手推进；否则先解决主问题再动这一项。`
          : `这项动作门槛不高，确认眼前条件匹配后可以直接推进。`,
        cautious: topCon
          ? `眼下已有「${topCon.text}」在前面，建议先把它拆开排在主问题稳住之后再决定，避免两个变量叠在一起分不清原因。`
          : `动手前先核实最容易踩坑的一条前提，确认没硬伤再定。`,
        hold: `先暂缓这一项，等主问题稳定或拿到新反馈后再单独决定，别一次改太多变量。`,
        shift: `先用最小改动试水，不要一步到位换全套，观察实际适应情况再说。`,
        close: `眼下精力优先留给主问题，这一项非紧急的话干脆先搁置，不必同时开两张新账。`,
      };
      parts.push(`针对你顺带问的「${label}」：${byStance[stanceFace.stance]}`);
    } else {
      parts.push(`针对你另外问的「${label}」：同样照${stanceFace.archetype}的节奏处理，先围绕核心约束核清一条事实再定。`);
    }
  }

  return parts.join('');
}

function buildFactGroundedPresent(
  present: DrawnFace,
  parsed: ParsedQuestion,
  focus: string,
): string {
  const { analysis } = parsed;
  const facts = summarizeFacts(analysis);
  const assets = analysis.positiveAssets;
  const prior = analysis.backgroundFacts.find((f) => f.kind === 'prior_attempt');
  const deadline = analysis.backgroundFacts.find((f) => f.kind === 'deadline');
  const cons = activeConstraints(analysis);

  const pieces: string[] = [];

  if (facts) {
    pieces.push(`现状位${present.label}（${present.face.archetype}）落到你提到的「${facts}」上：${present.face.presentLens}。`);
  } else if (cons.length > 0) {
    pieces.push(`现状位${present.label}（${present.face.archetype}）对应你面对${focus}时的现实限制（${summarizeConstraints(analysis)}）：${present.face.presentLens}。`);
  } else {
    pieces.push(`现状位${present.label}（${present.face.archetype}）落到${focus}上：${present.face.presentLens}。`);
  }

  if (prior) {
    pieces.push(`既然「${prior.text}」，说明原先那套温和做法已经兜不住反复，这一轮不能只指望现状自动转好。`);
  }
  if (assets.length > 0 && (!facts || !facts.includes(assets[0]))) {
    if (/不差钱|预算|钱够|不缺钱/.test(assets[0])) {
      pieces.push(`同时你明确「${assets[0]}」，资金本身不是眼下的卡点，判断重心应完全放在非金钱的硬约束上。`);
    } else {
      pieces.push(`好在你手里有「${assets[0]}」这个实在筹码，不必被局面或对方单方面牵着走。`);
    }
  }
  if (deadline && (!facts || !facts.includes(deadline.text))) {
    pieces.push(`加上「${deadline.text}」这个硬节点，留给你犹豫和试错的窗口已经很明确。`);
  }

  return pieces.join('');
}

function buildFactGroundedBlock(
  block: DrawnFace,
  parsed: ParsedQuestion,
  focus: string,
  specific: SpecificReadingContext | null,
  action: ActionSpec | null,
  guard: DomainGuard,
): string {
  const { analysis } = parsed;
  const cons = activeConstraints(analysis);
  const parts: string[] = [];

  if (guard === 'medical') {
    const conRef = cons.length > 0 ? `，特别是${summarizeConstraints(analysis)}` : '';
    return `阻碍位${block.label}点出眼下最容易拖垮你的点${conRef}：${block.face.blockLens}；在拿到明确检查结论和医生面诊意见前，别把焦虑情绪当成病情判断依据。`;
  }
  if (guard === 'finance') {
    const conRef = cons.length > 0 ? `（尤其是${summarizeConstraints(analysis)}）` : '';
    return `阻碍位${block.label}戳在资金与心理失衡处${conRef}：${block.face.blockLens}；还没把可闲置期限和亏损上限落成硬数字前，最容易跟着短期波动乱动作。`;
  }
  if (guard === 'mindset') {
    const factRef = summarizeFacts(analysis);
    return `阻碍位${block.label}提醒你${factRef ? `面对「${factRef}」时` : ''}：${block.face.blockLens}；把零碎反应反复脑补成对方心意，只会越猜越累却拿不到真凭据。`;
  }

  if (cons.length >= 2) {
    parts.push(
      `阻碍位${block.label}正戳在「${cons[0].text}」与「${cons[1].text}」两头拉扯上：${block.face.blockLens}。`,
    );
  } else if (cons.length === 1) {
    parts.push(
      `阻碍位${block.label}指向你最放不下的约束「${cons[0].text}」：${block.face.blockLens}。`,
    );
  } else {
    parts.push(`阻碍位${block.label}落到${focus}上，核心卡点在于：${block.face.blockLens}。`);
  }

  if (specific) {
    parts.push(endSentence(specific.tension));
  } else if (action && !(parsed.options && analysis.hasRichContext)) {
    parts.push(endSentence(action.obstacle));
  } else if (analysis.desiredOutcome) {
    parts.push(`想兼顾「${analysis.desiredOutcome}」，最怕因为投鼠忌器把真正要解决的事一拖再拖。`);
  }

  return parts.join('');
}

function buildConcreteAdvice(
  stanceFace: CardFaceProfile,
  parsed: ParsedQuestion,
  specific: SpecificReadingContext | null,
  action: ActionSpec | null,
  guard: DomainGuard,
): { advice: string; verify: string; guardNote: string } {
  const { analysis } = parsed;
  const cons = activeConstraints(analysis);
  const targetLabel =
    analysis.actionPhrase ||
    (parsed.options ? `${parsed.options[0]}还是${parsed.options[1]}` : null) ||
    parsed.subject ||
    action?.label ||
    '这件事';
  const calTime = calendarTimePhrase(parsed.timeframe);

  if (guard === 'medical') {
    const conTail = cons[0] ? `围绕你提到的「${cons[0].text}」，先写清具体问题带去面诊。` : '';
    return {
      guardNote: '身体状况、检查指标与治疗方案只能以化验结果和医生面诊为准，牌面推不出病情走向，只用于理清就医与沟通安排',
      advice: `${stanceMedicalAdvice[stanceFace.stance]}${conTail}`,
      verify: '带着写好的症状时间线、既往报告和两三个核心问题当面问清主治医生，以实际医学结论作为下一步依据',
    };
  }

  if (guard === 'finance') {
    const conTail = cons[0] ? `尤其要先把「${cons[0].text}」对应的刚性资金单独划出，不参与任何高波动配置。` : '';
    return {
      guardNote: '行情涨跌和买卖点没法从牌面推出，牌面只能帮你核清这笔钱的闲置期限、仓位纪律和亏损承受上限',
      advice: `${stanceFinanceAdvice[stanceFace.stance]}${conTail}`,
      verify: cons[0]
        ? `把「${cons[0].text}」所需资金单独留足后，再书面写清剩余闲钱能放多久、最多亏多少不影响生活，核清前不动仓位`
        : '把这笔钱多久用不到、最多能亏多少元、赎回条款怎么写列成一张纸，有一项含糊就先不动仓位',
    };
  }

  if (guard === 'mindset') {
    const factTail = summarizeFacts(analysis) ? `对照「${summarizeFacts(analysis)}」，` : '';
    return {
      guardNote: '别人没说出口的心思没法靠抽牌猜准，能拿来判断的只有对方最近实际做过什么和回应是否连续',
      advice: `${factTail}${stanceMindsetAdvice[stanceFace.stance]}`,
      verify: '把对方说过的话和实际做过的事并排对照，或发一次简单明确的互动看真实回应，用行为而不是猜测来判断',
    };
  }

  const adviceParts: string[] = [];
  let verify = '';

  const useActionCatalog =
    Boolean(action) &&
    !specific &&
    // When user explicitly wrote a rich choice (A vs B) with context/constraints, synthesize directly around their options & constraints
    !(parsed.options && analysis.hasRichContext);

  if (specific) {
    adviceParts.push(endSentence(specific.advice));
    // Also weave user-specific extra constraints if not already reflected in specific.advice
    if (cons.length > 0 && !specific.advice.includes(cons[0].text.slice(0, 4))) {
      adviceParts.push(endSentence(applyConstraintGuidance(cons[0], stanceFace.stance, targetLabel)));
    }
    verify = specific.verify;
  } else if (useActionCatalog && action) {
    let base = action.advice[stanceFace.stance];
    if (parsed.askType === 'timing' && calTime) {
      base = `你提到了${calTime}，时机成不成熟看前置条件齐没齐。${base}`;
    }
    adviceParts.push(endSentence(base));
    if (cons.length > 0) {
      adviceParts.push(endSentence(applyConstraintGuidance(cons[0], stanceFace.stance, targetLabel)));
    }
    verify = action.verify;
  } else {
    // Rich free-text / choice-in-path / obscure question: synthesize directly from extracted action + assets + constraints + card lens!
    const asset = analysis.positiveAssets[0];
    if (asset && !/不差钱|不缺钱/.test(asset)) {
      adviceParts.push(`你手里有「${asset}」这个实在依据，围绕「${targetLabel}」不必被动让步——${stanceFace.moveLens}。`);
    } else if (parsed.options) {
      const [a, b] = parsed.options;
      adviceParts.push(
        `面对「${a}」和「${b}」，按${stanceFace.archetype}的思路，先把两条路各自的硬代价摆平再定——${stanceFace.moveLens}。`,
      );
    } else {
      adviceParts.push(`落到「${targetLabel}」上，直接按这个方向动手：${stanceFace.moveLens}。`);
    }

    if (cons.length > 0) {
      adviceParts.push(endSentence(applyConstraintGuidance(cons[0], stanceFace.stance, targetLabel)));
    }
    if (cons.length > 1 && cons[1].kind !== cons[0].kind) {
      adviceParts.push(endSentence(applyConstraintGuidance(cons[1], stanceFace.stance, targetLabel)));
    }

    // Build concrete, grounded verify signal
    const stakeholder = analysis.stakeholders[0];
    if (parsed.options) {
      const [a, b] = parsed.options;
      verify = cons[0]
        ? `围绕「${cons[0].text}」分别核实选「${a}」和选「${b}」最吃力的一条现实代价，看哪一份短板你真扛得住再拍板`
        : asset && !/不差钱|不缺钱/.test(asset)
          ? `把「${asset}」拿出来对齐事实后，看对方是否立刻收敛不合理要求，再决定坚持「${a}」还是走「${b}」`
          : `这几天分别就「${a}」和「${b}」最关键的一环各查一条一手事实，看哪一边的现实条件更经得起落地`;
    } else if (stakeholder && analysis.desiredOutcome) {
      verify = targetLabel.includes(analysis.desiredOutcome)
        ? `按这个方案跟${stakeholder}落实一步后，直接看「${targetLabel}」有没有实质松动`
        : `按这个方案跟${stakeholder}落实一步后，直接看有没有同时推进「${targetLabel}」并守住「${analysis.desiredOutcome}」`;
    } else if (cons[0]) {
      verify = `做完这一步后直接核对两件事：「${targetLabel}」有没有实质往前挪，以及「${cons[0].text}」对应的风险是不是真降下来了`;
    } else if (calTime) {
      verify = `对照「${calTime}」倒查：${stanceFace.verifyLens}`;
    } else {
      verify = stanceFace.verifyLens;
    }
  }

  // Only add sparse-input honesty note when the user truly gave minimal info!
  const guardNote =
    !analysis.hasRichContext && !specific && !action
      ? '你写下的背景还比较简短，这里不替你编造前提，只按牌面给出直接落点与核实思路'
      : '';

  return {
    guardNote,
    advice: adviceParts.join(''),
    verify: trimPunct(verify),
  };
}

function renderOneCard(parsed: ParsedQuestion, first: DrawnFace): string {
  const specific = specificQuestionContext(parsed.raw, first.face.stance);
  const action = getActionSpec(parsed.actionId);
  const guard = detectDomainGuard(parsed, specific);
  const focus = buildQuestionFocus(parsed, specific, action, guard);
  const { advice, verify, guardNote } = buildConcreteAdvice(first.face, parsed, specific, action, guard);
  const { analysis } = parsed;
  const facts = summarizeFacts(analysis);
  const cons = activeConstraints(analysis);

  // Paragraph 1: Guard (if any) + Card applied directly to user's actual situation
  const leadParts: string[] = [];
  if (guardNote) {
    leadParts.push(`关于${focus}，先说明一句：${guardNote}。`);
  }
  if (facts) {
    leadParts.push(
      `针对${focus}（结合你提到的「${facts}」），抽到${first.label}（${first.face.archetype}），偏向「${stanceVerb[first.face.stance]}」：${first.face.presentLens}。`,
    );
  } else {
    leadParts.push(
      `针对${focus}，抽到${first.label}（${first.face.archetype}），偏向「${stanceVerb[first.face.stance]}」：${first.face.presentLens}。`,
    );
  }
  const prior = analysis.backgroundFacts.find((f) => f.kind === 'prior_attempt');
  if (prior && !facts.includes(prior.text)) {
    leadParts.push(`既然「${prior.text}」，旧办法已经兜不住反复，这一轮要换更实在的落点。`);
  }
  if (analysis.positiveAssets.length > 0 && !facts.includes(analysis.positiveAssets[0])) {
    const asset = analysis.positiveAssets[0];
    leadParts.push(
      /不差钱|不缺钱/.test(asset)
        ? `你明确「${asset}」，判断重点应放在其余硬约束上。`
        : `你手里有「${asset}」这个实在筹码，可以直接拿来立住主动权。`,
    );
  }
  const p1 = leadParts.join('');

  // Paragraph 2: Friction on user's real constraints + Concrete action + Secondary sub-questions
  const blockText =
    cons.length > 0
      ? `眼下最要留心的卡点在${summarizeConstraints(analysis)}：${first.face.blockLens}。`
      : `眼下要留心：${first.face.blockLens}。`;
  const secondary = renderSecondaryQuestions(analysis.subQuestions, first.face, analysis, guard);
  const p2 = `${blockText}具体落到行动上：${endSentence(advice)}${secondary}`;

  // Paragraph 3: Grounded verification anchored to timeframe / constraints
  const calTime = calendarTimePhrase(parsed.timeframe);
  const timeLead =
    calTime && !verify.includes(calTime) ? formatTimeVerifyLead(calTime) : '怎么确认这一步走对了';
  const p3 = `${timeLead}：${endSentence(verify)}`;

  return [p1, p2, p3].join('\n\n');
}

function describeShiftCompact(present: DrawnFace, move: DrawnFace): string {
  const p = present.face.stance;
  const m = move.face.stance;
  if (p === m) return `行动位${move.label}与现状同向，继续按「${move.face.archetype}」推进`;
  if (p === 'go' && (m === 'hold' || m === 'cautious')) {
    return `虽然现状有推进条件，行动位${move.label}提醒先收半拍、按「${move.face.archetype}」把底兜稳`;
  }
  if ((p === 'hold' || p === 'cautious') && m === 'go') {
    return `虽然现状还在观望，行动位${move.label}提示不必再原地干等，可以转入「${move.face.archetype}」`;
  }
  if (m === 'shift') return `到了行动位，${move.label}明确提示换套打法——「${move.face.archetype}」`;
  if (m === 'close') return `到了行动位，${move.label}提示果断止损收口——「${move.face.archetype}」`;
  return `行动位${move.label}给出的落点是「${move.face.archetype}」`;
}

function renderPathSpread(parsed: ParsedQuestion, present: DrawnFace, block: DrawnFace, move: DrawnFace): string {
  const specific = specificQuestionContext(parsed.raw, move.face.stance);
  const action = getActionSpec(parsed.actionId);
  const guard = detectDomainGuard(parsed, specific);
  const focus = buildQuestionFocus(parsed, specific, action, guard);
  const { advice, verify, guardNote } = buildConcreteAdvice(move.face, parsed, specific, action, guard);
  const { analysis } = parsed;

  // Paragraph 1: Executive verdict directly answering the question (with guard if needed)
  const p1 = guardNote
    ? `关于${focus}，先说明一句：${guardNote}。这组牌给你的建议是「${stanceVerb[move.face.stance]}」：${endSentence(advice)}`
    : `关于${focus}，这组牌给你的建议是「${stanceVerb[move.face.stance]}」：${endSentence(advice)}`;

  // Paragraph 2: Present slot applied to user's actual background & assets
  const p2 = buildFactGroundedPresent(present, parsed, focus);

  // Paragraph 3: Obstacle slot applied to user's actual constraints & fears
  const p3 = buildFactGroundedBlock(block, parsed, focus, specific, action, guard);

  // Paragraph 4: Action slot + secondary sub-questions + verification anchored to timeframe
  const secondary = renderSecondaryQuestions(analysis.subQuestions, move.face, analysis, guard);
  const calTime = calendarTimePhrase(parsed.timeframe);
  const verifyLead =
    calTime && !verify.includes(calTime) ? formatTimeVerifyLead(calTime) : '怎么检验这一步有效';
  const moveAlreadyUsed = advice.includes(move.face.moveLens);
  const moveDetail = moveAlreadyUsed ? move.face.verifyLens : move.face.moveLens;
  const shift = describeShiftCompact(present, move);
  const moveSentence = verify.includes(trimPunct(moveDetail)) ? endSentence(shift) : endSentence(`${shift}：${moveDetail}`);
  const p4 = `${moveSentence}${secondary}${verifyLead}：${endSentence(verify)}`;

  return [p1, p2, p3, p4].join('\n\n');
}

function optionActionVerb(opt: OptionProfile): string {
  switch (opt.nature) {
    case 'leave':
      return `选「${opt.label}」意味着果断切开现状、主动止损或换掉旧安排`;
    case 'keep':
      return `选「${opt.label}」意味着先保住现有基础，在原有框架内继续推进或消化`;
    case 'switch':
      return `选「${opt.label}」意味着换一套替代方案或折中打法来绕开眼前死结`;
    case 'hold':
      return `选「${opt.label}」意味着先按兵不动，拿时间换更多线索和缓冲`;
    case 'negotiate':
      return `选「${opt.label}」意味着把条件摊上台面，靠重新谈规则来解套`;
    case 'act':
      return `选「${opt.label}」意味着直接迈步投入、把这件事推向落地`;
    default:
      return `走「${opt.label}」这条路`;
  }
}

function optionConcreteStep(opt: OptionProfile, gainFace: CardFaceProfile, costFace: CardFaceProfile, constraint: ExtractedConstraint | undefined): string {
  if (opt.linkedConstraints[0]) {
    return `如果倾向选「${opt.label}」，拍板前先针对「${opt.linkedConstraints[0]}」定一条兜底底线，再按${gainFace.archetype}去落实`;
  }
  if (constraint) {
    return `如果选「${opt.label}」，落地时要同步守住「${constraint.text}」这条线，提前应对${costFace.archetype}带来的压力`;
  }
  return `如果选「${opt.label}」，先围绕「${opt.label}」最关键的一环做好前期确认，再按${gainFace.archetype}推进`;
}

function renderOptionBlock(
  opt: OptionProfile,
  otherOpt: OptionProfile,
  gain: DrawnFace,
  cost: DrawnFace,
  analysis: QuestionAnalysis,
  guard: DomainGuard,
): string {
  const cons = activeConstraints(analysis);
  const ownCon = opt.linkedConstraints[0];
  const otherCon = otherOpt.linkedConstraints[0];
  const globalCon = cons.find((c) => c.text !== otherCon);
  const upsideNote = opt.linkedUpsides[0] ? `，也接住了你本来「${opt.linkedUpsides[0]}」的想法` : '';

  const actionIntro = `${optionActionVerb(opt)}${upsideNote}。`;

  let gainSentence: string;
  if (guard === 'medical') {
    gainSentence = `收获位${gain.label}看的是这条安排能帮你理顺的沟通与照料价值：${gain.face.gainLens}（具体疗效与指征仍以主治医生评估为准）。`;
  } else if (guard === 'finance') {
    gainSentence = `收获位${gain.label}对应你选「${opt.label}」时在纪律与节奏上能拿到的一面：${gain.face.gainLens}（不代表行情收益保证）。`;
  } else {
    gainSentence = `收获位${gain.label}落在「${opt.label}」上，你能拿到的是：${gain.face.gainLens}。`;
  }

  let costSentence: string;
  if (ownCon) {
    costSentence = `代价位${cost.label}直接撞在你提到的「${ownCon}」上：${cost.face.costLens}。`;
  } else if (globalCon) {
    costSentence = `代价位${cost.label}落到「${opt.label}」的实际执行里，要扛住「${globalCon.text}」带来的牵制：${cost.face.costLens}。`;
  } else {
    costSentence = `代价位${cost.label}提醒你选「${opt.label}」必须承担的实际成本：${cost.face.costLens}。`;
  }

  const asset = analysis.positiveAssets[0];
  let stepSentence: string;
  if (guard === 'medical') {
    stepSentence = `若考虑「${opt.label}」，提前把它的适应指征、恢复周期和复查节点写成问题带去问医生。`;
  } else if (guard === 'finance') {
    stepSentence = `若考虑「${opt.label}」，先把最坏回撤金额和资金锁定期对照${globalCon ? `「${globalCon.text}」` : '日常开销'}算成死数再动。`;
  } else if (asset && !/不差钱|不缺钱/.test(asset) && (opt.nature === 'leave' || opt.nature === 'act' || opt.nature === 'negotiate')) {
    stepSentence = `若选「${opt.label}」，直接把「${asset}」作为核心依据摆上台面，同时提前兜住上述代价。`;
  } else {
    stepSentence = endSentence(optionConcreteStep(opt, gain.face, cost.face, globalCon));
  }

  return `${actionIntro}${gainSentence}${costSentence}${stepSentence}`;
}

function stanceSupportScore(stance: QuestionStance): number {
  switch (stance) {
    case 'go':
      return 2;
    case 'cautious':
      return 1;
    case 'shift':
      return 0;
    case 'hold':
      return -1;
    case 'close':
      return -2;
  }
}

function renderChoiceSpread(
  parsed: ParsedQuestion,
  origin: DrawnFace,
  aGain: DrawnFace,
  aCost: DrawnFace,
  bGain: DrawnFace,
  bCost: DrawnFace,
): string {
  const [a, b] = parsed.options ?? ['方案 A', '方案 B'];
  const { analysis } = parsed;
  const optProfiles: [OptionProfile, OptionProfile] = analysis.optionProfiles ?? [
    { label: a, nature: 'neutral', linkedUpsides: [], linkedConstraints: [], linkedFacts: [] },
    { label: b, nature: 'neutral', linkedUpsides: [], linkedConstraints: [], linkedFacts: [] },
  ];
  const specific = specificQuestionContext(parsed.raw, origin.face.stance);
  const action = getActionSpec(parsed.actionId);
  const guard = detectDomainGuard(parsed, specific);
  const calTime = calendarTimePhrase(parsed.timeframe);

  const facts = summarizeFacts(analysis);
  const cons = activeConstraints(analysis);
  const assets = analysis.positiveAssets;

  // Paragraph 1: Origin slot grounded in real background, constraints, and assets
  let guardSentence = '';
  if (guard === 'medical') {
    guardSentence = '身体状况与治疗方案只能以检查指标和医生面诊为准，牌面不替医疗方案拍板，只用来理清两种安排各自要核实的条件。';
  } else if (guard === 'finance') {
    guardSentence = '行情涨跌和买卖点没法靠牌面预测，这里不判断哪边收益更高，只把两条路对应的资金期限和风险上限摊开对比。';
  }

  const intro = parsed.options
    ? `${calTime ? `${calTime}，` : ''}你在权衡的是「${a}」和「${b}」`
    : `关于${buildQuestionFocus(parsed, specific, action, guard)}，按牌阵设定的「${a}」和「${b}」来看`;

  const originContextParts: string[] = [];
  if (facts) originContextParts.push(`现状背景是「${facts}」`);
  if (analysis.preference) originContextParts.push(`你本来倾向「${analysis.preference}」`);
  if (assets.length > 0 && (!facts || !facts.includes(assets[0]))) {
    originContextParts.push(
      /不差钱|不缺钱/.test(assets[0])
        ? `你明确「${assets[0]}」，资金不是主要瓶颈`
        : `手里有「${assets[0]}」这个筹码`,
    );
  }
  if (cons.length > 0) originContextParts.push(`眼前卡住你的约束是${summarizeConstraints(analysis)}`);

  const originContextStr = originContextParts.length > 0 ? `结合你提到的条件（${originContextParts.join('，')}），` : '';
  const p1 = `${intro}。${guardSentence}${originContextStr}出发点${origin.label}（${origin.face.archetype}）说明：${origin.face.originLens}。`;

  // Paragraph 2 & 3: Option A and Option B grounded in concrete actions, upsides, costs, and constraints
  const p2 = renderOptionBlock(optProfiles[0], optProfiles[1], aGain, aCost, analysis, guard);
  const p3 = renderOptionBlock(optProfiles[1], optProfiles[0], bGain, bCost, analysis, guard);

  // Paragraph 4: Head-to-head comparison + tie-breaker constraint + secondary questions + verification
  const scoreA = stanceSupportScore(aGain.face.stance) + (aCost.face.stance === 'close' ? -2 : aCost.face.stance === 'hold' ? -1 : 0);
  const scoreB = stanceSupportScore(bGain.face.stance) + (bCost.face.stance === 'close' ? -2 : bCost.face.stance === 'hold' ? -1 : 0);

  let compareLead: string;
  if (guard === 'medical' || guard === 'finance') {
    compareLead = `两边各有侧重，决定权不在牌面而在现实硬条件上。`;
  } else if (scoreA > scoreB + 1) {
    compareLead = `两路对照下来，牌面整体更偏向先看「${a}」的可行性，但前提是你能兜住${aCost.label}提示的代价。`;
  } else if (scoreB > scoreA + 1) {
    compareLead = `两路对照下来，牌面整体更偏向「${b}」这条路，但前提是你能接受${bCost.label}对应的付出。`;
  } else {
    compareLead = `「${a}」和「${b}」在牌面上没有一边倒的便宜可占，核心差别在于你眼下更愿意扛哪一份代价。`;
  }

  const tieBreaker =
    cons.length > 0
      ? `真正决定选哪边的尺子是你提到的${summarizeConstraints(analysis)}——把两条路在这条约束下的最坏结果并排写清，差距立刻就拉开。`
      : '';

  const secondary = renderSecondaryQuestions(analysis.subQuestions, origin.face, analysis, guard);

  const actionMatchesOneSideOnly =
    Boolean(parsed.options && action) && action!.pattern.test(a) !== action!.pattern.test(b);

  let verifyTail: string;
  if (guard === 'medical') {
    verifyTail = `拍板前可以这样核实：把「${a}」和「${b}」各自的适用条件、恢复周期与潜在风险写成对照问题，带着检查单当面跟主治医生逐项问清再决定。`;
  } else if (guard === 'finance') {
    verifyTail = `拍板前可以这样核实：把「${a}」和「${b}」的最差可能亏损金额、资金锁定期和退出条件对照${cons[0] ? `「${cons[0].text}」` : '日常开销'}并排写清，哪一份最坏情况不影响正常生活就更清楚。`;
  } else if (specific && !parsed.options) {
    verifyTail = `具体可以这样做：${endSentence(specific.advice)}怎么验证：${endSentence(specific.verify)}`;
  } else if (cons[0]) {
    const timePrefix = calTime ? `${formatTimeVerifyLead(calTime)}` : '拍板前可以这样验证';
    verifyTail = `${timePrefix}：分别围绕「${cons[0].text}」，对「${a}」和「${b}」最吃力的那一环各查一条一手实情，确认哪一份代价你能稳稳接住再定。`;
  } else if (action && !actionMatchesOneSideOnly) {
    verifyTail = `拍板前可以这样验证：围绕「${a}」和「${b}」最费劲的那一环去查实情——${endSentence(action.verify)}`;
  } else {
    const timePrefix = calTime ? `${formatTimeVerifyLead(calTime)}` : '拍板前可以这样验证';
    verifyTail = `${timePrefix}：分别针对「${a}」和「${b}」最关键的一处成本各核实一条真实信息（耗时、开销或对方态度），确认哪一边更能落地再定。`;
  }

  const p4 = `${compareLead}${tieBreaker}${secondary}${verifyTail}`;

  return [p1, p2, p3, p4].join('\n\n');
}

export function answerTarotQuestion(
  spreadId: 'one' | 'path' | 'choice',
  cards: TarotCard[],
  question?: string,
): string {
  const parsed = parseTarotQuestion(question);
  if (!parsed) return '';

  const faces = cards.map(getFace);
  if (spreadId === 'choice') {
    if (faces.length !== 5) return '';
    return renderChoiceSpread(parsed, faces[0], faces[1], faces[2], faces[3], faces[4]);
  }

  if (spreadId === 'path') {
    if (faces.length < 3) return '';
    return renderPathSpread(parsed, faces[0], faces[1], faces[2]);
  }

  if (faces.length < 1) return '';
  return renderOneCard(parsed, faces[0]);
}
