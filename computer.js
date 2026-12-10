// A 3D desk and computer whose screen shows whatever is drawn on a canvas.
import * as THREE from "./vendor/three/three.js";

const loader = new THREE.GLTFLoader();
const models = Promise.all(["computer", "desk"].map(n => loader.loadAsync(`models/${n}.glb`)));
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ROOM = "#e8dcc4";

/** draw(ctx, w, h, seconds) paints the screen; frame(camera, look, seconds) places the camera. */
export async function computer(canvas, { draw, frame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ROOM);

  const [pc, desk] = (await models).map(m => m.scene.clone());
  const solid = o => o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  solid(pc); solid(desk);

  // The model's screen is a four-corner mesh: sort its corners, then swap it for one we can paint.
  const old = pc.getObjectByName("Object001") || pc.getObjectByName("Object001_1");
  pc.updateMatrixWorld(true);
  const pos = old.geometry.attributes.position;
  const c = [0, 1, 2, 3].map(i => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(old.matrixWorld)).sort((a, b) => b.y - a.y);
  const top = c.slice(0, 2), low = c.slice(2);
  const normal = new THREE.Vector3().subVectors(top[1], top[0]).cross(new THREE.Vector3().subVectors(low[0], top[0]));
  const body = new THREE.Box3().setFromObject(pc).getCenter(new THREE.Vector3());
  const mid = c.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(.25);
  if (normal.dot(new THREE.Vector3().subVectors(mid, body)) < 0) normal.negate();
  const right = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
  for (const s of [top, low]) s.sort((a, b) => a.dot(right) - b.dot(right));
  const g = new THREE.BufferGeometry(), lift = normal.clone().normalize().multiplyScalar(1.5);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([low[0], low[1], top[1], top[0]].flatMap(v => v.clone().add(lift).toArray())), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const paint = document.createElement("canvas"); paint.width = paint.height = 1024;
  const ctx = paint.getContext("2d"), tex = new THREE.CanvasTexture(paint);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const glass = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  old.visible = false;

  // Model units are millimetres; turn the screen towards +Z and set the computer on the desk.
  const rig = new THREE.Group(); rig.add(pc, glass);
  rig.rotation.y = -Math.atan2(normal.x, normal.z); rig.scale.setScalar(.001);
  rig.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig), at = box.getCenter(new THREE.Vector3());
  const table = new THREE.Box3().setFromObject(desk);
  rig.position.set(-at.x, table.max.y - box.min.y, -at.z + .02);
  scene.add(rig, desk);
  rig.updateMatrixWorld(true);
  const centre = mid.clone().applyMatrix4(glass.matrixWorld);
  const facing = normal.clone().normalize().transformDirection(glass.matrixWorld);
  const width = top[0].distanceTo(top[1]) * .001, height = top[0].distanceTo(low[0]) * .001;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: .18 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight("#fff6e5", "#8a6f4d", 2));
  const sun = new THREE.DirectionalLight("#ffe9c7", 3.2);
  sun.position.set(-1.6, 2.8, 2.2); sun.target.position.set(0, .8, 0); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 8 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(32, 1, .01, 30), look = new THREE.Vector3();
  const size = () => { const { clientWidth: w, clientHeight: h } = canvas; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(canvas); size();
  const info = { centre, facing, width, height, V: THREE.Vector3, lerp: THREE.MathUtils.lerp, smooth: THREE.MathUtils.smoothstep };
  let on = true;
  new IntersectionObserver(([e]) => on = e.isIntersecting).observe(canvas);
  renderer.setAnimationLoop(ms => {
    if (!on) return;
    draw(ctx, paint.width, paint.height, ms / 1000); tex.needsUpdate = true;
    frame(camera, look, info, ms / 1000); camera.lookAt(look);
    renderer.render(scene, camera);
  });
}
