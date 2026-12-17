// Relational synthesis engine for 1-card, 3-card (path), and 5-card (choice) tarot spreads.
// Pure offline logic grounded in Rider-Waite-Smith imagery and inter-card causality.

import type { SpreadId, TableRow } from './tarot-spreads';

type Energy = 'open' | 'structure' | 'inward' | 'stuck' | 'bound' | 'break';
type Domain = 'action' | 'order' | 'sight' | 'bond' | 'turn';
type Tempo = 'fast' | 'steady' | 'slow' | 'halted';
type Clarity = 'clear' | 'mixed' | 'foggy';
type ObstacleKind = 'fog' | 'drift' | 'rigidity' | 'clinging' | 'shock' | 'pace';

interface FaceMeta {
  readonly energy: Energy;
  readonly domain: Domain;
  readonly tempo: Tempo;
  readonly clarity: Clarity;
  readonly obstacleKind: ObstacleKind;
  readonly dailyJudgment: string;
  readonly presentAnchor: string;
  readonly obstacleAnchor: string;
  readonly actionAnchor: string;
  readonly originAnchor: string;
  readonly gainAnchor: string;
  readonly costAnchor: string;
}

interface CardProfilePair {
  readonly up: FaceMeta;
  readonly rev: FaceMeta;
}

const DOMAIN_LABEL: Record<Domain, string> = {
  action: '怎么动手、先做哪一件',
  order: '规矩、分工和条件',
  sight: '查清事实再做判断',
  bond: '精力分配和人际相处',
  turn: '外部变化和时机选择',
};

const CLEARING_CARDS = new Set([13, 16, 20]);
const RENEWAL_CARDS = new Set([0, 17, 19, 21]);

const faceProfiles: readonly CardProfilePair[] = [
  // 0 愚人
  {
    up: {
      energy: 'open',
      domain: 'action',
      tempo: 'fast',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天看两件事就够了：如果一个新想法只要花很少的时间或费用就能试出好坏，直接先试一次；如果有人催你签重承诺、却连具体条件都说不清，就学画里的小白狗，先低头看清脚下有没有坑。',
      presentAnchor: '手头还没背上沉重包袱，处在可以轻装试探的起点',
      obstacleAnchor: '步子迈得太轻，预算、时间或收尾这些具体条件还没核实',
      actionAnchor: '拿一个输得起的小尝试先走一步，靠真实反馈来调整方向',
      originAnchor: '想轻装开始一段新尝试，留出探索和试错的空间',
      gainAnchor: '轻松的试错空间和跳出老套路的新可能',
      costAnchor: '前期没有现成范本可抄，很多细节得边做边补',
    },
    rev: {
      energy: 'stuck',
      domain: 'action',
      tempo: 'halted',
      clarity: 'foggy',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天先看清自己迟迟不动手的原因：如果写得出具体的预算、工期或退路漏洞，先把那一条补齐；如果只是怕出糗、怕第一版不够好，反而该花最小成本先试一小步。',
      presentAnchor: '已经走到路口，却在想直接冲和怕踩空之间来回犹豫',
      obstacleAnchor: '准备有漏项，心里又放不开，结果一直迈不出脚',
      actionAnchor: '先逐条核对最容易忽略的时间、费用和退路，确认稳妥再出发',
      originAnchor: '怕走错一步不好收场，想先确认有退路再动身',
      gainAnchor: '趁早把平时容易跳过的准备工作和基本功补扎实',
      costAnchor: '容错率偏低，没查清退路就动手容易刚开头就返工',
    },
  },

  // 1 魔术师
  {
    up: {
      energy: 'open',
      domain: 'action',
      tempo: 'fast',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天判断事情顺不顺，看桌面上有没有做出实物就够了：只要材料、工具和人手已经凑齐七八成，别再添新点子，下午前先做出一个能拿给别人看的第一版。',
      presentAnchor: '手边的工具和条件已经凑齐，主动权在你自己手里',
      obstacleAnchor: '太想一个人把所有环节全包下来，忽略了配合和体力消耗',
      actionAnchor: '用好手边现成的条件，先做出一个看得见的第一版成果',
      originAnchor: '想发挥自己的本事并握住主动权，尽快做出实际成果',
      gainAnchor: '把已有的本事直接变成拿得出手的成果和口碑',
      costAnchor: '从构想到做成都要亲自盯着，没法甩手省力',
    },
    rev: {
      energy: 'structure',
      domain: 'action',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天翻一遍待办和已经答应别人的事：如果同时开了三四条线却没一件能交差，或者承诺说得比进度快，立刻停掉一条次要的事，先把最能证明实力的一小块做实。',
      presentAnchor: '手头摊开的事情太多，精力分在好几处，哪一头都还没成型',
      obstacleAnchor: '摊子铺得太散，嘴上答应的跑在了实际进度前面',
      actionAnchor: '先停掉多余的支线，挑一件最小的具体成果做实再往下谈',
      originAnchor: '怕一上手露怯或撑不起承诺，想先确认自己的底气够不够',
      gainAnchor: '挤掉虚浮的想法，把真能落地的核心本事练稳',
      costAnchor: '没法靠口头说辞过关，得花力气补齐原本绕过去的基本功',
    },
  },

  // 2 女祭司
  {
    up: {
      energy: 'inward',
      domain: 'sight',
      tempo: 'slow',
      clarity: 'foggy',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天遇到催你马上表态的场合，先看对方有没有把条件讲全：只要话里留了半截、关键数据或态度还不清楚，暂缓给死答复更稳妥，把观察到的言行反差记下来，过两天再看会清楚很多。',
      presentAnchor: '明面上露出来的只是一小半，背后还有没展开的考量',
      obstacleAnchor: '各方把真实想法藏得太深，谁都不先开口，事情悬在半空',
      actionAnchor: '先沉住气不急着表态，把最近留意的反常细节理顺再定',
      originAnchor: '想先把表面之下的实情看清，信息齐全后再做决定',
      gainAnchor: '看清表面热闹之下的真实情况，少走盲目弯路',
      costAnchor: '明面上的回应来得慢，得耐住一段还看不透明的等待',
    },
    rev: {
      energy: 'bound',
      domain: 'sight',
      tempo: 'halted',
      clarity: 'foggy',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天拿张纸把「亲眼看到的事实」和「自己心里猜的」分成两栏写出来：如果让你心烦的大多在猜测那一栏，先去问清缺的消息；如果事实栏里早就有漏洞，今天别再替它找理由。',
      presentAnchor: '心里已经觉得有些地方不对劲，但一直压着没去核实',
      obstacleAnchor: '把猜测当成事实，或者明明察觉有问题却怕麻烦顺手略过',
      actionAnchor: '把闷在心里的疑点拿到明面上问清楚，不再私下瞎猜',
      originAnchor: '受够了心里没底的猜疑，怕漏看藏在暗处的问题',
      gainAnchor: '把一直回避的疑点和误会说清楚，不再白费心思猜',
      costAnchor: '不能再凭感觉糊弄，得花精力逐条去核实细节',
    },
  },

  // 3 皇后
  {
    up: {
      energy: 'inward',
      domain: 'bond',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天看看手头的事和自己的状态：如果按现在的节奏做下去觉得踏实，就照旧每天添一点功夫，别被外头的催促打乱。顺手照顾好吃饭和睡眠，状态稳了，做事反而更顺。',
      presentAnchor: '基础和氛围正在慢慢变好，处在稳步积累成果的阶段',
      obstacleAnchor: '太图舒服或舍不得做减法，到了该取舍的时候下不了手',
      actionAnchor: '按规律的节奏每天持续投入，把基础和关系打理舒坦',
      originAnchor: '看重长期积累和舒服的生活状态，不想把日子过得紧绷',
      gainAnchor: '越往后越厚实的长期收获，以及温和舒服的相处氛围',
      costAnchor: '见效不靠一时冲刺，需要一直留出时间和耐心慢慢照料',
    },
    rev: {
      energy: 'stuck',
      domain: 'bond',
      tempo: 'slow',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天算一下自己的精力去向：过去三天里，你替别人操心、收拾残局花了多少时间，留给自己多少？如果一提某件事就发沉、想抱怨，先停掉一项额外付出，睡饱缓过来再说。',
      presentAnchor: '把精力都花在照顾别人上，轮到自己的事反而没力气了',
      obstacleAnchor: '精力透支攒出了怨气，或者一味迁就让安排越拖越散',
      actionAnchor: '先把向外消耗的精力收回来照顾好自己，再给松散的事定个期限',
      originAnchor: '人已经很累了，怕再掉进单方面付出的消耗里',
      gainAnchor: '重新守住休息和个人时间的界线，把精力养回来',
      costAnchor: '如果继续顺着惯性过度操心、不设上限，很快会累垮',
    },
  },

  // 4 皇帝
  {
    up: {
      energy: 'structure',
      domain: 'order',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天看一件事靠不靠谱，只核对三条有没有写明白：谁负责、什么时候交、做到什么算合格。三条都清楚，照着办能省一半口舌；只要缺一条，今天先把缺的那条白纸黑字定下来。',
      presentAnchor: '事情走到需要定规矩、分清职责的阶段，靠口头默契撑不住',
      obstacleAnchor: '条条框框卡得太死，或者对方寸步不让，把变通余地压没了',
      actionAnchor: '把分工、时间和底线写明白，照着约定一项项落实',
      originAnchor: '看重稳定、可控，希望分工和规则都清清楚楚',
      gainAnchor: '扎实的话语权、清楚的分工，以及不容易动摇的成果',
      costAnchor: '自由度较低，要扛实打实的期限和责任，少有随性空间',
    },
    rev: {
      energy: 'bound',
      domain: 'order',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天留意合作里最别扭的那条规矩：如果是自己管得太细、别人插不上手，主动松开一环；如果是该拍板时大家互相推，你先把自己的底线摆出来，立刻能看清谁真肯负责。',
      presentAnchor: '秩序有点乱——要么管得太死，要么关键事没人拍板负责',
      obstacleAnchor: '想死死控制和互相推责搅在一起，不合用的老规矩拖住了进度',
      actionAnchor: '先确认谁来拍板，把最容易起摩擦的那条死规矩改松或重写',
      originAnchor: '不想再被死规矩绑住，也不想陷在分工混乱里，想拿回主动权',
      gainAnchor: '松开早就不合身的旧管束，重新谈出更贴合实际的分工',
      costAnchor: '前期容易遇到推责和流程反复，自己不立底线就会一直内耗',
    },
  },

  // 5 教皇
  {
    up: {
      energy: 'structure',
      domain: 'order',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天遇到拿不准的流程或专业问题，别闷头自己试错：花十分钟查现行规定，或者问一位真做过一遍的前辈。只要对方讲得出具体步骤和避坑点，顺着成熟路子走最省力。',
      presentAnchor: '事情处在讲究规矩、流程和资质的常规轨道上',
      obstacleAnchor: '老规矩和门槛太重，新做法一时很难被周围人接受',
      actionAnchor: '摸清通行流程，借过来人的实战经验稳稳照章来做',
      originAnchor: '看重稳妥、合规，想走一条经过验证的可靠路子',
      gainAnchor: '现成的方法、体面的认可，以及少走弯路的稳定路径',
      costAnchor: '条条框框较多，步子要迁就既定流程，想改玩法阻力大',
    },
    rev: {
      energy: 'bound',
      domain: 'order',
      tempo: 'slow',
      clarity: 'mixed',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天听到「大家都这么做」时，先拿自己的真实情况对照一遍：如果这套老做法真能帮你省事，照用无妨；如果套在你身上处处别扭，今天就挑一小处换成更合用的办法。',
      presentAnchor: '照搬别人的模板已经不太合身，卡在顺从惯例和自己改之间',
      obstacleAnchor: '死抱不合时宜的老标准，力气都花在了应付形式和合群上',
      actionAnchor: '把旧做法逐条筛一遍，留下管用的底线，换掉别扭的模板',
      originAnchor: '不想再照抄别人的标准答案，看重独立判断和合身的做法',
      gainAnchor: '跳出不合身的旧框子，试出一套更贴合自己的灵活办法',
      costAnchor: '少了现成背书和周围人的顺口夸奖，前期得自己扛质疑和试错',
    },
  },

  // 6 恋人
  {
    up: {
      energy: 'break',
      domain: 'bond',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天判断一段合作或选择值不值得继续，别只看表面聊得开不开心，直接核对一条核心条件：双方对这件事的期待能不能对上？能对上就专心投入，不再两边摇摆。',
      presentAnchor: '来到明确立场、确认彼此想法合不合拍的关键路口',
      obstacleAnchor: '两边都各有吸引，舍不得彻底放掉另一头，结果精力分散',
      actionAnchor: '把你最看重的条件坦诚讲清，确认双方目标一致后干脆定下来',
      originAnchor: '看重打心底的认同和合拍，不愿勉强凑合',
      gainAnchor: '彼此同心的配合，以及选定立场后的踏实感',
      costAnchor: '认准这一边就得明确放弃另一边的退路和备选空间',
    },
    rev: {
      energy: 'stuck',
      domain: 'bond',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天回想最近一次让你觉得别扭的答应：看看当时是不是为了怕冷场或图省事，漏说了一个你其实很在意的条件。找个平静的时候把那句话补清楚，就能看出彼此到底合不合拍。',
      presentAnchor: '表面还在合作或相处，心里的期待其实已经错位、开始动摇',
      obstacleAnchor: '为了维持表面和气省掉了关键条件，勉强答应后互相消耗',
      actionAnchor: '把没说出口的顾虑和条件补上桌面，核清能不能按同一套约定来',
      originAnchor: '怕一时心软又答应了委屈自己的条件，想先把话讲明白',
      gainAnchor: '趁早把藏着的分歧摊开看清，省得以后深陷拉扯',
      costAnchor: '短期沟通摩擦偏多，不把条件谈实随时可能因为落差闹僵',
    },
  },

  // 7 战车
  {
    up: {
      energy: 'open',
      domain: 'action',
      tempo: 'fast',
      clarity: 'clear',
      obstacleKind: 'shock',
      dailyJudgment:
        '今天状态好不好，看你能不能专心攻下最要紧的那一件事：上午定好主目标后，把群消息和零碎杂活往后挪两小时；一旦发现半小时里切了好几次任务，马上把注意力拉回主线。',
      presentAnchor: '驾车人面前的两只兽各朝一边。目的地已经选好，眼下得让它们往同一处走',
      obstacleAnchor: '冲得太急，想一口气拿下，把需要沟通缓冲的环节硬碾了过去',
      actionAnchor: '把容易分心的杂事挪开，盯住眼下这一个目标集中做完',
      originAnchor: '看重效率和实实在在的进展，受够了拖延，想一口气做出结果',
      gainAnchor: '见效快、阶段成果清楚，能很快甩开拖延和停滞',
      costAnchor: '全程要高度专注、绷得比较紧，容易分身乏术或忽略旁人感受',
    },
    rev: {
      energy: 'stuck',
      domain: 'action',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天如果觉得忙得停不下来、却没什么实际进展，立刻停五分钟看看是不是两件事在互相抢时间：主动把次要的那项改期，比继续硬赶管用得多。',
      presentAnchor: '心里急着出结果，但几件事互相拉扯，忙半天却原地打转',
      obstacleAnchor: '两头都想抓、互相扯后腿，或者一味求快忘了留检查和刹车时间',
      actionAnchor: '先停一下把互相冲突的安排排清先后，把次要的一项改期再做',
      originAnchor: '心里憋着一股急劲，既怕选错路失控，又怕继续原地空转',
      gainAnchor: '理顺乱掉的先后顺序，学会先定准方向再发力，少做无用功',
      costAnchor: '短期阻力较多、很难一路顺风，按老习惯硬冲容易返工',
    },
  },

  // 8 力量
  {
    up: {
      energy: 'inward',
      domain: 'bond',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天遇到带火气的对话或难啃的难题，留意自己的第一反应：把急着反驳的那三秒咽下去，平心静气把最难说的话讲完整，僵局多半会松一点；硬顶只会让对方更防备。',
      presentAnchor: '事情虽然不好处理，但你手里有稳住局面、慢慢磨开的耐性',
      obstacleAnchor: '太习惯靠好脾气把摩擦自己咽下去，该亮明原则时显得太软',
      actionAnchor: '稳住脾气、放慢语速，用持久的耐心和清楚的底线一点点谈开',
      originAnchor: '看重长期耐力和情绪平稳，不想为了结果把自己逼得焦躁',
      gainAnchor: '真正稳得住场的底气，在复杂处境里赢得对方长久信任',
      costAnchor: '急不得，非常考验耐心和克制，只能一点点换松动',
    },
    rev: {
      energy: 'stuck',
      domain: 'bond',
      tempo: 'slow',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天留意一下自己的耐心还剩多少：如果一件小事就让你想发火，或者一直怀疑自己做不好，说明已经撑太久了。今天最实在的做法是卸下一块能延后或交出去的事，别再硬撑。',
      presentAnchor: '耐心和力气都快见底了，表面还在硬撑，心里已经很疲惫',
      obstacleAnchor: '在咬牙硬扛和自我怀疑之间来回晃，不肯求助让事情越做越累',
      actionAnchor: '先承认现在吃力，把能分出去或延后的一小块放手，缓口气再谈',
      originAnchor: '担心自己扛不住长期消耗，怕把最后一点心力也磨空',
      gainAnchor: '看清自己体力和情绪的真实上限，学会在透支前及时减负求助',
      costAnchor: '带着疲惫和暗火硬上很容易中途崩盘，得先把自身状态养稳',
    },
  },

  // 9 隐士
  {
    up: {
      energy: 'inward',
      domain: 'sight',
      tempo: 'slow',
      clarity: 'clear',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天试着把外界意见先放一边半小时：静下来重看你最初的打算，如果脚下这一步其实很清楚，就按自己的判断做；如果连第一步都没理清，先自己想透，外头的催促只会添乱。',
      presentAnchor: '处在躲开喧闹、自己安静复盘和沉淀的阶段',
      obstacleAnchor: '退得太深、琢磨太久，迟迟不愿回到人群里沟通和验证',
      actionAnchor: '留出不被打扰的时间重看初衷，先看清脚下这一步就够了',
      originAnchor: '看重心里明白和把事想透，不想被外头的热闹推着走',
      gainAnchor: '难得的清醒、专注和扎实积累，少受外界杂音干扰',
      costAnchor: '过程偏安静、反馈慢，很多判断得靠自己独自扛住',
    },
    rev: {
      energy: 'stuck',
      domain: 'sight',
      tempo: 'halted',
      clarity: 'foggy',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天检查一下自己是不是落进了两种极端：如果同一个念头在脑子里转了三遍还没新答案，马上找一位敢说真话的人聊十分钟；如果一直在用杂事填满日程，今晚空出二十分钟把躲着的事写明白。',
      presentAnchor: '要么一个人关起门来钻牛角尖，要么故意用忙碌躲开细想',
      obstacleAnchor: '闷头自己想、不听外部意见，或者一直逃避不肯直面核心问题',
      actionAnchor: '别再一个人来回反刍，找靠谱的局外人听听不同看法，直面问题',
      originAnchor: '既怕孤零零做错决定，又拧巴着不想轻易被人看穿',
      gainAnchor: '借别人的真实反馈打破死循环，把想法重新拉回现实',
      costAnchor: '如果继续固执闷想，盲区会越滚越大，得愿意开口问人',
    },
  },

  // 10 命运之轮
  {
    up: {
      energy: 'open',
      domain: 'turn',
      tempo: 'fast',
      clarity: 'mixed',
      obstacleKind: 'shock',
      dailyJudgment:
        '今天留意计划外冒出来的小变化——一条新消息、一个空档，或别人临时改了安排。别急着用旧日程把门关死，先看看这个变化是不是正好给原本卡住的事露了条缝。',
      presentAnchor: '外部环境正在起变化，原先僵住的地方开始松动',
      obstacleAnchor: '变化来得太快抓不稳节奏，或者光指望好运忘了扎牢基础',
      actionAnchor: '顺着已经变化的新条件重排计划，灵活抓住新露出的机会',
      originAnchor: '看重时机和转折，想借眼前的变化把僵住的局面转活',
      gainAnchor: '顺势而来的新机会和意料之外的助力，打开原本走不通的路',
      costAnchor: '外部波动大，计划没法一次定死，要随时准备跟着微调',
    },
    rev: {
      energy: 'bound',
      domain: 'turn',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天要是计划又被突发状况打断，先别忙着叹气或硬拧：看看这是纯属意外插曲，还是你已经踩过两回的老套路。意外插曲就用备选方案；老套路就趁今天换掉原来的应对方式。',
      presentAnchor: '正赶上不太顺的波折期，或者熟悉的老问题又绕回来了',
      obstacleAnchor: '突发变动打乱了节奏，自己又还在用吃过亏的老办法应对',
      actionAnchor: '分清哪些归自己管、哪些管不了，给易变环节留备选，换掉老反应',
      originAnchor: '受够了不受控制的反复折腾，想找个少波动、稳当点的落脚处',
      gainAnchor: '认出反复重演的老问题，提前补上防波动的备选方案',
      costAnchor: '短期难借外部东风，延期和变动概率高，要多留缓冲时间',
    },
  },

  // 11 正义
  {
    up: {
      energy: 'structure',
      domain: 'order',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天遇到需要拍板、分账或评判的事，拿同一套标准量两边：把各方承诺、实际付出和书面记录摆齐。只要事实和凭据站得住，照章办就心里踏实；要是标准本身偏了，先调平再定。',
      presentAnchor: '走到摆事实、看凭据、按实际投入来兑现的节点',
      obstacleAnchor: '标准卡得太死、寸步不让，把能商量的事谈成了硬辩论',
      actionAnchor: '收起情绪和偏心，按同一套标准逐项核清事实与分工',
      originAnchor: '看重公平透明和付出回报对等，不想留糊涂账',
      gainAnchor: '清清楚楚的约定和公道结果，以后站得住理、少扯皮',
      costAnchor: '容不得侥幸和人情通融，别人也会拿同样严的标准看你的交付',
    },
    rev: {
      energy: 'bound',
      domain: 'order',
      tempo: 'halted',
      clarity: 'foggy',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天下结论或签字前，先问自己两句：另一方的说法我听全了吗？条款和分工里有没有看着含糊、最后会让我吃暗亏的那一行？查清这两点再开口，能省掉后面翻旧账的大麻烦。',
      presentAnchor: '天平已经歪了，消息不对称，或者分工条款里藏着不划算的地方',
      obstacleAnchor: '标准前后不一、只听一面之词，或者明知条款吃亏却迟迟没点破',
      actionAnchor: '把没听全的那一半事实补问清楚，把不公平的条款摆出来重谈',
      originAnchor: '心里存着不平感，生怕再遇到偏心待遇和吃暗亏的糊涂账',
      gainAnchor: '趁早把藏在细节里的漏洞和不公平揪出来修补，不留后患',
      costAnchor: '前期容易遇到说法不一和推责摩擦，重要约定都得留文字凭据',
    },
  },

  // 12 倒吊人
  {
    up: {
      energy: 'inward',
      domain: 'turn',
      tempo: 'slow',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天碰到怎么使劲都推不动的事，别急着继续硬撞：先停手两小时，站到对方立场把同一件事重讲一遍。只要换完角度看到了之前漏掉的新条件，这段暂停就已经值回时间。',
      presentAnchor: '主动放慢步子，处在停一停、换个角度重看全局的阶段',
      obstacleAnchor: '观望太久、想法换了好几轮，却迟迟不肯落地迈出一步',
      actionAnchor: '先放下眼前的急切，站到另一边重算利弊，看到新缝隙再动',
      originAnchor: '愿意用短期慢一点换长远看清，不想顺着惯性盲目硬撞',
      gainAnchor: '跳出死胡同的新视角，省下大量白费力气的折腾',
      costAnchor: '短期看着进展偏慢，要顶住外头催促，先做出阶段性让步',
    },
    rev: {
      energy: 'stuck',
      domain: 'turn',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'rigidity',
      dailyJudgment:
        '今天拿一个简单问题检验你正在等的事：再多等七天，会出现什么你今天不知道的新消息吗？如果答案是「什么都不会变」，那就是白耗时间，今天就定好不再继续等的日期。',
      presentAnchor: '表面像在耐心等待，其实只是白耗时间，心里越等越委屈',
      obstacleAnchor: '把拖延当成忍耐，死守旧做法，或者没想清就赌气乱动',
      actionAnchor: '给这段等待定个截止日期，写清在等谁、等什么消息，到期没答复就换做法',
      originAnchor: '受够了悬而未决的煎熬，想抽身又怕之前等的时间白费',
      gainAnchor: '从长期被动干等里抽身出来，把时间主动权拿回手里',
      costAnchor: '最怕继续抱侥幸拖延或赌气乱动，得先承认旧的等法不管用了',
    },
  },

  // 13 死神
  {
    up: {
      energy: 'break',
      domain: 'turn',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天看看手头还在继续的旧安排：哪一件事如果今天停掉，你第一反应其实是松一口气，只是因为习惯才没动手？找出那一件，干脆做好交接或收尾，空出来后会轻快很多。',
      presentAnchor: '一个旧阶段已经自然走到头，该正式翻开下一页了',
      obstacleAnchor: '切得太急太猛，还没做好交接就把旧资源一把断干净',
      actionAnchor: '利落做好交接、归还或道别，不再给失效的旧事反复打补丁',
      originAnchor: '想彻底清理掉耗人的旧状态，宁可一阵不习惯也要正式翻篇',
      gainAnchor: '一次卸掉拖后腿的旧包袱，换来轻快清爽的新起点',
      costAnchor: '必须接受实实在在的告别和清零，过渡期会有一阵不适应',
    },
    rev: {
      energy: 'bound',
      domain: 'turn',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天留意自己是不是在替一件明显失灵的安排反复打补丁：如果修完这头漏那头，花的精力远大于实际价值，别再指望它自己变好，先停掉其中一个耗神环节就是转身。',
      presentAnchor: '旧做法早就不管用了，但舍不得松手，把告别拖成了长拉锯',
      obstacleAnchor: '舍不得之前投入过的时间精力，又怕空窗期，结果旧事一直挡着新路',
      actionAnchor: '挑一件只剩习惯还在撑着的旧安排先停掉，从小处开始松手',
      originAnchor: '明知该变却舍不得以前的心血，纠结怎么既及时止损又不觉得白费',
      gainAnchor: '一点点拆掉不管用的旧安排，每松开一处就多腾出一份余地',
      costAnchor: '继续犹豫拖延只会把热情磨光，得定下明确的止损时间才不被动',
    },
  },

  // 14 节制
  {
    up: {
      energy: 'structure',
      domain: 'order',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天看自己的状态稳不稳，就看快慢和松紧有没有留余地：如果一件事看着非此即彼、怎么选都极端，试着把两种做法各拿一小块配合跑半天，顺手又不累的那个比例就是答案。',
      presentAnchor: '处在温和磨合、慢慢摸出舒服节奏的稳步调整期',
      obstacleAnchor: '太求稳、事事折中，把关键重点磨平了，迟迟出不了突破',
      actionAnchor: '避开非黑即白，把两种做法各试一小块，找出能长久坚持的配比',
      originAnchor: '看重能长久坚持的平衡节奏，不想顾此失彼把自己逼太紧',
      gainAnchor: '稳当长久的运转节奏，把原本看似冲突的两头需求协调到一起',
      costAnchor: '见效比较温和，考验耐心和协调分寸，短期看不到猛冲式爆发',
    },
    rev: {
      energy: 'stuck',
      domain: 'order',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'drift',
      dailyJudgment:
        '今天翻一遍自己的时间表：是不是某件事占走了七成精力还没做完，把另一件要紧事挤到了角落？把跑过头的那一端主动减掉一点，比硬塞进更多任务更能让今天顺回来。',
      presentAnchor: '节奏和精力明显失衡，要么猛冲后泄气，要么两头撞车都没做实',
      obstacleAnchor: '用力过猛或者安排撞车，精力全耗在忽冷忽热的折腾里',
      actionAnchor: '先把用力过头的那一端往回减一点，重排先后并调平作息',
      originAnchor: '受够了顾此失彼和忽冷忽热，急着把跑偏的节奏拉回正轨',
      gainAnchor: '把过度透支的习惯摆出来改正，重新搭起能长期坚持的日常节奏',
      costAnchor: '如果继续猛冲硬熬很快就没后劲了，得先花心思把节奏压稳',
    },
  },

  // 15 恶魔
  {
    up: {
      energy: 'bound',
      domain: 'bond',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天抓住一个让你明知累却停不下来的瞬间——刷不停的消息、舍不得放的短期好处，或者怕落后的焦虑。对照画里其实很宽的铁链问自己一句：真是没得选，还是我自己舍不得那点甜头？',
      presentAnchor: '有具体的甜头、面子或旧习惯牵着你，看着离不开，其实很耗神',
      obstacleAnchor: '被眼前甜头、面子或怕吃亏的心理拴住，把顺手习惯当成没得选',
      actionAnchor: '老实算清眼前好处背后要付的代价，把最容易诱发老习惯的东西先挪远',
      originAnchor: '被眼前的筹码或安全感焦虑牵着走，怕一松手就丢掉既有好处',
      gainAnchor: '短期内很直接的现实好处、热度或看得见的筹码',
      costAnchor: '容易越陷越深，为了保住眼前好处不断退让底线、透支精力',
    },
    rev: {
      energy: 'break',
      domain: 'bond',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'shock',
      dailyJudgment:
        '今天如果对一个旧习惯或失衡的关系冒出「其实也没那么放不下」的想法，别只停在嘴上：趁今天头脑清醒，直接改掉一个顺手诱发它的环境细节，过两天有压力时才不容易走回头路。',
      presentAnchor: '原本牵着你的旧习惯正在松动，抽身换活法的空当已经出现',
      obstacleAnchor: '刚想改掉旧习惯时容易反复，一遇压力或孤单又想回头摸老套路',
      actionAnchor: '趁头脑清醒直接撤掉最顺手的诱因，把抽身变成具体规矩',
      originAnchor: '受够了被牵着鼻子走的憋屈，很想摘掉束缚、拿回自主权',
      gainAnchor: '挣脱长期耗神的绑定和坏习惯，重新找回轻松和主动权',
      costAnchor: '刚开始要扛住不习惯和短期好处变少，不能留半扇回头门',
    },
  },

  // 16 高塔
  {
    up: {
      energy: 'break',
      domain: 'turn',
      tempo: 'fast',
      clarity: 'clear',
      obstacleKind: 'shock',
      dailyJudgment:
        '今天如果原定安排突然生变、某层表面客气撑不住了，立刻盘点手里还站得住的钱、时间和可靠人手。把已经失效的前提直接划掉，在实地上重排，比花力气修一堵裂透的墙划算得多。',
      presentAnchor: '原本依赖的旧前提或脆弱安排正在破裂，问题一次全露出来了',
      obstacleAnchor: '突发变动打乱了原本的阵脚，慌乱里硬顶只会越救越乱',
      actionAnchor: '停止给已经行不通的旧前提投精力，盘清手里可靠的条件再重排',
      originAnchor: '察觉旧做法撑不住了，宁可一次把隐患摊开，也不愿活在假安稳里',
      gainAnchor: '一次清掉藏了很久的假象和坏结构，后面重搭起来更结实',
      costAnchor: '短期震动大，原计划和表面体面多半保不住，需要备好退路',
    },
    rev: {
      energy: 'bound',
      domain: 'turn',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天看看身边有没有一个「其实已经响过两回警报、你却一直凑合忍着」的小毛病：趁现在还能自己决定怎么修、花多大代价，直接摆上桌改掉，比等它自己塌下来省力得多。',
      presentAnchor: '问题其实早就冒头了，只是还在靠忍耐勉强维持，或刚过震荡正在收拾',
      obstacleAnchor: '塔顶已经被劈开，却还在反复修补同一处裂缝，拖着不肯大改',
      actionAnchor: '趁现在还能自己掌控，挑最脆弱的那一环直接动手修补',
      originAnchor: '怕大变动打乱现有盘子，想找动静更小又能补上漏洞的改法',
      gainAnchor: '把可能的大崩塌化成可控的局部修补，保住整体不散架',
      costAnchor: '最怕心软又凑合过去，不趁现在改掉病根，焦虑还会反复回来',
    },
  },

  // 17 星星
  {
    up: {
      energy: 'inward',
      domain: 'turn',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天留意一件让你重新觉得顺心、愿意多花二十分钟的小事：风波过后靠的是每天添一点功夫，不用急着一口气出大结果。只要今晚做完比昨天更踏实一分，方向就对了。',
      presentAnchor: '前阵子的混乱和消耗正在退去，心稳下来了，方向也清楚了些',
      obstacleAnchor: '把远方的期待想得太满，漏掉了眼前具体琐碎的执行步骤',
      actionAnchor: '护住重新亮起来的兴致，按看准的方向每天踏实添一点功夫',
      originAnchor: '看重长远盼头和心里舒坦，想选一条走得稳、有希望的路',
      gainAnchor: '风波后的元气恢复、清楚的方向感，以及越走越踏实的信心',
      costAnchor: '见效周期偏长，靠细水长流慢慢积累，前期要耐得住平淡',
    },
    rev: {
      energy: 'stuck',
      domain: 'turn',
      tempo: 'slow',
      clarity: 'mixed',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天要是觉得提不起劲、做什么都没回音，先看看你给自己定的目标是不是挂太高了：把目标降到今天下班前就能做完的一件小事，做完打个勾，就能把那点底气重新找回来。',
      presentAnchor: '疲惫盖过了盼头，迟迟听不见回音，让你开始怀疑值不值得继续',
      obstacleAnchor: '把标准定得太遥远，反衬得眼前没意思，一时没反馈就灰心',
      actionAnchor: '把目标调回这周够得着的高度，先恢复一件踏实的日常小习惯',
      originAnchor: '怕再次失望落空，很想先看到一点实打实的回音才安心',
      gainAnchor: '把悬在半空的期待拉回地面，改用够得着的实在节奏重新开始',
      costAnchor: '前期情绪容易起落，听不见回音就想放弃，得自己定小阶段目标',
    },
  },

  // 18 月亮
  {
    up: {
      energy: 'inward',
      domain: 'sight',
      tempo: 'slow',
      clarity: 'foggy',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天凡是让你心里发慌、又拿不出确凿根据的消息或猜测，一律先放一放：不做改不了的大决定、不凭感觉压重注，把最放不下的一两个疑点写清去查证，等看清了再定。',
      presentAnchor: '眼下情况还看不真切，传言、直觉和旧担忧混在一起',
      obstacleAnchor: '消息不透明加上情绪放大，没查清就跟着不安瞎猜或退缩',
      actionAnchor: '先别下重注，顺着能查证的事实一步步核实，疑点解开再拍板',
      originAnchor: '心里悬着隐忧，最怕消息不全踩进暗坑，想先看清底牌',
      gainAnchor: '练出在看不清时保持警觉和查证的习惯，不被表面客套迷惑',
      costAnchor: '前期不确定性高、容易反复猜疑内耗，很考验心理定力',
    },
    rev: {
      energy: 'break',
      domain: 'sight',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'fog',
      dailyJudgment:
        '今天拿已经查明的事实，逐条对照你前阵子最担心的几件事：被证实是虚惊的立刻划掉，不再吓自己；确实露了底的落差也照实记下，按真情况重排步骤，心里那块石头就能落地。',
      presentAnchor: '遮在前面的雾正在散开，原本含糊的疑点开始露出真相',
      obstacleAnchor: '真相已经露头，心里却还舍不得旧滤镜，迟迟不愿按实情调整',
      actionAnchor: '拿浮出水面的事实澄清旧猜测，照实面对并重定步调',
      originAnchor: '受够了模棱两可的猜心，宁可看清扎心的实情也要让石头落地',
      gainAnchor: '疑云散开后的踏实感，之后每一步都踩在确凿的事实上',
      costAnchor: '要面对未必顺耳的真相和落差，原先美好的想象会碎掉一部分',
    },
  },

  // 19 太阳
  {
    up: {
      energy: 'open',
      domain: 'turn',
      tempo: 'fast',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天适合把事情摆到明处说：你最近确实做成的一件事，或者心里正经想谈的条件，大方坦诚地讲出来，比拐弯试探有效得多。只要东西扎实经得起看，顺势往前走就行。',
      presentAnchor: '云散天明，局面敞亮好说话，做过的实事和诚意容易被看见',
      obstacleAnchor: '前景看着太顺而低估了细节风险，或者把底牌露得太早太满',
      actionAnchor: '大方亮出想法和做成的实绩，用直接坦诚的沟通敲定进展',
      originAnchor: '看重坦荡舒畅和清清楚楚的正面反馈，不想天天猜人心',
      gainAnchor: '清晰的正面回馈、好口碑，以及少弯绕的顺畅体验',
      costAnchor: '一切都在明面上藏不住敷衍，得靠真本事撑住这份敞亮',
    },
    rev: {
      energy: 'stuck',
      domain: 'turn',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天别因为结果来得比预期慢半拍就怀疑全部，也别在看着「稳了」时提前松劲：给快收尾的那件事补查一遍人名、日期和数字，守住最后一环，原本的好结果就不会打折。',
      presentAnchor: '整体方向依然明亮，只是见效慢半拍，或在最后关头冒出小插曲',
      obstacleAnchor: '太有把握而漏掉收尾检查，或者急着见结果把心态催躁了',
      actionAnchor: '把预期调平一点，给看着稳妥的安排补齐最后一道核对',
      originAnchor: '很想被看见和肯定，怕费了半天劲却在最后一步掉链子',
      gainAnchor: '稳稳保住原本向好的结果，同时补上细心收尾的硬功夫',
      costAnchor: '回报会比盼的晚到一点，中途要耐心处理几处琐碎核对',
    },
  },

  // 20 审判
  {
    up: {
      energy: 'break',
      domain: 'sight',
      tempo: 'fast',
      clarity: 'clear',
      obstacleKind: 'shock',
      dailyJudgment:
        '今天适合给一件拖了阵子的旧决定做一次清醒复盘：把当时不知道、现在已经清楚的新情况算进去，重新问自己一句「现在还会这么选吗」。只要答案变了，今天就可以正式调整。',
      presentAnchor: '处在复盘总结和阶段升级的关口，旧问题和新机会同时摊开',
      obstacleAnchor: '旧账翻得太细，对自己和别人都判得太严，反而迈不开步',
      actionAnchor: '把过往经验和教训整理成新标准，清醒回应眼前的新变化',
      originAnchor: '希望借这次选择真正上一个台阶，不再重复以前的老套路',
      gainAnchor: '把过去的积累和教训一起用起来，站上更清醒笃定的新台阶',
      costAnchor: '绕不开对旧问题和疏漏的正式清理，没法糊弄着直接翻页',
    },
    rev: {
      energy: 'stuck',
      domain: 'sight',
      tempo: 'halted',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天一旦发现自己又开始翻旧错骂自己，或者对早就听见的提醒装糊涂，立刻停下空懊恼：挑一处今天就能实际改动的小地方动手改掉，比在心里数落自己十遍管用。',
      presentAnchor: '早就听见该调整的信号，却困在自责旧错和拖延观望之间',
      obstacleAnchor: '揪着过去的失误反复责怪自己，或者明知该改却一拖再拖',
      actionAnchor: '停掉没用的自责，挑一处现在就能实际补救的地方立刻动手改',
      originAnchor: '背着过往的遗憾和顾虑，怕重演旧错，又怕自己还没准备好',
      gainAnchor: '跳出反复自责的内耗，把力气转回眼前能落地的具体修补',
      costAnchor: '继续犹豫回避很容易眼睁睁错过调整窗口，事后再追更费劲',
    },
  },

  // 21 世界
  {
    up: {
      energy: 'open',
      domain: 'action',
      tempo: 'steady',
      clarity: 'clear',
      obstacleKind: 'pace',
      dailyJudgment:
        '今天看一件快做完的事能不能真正圆满，就看你有没有做好收尾整理：写下两三条下次还想沿用的做法，认真做完交付与致谢，把这一段画上句号，再开下一件事就会轻松很多。',
      presentAnchor: '一段长期投入走到收官处，原本零散的环节渐渐对齐了',
      obstacleAnchor: '留恋已经跑顺的舒适区，或苛求十全十美迟迟不肯开始下一程',
      actionAnchor: '认真做好汇总、交接和经验整理，带着这套方法轻装开下一段',
      originAnchor: '看重有始有终、把事做完整，想把过往积累整合成体面成果',
      gainAnchor: '扎实完整的阶段圆满，把零碎经验整理成以后还能用的方法',
      costAnchor: '收官阶段需要耐心整理和交接，走完这一段也要面对再出发的适应期',
    },
    rev: {
      energy: 'structure',
      domain: 'action',
      tempo: 'slow',
      clarity: 'mixed',
      obstacleKind: 'clinging',
      dailyJudgment:
        '今天翻出那件做完八九成却一直挂在清单上的事：把剩下那最后一道手续、确认或道别单独列出来，先结清再开新事。这根线头没系牢，后面的新安排总会被它拽着。',
      presentAnchor: '大头早就做完了，偏偏卡在最后一步的手续、确认或道别上',
      obstacleAnchor: '快到终点时犯懒没收干净，或者这边还没落地就急着开新摊子',
      actionAnchor: '先忍住开新坑的冲动，把剩下的最后一步补齐、彻底做完再走',
      originAnchor: '觉得旧事总差半口气没做完，怕带着烂尾巴仓促开始下一段',
      gainAnchor: '把悬而未决的尾巴彻底补齐，改掉总差最后一步的毛病',
      costAnchor: '前期没什么新鲜感，重在耐着性子清尾巴、补齐漏掉的细节',
    },
  },
] as const;

function getMeta(row: TableRow): FaceMeta {
  const pair = faceProfiles[row.index];
  return row.reversed ? pair.rev : pair.up;
}

function cardTag(row: TableRow): string {
  return `「${row.name}」${row.position}`;
}

function synthesizePath(a: TableRow, b: TableRow, c: TableRow): string {
  const fa = getMeta(a);
  const fb = getMeta(b);
  const fc = getMeta(c);

  // 1. Diagnose the specific interaction between Present (A) and Obstacle (B)
  let abClause: string;
  if (fa.domain === fb.domain) {
    abClause =
      `现状位的${cardTag(a)}和阻碍位的${cardTag(b)}，都指向同一件事：${DOMAIN_LABEL[fa.domain]}。` +
      `现在的情况是${fa.presentAnchor}，但中间遇到的问题是${fb.obstacleAnchor}。两处拧在一起，事情就容易停在原地。`;
  } else if ((fa.energy === 'open' || fa.tempo === 'fast') && fb.obstacleKind === 'fog') {
    abClause =
      `现状位的${cardTag(a)}说明你很想马上动手：${fa.presentAnchor}。` +
      `但阻碍位的${cardTag(b)}提醒你眼前还看不透明：${fb.obstacleAnchor}。步子走得比了解情况更快，就容易踩空。`;
  } else if (
    (fa.energy === 'open' || fa.energy === 'break' || fa.tempo === 'fast') &&
    fb.obstacleKind === 'rigidity'
  ) {
    abClause =
      `现状位的${cardTag(a)}说明事情已经有了动静：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}却卡在规矩或标准上：${fb.obstacleAnchor}。有劲使不出来，力气都花在了和旧规定较劲上。`;
  } else if ((fa.energy === 'open' || fa.energy === 'structure') && fb.obstacleKind === 'clinging') {
    abClause =
      `现状位是${cardTag(a)}。${fa.presentAnchor}。` +
      `再看阻碍位的${cardTag(b)}：${fb.obstacleAnchor}。如果总在同一个地方返工，哪一项旧安排最值得改？`;
  } else if (fa.energy === 'structure' && (fb.obstacleKind === 'shock' || fb.obstacleKind === 'drift')) {
    abClause =
      `现状位的${cardTag(a)}说明你本来想按计划稳稳来：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}却带来了变数或分心：${fb.obstacleAnchor}。越想死守原计划，中间越容易乱。`;
  } else if (
    (fa.energy === 'inward' || fa.energy === 'stuck') &&
    (fb.obstacleKind === 'fog' || fb.obstacleKind === 'clinging')
  ) {
    abClause =
      `现状位的${cardTag(a)}显示节奏本来就慢：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}又加重了犹豫：${fb.obstacleAnchor}。迟疑越积越多，原本能解决的事反而让人越想越累。`;
  } else if (
    (fa.energy === 'inward' || fa.energy === 'stuck') &&
    (fb.obstacleKind === 'shock' || fb.obstacleKind === 'pace')
  ) {
    abClause =
      `现状位的${cardTag(a)}说明你自己还没完全站稳：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}又在外面催节奏：${fb.obstacleAnchor}。没缓过神就被推着走，步子自然发乱。`;
  } else if (fa.energy === 'bound' || fa.energy === 'break') {
    abClause =
      `现状位的${cardTag(a)}说明事情正处在拉扯或变化里：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}又添了一层阻力：${fb.obstacleAnchor}。该定下来的地方，因此反复摇摆。`;
  } else {
    abClause =
      `现状位的${cardTag(a)}说明眼下的处境是：${fa.presentAnchor}。` +
      `阻碍位的${cardTag(b)}则拦在关键处：${fb.obstacleAnchor}。这一处没解开，前面的条件就很难变成实际结果。`;
  }

  // 2. Causal precondition linking Obstacle (B) to Action (C) — mention each card once
  let bcClause: string;
  switch (fb.obstacleKind) {
    case 'fog':
      if (fc.energy === 'open' || fc.energy === 'structure' || fc.energy === 'break') {
        bcClause =
          `所以行动位的${cardTag(c)}不适合盲目硬上。先把没弄清的事实核对明白，再照着来做：${fc.actionAnchor}。这样每一步才踩得稳。`;
      } else {
        bcClause =
          `行动位的${cardTag(c)}顺势把节奏放慢了。情况还不明朗时，催着要答案反而更乱，不如先做这一步：${fc.actionAnchor}。`;
      }
      break;
    case 'rigidity':
      if (fc.energy === 'open' || fc.energy === 'break') {
        bcClause =
          `想让行动位的${cardTag(c)}起作用，得先把卡人的旧规矩或偏掉的标准调一调。条件说清后，再顺着去做：${fc.actionAnchor}。`;
      } else {
        bcClause =
          `面对前面的僵硬和失衡，行动位的${cardTag(c)}给的办法是把标准摆平。先看哪些旧做法已经不合用，再动手：${fc.actionAnchor}。`;
      }
      break;
    case 'clinging':
      bcClause =
        `先撤掉一项不再起作用的旧安排，腾出时间和精力，行动位的${cardTag(c)}就能派上用场：${fc.actionAnchor}。`;
      break;
    case 'drift':
      bcClause =
        `既然眼下精力已经被分散，行动位的${cardTag(c)}最忌同时开好几条线。先停掉互相抢时间的次要事，只盯住一件事来做：${fc.actionAnchor}。`;
      break;
    case 'shock':
      if (fc.energy === 'structure' || fc.energy === 'inward') {
        bcClause =
          `遇到突发变动或冲得太急时，行动位的${cardTag(c)}提醒你先稳住阵脚。别死抱原计划硬赶，先保住靠谱的条件，再调整：${fc.actionAnchor}。`;
      } else {
        bcClause =
          `既然原来的步调已经被打乱，行动位的${cardTag(c)}干脆让你换个排法。放下行不通的旧预期，直接从这里切入：${fc.actionAnchor}。`;
      }
      break;
    case 'pace':
      bcClause =
        `前面的问题出在节奏太急或期待错位。想让行动位的${cardTag(c)}见效，得先把快慢调匀，再按这步来做：${fc.actionAnchor}。`;
      break;
  }

  // 3. Whole-spread arc or polarity note (A <-> B <-> C)
  let arcClause = '';
  if ((CLEARING_CARDS.has(a.index) || CLEARING_CARDS.has(b.index)) && RENEWAL_CARDS.has(c.index)) {
    arcClause = '三张连起来看，得先清理旧问题，再开始新打算，顺序不能反。';
  } else if ((fa.energy === 'open' || fa.tempo === 'fast') && (fc.energy === 'inward' || fc.tempo === 'slow')) {
    arcClause = '开头很想快点出结果，最后却提示放慢半拍，说明现在先校准比一味赶进度更管用。';
  } else if ((fa.energy === 'inward' || fa.energy === 'stuck') && (fc.energy === 'open' || fc.tempo === 'fast')) {
    arcClause = '从前到后是由静转动的节奏：想得已经够久，解开中间的顾虑就可以直接动手。';
  } else if (!a.reversed && b.reversed && !c.reversed) {
    arcClause = '前后两张都是正位，只有中间这张是逆位，说明大方向和出路都还在，重点就是先解开中间这道结。';
  } else if (a.reversed && b.reversed && c.reversed) {
    arcClause = '三张牌都是逆位，说明眼下的阻力多半来自内部消耗。先减掉负担、理清旧事，比硬追大结果更实际。';
  } else if (
    (fa.domain === 'order' && (fc.domain === 'turn' || fc.domain === 'action')) ||
    (fc.domain === 'order' && (fa.domain === 'turn' || fa.domain === 'action'))
  ) {
    arcClause = '整组牌同时牵涉定规矩和顺变化：把底线写清楚，细节留出调整余地，事情就容易顺起来。';
  }

  return arcClause ? `${abClause}\n\n${bcClause}${arcClause}` : `${abClause}\n\n${bcClause}`;
}

function isHeavyCost(meta: FaceMeta, reversed: boolean): boolean {
  return (
    reversed ||
    meta.obstacleKind === 'clinging' ||
    meta.obstacleKind === 'shock' ||
    meta.obstacleKind === 'rigidity'
  );
}

function routeAlignment(origin: FaceMeta, gain: FaceMeta): number {
  let score = 0;
  if (origin.domain === gain.domain) score += 2;
  if (origin.energy === gain.energy) score += 1;
  if (origin.tempo === gain.tempo) score += 1;
  return score;
}

function describeRouteTension(
  label: 'A 路' | 'B 路',
  gainRow: TableRow,
  costRow: TableRow,
  gainMeta: FaceMeta,
  costMeta: FaceMeta,
): string {
  const sameDomain = gainMeta.domain === costMeta.domain;
  if (sameDomain) {
    return (
      `${label}的收获位是${cardTag(gainRow)}，代价位是${cardTag(costRow)}，两张都落在「${DOMAIN_LABEL[gainMeta.domain]}」上。` +
      `这边的好处是${gainMeta.gainAnchor}；代价在于${costMeta.costAnchor}。好处和难处连在一起。`
    );
  }
  if (
    (gainMeta.energy === 'open' || gainMeta.tempo === 'fast') &&
    (costMeta.obstacleKind === 'fog' || costMeta.obstacleKind === 'shock')
  ) {
    return (
      `${label}的收获位是${cardTag(gainRow)}，好处在于${gainMeta.gainAnchor}。` +
      `代价位的${cardTag(costRow)}提醒风险藏在变数或没看清的地方：${costMeta.costAnchor}。选这边要提前留好退路。`
    );
  }
  if ((gainMeta.energy === 'open' || gainMeta.tempo === 'fast') && costMeta.obstacleKind === 'rigidity') {
    return (
      `${label}的收获位是${cardTag(gainRow)}，好处在于${gainMeta.gainAnchor}。` +
      `代价位的${cardTag(costRow)}对应规矩和限制：${costMeta.costAnchor}。想要这份好处，得先接受相应的约束。`
    );
  }
  if ((gainMeta.energy === 'inward' || gainMeta.energy === 'structure') && costMeta.obstacleKind === 'pace') {
    return (
      `${label}的收获位是${cardTag(gainRow)}，偏向稳当：${gainMeta.gainAnchor}。` +
      `代价位的${cardTag(costRow)}主要花在时间和耐心上：${costMeta.costAnchor}。急不得，但少大起大落。`
    );
  }
  return (
    `${label}的收获位是${cardTag(gainRow)}，好处在于${gainMeta.gainAnchor}。` +
    `代价位的${cardTag(costRow)}说明要面对：${costMeta.costAnchor}。`
  );
}

function synthesizeChoice(
  origin: TableRow,
  aGain: TableRow,
  aCost: TableRow,
  bGain: TableRow,
  bCost: TableRow,
): string {
  const fo = getMeta(origin);
  const fab = getMeta(aGain);
  const fac = getMeta(aCost);
  const fbd = getMeta(bGain);
  const fbe = getMeta(bCost);

  // 1. Origin anchor
  const originPart = origin.reversed
    ? `出发点抽到${cardTag(origin)}，说明你眼下${fo.originAnchor}。这张牌是逆位，代表心里还带着紧绷或犹豫，比对两条路之前，先把最不能让步的条件想明白。`
    : `出发点抽到${cardTag(origin)}，说明你做这个决定时，${fo.originAnchor}。`;

  // 2. Route A and Route B internal gain/cost dynamics
  const routeAPart = describeRouteTension('A 路', aGain, aCost, fab, fac);
  const routeBPart = describeRouteTension('B 路', bGain, bCost, fbd, fbe);

  // 3. Comparative judgment: alignment with origin + cost asymmetry + clash check
  const alignA = routeAlignment(fo, fab);
  const alignB = routeAlignment(fo, fbd);
  const heavyA = isHeavyCost(fac, aCost.reversed);
  const heavyB = isHeavyCost(fbe, bCost.reversed);
  const aCostClashesOrigin =
    fac.domain === fo.domain && (aCost.reversed || fac.obstacleKind === 'clinging' || fac.obstacleKind === 'rigidity');
  const bCostClashesOrigin =
    fbe.domain === fo.domain && (bCost.reversed || fbe.obstacleKind === 'clinging' || fbe.obstacleKind === 'rigidity');

  let comparePart: string;
  if (alignA > alignB) {
    comparePart =
      '对照出发点来看，A 路的收获更贴合你眼下最看重的方向。' +
      (aCostClashesOrigin
        ? `不过 A 路的代价正好撞在你最在意的地方（${DOMAIN_LABEL[fo.domain]}），选 A 前必须先把这一处谈清楚。`
        : '只要你能接受 A 路对应的那份辛苦，选 A 会更顺心意。') +
      'B 路给的是另一种收获，适合在你更想避开 A 路的难处、宁可承担 B 路成本时选用。';
  } else if (alignB > alignA) {
    comparePart =
      '对照出发点来看，B 路的收获更贴合你最初的想法。' +
      (bCostClashesOrigin
        ? `但 B 路的代价也正好踩在你敏感的地方（${DOMAIN_LABEL[fo.domain]}），选 B 前要先把这一处留足余地。`
        : '只要你能承担 B 路对应的投入，选 B 会更合初衷。') +
      'A 路偏向另一边的好处，适合当你更想避开 B 路的麻烦、改去争取 A 路收获时再选。';
  } else if (heavyA && !heavyB) {
    comparePart =
      '两条路各有好处，真正的差别在代价轻重。A 路的难处更容易带来长期摩擦或大消耗，B 路主要是多花点时间和耐心。' +
      '如果手头精力足、特别想要 A 路的收获，可以考虑 A；眼下更想稳妥省力，B 路好上手得多。';
  } else if (heavyB && !heavyA) {
    comparePart =
      '两条路各有好处，差别主要在代价轻重。A 路多半是时间和耐心的常规付出，B 路则带着更明显的风险或长期消耗。' +
      '如果现在精力有限、想走稳一点，A 路更容易承受；如果冲着 B 路的收获去，得先留好后手。';
  } else if (heavyA && heavyB) {
    comparePart =
      '两条路的代价都不算轻，说明眼下没有一条轻松占全便宜的路。' +
      '做决定时别只看哪边听着好听，直接把两份辛苦摆在一起比：接下来两三个月里，A 路的难处和 B 路的难处，哪一种你更有精力扛下来？';
  } else if (fab.tempo === 'fast' && fbd.tempo !== 'fast') {
    comparePart =
      '这两条路的核心差别在快慢：A 路见效更快，B 路更偏稳步积累。' +
      '看看你现在更缺的是尽快有进展，还是走得更安稳，选哪边就会清楚很多。';
  } else if (fbd.tempo === 'fast' && fab.tempo !== 'fast') {
    comparePart =
      '这两条路的核心差别在快慢：A 路偏稳步积累，B 路更容易较快看到动静。' +
      '对照你接下来能腾出的时间和精力，选更配得上当前节奏的那一边。';
  } else {
    comparePart =
      '两条路没有绝对的高下，本质上是用不同的付出换不同的结果。' +
      '回头对照出发点想一遍：A 路和 B 路的代价里，哪一份你现在承担起来更不勉强，就优先选哪一条。';
  }

  return [originPart, routeAPart, routeBPart, comparePart].join('\n\n');
}

export function synthesizeTable(spreadId: SpreadId, rows: readonly TableRow[], silent = false): string {
  if (process.env.NEXT_PUBLIC_TOY_BUILD === '1' || silent) {
    if (spreadId === 'one') return '把「'+rows[0].theme+'」放回你心里的问题：有哪些亲身经历支持这个联想？';
    if (spreadId === 'path') {
      const [present,block,move]=rows;
      return '把三张牌连起来看。先从「'+present.theme+'」回想一件实际发生的事，再借「'+block.theme+'」分清已知和猜测。最后看看「'+move.theme+'」：你想试哪一步，又打算怎样判断它有没有帮助？';
    }
  }
  const hasMinor = rows.some(row => row.index >= faceProfiles.length);
  if (spreadId === 'choice') {
    const [origin, aGain, aCost, bGain, bCost] = rows;
    if (!origin || !aGain || !aCost || !bGain || !bCost) return '';
    if (process.env.NEXT_PUBLIC_TOY_BUILD !== '1' && !silent) {
      if (!hasMinor) return synthesizeChoice(origin, aGain, aCost, bGain, bCost);
      const route = (label: string, gain: TableRow, cost: TableRow) =>
        `${label} 路用${cardTag(gain)}看收获：${gain.meaning} 用${cardTag(cost)}看代价：${cost.meaning}`;
      return [`出发点是${cardTag(origin)}。${origin.meaning}`,route('A',aGain,aCost),route('B',bGain,bCost)].join('\n\n');
    }
    return [
      '出发点是'+cardTag(origin)+'。'+origin.inPlace,
      '想到 A 时，把'+cardTag(aGain)+'的「'+aGain.theme+'」和'+cardTag(aCost)+'的「'+aCost.theme+'」放在一起看。你期待的是哪项收获？为了它，你愿意投入多少？',
      '再想想 B。'+cardTag(bGain)+'对应「'+bGain.theme+'」，'+cardTag(bCost)+'对应「'+bCost.theme+'」。哪些好处已经有事实支持？哪项付出还要问清楚？',
      '如果两边都能小试一次，你想先试哪边？看到什么变化，你才愿意继续？',
    ].join('\n\n');
  }
  if(hasMinor){
    const describe=(r:TableRow)=>`${cardTag(r)}提醒你，${r.meaning}`;
    if(spreadId==='one')return rows[0].action;
    if(spreadId==='path'){
      const [present,block,move]=rows;
      const suitOf=(r:TableRow)=>Math.floor((r.index-faceProfiles.length)/14);
      const nextChecks=[
        '先挑一件能亲手做完的小事，做过再看阻力还在不在。',
        '留心一次真实的回应，看看刚才担心的事有没有发生。',
        '把还在猜测的那一点问清楚，再决定要不要照原样继续。',
        '给下一步留出实际需要的时间或费用，再看还缺什么。',
      ];
      const link=move.index<faceProfiles.length?'':nextChecks[suitOf(move)];
      return `现状位的${describe(present)}\n\n阻碍位的${describe(block)}\n\n行动位是${cardTag(move)}。${link}${move.action}`;
    }
  }
  if (spreadId === 'one') {
    const first = rows[0];
    if (!first) return '';
    return getMeta(first).dailyJudgment;
  }
  const [a, b, c] = rows;
  if (!a || !b || !c) return '';
  return synthesizePath(a, b, c);
}
