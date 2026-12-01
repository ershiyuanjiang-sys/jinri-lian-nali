import { readFile, writeFile } from 'node:fs/promises';

// Input: data/exercises.zh.json from gengyueworks/gym-exercise-guide at the revision below.
const revision = 'ed41bb3a262fee9dd8d7d0aa3437696dcef601ed';
const source = JSON.parse(await readFile(process.argv[2], 'utf8'));
const map = {
  abdominals: ['abs'], hamstrings: ['hamstrings'], calves: ['calves'],
  shoulders: ['frontDelt', 'sideDelt', 'rearDelt'], adductors: ['adductors'],
  glutes: ['glutes'], quadriceps: ['quads'], biceps: ['biceps'], forearms: ['forearm'],
  abductors: ['hipAbductors'], triceps: ['triceps'], chest: ['chest'],
  'lower back': ['erectors'], traps: ['traps'], 'middle back': ['upperBack'], lats: ['lats'], neck: ['neck'],
};
const names = {
  '3_4_Sit-Up': '3/4 仰卧起坐',
  Ab_Crunch_Machine: '器械卷腹',
  Bicycling_Stationary: '动感单车',
  Elliptical_Trainer: '椭圆机',
  Jogging_Treadmill: '跑步机慢跑',
  Running_Treadmill: '跑步机跑步',
  Rowing_Stationary: '划船机划船',
  Walking_Treadmill: '跑步机走路',
  Trail_Running_Walking: '越野跑与徒步',
  'Bent_Over_Two-Dumbbell_Row_With_Palms_In': '俯身双哑铃对握划船',
};
const equipment = {
  Bicycling_Stationary: '固定单车',
  Rowing_Stationary: '划船机',
  Step_Mill: '楼梯机',
};
const rows = source.filter(row => row.category !== 'stretching').map(row => {
  const name = names[row.id] ?? row.name_zh;
  const delt = /后束|反向飞鸟/.test(name) ? ['rearDelt'] : /前平举|前束/.test(name) ? ['frontDelt'] : /侧平举|中束/.test(name) ? ['sideDelt'] : map.shoulders;
  const primary = [...new Set(row.primaryMuscles.flatMap(muscle => muscle === 'shoulders' ? delt : map[muscle]))];
  const secondary = [...new Set(row.secondaryMuscles.flatMap(name => map[name]))].filter(key => !primary.includes(key));
  if (!name || !primary.length || [...primary, ...secondary].includes(undefined)) throw Error(`Unmapped catalog row ${row.id}`);
  return [row.id, name, row.name_en, equipment[row.id] ?? row.equipment_zh, primary, secondary];
});
const header = `// Chinese names and muscle labels adapted from gengyueworks/gym-exercise-guide (${revision}), The Unlicense.\n`;
await writeFile(new URL('./docs/exercise-library.js', import.meta.url), `${header}export default [\n${rows.map(row => `  ${JSON.stringify(row)},`).join('\n')}\n];\n`);
console.log(`Imported ${rows.length} exercise rows.`);
