import expandedCatalog from './exercise-library.js';

// Each pattern selects matching meshes on both sides of the anatomy model.
export const muscles = {
  chest: ['胸大肌', /pectoralis major/],
  frontDelt: ['三角肌前束', /clavicular part of .*deltoid/],
  sideDelt: ['三角肌中束', /acromial part of .*deltoid/],
  rearDelt: ['三角肌后束', /spinal part of .*deltoid/],
  triceps: ['肱三头肌', /triceps brachii/],
  biceps: ['肱二头肌', /biceps brachii/],
  brachialis: ['肱肌', /\bbrachialis\b/],
  forearm: ['前臂肌群', /brachioradialis|carpi|pronator|palmaris|supinator/],
  lats: ['背阔肌', /latissimus dorsi/],
  traps: ['斜方肌上束', /descending part of .*trapezius/],
  upperBack: ['上背肌群', /(?:ascending|transverse) part of .*trapezius|rhomboid/],
  erectors: ['竖脊肌', /iliocostalis|longissimus|spinalis thoracis/],
  rotators: ['肩袖肌群', /infraspinatus|supraspinatus|subscapularis|teres minor/],
  serratus: ['前锯肌', /serratus anterior/],
  abs: ['腹直肌', /rectus abdominis/],
  obliques: ['腹斜肌', /external oblique|internal oblique/],
  glutes: ['臀大肌', /gluteus maximus/],
  hipAbductors: ['臀中肌和臀小肌', /gluteus medius|gluteus minimus/],
  adductors: ['大腿内收肌群', /adductor (?:magnus|longus|brevis|minimus)|gracilis|pectineus/],
  quads: ['股四头肌', /rectus femoris|vastus (?:lateralis|medialis|intermedius)/],
  hamstrings: ['腘绳肌', /biceps femoris|semimembranosus|semitendinosus/],
  calves: ['小腿三头肌', /gastrocnemius|soleus/],
  shin: ['胫骨前肌', /tibialis anterior/],
  hipFlexors: ['髂腰肌', /psoas major|iliacus/],
  neck: ['颈部肌群', /sternocleidomastoid|scalenus|splenius/],
};

// Keys keep existing records usable when Chinese display names or aliases change.
const catalog = [
  ['bench', '杠铃卧推', '平板杠铃卧推 平板卧推 平卧卧推 bench press', 'chest', 'frontDelt triceps'],
  ['db-bench', '哑铃卧推', '平板哑铃卧推 dumbbell bench press', 'chest', 'frontDelt triceps'],
  ['incline-bench', '上斜杠铃卧推', '上斜卧推 上斜推胸 incline bench press', 'chest frontDelt', 'triceps'],
  ['incline-db-bench', '上斜哑铃卧推', '哑铃上斜卧推 incline dumbbell press', 'chest frontDelt', 'triceps'],
  ['decline-bench', '下斜卧推', '杠铃下斜卧推 decline bench press', 'chest', 'frontDelt triceps'],
  ['close-bench', '窄握杠铃卧推', '窄距卧推 close grip bench press', 'triceps chest', 'frontDelt'],
  ['machine-press', '器械推胸', '坐姿推胸 固定器械卧推 chest press', 'chest', 'frontDelt triceps'],
  ['smith-bench', '史密斯机卧推', '史密斯卧推 史密斯平板卧推 smith machine bench press', 'chest', 'frontDelt triceps'],
  ['push-up', '俯卧撑', '标准俯卧撑 伏地挺身 掌上压 push up pushup', 'chest', 'triceps frontDelt serratus abs'],
  ['diamond-push-up', '钻石俯卧撑', '窄距俯卧撑 窄握俯卧撑 diamond push up', 'triceps chest', 'frontDelt serratus'],
  ['dip', '双杠臂屈伸', '双杠撑 双杠臂曲伸 双杠 dips', 'triceps chest', 'frontDelt'],
  ['db-fly', '哑铃飞鸟', '平板飞鸟 dumbbell fly', 'chest', 'frontDelt'],
  ['cable-fly', '绳索夹胸', '龙门架夹胸 绳索飞鸟 拉力器夹胸 cable fly crossover', 'chest', 'frontDelt'],
  ['pec-deck', '蝴蝶机夹胸', '器械飞鸟 坐姿夹胸 pec deck', 'chest', 'frontDelt'],
  ['barbell-ohp', '杠铃肩上推举', '杠铃推肩 过头推举 站姿推举 军事推举 overhead press ohp', 'frontDelt sideDelt', 'triceps upperBack serratus'],
  ['dumbbell-ohp', '哑铃肩上推举', '哑铃推举 哑铃推肩 坐姿哑铃推肩 shoulder press', 'frontDelt sideDelt', 'triceps upperBack serratus'],
  ['machine-ohp', '器械推肩', '坐姿推肩 固定器械推肩 肩推机 machine shoulder press', 'frontDelt sideDelt', 'triceps upperBack'],
  ['arnold-press', '阿诺德推举', '阿诺推举 arnold press', 'frontDelt sideDelt', 'triceps upperBack'],
  ['lateral-raise', '哑铃侧平举', '侧平举 侧举 站姿侧平举 lateral raise', 'sideDelt', 'traps rotators'],
  ['cable-lateral-raise', '绳索侧平举', '龙门架侧平举 单臂绳索侧举 cable lateral raise', 'sideDelt', 'traps rotators'],
  ['machine-lateral-raise', '器械侧平举', '侧平举机 machine lateral raise', 'sideDelt', 'traps rotators'],
  ['front-raise', '哑铃前平举', '前平举 front raise', 'frontDelt', 'chest serratus'],
  ['reverse-fly', '俯身反向飞鸟', '反向飞鸟 俯身飞鸟 俯身侧平举 reverse fly rear delt fly', 'rearDelt', 'upperBack rotators'],
  ['reverse-pec-deck', '蝴蝶机反向飞鸟', '器械反向飞鸟 反向夹胸 反向蝴蝶机 蝴蝶机夹背 reverse pec deck', 'rearDelt', 'upperBack rotators'],
  ['face-pull', '绳索面拉', '面拉 拉脸 face pull', 'rearDelt upperBack rotators', 'biceps'],
  ['shrug', '哑铃耸肩', '耸肩 杠铃耸肩 shrug', 'traps', 'forearm'],
  ['pull-up', '正握引体向上', '引体向上 正手引体 pull up pullup', 'lats', 'upperBack biceps brachialis forearm'],
  ['chin-up', '反握引体向上', '反手引体 反握引体 chin up chinup', 'lats biceps', 'upperBack brachialis forearm'],
  ['assisted-pull-up', '器械辅助引体向上', '助力引体向上 辅助引体向上 助力引体机 assisted pull up', 'lats', 'upperBack biceps brachialis forearm'],
  ['assisted-dip', '器械辅助双杠臂屈伸', '辅助双杠 双杠助力机 assisted dip', 'triceps chest', 'frontDelt'],
  ['pulldown', '高位下拉', '宽握下拉 高位拉背 正握下拉 lat pulldown', 'lats', 'biceps brachialis upperBack'],
  ['close-pulldown', '窄握高位下拉', '窄距下拉 对握下拉 close grip pulldown', 'lats', 'biceps brachialis upperBack'],
  ['underhand-pulldown', '反握高位下拉', '反手高位下拉 反握下拉 反握绳索下拉 underhand cable pulldowns', 'lats biceps', 'brachialis upperBack'],
  ['straight-pulldown', '直臂下拉', '绳索直臂下拉 龙门架直臂下压 straight arm pulldown', 'lats', 'rearDelt'],
  ['barbell-row', '杠铃划船', '俯身杠铃划船 俯身划船 bent over barbell row', 'lats upperBack', 'rearDelt biceps brachialis erectors forearm'],
  ['db-row', '单臂哑铃划船', '哑铃划船 单手划船 dumbbell row', 'lats upperBack', 'rearDelt biceps brachialis forearm'],
  ['cable-row', '坐姿绳索划船', '坐姿划船 低位划船 绳索划船 seated cable row', 'lats upperBack', 'rearDelt biceps brachialis forearm'],
  ['chest-row', '胸托划船', '器械划船 胸托T杠划船 chest supported row', 'lats upperBack', 'rearDelt biceps brachialis'],
  ['t-bar-row', 'T 杠划船', 't杆划船 地雷管划船 t bar row', 'lats upperBack', 'rearDelt biceps brachialis erectors'],
  ['inverted-row', '反向划船', '自重划船 澳式引体 inverted row', 'lats upperBack', 'rearDelt biceps abs'],
  ['db-curl', '哑铃弯举', '二头弯举 肱二头肌弯举 单臂弯举 biceps curl dumbbell curl', 'biceps brachialis', 'forearm'],
  ['barbell-curl', '杠铃弯举', '直杆弯举 ez杠弯举 曲杆弯举 barbell curl', 'biceps brachialis', 'forearm'],
  ['hammer-curl', '锤式弯举', '哑铃锤式弯举 垂式弯举 hammer curl', 'brachialis forearm', 'biceps'],
  ['preacher-curl', '牧师凳弯举', '斜托弯举 牧师椅弯举 preacher curl', 'biceps brachialis', 'forearm'],
  ['cable-curl', '绳索弯举', '龙门架弯举 cable curl', 'biceps brachialis', 'forearm'],
  ['incline-curl', '上斜哑铃弯举', '斜板哑铃弯举 incline curl', 'biceps', 'brachialis forearm'],
  ['pushdown', '绳索三头下压', '绳索下压 三头下压 绳索臂屈伸 triceps pushdown', 'triceps', ''],
  ['overhead-triceps', '过顶臂屈伸', '颈后臂屈伸 绳索过头臂屈伸 哑铃臂屈伸 overhead triceps extension', 'triceps', ''],
  ['skull-crusher', '仰卧臂屈伸', '杠铃仰卧臂屈伸 法式卧推 skull crusher', 'triceps', ''],
  ['kickback', '俯身哑铃臂屈伸', '哑铃三头后踢 triceps kickback', 'triceps', ''],
  ['wrist-curl', '腕弯举', '腕屈伸 手腕弯举 wrist curl', 'forearm', ''],
  ['back-squat', '杠铃背蹲', '深蹲 杠铃深蹲 后蹲 背杠深蹲 back squat', 'quads glutes', 'adductors erectors abs'],
  ['front-squat', '杠铃前蹲', '前蹲 颈前深蹲 front squat', 'quads glutes', 'adductors erectors abs'],
  ['goblet-squat', '高脚杯深蹲', '杯式深蹲 哑铃深蹲 壶铃深蹲 goblet squat', 'quads glutes', 'adductors abs'],
  ['bodyweight-squat', '徒手深蹲', '自重深蹲 bodyweight squat air squat', 'quads glutes', 'adductors abs'],
  ['smith-squat', '史密斯深蹲', '固定架深蹲 smith squat', 'quads glutes', 'adductors'],
  ['leg-press', '腿举', '腿推 倒蹬 倒蹬机 腿举机 腿部推蹬 45度腿举 leg press', 'quads glutes', 'adductors hamstrings'],
  ['single-leg-press', '单腿腿举', '单腿倒蹬 单腿腿推 单腿推举 single leg press', 'quads glutes', 'adductors hamstrings'],
  ['hack-squat', '哈克深蹲', '哈克蹲 哈克机 哈克深蹲机 hack squat', 'quads glutes', 'adductors'],
  ['lunge', '前弓步蹲', '弓步 弓步蹲 箭步蹲 跨步蹲 lunge', 'quads glutes', 'hamstrings hipAbductors adductors'],
  ['reverse-lunge', '反向弓步蹲', '后撤弓步 后撤箭步蹲 reverse lunge', 'quads glutes', 'hamstrings hipAbductors adductors'],
  ['split-squat', '保加利亚分腿蹲', '保加利亚蹲 分腿蹲 后脚抬高深蹲 bulgarian split squat', 'quads glutes', 'hamstrings hipAbductors adductors'],
  ['step-up', '踏台阶', '上箱 台阶踏步 登台 step up', 'quads glutes', 'hamstrings hipAbductors calves'],
  ['deadlift', '传统硬拉', '硬拉 常规硬拉 杠铃硬拉 conventional deadlift', 'glutes quads hamstrings erectors', 'adductors traps forearm abs'],
  ['sumo-deadlift', '相扑硬拉', '宽站硬拉 sumo deadlift', 'glutes quads adductors', 'hamstrings erectors traps forearm'],
  ['rdl', '罗马尼亚硬拉', '罗马尼亚式硬拉 哑铃罗马尼亚硬拉 rdl romanian deadlift', 'hamstrings glutes', 'erectors adductors forearm'],
  ['stiff-deadlift', '直腿硬拉', '直膝硬拉 stiff leg deadlift', 'hamstrings glutes', 'erectors forearm'],
  ['hip-thrust', '杠铃臀推', '臀推 臀冲 hip thrust', 'glutes', 'hamstrings adductors'],
  ['glute-bridge', '臀桥', '仰卧臀桥 徒手臀桥 glute bridge', 'glutes', 'hamstrings'],
  ['swing', '壶铃摇摆', '壶铃摆动 kettlebell swing', 'glutes hamstrings', 'erectors abs forearm'],
  ['glute-kickback', '绳索臀后踢', '绳索后踢 臀部后踢 cable glute kickback', 'glutes', 'hamstrings'],
  ['abduction', '器械髋外展', '坐姿髋外展 臀外展 髋外展机 臀外展机 外展机 hip abduction', 'hipAbductors', 'glutes'],
  ['adduction', '器械髋内收', '坐姿髋内收 夹腿 髋内收机 内收机 hip adduction', 'adductors', ''],
  ['leg-extension', '坐姿腿屈伸', '腿屈伸 腿伸展 leg extension', 'quads', ''],
  ['seated-curl', '坐姿腿弯举', '器械腿弯举 seated leg curl', 'hamstrings', 'calves'],
  ['lying-curl', '俯卧腿弯举', '腿弯举 腘绳肌弯举 lying leg curl', 'hamstrings', 'calves'],
  ['calf-raise', '站姿提踵', '提踵 小腿提踵 站姿踮脚 calf raise', 'calves', ''],
  ['seated-calf', '坐姿提踵', '坐姿小腿提踵 seated calf raise', 'calves', ''],
  ['tibialis', '胫骨前肌抬脚', '脚尖上抬 提脚尖 tibialis raise', 'shin', ''],
  ['back-extension', '山羊挺身', '背伸 罗马椅挺身 超伸 back extension', 'erectors glutes', 'hamstrings'],
  ['plank', '平板支撑', '平板撑 plank', 'abs obliques', 'serratus glutes quads'],
  ['side-plank', '侧平板支撑', '侧桥 侧撑 side plank', 'obliques', 'hipAbductors serratus'],
  ['crunch', '卷腹', '仰卧卷腹 crunch', 'abs', 'obliques'],
  ['sit-up', '仰卧起坐', '起坐 sit up situp', 'abs hipFlexors', 'obliques'],
  ['cable-crunch', '绳索卷腹', '跪姿卷腹 龙门架卷腹 cable crunch', 'abs', 'obliques'],
  ['leg-raise', '悬垂举腿', '挂杠举腿 悬垂举膝 hanging leg raise', 'hipFlexors abs', 'obliques forearm'],
  ['lying-raise', '仰卧举腿', '直腿上举 lying leg raise', 'hipFlexors abs', 'obliques'],
  ['russian-twist', '俄罗斯转体', '坐姿旋转 russian twist', 'obliques', 'abs hipFlexors'],
  ['dead-bug', '死虫式', '死虫 dead bug', 'abs obliques', 'hipFlexors'],
  ['ab-wheel', '健腹轮', '腹肌轮 ab wheel rollout', 'abs obliques', 'lats serratus triceps'],
  ['pallof', '帕洛夫推举', '抗旋转推举 帕洛夫推 pallof press', 'obliques abs', 'frontDelt serratus'],
  ['farmer', '农夫行走', '农夫走 农夫负重走 farmer carry farmers walk', 'forearm traps', 'abs obliques glutes calves'],
  ['band-walk', '弹力带侧步走', '弹力带侧向行走 弹力带螃蟹走 弹力带侧步 lateral band walk monster walk', 'hipAbductors', 'glutes quads'],
  ['band-pull-apart', '弹力带水平拉开', '弹力带拉开 弹力带拉伸拉开 band pull apart', 'rearDelt upperBack', 'rotators'],
  ['bird-dog', '鸟狗式', '鸟狗 四点支撑对侧伸展 bird dog', 'erectors glutes', 'abs obliques rearDelt'],
  ['burpee', '波比跳', '波比运动 波比起立 burpee', 'quads glutes chest', 'calves triceps frontDelt abs'],
  ['jumping-jack', '开合跳', '开合运动 jumping jack', 'calves hipAbductors', 'quads adductors sideDelt'],
  ['high-knees', '高抬腿', '原地高抬腿 高抬腿跑 high knees', 'hipFlexors quads', 'calves glutes abs'],
  ['mountain-climber', '登山跑', '登山者 爬山跑 俯撑登山 mountain climber', 'hipFlexors abs', 'obliques frontDelt quads'],
  ['jump-rope', '跳绳', '单摇跳绳 skipping rope rope jumping jump rope', 'calves', 'quads glutes forearm'],
  ['incline-walk', '跑步机坡度走', '跑步机爬坡走 爬坡走 坡度走 倾斜走 incline treadmill walking', 'glutes calves', 'quads hamstrings'],
];

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
    .replaceAll('史密斯机', '史密斯').replaceAll('臂曲伸', '臂屈伸');
}

export const exercises = new Map(catalog.map(([id, name, aliases, primary, secondary]) => [id, {
  id, name, aliases: aliases.match(/[\w\p{Script=Han}]*\p{Script=Han}[\w\p{Script=Han}]*|[a-z\d][a-z\d -]*/giu).map(normalize),
  primary: primary.split(' '), secondary: secondary ? secondary.split(' ') : [],
}]));

const names = new Set([...exercises.values()].flatMap(exercise => [normalize(exercise.name), ...exercise.aliases]));
for (const [sourceId, name, english, equipment, primary, secondary] of expandedCatalog) {
  const chineseKey = normalize(name);
  const englishKey = normalize(english);
  if (names.has(chineseKey) || names.has(englishKey)) continue;
  names.add(chineseKey);
  names.add(englishKey);
  const id = `lib-${sourceId}`;
  exercises.set(id, { id, name, aliases: [englishKey], equipment, primary, secondary });
}

export function searchExercises(query) {
  const search = normalize(query);
  if (!search) return ['bench', 'back-squat', 'pulldown', 'push-up'].map(id => exercises.get(id));
  const words = query.trim().split(/\s+/u).map(normalize).filter(Boolean);
  return [...exercises.values()].map(exercise => {
    const name = normalize(exercise.name);
    const equipment = normalize(exercise.equipment ?? '');
    const terms = [name, ...exercise.aliases, equipment];
    const score = name === search || exercise.aliases.includes(search) ? 0 :
      name.startsWith(search) ? 1 : name.includes(search) ? 2 :
        exercise.aliases.some(alias => alias.includes(search)) ? 3 :
          equipment.includes(search) || (words.length > 1 && words.every(word => terms.some(term => term.includes(word)))) ? 4 : 5;
    return { exercise, score };
  }).filter(result => result.score < 5).sort((a, b) => a.score - b.score).map(result => result.exercise);
}
