import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import { exercises, muscles, searchExercises } from './docs/exercises.js';

const model = await readFile(new URL('./docs/assets/ecorche.glb', import.meta.url));
const modelData = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)));
const modelNames = modelData.nodes.filter(node => 'mesh' in node).map(node => node.extras.name.toLowerCase());
for (const [label, pattern] of Object.values(muscles)) {
  assert.ok(modelNames.some(name => pattern.test(name)), label);
}
for (const exercise of exercises.values()) {
  const keys = [...exercise.primary, ...exercise.secondary];
  assert.equal(new Set(keys).size, keys.length, exercise.name);
  for (const key of keys) assert.ok(key in muscles, `${exercise.name} → ${key}`);
}
assert.equal(searchExercises('深蹲')[0].name, '杠铃背蹲');
assert.equal(searchExercises('Bench Press')[0].name, '杠铃卧推');
assert.ok(exercises.size >= 750);
assert.equal(searchExercises('反手高位下拉')[0].name, '反握高位下拉');
assert.equal(searchExercises('椭圆机')[0].name, '椭圆机');
assert.equal(searchExercises('后束 绳索')[0].primary[0], 'rearDelt');
assert.equal(searchExercises('史密斯机卧推')[0].id, 'smith-bench');
assert.equal(searchExercises('倒蹬机')[0].id, 'leg-press');
assert.equal(searchExercises('不存在的动作').length, 0);
console.log(`${exercises.size} 项动作与 ${Object.keys(muscles).length} 组模型映射通过校验。`);

if (!process.argv[2]) process.exit(0);
const siteUrl = process.argv[4];
const testBase = '/jinri-lian-nali/';
const testReleases = ['1-aaaaaaaaaaaa', '2-bbbbbbbbbbbb', '3-cccccccccccc'];
let servedRelease = testReleases[0];
const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'jinri-chrome-'));
const stage = join(profile, 'staged-site');

const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.glb': 'model/gltf-binary' };
const server = createServer(async (request, response) => {
  const target = new URL(request.url, 'http://localhost');
  const path = target.pathname.slice(testBase.length);
  if (path === 'version.json') {
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ release: servedRelease }));
    return;
  }
  try {
    const relative = path || `releases/${servedRelease}/index.html`;
    const file = await readFile(join(stage, relative));
    response.writeHead(200, { 'Content-Type': mime[extname(relative)] });
    response.end(file);
  } catch {
    response.writeHead(404).end();
  }
});
if (!siteUrl) {
  for (const release of testReleases) {
    execFileSync(process.execPath, [fileURLToPath(new URL('./stage-pages.mjs', import.meta.url)), stage, testBase, release]);
  }
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
}

const browser = spawn(process.argv[2], ['--headless=new', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, 'about:blank']);
let ws;

try {
  const endpoint = await new Promise((resolve, reject) => {
    browser.once('error', reject);
    browser.once('exit', code => reject(Error(`Chromium exited: ${code}`)));
    browser.stderr.on('data', chunk => {
      const address = String(chunk).match(/DevTools listening on (ws:\/\/[^/]+)/)?.[1];
      if (address) resolve(address.replace('ws:', 'http:'));
    });
  });
  const [tab] = await (await fetch(`${endpoint}/json/list`)).json();
  ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    pending.get(message.id)(message);
    pending.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, message => message.error ? reject(Error(message.error.message)) : resolve(message.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async expression => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate(expression)) return;
      await setTimeout(150);
    }
    throw Error(`Timed out: ${expression}`);
  };
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill = value => evaluate(`(()=>{const input=document.querySelector('#search'); input.value=${JSON.stringify(value)}; input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const count = () => evaluate(`document.querySelectorAll('.log-row').length`);
  const screenshot = async name => {
    if (!process.argv[3]) return;
    const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await writeFile(join(process.argv[3], `${name}.png`), Buffer.from(capture.data, 'base64'));
  };

  await send('Emulation.setDeviceMetricsOverride', { mobile: true, width: 390, height: 844, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const navigation = await send('Page.navigate', { url: siteUrl ?? `http://127.0.0.1:${server.address().port}${testBase}` });
  assert.equal(navigation.errorText, undefined);
  const modelReady = `document.querySelector('#model-status')?.hidden`;
  await waitFor(modelReady);
  assert.equal(await count(), 0);
  assert.equal(await evaluate('document.documentElement.scrollWidth'), 390);
  assert.equal(await evaluate(`document.querySelector('#generate-image').hidden`), true);
  assert.equal(await evaluate(`document.querySelector('.site-footer a').href`), 'https://github.com/ershiyuanjiang-sys/jinri-lian-nali');
  await screenshot('mobile-empty');

  await fill('卧推');
  await click('[data-exercise="bench"]');
  assert.match(await evaluate(`document.querySelector('#exercise-detail').textContent`), /主要肌群胸大肌[\s\S]*辅助肌群三角肌前束、肱三头肌/);
  await click('.add-button');
  await fill('深蹲');
  await click('[data-exercise="back-squat"]');
  await click('.add-button');
  assert.equal(await count(), 2);
  assert.equal(await evaluate(`document.querySelectorAll('#day-muscles span').length`), 8);
  assert.match(await evaluate(`document.querySelector('#day-muscles').textContent`), /胸大肌[\s\S]*股四头肌/);
  await screenshot('mobile-trained');
  const dragStart = await evaluate(`(()=>{const r=document.querySelector('#body-canvas').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [dragStart] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: dragStart.x + 80, y: dragStart.y }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await evaluate(`document.querySelector('#front-view').getAttribute('aria-pressed')`), 'false');
  await click('#back-view');
  assert.equal(await evaluate(`document.querySelector('#back-view').getAttribute('aria-pressed')`), 'true');
  await click('#focus-muscles');
  await click('#zoom-in');
  await screenshot('mobile-back-focused');
  assert.equal(await evaluate(`document.querySelector('#image-dialog').open`), false);
  await evaluate(`Object.defineProperties(navigator, {
    canShare: { value: data => data.files[0].type === 'image/png' },
    share: { value: async data => { window.sharedImage = data.files[0].name; } },
  })`);
  await click('#generate-image');
  await waitFor(`document.querySelector('#image-dialog').open && document.querySelector('#image-preview').naturalWidth === 800`);
  const expectedName = await evaluate("'训练记录-' + document.querySelector('#training-date').value + '.png'");
  assert.equal(await evaluate(`document.querySelector('#save-image').download`), expectedName);
  const redPixels = await evaluate(`(() => {
    const image = document.querySelector('#image-preview');
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return [44, 400].map(x => {
      const pixels = ctx.getImageData(x, 232, 356, 366).data;
      let red = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 150 && pixels[i + 1] < 95 && pixels[i + 2] < 95) red++;
      }
      return red;
    });
  })()`);
  assert.ok(redPixels.every(count => count > 100), `PNG highlights per view: ${redPixels.join(', ')}`);
  assert.equal(await evaluate(`document.querySelector('#share-image').hidden`), false);
  await click('#share-image');
  assert.equal(await evaluate('window.sharedImage'), expectedName);
  const downloadPath = join(profile, 'downloads');
  await mkdir(downloadPath, { recursive: true });
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath });
  await click('#save-image');
  let downloaded;
  for (let attempt = 0; attempt < 40 && !downloaded; attempt++) {
    downloaded = await readFile(join(downloadPath, expectedName)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!downloaded) await setTimeout(100);
  }
  assert.equal(downloaded?.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  if (process.argv[3]) await writeFile(join(process.argv[3], 'training-card.png'), downloaded);
  await screenshot('mobile-training-preview');
  await click('#close-image');
  assert.equal(await evaluate(`document.querySelector('#back-view').getAttribute('aria-pressed')`), 'true');
  assert.equal(await evaluate(`document.querySelector('#focus-muscles').getAttribute('aria-pressed')`), 'true');
  await click('#prev-day');
  assert.equal(await count(), 0);
  assert.equal(await evaluate(`document.querySelector('#generate-image').hidden`), true);
  assert.equal(await evaluate(`document.querySelector('#focus-muscles').disabled`), true);
  await fill('提踵');
  await click('[data-exercise="calf-raise"]');
  await click('.add-button');
  assert.equal(await evaluate(`document.querySelector('#day-muscles').textContent`), '小腿三头肌');
  await click('#next-day');
  assert.equal(await count(), 2);
  await send('Page.reload');
  await waitFor(modelReady);
  assert.equal(await count(), 2);
  await click('[data-index="0"]');
  assert.equal(await count(), 1);
  assert.doesNotMatch(await evaluate(`document.querySelector('#day-muscles').textContent`), /胸大肌/);
  await click('#prev-day');
  assert.equal(await count(), 1);
  await click('#next-day');

  await fill('哑铃');
  assert.equal(await evaluate(`document.querySelectorAll('#suggestions button').length`), 12);
  await click('#more-results');
  assert.equal(await evaluate(`document.querySelectorAll('#suggestions button').length`), 24);
  await fill('椭圆机');
  await click('[data-exercise="lib-Elliptical_Trainer"]');
  assert.match(await evaluate(`document.querySelector('#exercise-detail').textContent`), /主要肌群股四头肌/);
  await click('.add-button');
  await fill('<自测台阶转体>');
  assert.match(await evaluate(`document.querySelector('#suggestions').textContent`), /没有匹配结果/);
  await click('#custom-open');
  assert.equal(await evaluate(`document.querySelector('#custom-dialog').open`), true);
  await click('#custom-form button[type="submit"]');
  assert.match(await evaluate(`document.querySelector('#custom-error').textContent`), /主要肌群/);
  await click('[data-muscle="obliques"]');
  await click('[data-pick-role="secondary"]');
  await click('[data-muscle="calves"]');
  await screenshot('mobile-custom');
  await click('#custom-form button[type="submit"]');
  assert.equal(await count(), 3);
  assert.equal(await evaluate(`document.querySelector('.log-row:last-child strong').textContent`), '<自测台阶转体>');
  assert.match(await evaluate(`document.querySelector('#day-muscles').textContent`), /腹斜肌/);
  await send('Page.reload');
  await waitFor(modelReady);
  assert.equal(await count(), 3);
  await click('#prev-day');
  await fill('台阶转体');
  await click('[data-exercise^="custom-"]');
  assert.match(await evaluate(`document.querySelector('#exercise-detail').textContent`), /主要肌群腹斜肌[\s\S]*辅助肌群小腿三头肌/);
  await click('.add-button');
  assert.equal(await count(), 2);
  await click('#next-day');
  assert.equal(await count(), 3);
  await send('Emulation.setDeviceMetricsOverride', { mobile: false, width: 1280, height: 900, deviceScaleFactor: 1 });
  await screenshot('desktop-trained');
  console.log('手机尺寸下的搜索、主要/辅助肌群、同日汇总、3D 加载、触屏旋转、视角切换、日期隔离、刷新持久化、删除均通过。');
  console.log('扩展动作查询、显示更多、自定义动作建档、训练汇总与跨日复用均通过。');
  console.log('按需生成图片、正反面红色像素、PNG 下载、文件分享 API 和 GitHub 入口通过。');
  const installed = `document.querySelector('meta[name="site-release"]')?.content`;
  assert.match(await evaluate(installed), /^\d+-[a-f0-9]{12}$/);
  if (siteUrl) {
    console.log(`已用全新浏览器会话匿名访问 ${siteUrl} 并完成同样的操作。`);
  } else {
    await fill('高位下拉');
    servedRelease = testReleases[1];
    await evaluate(`window.dispatchEvent(new Event('pageshow'))`);
    await waitFor(`!document.querySelector('#site-update-notice').hidden`);
    assert.equal(await evaluate(installed), testReleases[0]);
    assert.equal(await evaluate(`document.querySelector('#search').value`), '高位下拉');
    await click('#site-update-button');
    await waitFor(`${installed} === '${testReleases[1]}' && location.pathname === '${testBase}'`);
    assert.equal(await count(), 3);
    servedRelease = testReleases[2];
    await evaluate(`window.dispatchEvent(new Event('pageshow'))`);
    await waitFor(`${installed} === '${testReleases[2]}' && location.pathname === '${testBase}'`);
    await waitFor(modelReady);
    assert.equal(await count(), 3);
    console.log('保持同一分享链接，录入时提示，闲置时自动更新，已保存的记录在版本切换后保留。');
  }
} finally {
  ws?.close();
  const exited = browser.exitCode === null ? once(browser, 'exit') : Promise.resolve();
  browser.kill();
  await exited;
  server.close();
  const resolvedProfile = await realpath(profile);
  assert.equal(dirname(resolvedProfile), tempRoot);
  await rm(resolvedProfile, { recursive: true, force: true, maxRetries: 3 });
}
