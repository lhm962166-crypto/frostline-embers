const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, WidthType, BorderStyle, ShadingType,
  Header, Footer, PageNumber, ExternalHyperlink
} = require(path.join(process.cwd(), '.docx-build-deps', 'node_modules', 'docx'));

const OUT = path.join(process.cwd(), '原神周本与大世界首领战斗机制调研报告.docx');
const navy = '17263D', blue = '233B5B', gold = 'D5A743', pale = 'F2F5F8', ink = '263449', muted = '64748B';
const border = { style: BorderStyle.SINGLE, size: 4, color: 'D5DCE5' };
const cellMargins = { top: 90, bottom: 90, left: 110, right: 110 };
const p = (text, opts={}) => new Paragraph({ children: [new TextRun({ text, font: 'Microsoft YaHei', size: 21, color: ink, ...opts.run })], spacing: { after: 120, line: 330 }, ...opts });
const h1 = text => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: 'Microsoft YaHei', bold: true, color: navy, size: 31 })], spacing: { before: 260, after: 150 } });
const h2 = text => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: 'Microsoft YaHei', bold: true, color: blue, size: 25 })], spacing: { before: 220, after: 100 }, keepNext: true });
const labelLine = (label, text) => new Paragraph({ children: [new TextRun({ text: label, bold: true, color: blue, font: 'Microsoft YaHei', size: 20 }), new TextRun({ text, font: 'Microsoft YaHei', size: 20, color: ink })], spacing: { after: 70, line: 300 } });
const bullet = text => new Paragraph({ children: [new TextRun({ text: '• ' + text, font: 'Microsoft YaHei', size: 20, color: ink })], indent: { left: 250, hanging: 170 }, spacing: { after: 70, line: 300 } });
const weekly = [
  ['风魔龙（Stormterror / Dvalin）', '先压低护盾槽；护盾归零后首领坠落，攀上颈部攻击弱点。后段平台会持续受污染，玩家要借风场转移到安全平台。', '优先处理可见护盾/弱点；坠落时集中输出；地面变色或裂纹扩散时提前换台，不要贪最后一套。', '把“打破防御→短暂硬直→移动场地”串成一条清楚的循环。', '[S2][S3]'],
  ['北风的王狼·奔狼的领主（Lupus Boreas）', '近战爪击、冲刺与冰风范围技交替；血量下降后转入更激进的阶段，场地边缘也会被大范围攻击覆盖。', '观察狼的起步方向，横向闪避冲刺；在扑击和范围技收招时反击，保留体力应对第二阶段。', '首领可用身体朝向和蓄势动作提示攻击方向，阶段切换需改变节奏。', '[S1][S2]'],
  ['公子（Childe / Tartaglia）', '三种战斗形态逐步升级：弓形态远程点名，雷/水双刃近身追击；命中会附加「断流」，随后追加追击或范围伤害。', '贴身时留出横向闪避空间；被标记后先拉开或等待清除窗口；鲸形大招看地面/镜头预警及时离开。', '用形态切换改变距离压力，并让“被标记”成为下一招的可读前置。', '[S5]'],
  ['若陀龙王（Azhdaha）', '踩踏、尾扫、地面震击与元素喷发组合；转换元素阶段时，攻击范围与持续地面危险会改变。被元素标记后持续受伤，护盾可显著降低惩罚。', '转阶段时停止贴身输出；标记出现后拉开并用护盾/减伤扛过持续伤害；震地看冲击波节奏跳跃或闪避。', '阶段变化要同时改变攻击属性、场地压力和玩家的防守选择。', '[S7]'],
  ['「女士」（La Signora）', '冰形态与火形态两阶段；严寒/炎热环境计量条持续累积。转阶段有护茧，后半会施放火龙卷并留下高压区域。', '靠近场边装置解除环境压力；护茧阶段先清除核心；火龙卷出现后贴边跑位并等待结束，别在场地中央硬拼。', '把环境计量做成持续压力，但给玩家能看懂、可主动操作的缓解点。', '[S6]'],
  ['祸津御建鸣神命（Magatsu Mitake Narukami no Mikoto）', '先以雷刀/分身连招试探；进入「恶曜影向天魔」后大幅提速并压制能量。终结技阶段生成可交互的保护物，错误应对可能被重击。', '分身阶段先找出真身再输出；留意终结招提示，及时打破/交互保护物并进入护罩；大招后把握硬直。', '识别真目标、管理资源与强制防御检查结合，能让机制胜过纯数值。', '[S8]'],
  ['正机之神（Shouki no Kami）', '上半场由新型虚空终端支援，地面机关与元素攻击轮换；下半场首领带护盾，玩家收集能量块为终端充能，用终端破盾并打断终结招。', '先辨认地面机关危险区；拾取能量块、对准首领使用终端；终结招读条时优先打断，不要只顾输出。', '战场装置能让玩家主动改变 boss 状态，避免把阶段战做成纯躲避。', '[S9]'],
  ['阿佩普的绿洲守望者（Guardian of Apep’s Oasis）', '第一阶段常规输出；第二阶段保护绿洲之心，成波处理来袭敌人；第三阶段躲避全场冲击波，绿色保护罩提供安全区。', '清波时按威胁优先击杀敌人；最后阶段跟随保护罩移动，先存活再补输出。', '用“守点波次”打断单体 boss 的节奏，再用安全区移动检查读图能力。', '[S10]'],
  ['吞星之鲸（All-Devouring Narwhal）', '鲸体潜入/跃出并以圆形落点提示；蓄积能量后吞入角色，转入影子敌人护盾阶段。场上可打的能量目标推动阶段进度。', '落点离开圆圈；影子阶段优先破盾。芒性/荒性攻击可显著处理特殊阶段，回到鲸体后抓住短暂输出窗口。', '用“主 boss 与副阶段切换”带来不同战斗目标，避免招式只是同一血条换色。', '[S11]'],
  ['仆人（The Knave / Arlecchino）', '近身镰刃与远距火焰招式交错；「生命之契」改变治疗结果，清除契约后重击可获得强化并打断首领。第二阶段扩大火焰范围和追击压力。', '看懂契约状态：先治疗清除，再用重击把强化转成反制；大范围火焰攻击优先跑出标记区。', '让玩家自己触发反制资源，成功后给出打断与伤害窗口，形成攻防博弈。', '[S12]'],
  ['侵蚀源焰之主（Lord of Eroded Primal Fire）', '首领被虚空护幕保护时难以正常造成伤害；夜魂攻击对护幕计数效率更高。护幕破坏后出现可集中攻击的失衡窗口。', '别在护幕完整时空转爆发；按首领蓄力阶段优先破幕，确认硬直后再交高伤技能。', '限制爆发时机，让机制反制决定输出效率，而非只靠面板。', '[S14]'],
  ['「博士」·超越常理之主（Il Dottore / Exalted Master of the Heretical Path）', '前段通过封闭/缩小的场地与元素方块压缩走位；后段加入红色地面波、交叉光束及侧边装置。装置与计量槽构成阶段目标，完成后才能进入明显输出窗。', '边走边读地面波方向；优先处理侧边装置，躲过扫屏攻击后再推进目标槽。', '把场地几何变化作为二阶段升级，让同一套攻击因空间变化而产生新解法。', '[S13]'],
  ['「博士」（The Doctor）', '这一周本与 Il Dottore 是不同挑战。攻略资料显示其招牌压力来自“规则提示/异常场域”：指令窗口要求玩家停步、转向或避开特定区域，违规会触发惩罚与追击。', '战斗时看清屏幕指令再输入动作；先确认安全区/异常点，再在规则窗口结束后反攻。不同难度可能调整指令顺序。', '把注意力和操作抑制加入战斗，但提示必须清晰且失败惩罚可恢复。', '[S16]'],
  ['门前之局（The Game Before the Gate）', '棋盘格逐格预警；双棋子首领的冲锋与攻击互相影响。引导国王冲击棋子可创造局部破绽，后段要同时处理国王与皇后，过早击杀单侧可能触发复归。', '先看棋盘亮格再走位；利用士兵/棋子改变冲锋路径；平衡两名首领生命，不要把全部伤害压在一边。', '棋盘与首领同属一套规则，位置决策和目标选择都能改变招式结果。', '[S15]']
];

const worldGroups = [
  {title:'一、元素核心与植物型首领', rows:[
    ['无相之风（Anemo Hypostasis）','核心暴露窗口与风系范围招交替；濒死时升空生成风晶球并尝试恢复生命。','捡取上升气流收集风晶球，避免回血；核心收起时不要空交爆发。','[S3][S25]'],
    ['无相之雷（Electro Hypostasis）','核心只在收招后暴露；濒死时生成复苏棱镜，进入限时恢复阶段。','用非雷元素快速打掉棱镜，保留爆发处理最后一轮。','[S3][S25]'],
    ['无相之冰（Cryo Hypostasis）','冰壳阶段有霜果与旋转冰轮；低血量进入冰盾恢复阶段。','用蓄力重击把霜果打回冰盾，赶在倒计时前破盾。','[S3][S25]'],
    ['无相之岩（Geo Hypostasis）','立柱隔离首领；核心攻击窗口很短，低血量要处理复苏柱。','双手剑/岩伤/钝击快速拆柱；站在被攻击柱附近应对震波，末段预留拆柱时间。','[S3][S25]'],
    ['无相之火（Pyro Hypostasis）','火盾阶段反复点燃；熄灭后进入短暂核心窗口，末段复燃棱镜。','先用水元素高频熄盾；火盾归零后集中爆发，末段继续用水破棱镜。','[S3][S25]'],
    ['无相之水（Hydro Hypostasis）','水滴兼具攻击与治疗；首领在核心暴露与水形攻击之间切换。','及时击杀靠近核心的治疗水滴；不要让其返回，否则会恢复生命。','[S3][S25]'],
    ['无相之草（Dendro Hypostasis）','核心进入净化/复苏阶段时释放三枚愈疗草芯；净化度决定是否回血。','草元素激活草芯，雷元素加速净化；持续检查进度条，别把所有输出都留到最后。','[S18]'],
    ['急冻树（Cryo Regisvine）','根部/花冠弱点交替；旋转冰束、落冰与冰霜范围攻击形成节拍。','先破根部核心争取倒地；倒地后打花冠，起身前离开大范围攻击线。','[S17]'],
    ['爆炎树（Pyro Regisvine）','根部与花冠核心轮换；火焰护核需先打灭，头部倒下后暴露弱点。','水元素优先处理火核；利用倒地期集中输出，留意起身时的冲击波。','[S17]'],
    ['掣电树（Electro Regisvine）','核心在根部和花冠间移动；电蕊/花蕊会产生场地压力并改变阶段。','按当前弱点转火；用非雷元素处理可破坏的蕊，避开直线电束与交叉电场。','[S17]'],
    ['纯水精灵（Oceanid）','不直接承受大部分攻击，而是分波召唤水之幻形；部分平台会下沉。','每波优先击杀有高威胁的幻形，观察地面下沉提示；准备应对冻结/持续水伤。','[S3][S25]'],
    ['雷音权现（Thunder Manifestation）','锁定玩家后连续追击，飞行与折返招式覆盖大范围；被雷标记会引来额外攻击。','利用横向闪避打断追踪角度；保持持续输出方式，避免依赖需要长时间站桩的技能。','[S3][S25]'],
    ['水形幻人（Hydro Tulpa）','本体免疫水伤；生成半幻人吸收后强化，召唤物会增加场上压力。','使用非水元素输出；优先击杀半幻人，阻止其被吸收并降低强化阶段持续时间。','[S19]']
  ]},
  {title:'二、兽类、龙蜥与移动型首领', rows:[
    ['古岩龙蜥（Primo Geovishap）','快速近战与元素喷吐交替；「原岩喷吐」形成高伤直线/扇面。','护盾可反弹喷吐伤害；看到蓄力提示就架盾或离开正面，不要在喷吐中贪刀。','[S3][S25]'],
    ['风蚀沙虫（Setekh Wenut）','大量时间潜入地下，短暂露头后移动；后段生成风蚀弹并尝试蓄力。','跟踪露头位置提前站位；元素攻击风蚀弹可破招，破招后把握倒地窗口。','[S3][S25]'],
    ['翠翎恐蕈（Jadeplume Terrorshroom）','受雷/火影响累积激化/燃烧状态；蓄能后冲刺、跳击或进入瘫痪。','雷会推动激化量表但加快强攻，火会改变状态；利用失衡窗口输出，别在蓄力末段贴脸。','[S3][S25]'],
    ['铁甲熔火帝皇（Emperor of Fire and Iron）','双角/甲壳为火元素防护，正面攻击与火焰喷发覆盖近中距离。','水元素快速破坏火角/护层；防护被破后攻击头部弱点，起身时拉开。','[S3][S25]'],
    ['千年珍珠骏麟（Millennial Pearl Seahorse）','胸前异海珍珠提供强抗性；低血量转入空中阶段并生成共鸣珊瑚珠。','优先打破共鸣珠以拆除珍珠并令其坠落；落地后集中输出，躲避雷环扩散。','[S21]'],
    ['贪食匿叶龙山王（Gluttonous Yumkasaur Mountain King）','吞食烈焰花蕊后吐出爆炸果实；吃下未点燃果实会强化，吃下被点燃果实会失衡。','先用火元素点燃场上的果实，再诱导首领吞食；利用眩晕窗口集中伤害。','[S24]'],
    ['金焰绒翼龙暴君（Goldflame Qucusaur Tyrant）','进入金焰/飞行状态并展开火焰护层，空中攻击与落点爆发扩大安全区压力。','水元素优先破火盾；看到俯冲落点提前离开，破盾坠地后抓输出窗口。','[S3][S25]'],
    ['隐山猊兽（Solitary Suanni）','风与水形态/云气技能交替，召集灵气后出现可反应的能量球。','观察当前聚气元素；在能量球阶段用匹配元素触发扩散/冻结等反应打断，争取失衡。','[S3][S25]'],
    ['深海龙蜥之群（Bathysmal Vishap Herd）','两只龙蜥交替压迫；攀墙阶段以远程弹幕支援，能量吸取会惩罚近身。','先拆掉攀附墙体中断弹幕；避免被能量球命中，掌握双目标切换时机。','[S3][S25]'],
    ['熔岩龙像（Lava Dragon Statue）','热能/熔融状态改变招式形态；火焰场与喷吐持续逼迫离开危险区。','注意热量与形态变化；对其进入更易受伤的失衡/冷却窗口集中输出，避免站在熔岩区。','[S23]'],
    ['缚潮者（Wavebinder）','勇气值满后进入「英勇」状态，攻击更凶且全抗性大幅提高；状态持续消耗勇气值。','持续施加雷伤或雷系星辉反应压低勇气值，让它更早退出强化态；别在高抗阶段交大招。','[S32]'],
    ['漂雪守刃（Guardian Blade of Drifting Snow）','半血附近进入冰棺；若未及时破坏会回复生命并追加落冰/冰刃。','先用星辉反应使冰棺变脆，再用雷/风/火快速打破；成功后趁失衡窗口输出。','[S33]'],
    ['异形翼狮（Chimeric Winged Lion）','雷护幕阶段锁住本体血量；后段生成风球并蓄力全场攻击。','用元素反应/星辉攻击雷护幕；风球出现后及时用元素击碎，星辉反应可直接打断蓄力。','[S34]'],
    ['不朽构装体（Immortal Construct）','进入「生命辉焰」后自耗生命生成多层护幕；护幕期间命中可能为其回血，层数将尽时蓄力火焰大招。','用高频非火元素/星辉反应拆护幕；最后一层阶段留反制技能打断火焰大招，破幕硬直再交爆发。','[S28]'],
    ['辉光月壁虎（Radiant Moongecko）','辐光茧降低输出/治疗效率；首领离场时留下月石锚并蓄力强力攻击。','治疗至满血解除辐光茧并获得反击收益；用钝击/岩伤打破月石锚阻止蓄力。','[S26]'],
    ['辉光月蛾（Radiant Moonfly）','翅色提示攻击属性；飞行阶段施加辐光茧并造成全队压力，部分攻击有短暂僵直窗。','先观察翅色再决定闪避方向；用全队治疗解除辐光茧，在爆发/硬直后反击。','[S22][S26]'],
    ['魔像督军（Legatus Golem）','岩盾与三段震波交替；末段冲击波是破盾与击倒首领的关键窗口。','先规避前两段震波，留钝击/岩伤在末段破盾；倒地后集中输出。','[S3][S25]'],
    ['霜夜赫拉（Frostnight Herra）','近战翼击与冰弹交替；特殊幽夜状态使其短时更难处理，并在蓄力后发动连续攻击。','用物理或指定元素持续施压完成状态机制；在冰弹飞行阶段横向走位，别沿直线后退。','[S27]']
  ]},
  {title:'三、机械、机关与高科技首领', rows:[
    ['恒常机关阵列（Perpetual Mechanical Array）','本体阶段后分裂成遗迹机兵，指定强化目标是关键；清理其他单位会浪费窗口。','认准有光环的强化机兵并优先击杀；本体倒地/重组时集中爆发。','[S3][S25]'],
    ['遗迹巨蛇（Ruin Serpent）','钻地移动并留下污秽淤泥；蓄能后释放大范围攻击。','用流明石触媒净化淤泥、打断蓄力；追踪地面隆起判断下一次钻出位置。','[S3][S25]'],
    ['半永恒统辖矩阵（Algorithm of Semi-Intransient Matrix of Overseer Network）','隐形/分散构件阶段降低可见度；修复组件与核心暴露决定输出效率。','用雷元素加快修复组件的失衡，或草+雷配合快速触发；盯紧组件位置，别追无效残影。','[S3][S25]'],
    ['实验性场力发生装置（Experimental Field Generator）','重力场改变跳跃高度并追加冲击波；场地效果会改变常规躲避节奏。','利用低重力跳跃躲开地面冲击；芒性攻击可干扰装置，确认场力消退再回到常规连段。','[S3][S25]'],
    ['秘源机兵·构型械（Secret Source Automaton: Configuration Device）','升起燃素柱并准备炮击；柱顶机关/装置构成限时目标。','使用纳塔移动能力登柱或远程破坏蓄能组件；在炮击前拆装置可打断并降低抗性。','[S20]'],
    ['秘源机兵·统御械（Secret Source Automaton: Overseer Device）','通过月曜/夜魂相关攻击累积反制计量；达到阈值后进入反制模式，攻防状态随计量变化。','观察计量条，不要让其无压力进入强化态；用对应机制触发反制窗口后集中输出。','[S20]'],
    ['拳斗鸭鸭（Knuckle Duckle）','鸭崽存活时首领维持护幕，并会冲刺追击；护幕不靠直接打 boss 解除。','先击败全部鸭崽破幕；雷/感电类攻击处理得更快，队友可把首领引离小怪区域。','[S35]'],
    ['超重型陆巡舰·机械堡垒（Super-Heavy Landrover: Mechanized Fortress）','火元素命中累积过热值；达到阈值后首领生成冰护盾并试图调温，调温成功会发动强力冰攻。','用火元素推满过热值，再用元素反应破冰盾；成功会令其瘫痪并降低抗性，抓住输出窗口。','[S29]'],
    ['兆载永劫龙兽（Aeonblight Drake）','地面/空中姿态交替；吸收较多的元素类型后提高对应抗性，空中弱点可打断。','用弓箭或远程精准攻击翅膀/核心弱点；根据抗性变化轮换伤害类型。','[S3][S25]'],
    ['监视者·陨落警戒（Watcher: Fallen Vigil）','分段扫描并记录元素，随后释放记录攻击并召出对应元素核心。','攻击扫描装置时观察记录提示；用相克元素处理生成核心，避免把多种元素随意堆进记录阶段。','[S3][S25]'],
    ['冰风组曲（Icewind Suite）','NPC选择不同编舞模式，冰/风双首领演出不同的环形扫击、追踪冰刃和交错弹幕。','战前确认挑战模式；按地面环线和弹幕方向横向移动，短暂收招时输出。','[S3][S25]'],
    ['魔偶剑鬼（Maguu Kenki）','刀术、幻影斩与冲刺组合；进入后段后增加面具攻击与连续突进。','近身攻击时保留一次闪避；看到刀光/面具预警侧向躲避，贴墙会缩小可用空间。','[S3][S25]']
  ]},
  {title:'四、深渊、护盾与特殊规则首领', rows:[
    ['黄金王兽（Golden Wolflord）','飞行冲撞/扫射并施加侵蚀；低血量召出三只兽境犬首为本体提供护盾。','用岩元素尽快破坏犬首；躲开扫射与冲撞，队伍治疗要覆盖全队侵蚀。','[S4][S26]'],
    ['深罪浸礼者（Iniquitous Baptist）','轮换不同元素护盾并在场地布置元素环；护盾类型决定有效破盾元素。','看护盾颜色切换克制元素；破盾前别交完全部爆发，环形攻击可通过离开轨道规避。','[S3][S25]'],
    ['晦暗拟态·I型（Tenebrous Papilla: Type I）','深渊护幕压低有效伤害，阶段机制要求持续施加特定元素/夜魂攻击以破幕。','先确认护幕规则与计量反馈；破幕成功后再交爆发，避免护幕期无效站桩。','[S3][S25]'],
    ['隐深之主·噩梦低语者（Lord of the Hidden Depths: Whisperer of Nightmares）','首领跃入传送门后获得深暗护盾，并召出数只隐深猎手；护盾与猎手共享破解目标。','用元素伤害攻击本体护盾，或清掉猎手削减护盾；月曜伤害对护盾效率更高，破盾后再爆发。','[S31]'],
    ['离群秘术灵语者（Wayward Hermetic Spiritspeaker）','以笔触投射多个冰系分身，分身先后引爆；最后一个分身会标出首领藏身位置并接续更强攻击。','远离初始爆点后逐个打掉投影；用火/雷快速破坏，或用夜魂之风角色蓄力攻击冻结分身，打断后输出。','[S30]']
  ]}
];

const sources = [
 ['S1','Oculi：Bosses 数据索引（当前周本/世界首领分类与名单）','https://oculi.gg/codex/bosses'],
 ['S2','Genshin Impact · Reference index：All Weekly and World Bosses（2026-12-21 更新；14 周本、48 世界首领）','https://genshinimpact.th.gl/guides/all-weekly-and-world-bosses'],
 ['S3','Gacha.gg：Genshin Impact boss mechanics（首领机制检索索引）','https://www.gacha.gg/genshin-impact/bosses'],
 ['S4','HoYoLAB：Golden Wolflord Guide（兽境犬首、侵蚀与攻击方式）','https://www.hoyolab.com/article/1458239'],
 ['S5','GameWith：Childe / Tartaglia Boss Guide（形态、断流与攻击）','https://gamewith.net/genshin-impact/article/show/24018'],
 ['S6','Gamepressure：La Signora Boss Guide（冰/火形态與环境压力）','https://www.gamepressure.com/genshin-impact/la-signora/zc103d4'],
 ['S7','GameWith：Azhdaha Boss Guide（元素阶段与攻击）','https://gamewith.net/genshin-impact/article/show/25140'],
 ['S8','KeqingMains Library：The Shogun boss data','https://library.keqingmains.com/enemy-data/bosses/weekly-bosses/the-shogun'],
 ['S9','HoYoLAB：Shouki no Kami boss guide（虚空终端与能量块）','https://www.hoyolab.com/article/40553384'],
 ['S10','Pro Game Guides：Guardian of Apep’s Oasis guide（守护绿洲之心与保护罩）','https://progameguides.com/genshin-impact/how-to-defeat-the-guardian-of-apeps-oasis-genshin-impact-weekly-boss-guide/'],
 ['S11','PC Invasion：All-Devouring Narwhal Weekly Boss Guide（吞入阶段与反制）','https://www.pcinvasion.com/genshin-impact-all-devouring-narwhal-weekly-boss-guide/'],
 ['S12','GameWith：The Knave boss guide（生命之契与重击反制）','https://gamewith.net/genshin-impact/article/show/44463'],
 ['S13','Gamer Guide Books：Exalted Master of the Heretical Path（Il Dottore）','https://gamerguidebooks.com/blog/genshin-impact-exalted-master-heretical-path/'],
 ['S14','RaiderKing：Lord of Eroded Primal Fire Weekly Boss Guide','https://raiderking.com/genshin-impact-weekly-boss-guide-lord-of-eroded-primal-fire/'],
 ['S15','Gamer Guide Books：The Game Before the Gate boss guide','https://gamerguidebooks.com/blog/genshin-impact-the-game-before-the-gate/'],
 ['S16','GameWith：The Doctor weekly boss guide','https://gamewith.net/genshin-impact/article/show/72210'],
 ['S17','Insider Gaming：Matrix of Eternally Transcendent Algorithms mechanics','https://insider-gaming.com/matrix-of-eternally-transcendent-algorithms-genshin-impact/'],
 ['S18','GamesRadar：Dendro Hypostasis guide（净化草芯机制）','https://www.gamesradar.com/genshin-impact-dendro-hypostasis-location-tips/'],
 ['S19','HoYoLAB：Hydro Tulpa guide（半幻人和吸收强化）','https://www.hoyolab.com/article/45642521'],
 ['S20','HoYoLAB：Secret Source Automaton guide','https://www.hoyolab.com/article/34104725'],
 ['S21','HoYoLAB：Millennial Pearl Seahorse guide（共鸣珊瑚珠）','https://www.hoyolab.com/article/22517222'],
 ['S22','Beebom：Radiant Moonfly Boss Guide','https://beebom.com/genshin-impact-radiant-moonfly-boss-guide/'],
 ['S23','YouTube guide: Lava Dragon Statue combat footage and guide','https://www.youtube.com/watch?v=m1lxUkl8_dU'],
 ['S24','GameWith：Gluttonous Yumkasaur Mountain King Guide','https://gamewith.net/genshin-impact/article/show/47810'],
 ['S25','KeqingMains Library：Enemy Interactions and boss mechanics','https://library.keqingmains.com/combat-mechanics/enemy-mechanics/enemy-interactions'],
 ['S26','Insider Gaming：Radiant Moongecko strategy in Stygian Onslaught','https://insider-gaming.com/genshin-impact-stygian-onslaught-7-2-november/'],
 ['S27','Icy Veins：Frostnight Herra boss overview','https://www.icy-veins.com/genshin-impact/news/only-the-smartest-teams-can-beat-frostnight-herra-fast/'],
 ['S28','All Things How：Immortal Construct shields, healing and interrupt window','https://allthings.how/genshin-impact-7-0-how-to-beat-the-immortal-construct-boss/'],
 ['S29','All Things How：Super-Heavy Landrover overheating and Cryo shield guide','https://allthings.how/how-to-beat-genshin-impacts-super-heavy-landrover-mechanized-fortress/'],
 ['S30','Wayward Hermetic Spiritspeaker no-damage guide (projection tells and counterplay)','https://www.youtube.com/watch?v=Eu8-BrJ_bGQ'],
 ['S31','Traveler.gg：Lord of the Hidden Depths shield and Fisher strategy','https://traveler.gg/luna-iv-6-3-stygian-onslaught-guide/'],
 ['S32','HoYoWiki：Wavebinder Courage and Valiant state','https://wiki.hoyolab.com/pc/genshin/entry/13730?lang=en-us'],
 ['S33','All Things How：Guardian Blade Ice Coffin mechanics','https://allthings.how/how-to-beat-the-guardian-blade-of-drifting-snow-boss-in-genshin-impact-7-1/'],
 ['S34','All Things How：Chimeric Winged Lion shield and orb counterplay','https://allthings.how/genshin-impact-7-0-how-to-beat-the-chimeric-winged-lion-boss/'],
 ['S35','HoYoLAB: Winged Lion, Wind Operative and Knuckle Duckle boss guide','https://www.hoyolab.com/article/46755196']
];

function makeCell(text, width, header=false) {
  return new TableCell({ width: { size: width, type: WidthType.DXA }, margins: cellMargins,
    borders: { top: border, bottom: border, left: border, right: border },
    shading: header ? { type: ShadingType.CLEAR, fill: blue } : undefined,
    children: [new Paragraph({ children: [new TextRun({ text, font: 'Microsoft YaHei', size: header ? 18 : 17, bold: header, color: header ? 'FFFFFF' : ink })], spacing: { after: 20, line: 260 } })]
  });
}
function tableFor(rows, widths, headers) {
  const children = [];
  if (headers) children.push(new TableRow({ tableHeader: true, children: headers.map((x,i)=>makeCell(x,widths[i],true)) }));
  for (const row of rows) children.push(new TableRow({ cantSplit: true, children: row.map((x,i)=>makeCell(x,widths[i],false)) }));
  return new Table({ width: { size: widths.reduce((a,b)=>a+b,0), type: WidthType.DXA }, columnWidths: widths, rows: children, borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border } });
}
function linkParagraph(id, title, url) {
  return new Paragraph({ children: [new TextRun({ text: id + '  ', bold: true, color: gold, font: 'Microsoft YaHei', size: 18 }), new TextRun({ text: title + '  ', font: 'Microsoft YaHei', size: 18, color: ink }), new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, font: 'Microsoft YaHei', size: 16, color: '1D5FA7', underline: {} })] })], spacing: { after: 75, line: 260 } });
}

const children = [];
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1700, after: 260 }, children: [new TextRun({ text: '原神周本与大世界首领', font: 'Microsoft YaHei', bold: true, color: navy, size: 48 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 130 }, children: [new TextRun({ text: '战斗机制调研报告', font: 'Microsoft YaHei', bold: true, color: gold, size: 34 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 700 }, children: [new TextRun({ text: '机制循环 · 玩家反制 · 可迁移的首领设计方法', font: 'Microsoft YaHei', color: muted, size: 22 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200, after: 100 }, children: [new TextRun({ text: '资料截点：2026 年 12 月 24 日', font: 'Microsoft YaHei', color: ink, size: 20 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: '范围：14 个周本首领 + 48 个大世界首领', font: 'Microsoft YaHei', bold: true, color: blue, size: 21 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new TextRun({ text: '为《霜轨余烬》首领机制设计提供参考', font: 'Microsoft YaHei', color: muted, size: 18 })] }));
children.push(new Paragraph({ pageBreakBefore: true, heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: '使用说明与结论摘要', font: 'Microsoft YaHei', bold: true, color: navy, size: 31 })] }));
children.push(p('这份报告把“周本首领”和“大世界首领”分开整理。名单按在线首领索引核对：截至资料截点，索引列出 14 个周本和 48 个大世界首领；周本中包括北风狼，其他周本通常位于征讨领域。不同网站的更新时间可能不一致，名单数量以报告引用的当前索引为准。[S1][S2]'));
children.push(p('机制条目重点写成“首领做什么—玩家看什么—怎样反制—何时输出”，不是单纯罗列技能名称。个别新地区或高难挑战的技能细节会随版本、挑战难度变化；对较新的条目，优先采用近期攻略，并把建议写成可观察的战斗规则。'));
children.push(p('口径提醒：项目内《第十三轮》验收记录写有 15 位周本、52 位地区首领，这是《霜轨余烬》的自定义战斗池规模；本报告按网上《原神》索引整理 14+48，两者不应按数字一一对应。', { run: { bold: true, color: '8A5A10' } }));
children.push(h1('一、从机制看首领战的基本循环'));
children.push(tableFor([
  ['预警','首领姿态、地面标记、元素颜色、读条、音效或镜头变化，提前告诉玩家下一招的方向、范围或属性。'],
  ['应对','玩家可走位、闪避、跳跃、破盾、打弱点、清召唤物、操作装置或切换元素。'],
  ['状态结果','正确处理会打断、降低抗性、清掉增益或改变场地；错误处理会受伤、回血、加护盾或进入强化态。'],
  ['惩罚与奖励','机制成功后给明确硬直/弱点窗口；机制失败后惩罚要可读、可恢复，并能让玩家调整下一轮策略。'],
  ['阶段升级','后阶段改变空间、攻击节奏或同时目标，至少新增一种决策，而非只加血和加伤害。']
], [1800,7560], ['环节','设计判断']));
children.push(p('观察到的共通优点：玩家能在战斗中读出提示，并用主动动作改变首领状态；最有辨识度的机制往往同时改变站位、目标优先级和爆发时机。'));

children.push(h1('二、周本首领（14 个）'));
children.push(p('周本的机制密度通常高于大世界首领：它会通过阶段转换、独立场地规则或限时反制，把玩家从持续输出中拉出来。以下条目按战斗循环压缩整理。'));
for (const [name,cycle,counter,design,src] of weekly) {
  children.push(h2(name));
  children.push(labelLine('机制循环：', cycle));
  children.push(labelLine('玩家应对：', counter));
  children.push(labelLine('设计观察：', design + ' ' + src));
}

children.push(h1('三、大世界首领（48 个）'));
children.push(p('为方便开发对照，按“玩家主要处理的问题”分成四组，而不是按官方元素或地区分组。部分挪德卡莱/至冬新增首领暂用英文名加中文释义；若游戏内中文名称不同，应以客户端正式译名替换。'));
for (const group of worldGroups) {
  children.push(h2(group.title));
  children.push(tableFor(group.rows.map(([name,cycle,counter,src])=>[name,cycle,counter+' '+src]), [2850, 3350, 3160], ['首领','机制循环 / 主要威胁','玩家反制 / 输出时机']));
  children.push(p('本组共 ' + group.rows.length + ' 个。表内来源编号见第五部分。', { run: { color: muted, size: 17 } }));
}
const totalWorld = worldGroups.reduce((n,g)=>n+g.rows.length,0);
children.push(p('数量核对：周本 ' + weekly.length + ' 个；上表大世界首领 ' + totalWorld + ' 个；合计 ' + (weekly.length + totalWorld) + ' 个。名单计数与所引索引一致。', { run: { bold: true, color: blue } }));

children.push(h1('四、对《霜轨余烬》的可迁移方案'));
const designPlan = [
  ['每个首领只设一个主机制，再配两种辅助攻击。','主机制决定玩家学习与记忆的内容；普攻、追击和范围技负责节奏变化。避免同一首领塞进过多互不相关的小游戏。'],
  ['预警必须对应实际碰撞范围。','地面圈、扇形、直线、环形、锁定点分别配不同起手动作；同一种标记不要同时代表不同危险。'],
  ['为不同武器留出至少两种解法。','弱点可由弓/远程命中；护幕可由元素、重击或机关破解；召唤物允许近战与范围技处理，避免强制单一配队。'],
  ['把机制成功变成明确收益。','破盾、打断、引导冲锋、完成机关后给 1.5–3 秒左右的清楚硬直或弱点暴露。时间需按本游戏攻速和伤害实测，不照搬原作数值。'],
  ['危险招式要给反应时间与失败恢复。','先给起手动画/地面标记，再做伤害判定；失败后可用护盾、治疗、二次闪避或阶段资源挽回，不要让未识别的新机制直接秒杀。'],
  ['阶段变化要重排玩家决策。','第二阶段可以增加移动目标、改变平台、引入召唤物或替换机关；不能只把第一阶段招式加速并加伤害。'],
  ['把玩家与伙伴的动作都接入反制逻辑。','伙伴技能可以破护幕、清召唤、照亮安全区或延长硬直；但每个 boss 要明确哪些技能生效，避免伙伴自动替玩家完成全部机制。'],
  ['按地区构建首领机制家族。','例如蒙德偏风场与追击，璃月偏岩柱与冲击波，稻妻偏雷标记与分身，须弥偏净化/召唤，枫丹偏水位/能量，纳塔偏燃素装置，挪德卡莱偏月曜计量，至冬偏低温与移动平台。每区五六张场景可以共享机关语法，但保留首领独有招牌动作。']
];
for (const [title,desc] of designPlan) {
  children.push(h2(title));
  children.push(p(desc));
}
children.push(h2('建议开发验收表'));
children.push(tableFor([
  ['可读性','首招/新招至少有起手动作、危险范围和命中时点；录屏逐帧能判断玩家是否有机会反应。'],
  ['反制有效性','每个主机制至少存在一条主解和一条备用解；成功反制能可靠造成状态变化。'],
  ['公平性','固定配装与基础配装均能通关；失败可归因于可观察的操作或选择，而非随机强制受击。'],
  ['阶段差异','阶段切换后至少增加/替换一项决策，并清理旧弹体、旧场地效果和召唤物。'],
  ['地区匹配','首领出现区域、建筑/地形、机关功能和敌人元素主题相互吻合；场景通道能够自然接入首领场。'],
  ['复玩性','速通、稳健、反制挑战都能获得不同过程；避免只有血量膨胀和计时器。']
], [1800,7560], ['维度','验收标准']));

children.push(h1('五、来源与核验说明'));
children.push(p('名单/分类来源优先选用持续维护的首领索引；单体机制优先选用 HoYoLAB、KeqingMains 或近期攻略。社区攻略不是官方设计文档，因此文中机制描述用于玩法理解与设计参考，不代表官方数值或内部实现。'));
for (const [id,title,url] of sources) children.push(linkParagraph(id,title,url));
children.push(h2('边界与后续更新'));
children.push(p('本报告整理的是首领战斗机制，不包含每个首领的完整招式帧数、伤害倍率、抗性表、掉落概率和全部难度差异。大世界首领条目以机制摘要为主，遇到版本新增招式或挑战模式时，需按当前客户端重新核对。中文释义仅用于识别，非官方译名会在新地区条目中注明。'));

const doc = new Document({
  creator: 'OpenAI', title: '原神周本与大世界首领战斗机制调研报告', subject: '周本与世界首领机制分析及游戏设计参考',
  styles: { default: { document: { run: { font: 'Microsoft YaHei', size: 21, color: ink }, paragraph: { spacing: { after: 100, line: 330 } } } } },
  sections: [{
    properties: { page: { margin: { top: 1000, right: 1080, bottom: 1000, left: 1080 }, size: { width: 12240, height: 15840 } } },
    headers: { default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: '原神周本与大世界首领战斗机制调研', font: 'Microsoft YaHei', size: 16, color: muted })], border: { bottom: { style: BorderStyle.SINGLE, size: 5, color: gold, space: 5 } } })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '资料截点 2026-12-24  ·  第 ', font: 'Microsoft YaHei', size: 16, color: muted }), new TextRun({ children: [PageNumber.CURRENT], font: 'Microsoft YaHei', size: 16, color: muted }), new TextRun({ text: ' 页', font: 'Microsoft YaHei', size: 16, color: muted })] })] }) },
    children
  }]
});
Packer.toBuffer(doc).then(buf => require('fs').writeFileSync(OUT, buf)).then(()=>console.log(OUT)).catch(err=>{console.error(err);process.exit(1);});
