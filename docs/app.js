import { exercises, muscles, searchExercises } from './exercises.js';
import { createTrainingImage } from './training-image.js';

const byId = id => document.getElementById(id);
const search = byId('search');
const suggestions = byId('suggestions');
const detail = byId('exercise-detail');
const dateInput = byId('training-date');
const feedback = byId('feedback');
const dayLog = byId('day-log');
const dayMuscles = byId('day-muscles');
const moreResults = byId('more-results');
const customDialog = byId('custom-dialog');
const customForm = byId('custom-form');
const customName = customForm.elements.namedItem('exercise-name');
const customError = byId('custom-error');
const generateImage = byId('generate-image');
const imageError = byId('image-error');
const imageDialog = byId('image-dialog');
const imagePreview = byId('image-preview');
const saveImage = byId('save-image');
const shareImage = byId('share-image');
const shareError = byId('share-error');
const storageKey = 'jinri-lian-nali.workouts.v1';
const muscleNames = keys => keys.map(key => muscles[key][0]).join('、');
const escapeText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const pageSize = 12;

function localDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const today = () => localDate(new Date());
let date = today();
let selected = null;
let records = {};
let storageAvailable = true;
let updateModel = () => {};
let captureViews;
let imageFile;
let resultLimit = pageSize;
let customRole = 'primary';
const customMuscles = new Map();

function announce(message) {
  feedback.textContent = message;
  feedback.hidden = !message;
}

byId('catalog-count').textContent = `${exercises.size} 个内置动作`;
try {
  records = JSON.parse(localStorage.getItem(storageKey)) ?? {};
} catch {
  storageAvailable = false;
  announce('无法读取本地训练记录。请检查浏览器的存储设置后刷新。');
}
for (const exercise of records.customExercises ?? []) exercises.set(exercise.id, exercise);

function getDayTraining() {
  const dayExercises = (records[date] ?? []).map(id => exercises.get(id));
  const covered = new Set(dayExercises.flatMap(exercise => [...exercise.primary, ...exercise.secondary]));
  return { dayExercises, covered };
}

function renderDay() {
  const { dayExercises, covered } = getDayTraining();
  const currentDay = today();

  dateInput.max = currentDay;
  dateInput.value = date;
  byId('next-day').disabled = date >= currentDay;
  const [, month, day] = date.split('-');
  const shortDate = `${Number(month)}月${Number(day)}日`;
  byId('date-label').textContent = date === currentDay ? `今天 · ${shortDate}` : date.replaceAll('-', '/');
  byId('log-count').textContent = `${dayExercises.length} 项动作`;
  byId('body-subtitle').textContent = covered.size ? `${covered.size} 个肌群练到了` : '添加动作后，练到的肌群会标红';
  generateImage.hidden = !dayExercises.length;
  imageError.hidden = true;

  dayLog.innerHTML = dayExercises.length ? `<ul class="log-list">${dayExercises.map((exercise, index) => `
    <li class="log-row"><div><strong>${escapeText(exercise.name)}</strong>
    <p>${muscleNames(exercise.primary)}</p></div>
    <button type="button" class="remove-button" data-index="${index}" aria-label="移除${escapeText(exercise.name)}">移除</button></li>`
  ).join('')}</ul>` : '<p class="log-empty empty-message">这一天还没有训练记录。</p>';
  dayMuscles.innerHTML = [...covered].map(key => `<span>${muscles[key][0]}</span>`).join('');
  dayMuscles.hidden = !covered.size;
  updateModel(covered);
}

function saveDay(ids, customExercise) {
  if (!storageAvailable) {
    announce('浏览器当前无法保存训练记录。');
    return false;
  }
  const next = { ...records, [date]: ids };
  if (customExercise) next.customExercises = [...(records.customExercises ?? []), customExercise];
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    announce('保存失败。请检查浏览器的存储空间和设置。');
    return false;
  }
  records = next;
  if (customExercise) exercises.set(customExercise.id, customExercise);
  renderDay();
  return true;
}

function renderSearch() {
  const results = searchExercises(search.value);
  suggestions.innerHTML = results.length ? results.slice(0, resultLimit).map(exercise => `
    <button type="button" class="suggestion" data-exercise="${escapeText(exercise.id)}" aria-pressed="${exercise === selected}">${escapeText(exercise.name)}</button>`
  ).join('') : '<p class="empty-message">没有匹配结果。可以换个关键词，或添加自定义动作。</p>';
  moreResults.hidden = results.length <= resultLimit;
  moreResults.textContent = `显示更多（${results.length - resultLimit}）`;
  detail.hidden = !selected;
  detail.innerHTML = selected ? `
    <h3>${escapeText(selected.name)}${selected.equipment ? `<small>${escapeText(selected.equipment)}</small>` : ''}</h3>
    <p><span>主要肌群</span>${muscleNames(selected.primary)}</p>
    ${selected.secondary.length ? `<p><span>辅助肌群</span>${muscleNames(selected.secondary)}</p>` : ''}
    <button type="button" class="add-button">${date === today() ? '记入今天' : '记入当天'}</button>` : '';
}

generateImage.addEventListener('click', async () => {
  const imageDate = date;
  const { dayExercises, covered } = getDayTraining();
  generateImage.disabled = true;
  generateImage.textContent = '正在生成…';
  imageError.hidden = true;
  try {
    const png = await createTrainingImage({ date: imageDate, exercises: dayExercises, covered, muscleNames, views: captureViews?.() ?? [] });
    if (!png) throw Error('Unable to encode training image');
    imageFile = new File([png], `训练记录-${imageDate}.png`, { type: 'image/png' });
    const url = URL.createObjectURL(imageFile);
    imagePreview.alt = `${imageDate} 的训练记录图片`;
    imagePreview.src = url;
    saveImage.href = url;
    saveImage.download = imageFile.name;
    shareImage.hidden = !navigator.share || !navigator.canShare?.({ files: [imageFile] });
    shareError.hidden = true;
    imageDialog.showModal();
  } catch (error) {
    console.error(error);
    imageError.textContent = '图片生成失败，请重试。';
    imageError.hidden = false;
  } finally {
    generateImage.disabled = false;
    generateImage.textContent = '生成训练图片';
  }
});

byId('close-image').addEventListener('click', () => imageDialog.close());
imageDialog.addEventListener('close', () => {
  URL.revokeObjectURL(imagePreview.src);
  imagePreview.removeAttribute('src');
  saveImage.removeAttribute('href');
  imageFile = undefined;
  generateImage.focus({ preventScroll: true });
});

search.addEventListener('input', () => {
  selected = null;
  resultLimit = pageSize;
  announce('');
  renderSearch();
});
shareImage.addEventListener('click', async () => {
  shareImage.disabled = true;
  shareError.hidden = true;
  try {
    await navigator.share({ files: [imageFile], title: '训练记录' });
  } catch (error) {
    if (error.name !== 'AbortError') {
      shareError.textContent = '没有分享成功。可以先保存 PNG，再到其他应用里分享。';
      shareError.hidden = false;
    }
  } finally {
    shareImage.disabled = false;
  }
});
moreResults.addEventListener('click', event => {
  const firstNew = resultLimit;
  resultLimit += pageSize;
  renderSearch();
  if (event.detail === 0) suggestions.children[firstNew].focus({ preventScroll: true });
});
search.addEventListener('keydown', event => {
  if (event.isComposing || (event.key !== 'Enter' && event.key !== 'ArrowDown')) return;
  event.preventDefault();
  suggestions.querySelector('button')?.focus();
});
suggestions.addEventListener('click', event => {
  const button = event.target.closest('button[data-exercise]');
  if (!button) return;
  selected = exercises.get(button.dataset.exercise);
  announce('');
  renderSearch();
  detail.querySelector('button').focus({ preventScroll: true });
});
detail.addEventListener('click', event => {
  if (!event.target.matches('.add-button')) return;
  if (!saveDay([...(records[date] ?? []), selected.id])) return;
  finishAdd(selected.name);
  if (event.detail === 0) search.focus({ preventScroll: true });
});

function finishAdd(name) {
  announce(`已记录${name}，肌群图已更新。`);
  selected = null;
  search.value = '';
  resultLimit = pageSize;
  renderSearch();
}

const musclePicker = byId('custom-muscles');
musclePicker.innerHTML = Object.entries(muscles).map(([key, [name]]) =>
  `<button type="button" class="suggestion" data-muscle="${key}" aria-pressed="false">${name}</button>`).join('');

function renderCustomChoices() {
  for (const button of customForm.querySelectorAll('[data-pick-role]')) {
    button.setAttribute('aria-pressed', String(button.dataset.pickRole === customRole));
  }
  for (const chip of musclePicker.children) {
    const assignment = customMuscles.get(chip.dataset.muscle);
    chip.toggleAttribute('data-assigned', Boolean(assignment));
    chip.setAttribute('aria-pressed', String(assignment === customRole));
  }
  byId('custom-selection').innerHTML = ['primary', 'secondary'].map((role, index) => {
    const names = muscleNames([...customMuscles].filter(([, assignment]) => assignment === role).map(([key]) => key));
    return `<p><strong>${index === 0 ? '主要' : '辅助'}</strong>${names || '未选'}</p>`;
  }).join('');
}

byId('custom-open').addEventListener('click', () => {
  customName.value = search.value.trim().slice(0, 60);
  customRole = 'primary';
  customMuscles.clear();
  customError.hidden = true;
  renderCustomChoices();
  customDialog.showModal();
});
byId('custom-cancel').addEventListener('click', () => customDialog.close());
customForm.addEventListener('click', event => {
  const { pickRole, muscle } = event.target.dataset;
  if (!pickRole && !muscle) return;
  if (pickRole) customRole = pickRole;
  else if (customMuscles.get(muscle) === customRole) customMuscles.delete(muscle);
  else customMuscles.set(muscle, customRole);
  customError.hidden = true;
  renderCustomChoices();
});
customForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = customName.value.trim();
  const primary = [];
  const secondary = [];
  for (const [key, assignment] of customMuscles) (assignment === 'primary' ? primary : secondary).push(key);
  if (!name || !primary.length) {
    customError.textContent = !name ? '请输入动作名称。' : '请至少选择一项主要肌群。';
    customError.hidden = false;
    return;
  }
  const custom = { id: `custom-${crypto.randomUUID()}`, name, primary, secondary, aliases: [] };
  if (!saveDay([...(records[date] ?? []), custom.id], custom)) {
    customError.textContent = feedback.textContent;
    customError.hidden = false;
    return;
  }
  customDialog.close();
  finishAdd(name);
});
dayLog.addEventListener('click', event => {
  const button = event.target.closest('button[data-index]');
  if (!button) return;
  const ids = [...records[date]];
  const index = Number(button.dataset.index);
  const [removed] = ids.splice(index, 1);
  if (saveDay(ids)) {
    announce(`已移除${exercises.get(removed).name}。`);
    if (event.detail === 0) (dayLog.querySelector(`[data-index="${Math.min(index, ids.length - 1)}"]`) ?? search).focus({ preventScroll: true });
  }
});

function selectDate(nextDate) {
  date = nextDate;
  announce('');
  renderDay();
  renderSearch();
}

function stepDate(days) {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + days);
  selectDate(localDate(next));
}

dateInput.addEventListener('change', () => {
  if (dateInput.validity.valid) selectDate(dateInput.value);
  else dateInput.value = date;
});
byId('prev-day').addEventListener('click', () => stepDate(-1));
byId('next-day').addEventListener('click', () => stepDate(1));

renderSearch();
renderDay();
try {
  const { mountBody } = await import('./body.js');
  ({ updateCoverage: updateModel, captureViews } = await mountBody());
  renderDay();
} catch (error) {
  console.error(error);
  byId('model-status').textContent = '3D 人体加载失败。你仍可查看下方的肌群列表。';
}
