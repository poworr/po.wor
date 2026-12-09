// A page from before the update check (APP_V) that Safari or a Home Screen icon kept: this file is
// always the newest, so it moves that page once to the newest one, at a new address. Saved data stays.
if (typeof document !== 'undefined' && typeof APP_V === 'undefined') {
  try {
    if (sessionStorage.getItem('gym.v.old') !== '1') { sessionStorage.setItem('gym.v.old', '1'); location.replace(location.pathname + '?v=' + Date.now() + location.hash); }
  } catch { /* no sessionStorage: stay */ }
}
// The gym's equipment (from the owner's photos of the Shimoigusa gym) and every exercise it supports.
// EQUIP: id, n = English name, jp = name at the gym, x = how many, g = group.
// CATALOG: n = exercise, eq = equipment id, c = category, day = push|pull|legs|core|cardio,
// role = compound|isolation, f = where to feel it (body map slugs, 0..1),
// k = what you log: kg (kg × reps), assist (one load × reps: machine help above 0, bodyweight at 0, belt kg below 0), reps, cardio (min · km · level).
(function () {
const EQUIP = [
  // cardio 有酸素
  ['treadmill', 'Treadmill', 'トレッドミル', 10, 'cardio'],
  ['upbike', 'Upright bike', 'アップライト・バイク', 2, 'cardio'],
  ['recumbent', 'Recumbent bike', 'リカンベントバイク', 2, 'cardio'],
  ['elliptical', 'Cross trainer', 'クロストレーナー', 2, 'cardio'],
  ['climber', 'Stair climber', 'パワーミル・クライマー', 2, 'cardio'],
  // free weight
  ['rack', 'Power rack', 'パワーラック', 4, 'free'],
  ['smith', 'Smith machine', 'スミスマシン(垂直/傾斜)', 2, 'free'],
  ['platform', 'Lifting platform', 'プラットフォーム', 1, 'free'],
  ['bench', 'Adjustable bench', 'マルチ・アジャスタブルベンチ', 11, 'free'],
  ['db', 'Dumbbells 1–50 kg', 'ダンベル', 1, 'free'],
  ['armcurl', 'Seated arm curl', 'シーテッドアームカール', 1, 'free'],
  // functional
  ['pulley', 'Dual adjustable pulley (pad)', 'デュアル・アジャスタブル・プーリー（スタビリティパッド付き）', 1, 'functional'],
  ['pulley72', 'Dual adjustable pulley 72"', 'デュアル・アジャスタブル・プーリー（72インチ）', 1, 'functional'],
  // strength machines
  ['latpd', 'Lat pulldown', 'ラット・プルダウン', 1, 'machine'],
  ['latlow', 'Lat pull / low row', 'ラットプル/ローロー', 1, 'machine'],
  ['frontlat', 'Front lat pulldown', 'フロント・ラット・プルダウン', 1, 'machine'],
  ['isorow', 'Iso-lateral row', 'プレートロード・アイソラテラル・ロー', 1, 'machine'],
  ['seatedrow', 'Seated row', 'シーテッド・ロー', 1, 'machine'],
  ['assist', 'Assist dip / chin', 'アシスト・ディップ・チン', 1, 'machine'],
  ['tbar', 'T-bar row', 'プレートロード・Tバー・ロー', 1, 'machine'],
  ['dyrow', 'Iso-lateral D.Y. row', 'プレートロード・アイソラテラルD.Y.ロウ', 1, 'machine'],
  ['backext', 'Back extension', 'バック・エクステンション', 1, 'machine'],
  ['chestpress', 'Chest press', 'チェスト・プレス', 1, 'machine'],
  ['declinepress', 'Decline chest press', 'ディクライン・チェスト・プレス', 1, 'machine'],
  ['horizbench', 'Horizontal bench press', 'ホリゾンタル・ベンチプレス', 1, 'machine'],
  ['dualchest', 'Dual axis chest press', 'デュアルアクシスチェストプレス', 1, 'machine'],
  ['isoincline', 'Iso-lateral incline press', 'アイソラテラル・インクラインプレス', 1, 'machine'],
  ['pecfly', 'Pec fly / rear delt', 'ペクトラル・フライ／リア・デルトイド', 1, 'machine'],
  ['bicepcurl', 'Biceps curl', 'バイセップス・カール', 1, 'machine'],
  ['shpress', 'Shoulder press', 'ショルダー・プレス', 1, 'machine'],
  ['latraise', 'Lateral raise', 'ラテラル・レイズ', 1, 'machine'],
  ['isoshoulder', 'Iso-lateral shoulder press', 'アイソラテラル・ショルダープレス', 1, 'machine'],
  ['arcleg', 'Arc leg press', 'アーク・レッグ・プレス', 1, 'machine'],
  ['hipab', 'Hip abduction / adduction', 'ヒップ・アブダクション/アダクション', 1, 'machine'],
  ['pendulum', 'Pendulum squat', 'プレートロード・ペンデュラムXスクワット', 1, 'machine'],
  ['booty', 'Booty Builder V8', 'ブーティビルダーV8', 1, 'machine'],
  ['legext', 'Leg extension', 'レッグ・エクステンション', 1, 'machine'],
  ['seatedcurl', 'Seated leg curl', 'シーテッド・レッグ・カール', 1, 'machine'],
  ['lyingcurl', 'Lying leg curl', 'レッグ・カール（ライイング）', 1, 'machine'],
  ['linearleg', 'Linear leg press', 'プレートロード・リニア・レッグ・プレス', 1, 'machine'],
  ['vsquat', 'V squat', 'プレートロード・Vスクワット', 1, 'machine'],
  ['calf', 'Standing calf', 'スタンディング・カーフ', 1, 'machine'],
  ['hack', 'Hack squat', 'プレートロード・ハック・スクワット', 1, 'machine'],
  ['abcrunch', 'MTS ab crunch', 'MTSアブドミナル・クランチ', 1, 'machine'],
  ['torso', 'Torso rotation', 'トーソ・ローテーション', 1, 'machine'],
  ['abbench', 'Decline / ab bench', 'デクライン/アブドミナル・ベンチ', 1, 'machine'],
  ['legraise', 'Leg raise station', 'レッグレイズ', 1, 'machine'],
].map(([id, n, jp, x, g]) => ({ id, n, jp, x, g }));

// muscle presets (checked against the research, v34: squats and leg presses grow the adductors and glutes, barely the
// hamstrings, Kubo 2019; hinges use the adductor magnus; pulldowns and pull-ups work the middle traps too)
const CHEST = { chest: 1, triceps: .55, deltoids: .45 };
const INCL = { chest: 1, deltoids: .65, triceps: .5 };
const FLY = { chest: 1, deltoids: .35 };
const SHP = { deltoids: 1, triceps: .55, trapezius: .3 };
const SIDE = { deltoids: 1, trapezius: .35 };
const REAR = { deltoids: 1, 'upper-back': .5, trapezius: .5 };
const TRI = { triceps: 1 };
const PULLDN = { 'upper-back': 1, biceps: .55, deltoids: .35, trapezius: .35, forearm: .25 };
const ROW = { 'upper-back': 1, trapezius: .65, biceps: .45, deltoids: .4 };
const BI = { biceps: 1, forearm: .5 };
const BRACH = { forearm: 1, biceps: .6 };
const SQUAT = { quadriceps: 1, gluteal: .8, adductors: .6, hamstring: .2 };
const PRESS = { quadriceps: 1, gluteal: .7, adductors: .5, hamstring: .2 };
const LUNGE = { quadriceps: 1, gluteal: .85, hamstring: .4, adductors: .35 };
const HINGE = { hamstring: 1, gluteal: .85, adductors: .45, 'lower-back': .6, forearm: .3 };
const GLUTE = { gluteal: 1, hamstring: .5, quadriceps: .3 };
const HAM = { hamstring: 1, calves: .3 };
const CALF = { calves: 1 };
const ABS = { abs: 1, obliques: .4 };
const OBL = { obliques: 1, abs: .5 };

const L = [];
const X = (n, eq, c, day, role, f, k = 'kg') => L.push({ n, eq, c, day, role, f, k });
const C = 'compound', I = 'isolation';

// ---- machines ----
X('Lat pulldown', 'latpd', 'back', 'pull', C, PULLDN);
X('Close-grip lat pulldown', 'latpd', 'back', 'pull', C, { 'upper-back': 1, biceps: .65, trapezius: .35, forearm: .3 });
X('Reverse-grip lat pulldown', 'latpd', 'back', 'pull', C, { 'upper-back': 1, biceps: .75, trapezius: .35, forearm: .3 });
X('Lat pulldown (pulley)', 'latlow', 'back', 'pull', C, PULLDN);
X('Low row (pulley)', 'latlow', 'back', 'pull', C, ROW);
X('Front lat pulldown', 'frontlat', 'back', 'pull', C, PULLDN);
X('Iso-lateral row', 'isorow', 'back', 'pull', C, ROW);
X('Seated row', 'seatedrow', 'back', 'pull', C, ROW);
X('Assisted chin-up', 'assist', 'back', 'pull', C, { 'upper-back': 1, biceps: .7, trapezius: .35, forearm: .35 }, 'assist');
X('Assisted dip', 'assist', 'chest', 'push', C, { triceps: 1, chest: .8, deltoids: .4 }, 'assist');
X('T-bar row', 'tbar', 'back', 'pull', C, { 'upper-back': 1, trapezius: .7, 'lower-back': .4, biceps: .4 });
X('Iso-lateral D.Y. row', 'dyrow', 'back', 'pull', C, ROW);
X('Back extension', 'backext', 'back', 'pull', I, { 'lower-back': 1, gluteal: .6, hamstring: .5 }, 'reps');
X('Chest press', 'chestpress', 'chest', 'push', C, CHEST);
X('Decline chest press', 'declinepress', 'chest', 'push', C, { chest: 1, triceps: .55, deltoids: .3 });
X('Horizontal bench press', 'horizbench', 'chest', 'push', C, CHEST);
X('Dual axis chest press', 'dualchest', 'chest', 'push', C, CHEST);
X('Iso-lateral incline press', 'isoincline', 'chest', 'push', C, INCL);
X('Pec fly', 'pecfly', 'chest', 'push', I, FLY);
X('Rear delt fly (machine)', 'pecfly', 'shoulders', 'pull', I, REAR);
X('Biceps curl (machine)', 'bicepcurl', 'arms', 'pull', I, BI);
X('Shoulder press', 'shpress', 'shoulders', 'push', C, SHP);
X('Lateral raise (machine)', 'latraise', 'shoulders', 'push', I, SIDE);
X('Iso-lateral shoulder press', 'isoshoulder', 'shoulders', 'push', C, SHP);
X('Arc leg press', 'arcleg', 'legs', 'legs', C, PRESS);
X('Hip abduction', 'hipab', 'glutes', 'legs', I, { gluteal: 1 });
X('Hip adduction', 'hipab', 'legs', 'legs', I, { adductors: 1 });
X('Pendulum squat', 'pendulum', 'legs', 'legs', C, { quadriceps: 1, gluteal: .6, adductors: .5 });
X('Hip thrust (Booty Builder)', 'booty', 'glutes', 'legs', C, { gluteal: 1, hamstring: .5, quadriceps: .3 });
X('Leg extension', 'legext', 'legs', 'legs', I, { quadriceps: 1 });
X('Seated leg curl', 'seatedcurl', 'legs', 'legs', I, HAM);
X('Lying leg curl', 'lyingcurl', 'legs', 'legs', I, { hamstring: 1, calves: .35, gluteal: .3 });
X('Linear leg press', 'linearleg', 'legs', 'legs', C, PRESS);
X('V squat', 'vsquat', 'legs', 'legs', C, { quadriceps: 1, gluteal: .75, adductors: .5 });
X('Standing calf raise', 'calf', 'legs', 'legs', I, CALF);
X('Hack squat', 'hack', 'legs', 'legs', C, { quadriceps: 1, gluteal: .6, adductors: .5 });
X('Ab crunch (MTS)', 'abcrunch', 'core', 'core', I, ABS);
X('Torso rotation', 'torso', 'core', 'core', I, OBL);
X('Decline sit-up', 'abbench', 'core', 'core', I, ABS, 'reps');
X('Leg raise', 'legraise', 'core', 'core', I, { abs: 1, obliques: .5, forearm: .3 }, 'reps');

// ---- free weights: barbell ----
X('Barbell back squat', 'rack', 'legs', 'legs', C, { ...SQUAT, 'lower-back': .4 });
X('Barbell front squat', 'rack', 'legs', 'legs', C, { quadriceps: 1, gluteal: .7, adductors: .5, abs: .4, 'upper-back': .3 });
X('Barbell bench press', 'rack', 'chest', 'push', C, CHEST);
X('Barbell overhead press', 'rack', 'shoulders', 'push', C, { ...SHP, abs: .3 });
X('Barbell row', 'rack', 'back', 'pull', C, { ...ROW, 'lower-back': .45 });
X('Smith machine squat', 'smith', 'legs', 'legs', C, SQUAT);
X('Smith incline press', 'smith', 'chest', 'push', C, INCL);
X('Smith split squat', 'smith', 'legs', 'legs', C, LUNGE);
X('Deadlift', 'platform', 'back', 'pull', C, { 'lower-back': .9, gluteal: .9, hamstring: .8, adductors: .45, trapezius: .5, quadriceps: .4, forearm: .4 });
X('Romanian deadlift', 'platform', 'legs', 'legs', C, HINGE);
X('Barbell hip thrust', 'platform', 'glutes', 'legs', C, GLUTE);
X('Bench dip', 'bench', 'arms', 'push', I, { triceps: 1, chest: .4, deltoids: .35 }, 'reps');
X('Seated arm curl (EZ bar)', 'armcurl', 'arms', 'pull', I, BI);

// ---- dumbbells (most use an adjustable bench) ----
X('Dumbbell bench press', 'db', 'chest', 'push', C, CHEST);
X('Dumbbell incline press', 'db', 'chest', 'push', C, INCL);
X('Dumbbell squeeze press', 'db', 'chest', 'push', C, { chest: 1, triceps: .6 });
X('Dumbbell fly', 'db', 'chest', 'push', I, FLY);
X('Dumbbell incline fly', 'db', 'chest', 'push', I, { chest: 1, deltoids: .45 });
X('Dumbbell pullover', 'db', 'chest', 'push', I, { chest: .9, 'upper-back': .7, triceps: .35 });
X('Dumbbell shoulder press', 'db', 'shoulders', 'push', C, SHP);
X('Arnold press', 'db', 'shoulders', 'push', C, { deltoids: 1, triceps: .5 });
X('Dumbbell lateral raise', 'db', 'shoulders', 'push', I, SIDE);
X('Dumbbell front raise', 'db', 'shoulders', 'push', I, { deltoids: 1, chest: .3 });
X('Dumbbell overhead triceps extension', 'db', 'arms', 'push', I, TRI);
X('Dumbbell skull crusher', 'db', 'arms', 'push', I, TRI);
X('Dumbbell triceps kickback', 'db', 'arms', 'push', I, TRI);
X('Dumbbell close-grip press', 'db', 'arms', 'push', C, { triceps: 1, chest: .6, deltoids: .3 });
X('One-arm dumbbell row', 'db', 'back', 'pull', C, ROW);
X('Chest-supported dumbbell row', 'db', 'back', 'pull', C, ROW);
X('Dumbbell rear delt fly', 'db', 'shoulders', 'pull', I, REAR);
X('Dumbbell shrug', 'db', 'back', 'pull', I, { trapezius: 1, forearm: .4 });
X('Dumbbell curl', 'db', 'arms', 'pull', I, BI);
X('Dumbbell hammer curl', 'db', 'arms', 'pull', I, BRACH);
X('Incline dumbbell curl', 'db', 'arms', 'pull', I, BI);
X('Concentration curl', 'db', 'arms', 'pull', I, BI);
X('Zottman curl', 'db', 'arms', 'pull', I, BRACH);
X('Dumbbell wrist curl', 'db', 'arms', 'pull', I, { forearm: 1 });
X('Goblet squat', 'db', 'legs', 'legs', C, SQUAT);
X('Dumbbell Bulgarian split squat', 'db', 'legs', 'legs', C, LUNGE);
X('Dumbbell walking lunge', 'db', 'legs', 'legs', C, LUNGE);
X('Dumbbell reverse lunge', 'db', 'legs', 'legs', C, LUNGE);
X('Dumbbell step-up', 'db', 'legs', 'legs', C, LUNGE);
X('Dumbbell sumo squat', 'db', 'legs', 'legs', C, { quadriceps: .8, adductors: 1, gluteal: .8 });
X('Dumbbell Romanian deadlift', 'db', 'legs', 'legs', C, HINGE);
X('Single-leg dumbbell RDL', 'db', 'legs', 'legs', I, { hamstring: 1, gluteal: .9, adductors: .4 });
X('Dumbbell hip thrust', 'db', 'glutes', 'legs', I, GLUTE);
X('Dumbbell calf raise', 'db', 'legs', 'legs', I, CALF);
X('Dumbbell side bend', 'db', 'core', 'core', I, { obliques: 1 });
X('Dumbbell Russian twist', 'db', 'core', 'core', I, OBL);

// ---- cables: dual adjustable pulley (with pad) ----
X('Cable fly', 'pulley', 'chest', 'push', I, FLY);
X('High-to-low cable fly', 'pulley', 'chest', 'push', I, FLY);
X('Low-to-high cable fly', 'pulley', 'chest', 'push', I, { chest: 1, deltoids: .5 });
X('Standing cable chest press', 'pulley', 'chest', 'push', C, CHEST);
X('Cable triceps pushdown (bar)', 'pulley', 'arms', 'push', I, TRI);
X('Cable rope pushdown', 'pulley', 'arms', 'push', I, TRI);
X('Overhead cable triceps extension', 'pulley', 'arms', 'push', I, TRI);
X('Single-arm cable pushdown', 'pulley', 'arms', 'push', I, TRI);
X('Cable lateral raise', 'pulley', 'shoulders', 'push', I, SIDE);
X('Cable front raise', 'pulley', 'shoulders', 'push', I, { deltoids: 1, chest: .3 });
X('Cable Y-raise', 'pulley', 'shoulders', 'push', I, { deltoids: 1, trapezius: .6 });
X('Cable upright row', 'pulley', 'shoulders', 'push', C, { deltoids: 1, trapezius: .7, biceps: .3 });
X('Cable face pull', 'pulley', 'shoulders', 'pull', I, { deltoids: .9, trapezius: .8, 'upper-back': .5 });
X('Cable rear delt fly', 'pulley', 'shoulders', 'pull', I, REAR);
X('Cable biceps curl (bar)', 'pulley', 'arms', 'pull', I, BI);
X('Cable rope hammer curl', 'pulley', 'arms', 'pull', I, BRACH);
X('Bayesian cable curl', 'pulley', 'arms', 'pull', I, BI);
X('Cable high curl', 'pulley', 'arms', 'pull', I, BI);
X('Cable reverse curl', 'pulley', 'arms', 'pull', I, BRACH);
X('Single-arm cable pulldown', 'pulley', 'back', 'pull', C, PULLDN);
X('Straight-arm cable pulldown', 'pulley', 'back', 'pull', I, { 'upper-back': 1, triceps: .3 });
X('Single-arm cable row', 'pulley', 'back', 'pull', C, ROW);
X('Cable crunch', 'pulley', 'core', 'core', I, ABS);

// ---- cables: 72" pulley rig (pull-up bar, more room) ----
X('Pull-up', 'pulley72', 'back', 'pull', C, { 'upper-back': 1, biceps: .6, trapezius: .4, deltoids: .3, forearm: .4 }, 'reps');
X('Chin-up', 'pulley72', 'back', 'pull', C, { 'upper-back': 1, biceps: .8, trapezius: .35, deltoids: .3, forearm: .4 }, 'reps');
X('Cable shrug', 'pulley72', 'back', 'pull', I, { trapezius: 1, forearm: .4 });
X('Cable pull-through', 'pulley72', 'glutes', 'legs', C, GLUTE);
X('Cable glute kickback', 'pulley72', 'glutes', 'legs', I, { gluteal: 1, hamstring: .3 });
X('Standing cable hip abduction', 'pulley72', 'glutes', 'legs', I, { gluteal: 1 });
X('Cable Romanian deadlift', 'pulley72', 'legs', 'legs', C, HINGE);
X('Cable woodchopper', 'pulley72', 'core', 'core', I, OBL);
X('Pallof press', 'pulley72', 'core', 'core', I, { obliques: 1, abs: .6 });

// ---- cardio ----
X('Treadmill', 'treadmill', 'cardio', 'cardio', C, { quadriceps: .7, hamstring: .6, calves: .8, gluteal: .6 }, 'cardio');
X('Upright bike', 'upbike', 'cardio', 'cardio', C, { quadriceps: .9, calves: .5, hamstring: .4 }, 'cardio');
X('Recumbent bike', 'recumbent', 'cardio', 'cardio', C, { quadriceps: .9, hamstring: .5, gluteal: .4 }, 'cardio');
X('Cross trainer', 'elliptical', 'cardio', 'cardio', C, { quadriceps: .7, gluteal: .6, hamstring: .5, deltoids: .35, 'upper-back': .3 }, 'cardio');
X('Stair climber', 'climber', 'cardio', 'cardio', C, { gluteal: .9, quadriceps: .9, calves: .7, hamstring: .4 }, 'cardio');

const CATS = [
  ['back', 'Back', '背中'], ['chest', 'Chest', '胸'], ['shoulders', 'Shoulders', '肩'], ['arms', 'Arms', '腕'],
  ['legs', 'Legs', '脚'], ['glutes', 'Glutes', '臀'], ['core', 'Core', '腹'], ['cardio', 'Cardio', '有酸素'],
];

// GYMS: which gym's machines and photos to show; photos are <folder><equipment id>.jpg. Add a gym here.
const GYMS = [{ id: 'af-shimoigusa', name: 'Anytime Fitness 下井草', photos: 'photos/' }];
globalThis.GYMS = GYMS; globalThis.EQUIP = EQUIP; globalThis.CATALOG = L; globalThis.CATS = CATS;
if (typeof module !== 'undefined') module.exports = { GYMS, EQUIP, CATALOG: L, CATS };
})();
