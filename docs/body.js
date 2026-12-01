import * as THREE from 'three';
import { GLTFLoader } from './assets/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './assets/libs/meshopt_decoder.module.js';
import { mergeGeometries } from './assets/utils/BufferGeometryUtils.js';
import { muscles } from './exercises.js';

// Batch by muscle group so rotating the model needs only one draw per group.
function combineMeshes(source, neutral) {
  source.updateMatrixWorld(true);
  const categories = new Map(Object.entries(muscles));
  const bins = new Map();
  source.traverse(mesh => {
    if (!mesh.isMesh) return;
    const name = mesh.userData.name.toLowerCase();
    const key = [...categories].find(([, [, pattern]]) => pattern.test(name))?.[0] ?? '';
    const geometry = new THREE.BufferGeometry();
    for (const attrName of ['position', 'normal']) {
      const attr = mesh.geometry.getAttribute(attrName);
      const raw = new Float32Array(attr.count * 3);
      for (let i = 0; i < attr.count; i++) {
        raw[i * 3] = attr.getX(i);
        raw[i * 3 + 1] = attr.getY(i);
        raw[i * 3 + 2] = attr.getZ(i);
      }
      geometry.setAttribute(attrName, new THREE.BufferAttribute(raw, 3));
    }
    geometry.setIndex(mesh.geometry.index);
    geometry.applyMatrix4(mesh.matrixWorld);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(geometry);
  });
  return [...bins].map(([key, geometries]) => [key, new THREE.Mesh(mergeGeometries(geometries), neutral)]);
}

export async function mountBody() {
  const canvas = document.getElementById('body-canvas');
  const stage = document.getElementById('model-stage');
  const front = document.getElementById('front-view');
  const back = document.getElementById('back-view');
  const focus = document.getElementById('focus-muscles');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf2f2ff, 0x777384, 2.0));
  const keyLight = new THREE.DirectionalLight(0xfff2e9, 2.4);
  keyLight.position.set(3, 5, 5);
  scene.add(keyLight);
  const fill = new THREE.DirectionalLight(0xbccaff, 1.6);
  fill.position.set(-3, 2, -5);
  scene.add(fill);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 20);
  camera.position.set(0, 0, 5);
  const neutral = new THREE.MeshLambertMaterial({ color: 0x202128 });
  const highlight = new THREE.MeshLambertMaterial({ color: 0xf02f34, emissive: 0x41060a });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: source } = await loader.loadAsync(new URL('./assets/ecorche.glb', import.meta.url).href);
  const groupMeshes = combineMeshes(source, neutral);
  const body = new THREE.Group();
  body.add(...groupMeshes.map(([, mesh]) => mesh));

  const bounds = new THREE.Box3().setFromObject(body);
  const center = bounds.getCenter(new THREE.Vector3());
  const dimensions = bounds.getSize(new THREE.Vector3());
  for (const [, mesh] of groupMeshes) mesh.position.sub(center);
  scene.add(body);

  let covered = new Set();
  let zoom = 1;
  let framePending = false;
  let lastPointerX;
  let pointerId;

  function draw() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      renderer.render(scene, camera);
      framePending = false;
    });
  }

  function frameCamera(camera, width, height, zoom) {
    const aspect = width / height;
    const halfHeight = Math.max(dimensions.y, dimensions.x / aspect) * .56;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    frameCamera(camera, width, height, zoom);
    renderer.setSize(width, height, false);
    draw();
  }

  function setView(angle, side) {
    body.rotation.y = angle;
    front.setAttribute('aria-pressed', String(side === 'front'));
    back.setAttribute('aria-pressed', String(side === 'back'));
    draw();
  }

  function updateCoverage(next) {
    covered = next;
    focus.disabled = covered.size === 0;
    if (focus.disabled) focus.setAttribute('aria-pressed', 'false');
    const focused = focus.getAttribute('aria-pressed') === 'true';
    for (const [key, mesh] of groupMeshes) {
      const trained = covered.has(key);
      mesh.material = trained ? highlight : neutral;
      mesh.visible = trained || !focused;
    }
    draw();
  }

  function captureViews() {
    const width = 338;
    const height = 366;
    const previousAngle = body.rotation.y;
    const imageCamera = camera.clone();
    frameCamera(imageCamera, width, height, 1);
    renderer.setSize(width, height, false);
    for (const [, mesh] of groupMeshes) mesh.visible = true;
    try {
      return [0, Math.PI].map(angle => {
        body.rotation.y = angle;
        renderer.render(scene, imageCamera);
        const image = document.createElement('canvas');
        image.width = width;
        image.height = height;
        image.getContext('2d').drawImage(canvas, 0, 0, width, height);
        return image;
      });
    } finally {
      body.rotation.y = previousAngle;
      resize();
      updateCoverage(covered);
    }
  }

  front.addEventListener('click', () => setView(0, 'front'));
  back.addEventListener('click', () => setView(Math.PI, 'back'));
  focus.addEventListener('click', () => {
    focus.setAttribute('aria-pressed', String(focus.getAttribute('aria-pressed') !== 'true'));
    updateCoverage(covered);
  });
  document.getElementById('zoom-in').addEventListener('click', () => {
    zoom = Math.min(2.2, zoom * 1.2);
    resize();
  });
  document.getElementById('zoom-out').addEventListener('click', () => {
    zoom = Math.max(1, zoom / 1.2);
    resize();
  });
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointerId = event.pointerId;
    lastPointerX = event.clientX;
    canvas.setPointerCapture(pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointerId !== event.pointerId) return;
    const change = event.clientX - lastPointerX;
    lastPointerX = event.clientX;
    if (change) setView(body.rotation.y + change * .012);
  });
  canvas.addEventListener('lostpointercapture', () => { pointerId = undefined; });

  new ResizeObserver(resize).observe(stage);
  resize();
  document.getElementById('model-status').hidden = true;
  document.querySelector('.zoom-controls').hidden = false;
  document.getElementById('rotate-hint').hidden = false;
  return { updateCoverage, captureViews };
}
