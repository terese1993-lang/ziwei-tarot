import type { TraitKey } from './mini-ipip-copy';

export type ScenarioTheme = '梦境' | '直觉' | '象征' | '灵性';

export interface SpiritScenarioItem {
  readonly id: number;
  readonly trait: TraitKey;
  /** When false, options[0] (answer 1) scores 1 and options[4] (answer 5) scores 5; when true, options[0] (answer 1) scores 5 and options[4] (answer 5) scores 1. */
  readonly reverse: boolean;
  readonly theme: ScenarioTheme;
  readonly title: string;
  readonly scene: string;
  readonly options: readonly [string, string, string, string, string];
}

/**
 * Original 20-item situational question bank for the tarot-spirit game.
 * Balanced across 5 dimensions (4 items each: 2 forward + 2 reverse) and 4 themes (5 items each).
 * Intended as an original playful experience, not a standardized psychological scale.
 */
export const spiritScenarios: readonly SpiritScenarioItem[] = [
  {
    id: 1,
    trait: 'social',
    reverse: false,
    theme: '梦境',
    title: '梦里长桌边的陌生旅人',
    scene: '梦里你推门走进点满蜡烛的旧木屋，长桌边几位刚停下交谈的旅人同时转头看你。',
    options: [
      '坐在角落听他们聊，先不插话',
      '朝他们点点头，在桌边坐下',
      '坐到中间空位，顺着话头搭两句',
      '跟大家打声招呼，问刚才聊到哪了',
      '和全桌人打招呼，问大家从哪里来',
    ],
  },
  {
    id: 2,
    trait: 'empathy',
    reverse: false,
    theme: '直觉',
    title: '朋友收起未说出口的签',
    scene: '朋友刚抽完一张牌，嘴上笑着说没事，指尖却把牌角轻轻折了一下，眼神暗了一拍。',
    options: [
      '照常把牌面讲完，不多追问',
      '客观讲完牌意，留给对方琢磨',
      '顺手收起牌，找个轻松话头岔开',
      '先递杯热茶，说想倾诉随时开口',
      '放慢语速轻声问，是不是戳中心事',
    ],
  },
  {
    id: 3,
    trait: 'order',
    reverse: false,
    theme: '灵性',
    title: '桌面摆开新牌之前',
    scene: '周末晚上你想给自己铺一局牌静静心，茶杯、笔记、桌布和牌盒正散落在书桌各处。',
    options: [
      '扒拉出一块空地，直接开抽',
      '挪开茶杯，摸过牌盒先洗起来',
      '大致归拢桌角，铺开桌布就开局',
      '先把杂物收齐，备好纸笔再抽牌',
      '清空桌面摆齐物件，按步骤慢慢来',
    ],
  },
  {
    id: 4,
    trait: 'sensitivity',
    reverse: false,
    theme: '象征',
    title: '睡前翻出一张高塔牌',
    scene: '睡前随手试抽一张牌，翻开正好是闪电劈开塔顶的「高塔」，气氛一下子有点紧。',
    options: [
      '笑笑收进牌盒，转身直接睡下',
      '当它提醒早点睡，合盒关灯就躺',
      '先拍张照存着，等明早精神了再看',
      '躺下还惦记着，顺手又查了遍牌意',
      '心里咯噔一下，反复琢磨哪漏了事',
    ],
  },
  {
    id: 5,
    trait: 'imagination',
    reverse: false,
    theme: '象征',
    title: '云层裂口透出的一束光',
    scene: '下班抬头看见厚云裂开一道金边，形状像把倒悬的钥匙，正好指着街角老钟楼。',
    options: [
      '扫两眼晚霞，低头盘算晚饭吃啥',
      '举手机拍张云，收起来继续赶路',
      '驻足多瞧两眼，顺手搜搜钟楼来历',
      '盯着云影出神，猜钟楼藏着旧事',
      '脑补段奇幻剧情，把钟楼当异界门',
    ],
  },
  {
    id: 6,
    trait: 'social',
    reverse: true,
    theme: '灵性',
    title: '篝火圈里的第一支故事',
    scene: '露营夜里篝火燃旺，领队递出一根刻着星纹的木杖，谁先接过就能开场讲个怪梦。',
    options: [
      '抢先接过开场，还点名拉人接龙',
      '笑着接过木杖，主动讲个怪梦热场',
      '等头两位讲完，轮到我再简单说段',
      '摆手先让别人讲，自己在旁搭腔',
      '把木杖推给旁人，靠火边安静听着',
    ],
  },
  {
    id: 7,
    trait: 'empathy',
    reverse: true,
    theme: '梦境',
    title: '雾桥上丢钥匙的守门人',
    scene: '梦里你要赶在天亮前过桥，桥头一位白发守门人正蹲在浓雾里焦急地找掉了的铜钥匙。',
    options: [
      '蹲下陪他一起找，晚点过桥也行',
      '先帮着找一阵，顺便宽慰他别急',
      '帮找两分钟，快天亮时再动身',
      '停步问一句情况，帮瞄两眼就走',
      '说声路过没见着，抓紧先赶路过桥',
    ],
  },
  {
    id: 8,
    trait: 'order',
    reverse: true,
    theme: '象征',
    title: '阁楼箱里散落的星图',
    scene: '你在古旧阁楼翻出一箱没编页码的星图手稿，边角分别盖着日、月、星三种小印记。',
    options: [
      '按印记分类编号，理清顺序再细看',
      '先按日月星分三叠，逐叠翻着看',
      '先挑一种印记抽出来，顺着脉络翻',
      '粗略翻过一遍，看见喜欢的先细读',
      '随手抽张眼熟的先看，翻到哪算哪',
    ],
  },
  {
    id: 9,
    trait: 'sensitivity',
    reverse: true,
    theme: '直觉',
    title: '出门前突然断掉的红绳',
    scene: '正要出门见一位很重要的人，戴了很久的红绳手链啪一声断了，珠子滚了一地。',
    options: [
      '心头猛地一紧，一路都放不下这事',
      '心里泛起不安，赶紧换条饰品压惊',
      '捡齐珠子默念平安，深呼吸再出门',
      '愣一下觉得可惜，收进兜里就出发',
      '收好珠子当磨旧了，照常稳稳出门',
    ],
  },
  {
    id: 10,
    trait: 'imagination',
    reverse: true,
    theme: '梦境',
    title: '窗台上说谜语的白猫',
    scene: '梦里一只白猫蹲在窗台上，用谜语般的语气留给你一句没头没尾的话就跳走了。',
    options: [
      '拆解每个意象，拿它当故事开头',
      '记下这句谜语，琢磨它暗指什么',
      '顺手存进备忘录，留着偶尔回味',
      '醒来觉得有趣，洗漱完也就忘了',
      '当梦话没逻辑，笑笑翻篇不深究',
    ],
  },
  {
    id: 11,
    trait: 'social',
    reverse: false,
    theme: '直觉',
    title: '末班电车上的眼熟旅人',
    scene: '深夜电车轻轻晃动，斜对面拿旧怀表的乘客让你莫名眼熟，像在某场梦里打过照面。',
    options: [
      '戴回耳机看窗外，默默记下这感觉',
      '悄悄多瞧两眼，安稳坐着不打扰',
      '对上视线时轻点头，微笑打个照面',
      '顺口夸句怀表别致，试着开口搭话',
      '趁靠站走近聊起怀表，看能对上啥',
    ],
  },
  {
    id: 12,
    trait: 'empathy',
    reverse: false,
    theme: '象征',
    title: '旧书夹页里的匿名纸条',
    scene: '逛旧书店翻到一张陌生人夹着的纸条，上面只写着一句很丧的话，没有留下署名。',
    options: [
      '扫一眼原样夹回，合书接着逛店',
      '看罢夹回原处，觉得低谷得自己扛',
      '停下默读一遍，把纸条抚平夹好',
      '在背面画个小笑脸，留下一抹善意',
      '翻面写句暖心回信，盼对方能好受',
    ],
  },
  {
    id: 13,
    trait: 'order',
    reverse: false,
    theme: '梦境',
    title: '清晨醒来前的梦境碎片',
    scene: '清晨刚睁眼，昨晚那场很长的梦还留着几帧清楚的画面，床头刚好放着纸笔和手机。',
    options: [
      '翻个身任它散掉，留点余韵就好',
      '闭眼在脑里回放一圈，不动笔写',
      '抓起手机录段语音，想到哪说哪',
      '顺手记下几个关键词，留着慢慢看',
      '趁清醒标好日期，按时间线写全',
    ],
  },
  {
    id: 14,
    trait: 'sensitivity',
    reverse: false,
    theme: '梦境',
    title: '反复错过的码头末班船',
    scene: '连着两天梦见自己提箱跑到码头，眼看渡船刚解缆离岸，醒来时心跳还很快。',
    options: [
      '喝口水缓几秒，起床就抛到脑后',
      '当睡前熬夜太晚，洗把脸照常忙',
      '坐床边缓口气，等心跳慢慢平复',
      '一早心里发慌，老浮现开船那一幕',
      '焦急挂在心头半天，反复怕错过啥',
    ],
  },
  {
    id: 15,
    trait: 'imagination',
    reverse: false,
    theme: '灵性',
    title: '旧物摊上无名的月相铜镜',
    scene: '旧货摊角落摆着一面刻满藤蔓与月相的铜镜，摊主也说不清它原本是干什么用的。',
    options: [
      '掂量做工问价钱，只看实不实用',
      '看看尺寸和成色，盘算摆在哪合适',
      '摸摸藤蔓纹路，打听这工艺哪来的',
      '端详月相雕花，猜它原先有何用途',
      '盯着镜面脑补历任主人和旧秘密',
    ],
  },
  {
    id: 16,
    trait: 'social',
    reverse: true,
    theme: '象征',
    title: '月光集市的三人共占摊',
    scene: '逛夜市偶遇摆满铜铃和卡牌的小摊，摊主说凑齐三个人就能一起开一局共占。',
    options: [
      '直接招呼旁边路人，三两句攒局',
      '朝旁人递个眼神，笑着问要不要拼',
      '先站在摊前等等，凑够人就跟着玩',
      '靠边看别人抽完，自己不急着上桌',
      '摆手先站边上看，等清静再单抽',
    ],
  },
  {
    id: 17,
    trait: 'empathy',
    reverse: true,
    theme: '灵性',
    title: '许愿池边最后一枚硬币',
    scene: '你在山顶许愿池边只剩最后一枚硬币，身旁同行的小孩突然发现自己的硬币滚进了石缝。',
    options: [
      '把硬币直接让给他，看他开心就行',
      '把硬币递给他投，自己合掌默许',
      '拉他一块投这枚币，两个愿合着许',
      '先许完自己的愿，帮他挑颗小石子',
      '先投币许完自己愿，再顺口宽慰他',
    ],
  },
  {
    id: 18,
    trait: 'order',
    reverse: true,
    theme: '直觉',
    title: '没有路标的双岔林道',
    scene: '山间散步走到一处没有指示牌的岔路口，左边林荫更密，右边听得见清亮的水声。',
    options: [
      '开离线地图核对返程，算稳再走',
      '查清两条路去向，走稳妥那边',
      '看一眼大致方位，顺水声那边试试',
      '先往顺眼那头走几步，不对再折返',
      '收起手机，哪边风舒服就往哪拐',
    ],
  },
  {
    id: 19,
    trait: 'sensitivity',
    reverse: true,
    theme: '灵性',
    title: '骤雨前忽然安静的屋子',
    scene: '傍晚雷雨将至，窗外风停了一瞬，房间里安静得只剩挂钟滴答声，空气沉甸甸的。',
    options: [
      '胸口像压着片云，情绪一下翻涌',
      '心头闷得发慌，坐窗边看天色',
      '起身拉窗帘开盏暖灯，缓一缓神',
      '关窗放点轻音乐，接着忙手头事',
      '趁这会儿凉快清静，泡杯热饮听雨',
    ],
  },
  {
    id: 20,
    trait: 'imagination',
    reverse: true,
    theme: '直觉',
    title: '一天撞见三次的对称数字',
    scene: '今天从车牌号、咖啡取餐号到抬头看表，一连三次撞见同一组对称数字。',
    options: [
      '当它是宇宙暗号，临时定个小冒险',
      '查查数字寓意，顺便干件新鲜事',
      '拍下留作纪念，当成今天的好彩头',
      '心里暗笑真巧，过一会儿就忘了',
      '当普通概率巧合，该干嘛接着干嘛',
    ],
  },
];

export function scoreSpiritScenarios(answers: readonly number[]): Record<TraitKey, number> | null {
  if (answers.length !== spiritScenarios.length) return null;
  const result: Record<TraitKey, number> = {
    social: 0,
    empathy: 0,
    order: 0,
    sensitivity: 0,
    imagination: 0,
  };
  for (const [i, item] of spiritScenarios.entries()) {
    const answer = answers[i];
    if (!Number.isInteger(answer) || answer < 1 || answer > 5) return null;
    result[item.trait] += item.reverse ? 6 - answer : answer;
  }
  return result;
}
