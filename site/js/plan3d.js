/*
 * Plan de salle 3D — Béziers Angels.
 * Le palais des sports est modélisé dans Blender (palais des sports.blend) puis exporté en GLB
 * (assets/3d/palais-des-sports.glb). Chaque siège est un nœud « seat-<bloc>-<rangée>-<siège> ».
 * Trois modes : vue d'ensemble (orbite, zoom), focus sur un bloc, et point de vue depuis une place.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODEL_URL = "assets/3d/palais-des-sports.glb?v=12";
const OVERVIEW_POS = new THREE.Vector3(0, 46, 52);    // au-dessus du côté entrée, comme le plan officiel
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 1);
const COURT_CENTER = new THREE.Vector3(0, 1.0, 0);
const EYE_OFFSET = new THREE.Vector3(0, 0.75, 0);   // hauteur des yeux au-dessus du dossier
const PICK_RADIUS = 1.0;                             // m, distance max entre le clic et le centre d'un siège
const SEAT_GREEN = new THREE.Color(0x16c060);   // siège choisi
const SEAT_HOVER = new THREE.Color(0xd9f7e6);   // siège survolé
const SEAT_SOLD = new THREE.Color(0xe0354f);    // siège réservé
const SEAT_BLOCKED = new THREE.Color(0x6b3fa0); // siège bloqué à l'année (abonnement)
const TINTS = { sold: SEAT_SOLD, blocked: SEAT_BLOCKED };
const HOVER_GLOW = new THREE.Color(0x3a4f8a);
const NO_GLOW = new THREE.Color(0x000000);
const REDUCED = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Courbes d'accélération
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
const easeOutBack = (k) => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const easeInCubic = (k) => k * k * k;

let current = null;
let modelPromise = null;

function loadModel() {
  if (!modelPromise) {
    modelPromise = new Promise((resolve, reject) => {
      new GLTFLoader().load(MODEL_URL, resolve, undefined, reject);
    });
  }
  return modelPromise;
}

function mount(container, { onPick, onHover, onFocus } = {}) {
  if (current) current.dispose();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.className = "plan3d-canvas";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute("aria-label", "Plan 3D de la salle : touchez un siège pour le choisir");
  renderer.domElement.style.opacity = "0";
  renderer.domElement.style.transition = REDUCED ? "none" : "opacity .7s ease";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  camera.position.copy(OVERVIEW_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(OVERVIEW_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  // Limites : on ne passe ni sous le sol ni dans les tribunes, et la salle ne sort jamais du cadre.
  controls.minDistance = 24;            // assez près pour toucher un siège, assez loin pour voir le bloc et ses voisins
  controls.zoomToCursor = true;         // on zoome vers l'endroit visé (le centre reste borné à la salle)
  controls.maxDistance = 90;            // recalculé à chaque image (fitDistance)
  controls.minPolarAngle = 0.12;        // presque à la verticale, sans basculer
  controls.maxPolarAngle = 1.12;        // ~64° : toujours au-dessus des tribunes
  controls.update();

  // Boîte qui contient toutes les places (recalculée au chargement du modèle).
  const seatBox = new THREE.Box3(new THREE.Vector3(-31, 0, -21), new THREE.Vector3(31, 3, 21));
  const boxCorners = (box = seatBox) => {
    const a = box.min, b = box.max;
    return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z));
  };
  const tmpCam = new THREE.PerspectiveCamera();
  // Distance (le long de dir) à laquelle toute la boîte tient dans le cadre (marge : part de l'écran utilisée).
  function fitDistance(target, dir, box = seatBox, margin = 0.94) {
    tmpCam.copy(camera);
    tmpCam.fov = 40; tmpCam.updateProjectionMatrix();
    const corners = boxCorners(box);
    const fits = (d) => {
      tmpCam.position.copy(target).addScaledVector(dir, d);
      tmpCam.lookAt(target);
      tmpCam.updateMatrixWorld(true);
      return corners.every((c) => {
        const v = c.clone().project(tmpCam);
        return v.z < 1 && Math.abs(v.x) <= margin && Math.abs(v.y) <= margin;
      });
    };
    let lo = 1, hi = 200;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
    return hi;
  }
  const centerTarget = () => seatBox.getCenter(new THREE.Vector3()).setY(0);
  function clampTarget(t, box = seatBox) {
    t.x = THREE.MathUtils.clamp(t.x, box.min.x, box.max.x);
    t.z = THREE.MathUtils.clamp(t.z, box.min.z, box.max.z);
    t.y = THREE.MathUtils.clamp(t.y, box === seatBox ? 0 : box.min.y, box === seatBox ? 3 : box.max.y);
    return t;
  }

  // Limites de la vue d'ensemble, et celles du mode bloc (fixées par focusBlock).
  const OVERVIEW_LIMITS = { minDistance: 24, minPolarAngle: 0.12, maxPolarAngle: 1.12,
                            minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity };
  const applyLimits = (l) => Object.assign(controls, l);
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  scene.add(new THREE.HemisphereLight(0xffffff, 0x445577, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(-20, 30, 20);
  scene.add(sun);

  const seats = new Map();       // id -> { pos: Vector3, block: string }
  const pickables = [];          // meshes des blocs de sièges
  const blockBoxes = new Map();  // bloc -> Box3 de ses places
  const blockMeshes = new Map(); // bloc -> mesh (matériau propre, pour la surbrillance)
  let focus = null;              // bloc zoomé, ou null en vue d'ensemble
  let focusFit = 0;              // distance qui cadre le bloc entier
  let hoverBlock = null;
  const selected = new Set();
  const tints = new Map();       // id -> 'sold' | 'blocked' : couleur forcée, siège non sélectionnable
  // Sièges choisis : le fauteuil lui-même passe au vert (couleur des sommets du bloc), avec un fondu.
  const painted = new Map();     // id -> { t, want } intensité du vert (0 = couleur d'origine, 1 = vert)
  let hoverId = null, hoverT = 0, hoverWanted = 0;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  let ready = false;
  let root = null;
  let disposed = false;
  let viewMode = false;
  let yaw = 0, pitch = 0, yaw0 = 0;
  const YAW_RANGE = 1.35;   // en point de vue : on peut tourner la tête, sans perdre le terrain de vue
  let tween = null;
  let raf = 0;
  let pendingFocus = null;

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  function hitAt(clientX, clientY) {
    if (!ready) return null;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(pickables, false)[0] || null;
  }

  // Bloc sous le doigt : le maillage touché, sinon le bloc dont la boîte est la plus proche du rayon.
  function blockAt(clientX, clientY) {
    const hit = hitAt(clientX, clientY);
    if (hit) return hit.object.name.slice("seats-".length);
    let best = null, bestD = 2.5;
    for (const [b, box] of blockBoxes) {
      const d = raycaster.ray.distanceToPoint(box.getCenter(new THREE.Vector3()));
      const size = box.getSize(new THREE.Vector3()).length() / 2;
      if (d - size < bestD && d < size) { bestD = d - size; best = b; }
    }
    return best;
  }

  function pickAt(clientX, clientY) {
    const hit = hitAt(clientX, clientY);
    if (!hit) return null;
    const block = hit.object.name.slice("seats-".length);
    // en mode bloc, seuls ses sièges se choisissent (et les places PMR, posées au bout des rangées)
    if (focus && block !== focus && block !== "pmr" && !viewMode) return null;
    let best = null, bestD = PICK_RADIUS;
    for (const [id, s] of seats) {
      if (s.block !== block) continue;
      const d = s.pos.distanceTo(hit.point);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  // Chaque bloc de sièges est un seul maillage : on rattache chaque sommet au siège le plus proche,
  // puis on lui donne une couleur propre (la couleur du matériau passe dans les sommets).
  function prepareSeatColors() {
    const CELL = 0.7, R2 = 0.65 * 0.65;
    const key = (x, z) => x + "," + z;
    const byBlock = new Map();
    for (const [id, s] of seats) {
      if (!byBlock.has(s.block)) byBlock.set(s.block, []);
      byBlock.get(s.block).push(id);
    }
    const v = new THREE.Vector3();
    for (const [b, mesh] of blockMeshes) {
      const ids = byBlock.get(b);
      if (!ids) continue;
      const g = mesh.geometry, pos = g.attributes.position, n = pos.count;
      const base = mesh.material.color.clone();
      mesh.material.color.set(0xffffff);
      mesh.material.vertexColors = true;
      mesh.material.needsUpdate = true;
      const col = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
      for (let i = 0; i < n; i++) col.setXYZ(i, base.r, base.g, base.b);
      g.setAttribute("color", col);
      const grid = new Map();
      for (const id of ids) {
        const s = seats.get(id);
        s.verts = []; s.base = base; s.colors = col;
        const k = key(Math.floor(s.pos.x / CELL), Math.floor(s.pos.z / CELL));
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(s);
      }
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        const cx = Math.floor(v.x / CELL), cz = Math.floor(v.z / CELL);
        let best = null, bd = R2;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const cell = grid.get(key(cx + dx, cz + dz));
          if (!cell) continue;
          for (const s of cell) {
            if (Math.abs(v.y - s.pos.y) > 0.9) continue;
            const d = (s.pos.x - v.x) ** 2 + (s.pos.z - v.z) ** 2;
            if (d < bd) { bd = d; best = s; }
          }
        }
        if (best) best.verts.push(i);
      }
    }
  }

  const tmpColor = new THREE.Color();
  function paintSeat(id) {
    const s = seats.get(id);
    if (!s || !s.verts) return;
    const p = painted.get(id);
    const sel = p ? p.t : 0;
    const hov = id === hoverId ? hoverT : 0;
    const tint = tints.get(id);
    if (tint) tmpColor.copy(TINTS[tint]);
    else tmpColor.copy(s.base).lerp(SEAT_HOVER, hov * (1 - sel)).lerp(SEAT_GREEN, sel);
    for (const i of s.verts) s.colors.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
    s.colors.needsUpdate = true;
  }

  // map : id -> 'sold' (réservé) ou 'blocked' (abonnement). Les autres sièges gardent leur couleur.
  function setTints(map) {
    const before = [...tints.keys()];
    tints.clear();
    for (const [id, t] of map) tints.set(id, t);
    if (!ready) return;
    new Set([...before, ...tints.keys()]).forEach((id) => paintSeat(id));
  }

  function setSold(ids) {
    setTints(new Map(ids.map((id) => [id, "sold"])));
  }

  function setSelected(ids) {
    selected.clear();
    ids.forEach((id) => selected.add(id));
    if (!ready) return;
    for (const [id, p] of painted) if (!selected.has(id)) p.want = 0;
    for (const id of selected) {
      if (!seats.has(id)) continue;
      const p = painted.get(id);
      if (p) p.want = 1; else painted.set(id, { t: 0, want: 1 });
    }
  }

  function setHover(id) {
    if (!id || !seats.has(id)) { hoverWanted = 0; return; }
    if (id !== hoverId) {
      const old = hoverId;
      hoverId = id; hoverT = 0;
      if (old) paintSeat(old);
    }
    hoverWanted = 1;
  }

  // Fondu vers le vert à la sélection, retour à la couleur d'origine au retrait.
  function animateMarkers() {
    const a = REDUCED ? 1 : 0.22;
    for (const [id, p] of painted) {
      const before = p.t;
      p.t += (p.want - p.t) * a;
      if (Math.abs(p.want - p.t) < 0.01) p.t = p.want;
      if (p.t !== before || id === hoverId) paintSeat(id);
      if (p.t === 0 && p.want === 0) painted.delete(id);
    }
    if (hoverId) {
      const before = hoverT;
      hoverT += (hoverWanted - hoverT) * a;
      if (Math.abs(hoverWanted - hoverT) < 0.01) hoverT = hoverWanted;
      if (hoverT !== before && !painted.has(hoverId)) paintSeat(hoverId);
      if (hoverT === 0 && hoverWanted === 0) { const old = hoverId; hoverId = null; paintSeat(old); }
    }
  }

  // Déplacement de caméra en orbite : la cible glisse, la caméra tourne autour d'elle (sans couper
  // à travers les tribunes) et prend un peu de hauteur pendant les longs trajets.
  function tweenTo(pos, target, { ms, ease = easeInOutCubic, lift = true } = {}) {
    let fromT = controls.target.clone();
    if (viewMode) {   // en sortant du point de vue : on part de ce que l'œil regarde, sans saut
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      fromT = camera.position.clone().addScaledVector(fwd, camera.position.distanceTo(target));
    }
    viewMode = false;
    controls.enabled = true;
    controls.enableDamping = false;    // pas d'inertie résiduelle pendant l'animation
    const fromP = camera.position.clone();
    const travel = fromP.distanceTo(pos) + fromT.distanceTo(target);
    if (ms === undefined) ms = THREE.MathUtils.clamp(600 + travel * 9, 700, 1400);
    const fromS = new THREE.Spherical().setFromVector3(fromP.clone().sub(fromT));
    const toS = new THREE.Spherical().setFromVector3(pos.clone().sub(target));
    tween = { kind: "orbit", t0: performance.now(), ms: REDUCED ? 1 : ms, ease, fromT, toT: target.clone(),
              fromS, toS, dTheta: wrapAngle(toS.theta - fromS.theta),
              lift: lift ? Math.min(0.28, travel / 140) : 0, fromFov: camera.fov, toFov: 40 };
  }

  function stepTween(now) {
    const t = tween;
    const k = Math.min(1, (now - t.t0) / t.ms);
    const e = t.ease(k);
    if (t.kind === "orbit") {
      controls.target.lerpVectors(t.fromT, t.toT, e);
      const sph = new THREE.Spherical(
        THREE.MathUtils.lerp(t.fromS.radius, t.toS.radius, e),
        Math.max(0.05, THREE.MathUtils.lerp(t.fromS.phi, t.toS.phi, e) - t.lift * Math.sin(Math.PI * e)),
        t.fromS.theta + t.dTheta * e);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
    } else {   // vol libre jusqu'à l'œil du spectateur, en arc
      camera.position.lerpVectors(t.fromP, t.toP, e);
      camera.position.y += Math.sin(Math.PI * e) * t.arc;
      camera.quaternion.slerpQuaternions(t.fromQ, t.toQ, easeInOutCubic(k));
    }
    setFov(THREE.MathUtils.lerp(t.fromFov, t.toFov, e));
    if (k >= 1) {
      tween = null;
      controls.enableDamping = true;
    }
  }

  function setFov(f) {
    if (Math.abs(camera.fov - f) < 1e-3) return;
    camera.fov = f;
    camera.updateProjectionMatrix();
  }

  // z = 1 : toute la salle (ou tout le bloc zoomé) dans le cadre ; z > 1 : plus près.
  function zoomTo(z) {
    const dir = camera.position.clone().sub(controls.target).normalize();
    const fit = focus ? focusFit : fitDistance(controls.target, dir);
    const dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, fit / z));
    tweenTo(controls.target.clone().addScaledVector(dir, dist), controls.target.clone(),
            { ms: 450, ease: easeOutCubic, lift: false });
  }

  // Les autres blocs s'effacent un peu, le bloc survolé ou zoomé ressort.
  function paintBlocks() {
    for (const [b, m] of blockMeshes) {
      const dim = focus && b !== focus && b !== "pmr" && !viewMode;   // les places PMR restent visibles
      m.userData.opacity = dim ? 0.3 : 1;
      m.userData.glow = b === hoverBlock && b !== focus ? HOVER_GLOW : NO_GLOW;
    }
  }

  // Fondu doux vers les valeurs voulues (effacement des autres blocs, surbrillance au survol).
  function animateBlocks() {
    const a = REDUCED ? 1 : 0.14;
    for (const m of blockMeshes.values()) {
      const mat = m.material, u = m.userData;
      if (u.opacity === undefined) continue;
      mat.opacity += (u.opacity - mat.opacity) * a;
      if (Math.abs(mat.opacity - u.opacity) < 0.004) mat.opacity = u.opacity;
      const tr = mat.opacity < 0.999;
      if (tr !== mat.transparent) { mat.transparent = tr; mat.needsUpdate = true; }
      mat.depthWrite = mat.opacity > 0.9;
      mat.emissive.lerp(u.glow, REDUCED ? 1 : 0.2);
    }
  }

  // Mode bloc : la caméra se place côté terrain, face au bloc, et cadre toutes ses places.
  function focusBlock(id) {
    const box = blockBoxes.get(id);
    if (!box) return false;
    const c = box.getCenter(new THREE.Vector3());
    const toCourt = COURT_CENTER.clone().sub(c).setY(0);
    if (toCourt.lengthSq() < 1e-3) toCourt.set(0, 0, 1);
    toCourt.normalize();
    const el = 0.9;                                    // ~52° au-dessus de l'horizontale
    const dir = toCourt.multiplyScalar(Math.cos(el)).add(new THREE.Vector3(0, Math.sin(el), 0)).normalize();
    focusFit = fitDistance(c, dir, box, 0.82);
    focus = id;
    hoverBlock = null;
    const az = Math.atan2(dir.x, dir.z);
    const pol = Math.acos(dir.y);
    applyLimits({
      minDistance: Math.max(6, focusFit * 0.45),
      maxDistance: focusFit * 1.3,
      minPolarAngle: Math.max(0.15, pol - 0.55),
      maxPolarAngle: Math.min(1.2, pol + 0.35),
      minAzimuthAngle: wrapAngle(az - 0.75),
      maxAzimuthAngle: wrapAngle(az + 0.75),
    });
    tweenTo(c.clone().addScaledVector(dir, focusFit), c);
    paintBlocks();
    if (onFocus) onFocus(id);
    return true;
  }

  // Point de vue depuis une place : la caméra est sur le siège et regarde le terrain.
  function viewFrom(id) {
    const s = seats.get(id);
    if (!s) return false;
    const eye = s.pos.clone().add(EYE_OFFSET);
    const dir = COURT_CENTER.clone().sub(eye);
    yaw = yaw0 = Math.atan2(-dir.x, -dir.z);
    pitch = Math.asin(dir.y / dir.length());
    const fromP = camera.position.clone();
    const toQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));
    viewMode = true;
    controls.enabled = false;
    hoverWanted = 0;
    paintBlocks();
    const d = fromP.distanceTo(eye);
    tween = { kind: "free", t0: performance.now(), ms: REDUCED ? 1 : THREE.MathUtils.clamp(700 + d * 12, 900, 1600),
              ease: easeInOutCubic, fromP, toP: eye, arc: Math.min(6, d * 0.12),
              fromQ: camera.quaternion.clone(), toQ, fromFov: camera.fov, toFov: 62 };
    return true;
  }

  function overview(opts) {
    focus = null;
    applyLimits(OVERVIEW_LIMITS);
    paintBlocks();
    if (onFocus) onFocus(null);
    const t = centerTarget();
    const dir = OVERVIEW_POS.clone().sub(OVERVIEW_TARGET).normalize();
    tweenTo(t.clone().addScaledVector(dir, fitDistance(t, dir)), t, opts);
  }

  // Glisser en mode point de vue : tourner la tête.
  let drag = null;
  const onDown = (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
    if (!viewMode) renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX; drag.y = e.clientY;
      if (viewMode && drag.moved > 2) {
        yaw = THREE.MathUtils.clamp(yaw - dx * 0.005, yaw0 - YAW_RANGE, yaw0 + YAW_RANGE);
        pitch = Math.max(-0.6, Math.min(0.5, pitch - dy * 0.004));
      }
      return;
    }
    if (e.pointerType === "touch") return;
    // Vue d'ensemble : on survole des blocs ; mode bloc : des sièges.
    const id = focus || viewMode ? pickAt(e.clientX, e.clientY) : null;
    const b = !focus && !viewMode ? blockAt(e.clientX, e.clientY) : null;
    setHover(id);
    if (b !== hoverBlock) { hoverBlock = b; paintBlocks(); }
    el.style.cursor = id || b ? "pointer" : "";
    if (onHover) {
      const r = renderer.domElement.getBoundingClientRect();
      onHover(id, e.clientX - r.left, e.clientY - r.top, b);
    }
  };
  const onUp = (e) => {
    if (drag && drag.moved <= 6) {
      if (viewMode) {
        const id = pickAt(e.clientX, e.clientY);
        if (id && onPick) onPick(id);
      } else if (!focus) {
        const b = blockAt(e.clientX, e.clientY);
        if (b) focusBlock(b);
      } else {
        const id = pickAt(e.clientX, e.clientY);
        if (id) { if (onPick) onPick(id); }
        else {
          const b = blockAt(e.clientX, e.clientY);
          if (b && b !== focus) focusBlock(b);
        }
      }
    }
    drag = null;
  };
  const onLeave = () => {
    setHover(null);
    if (hoverBlock) { hoverBlock = null; paintBlocks(); }
    if (onHover) onHover(null);
  };
  const el = renderer.domElement;
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointerleave", onLeave);

  // Chargement du modèle
  loadModel().then((gltf) => {
    if (disposed) return;
    root = gltf.scene;
    scene.add(root);
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.name.startsWith("seats-") && o.isMesh) {
        o.material = o.material.clone();             // matériau propre au bloc (surbrillance, effacement)
        pickables.push(o);
        blockMeshes.set(o.name.slice("seats-".length), o);
      }
      if (o.name.startsWith("seat-")) {
        const id = o.name.slice("seat-".length);
        const m = id.match(/^(.*)-\d+-\d+$/);
        if (m) seats.set(id, { pos: o.getWorldPosition(new THREE.Vector3()), block: m[1] });
      }
    });
    const box = new THREE.Box3();
    for (const s of seats.values()) {
      box.expandByPoint(s.pos);
      if (!blockBoxes.has(s.block)) blockBoxes.set(s.block, new THREE.Box3());
      blockBoxes.get(s.block).expandByPoint(s.pos);
    }
    for (const b of blockBoxes.values()) { b.expandByScalar(0.5); b.max.y += 0.6; }
    if (!box.isEmpty()) { box.expandByScalar(1.2); seatBox.copy(box); }
    prepareSeatColors();
    ready = true;
    for (const id of tints.keys()) paintSeat(id);
    // Entrée en scène : la salle apparaît en fondu, la caméra arrive en tournant depuis plus haut.
    el.style.opacity = "1";
    if (!REDUCED) {
      const t = centerTarget();
      const start = OVERVIEW_POS.clone().sub(OVERVIEW_TARGET).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.9);
      start.y *= 1.5;
      camera.position.copy(t).add(start.multiplyScalar(1.5));
      controls.target.copy(t);
      camera.lookAt(t);
    }
    if (pendingFocus && blockBoxes.has(pendingFocus)) focusBlock(pendingFocus);
    else if (!viewMode) overview({ ms: 1900, ease: easeOutCubic, lift: false });
    setSelected([...selected]);
    window.dispatchEvent(new CustomEvent("plan3d-loaded", { detail: { seats: seats.size } }));
  }).catch(() => {
    const tip = document.getElementById("plan-tip");
    if (tip) {
      tip.hidden = false;
      tip.textContent = "Plan 3D indisponible pour le moment. Les places restent disponibles par zone.";
    }
  });

  // Regard en point de vue : il suit le doigt avec un léger amorti.
  let lookYaw = 0, lookPitch = 0;
  function update(now) {
    if (tween) stepTween(now);
    animateMarkers(now);
    animateBlocks();
    if (viewMode) {
      if (tween) { lookYaw = yaw; lookPitch = pitch; return; }
      const a = REDUCED ? 1 : 0.2;
      lookYaw += (yaw - lookYaw) * a;
      lookPitch += (pitch - lookPitch) * a;
      camera.quaternion.setFromEuler(new THREE.Euler(lookPitch, lookYaw, 0, "YXZ"));
    } else {
      if (!tween && focus) {
        clampTarget(controls.target, blockBoxes.get(focus));   // en mode bloc, le regard reste sur le bloc
      } else if (!tween) {
        // La distance max garde toute la salle dans le cadre ; en reculant, le regard revient au centre.
        const dir = camera.position.clone().sub(controls.target).normalize();
        const max = fitDistance(controls.target, dir) * 1.06;
        controls.maxDistance = Math.max(controls.minDistance + 1, max);
        const dist = camera.position.distanceTo(controls.target);
        const pull = THREE.MathUtils.smoothstep(dist / max, 0.65, 1.0);
        if (pull > 0) {
          const c = centerTarget();
          const before = controls.target.clone();
          controls.target.lerp(c, 0.12 * pull);
          camera.position.add(controls.target.clone().sub(before));
        }
        clampTarget(controls.target);
      }
      if (tween) camera.lookAt(controls.target);   // trajectoire animée : les limites ne la rognent pas
      else controls.update();
    }
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    update(now);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(tick);

  const api = {
    setSelected,
    setSold,
    setTints,
    zoomTo,
    focusBlock(id) { if (!ready) { pendingFocus = id; return true; } return focusBlock(id); },
    viewFrom,
    overview,
    back() { if (focus) focusBlock(focus); else overview(); },
    getFocus: () => focus,
    isViewing: () => viewMode,
    _blockAt: blockAt,    _pickAt: pickAt,
    // Tests : termine l'animation en cours tout de suite (utile quand l'onglet ne dessine pas).
    _settle() {
      const now = performance.now();
      if (tween) { tween.t0 = now - tween.ms - 1; update(now); }
      update(now); camera.updateMatrixWorld(true);
    },
    _screenOf(id) {
      const s = seats.get(id);
      if (!s) return null;
      const v = s.pos.clone().project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onLeave);
      controls.dispose();
      if (root) scene.remove(root);
      renderer.dispose();
      el.remove();
      if (current === api) current = null;
    }
  };
  current = api;
  return api;
}

window.Plan3D = { mount, current: () => current };
window.dispatchEvent(new Event("plan3d-ready"));
