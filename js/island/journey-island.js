// 👣 環島小島（卡通台灣地圖＋走路路線＋小人）與 🏆 獎盃島的獎盃
//
// 效能：陸地＋沙灘＋山＋101＋燈塔 合成 1 個網格（頂點顏色）；路線點 1 次、站牌 1 次、小人 1 次
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { JOURNEY, journeyPoint, journeyTown } from './extras.js';

// 台灣外形（經度, 緯度），從富貴角順時針；卡通化，只抓大概的形狀
const OUTLINE = [
  [121.54, 25.30], [121.74, 25.16], [121.99, 25.02], [121.85, 24.85], [121.86, 24.60],
  [121.72, 24.30], [121.62, 23.98], [121.51, 23.48], [121.38, 23.10], [121.16, 22.74],
  [120.92, 22.36], [120.87, 22.10], [120.85, 21.90], [120.73, 21.93], [120.72, 22.08],
  [120.60, 22.36], [120.45, 22.46], [120.27, 22.60], [120.19, 22.88], [120.10, 23.05],
  [120.08, 23.20], [120.15, 23.40], [120.20, 23.70], [120.38, 24.03], [120.50, 24.28],
  [120.67, 24.52], [120.92, 24.82], [121.07, 25.05], [121.40, 25.19]
];
const C_LON = 121.0, C_LAT = 23.6, S = 1.95, LON_K = 0.917;   // 緯度 23.6° 時經度一度比較短
export const MAP_TOP = 0.16;   // 陸地高度（從海面算）
// 經緯度 → 島上的 x, z（北邊朝畫面裡面，也就是 -z）
export function llToXZ([lon, lat]) {
  return [(lon - C_LON) * LON_K * S, -(lat - C_LAT) * S];
}

function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  ['uv', 'normal'].forEach(k => g.deleteAttribute(k));
  const c = new THREE.Color(hex);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function landShape(scale) {
  const pts = OUTLINE.map(llToXZ);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const sh = new THREE.Shape();
  // Shape 在 XY 平面：y = -z，轉成躺平後剛好回到 z
  pts.forEach(([x, z], i) => {
    const X = cx + (x - cx) * scale, Y = -(cz + (z - cz) * scale);
    i ? sh.lineTo(X, Y) : sh.moveTo(X, Y);
  });
  return sh;
}

// 卡通台灣：沙灘、陸地、中央山脈（玉山頂有一點白）、台北 101、墾丁燈塔
function buildLand(baseY) {
  const parts = [];
  const sand = new THREE.ExtrudeGeometry(landShape(1.07), { depth: 0.08, bevelEnabled: false });
  sand.rotateX(-Math.PI / 2);
  sand.translate(0, baseY, 0);
  parts.push(paint(sand, 0xf3d9a4));
  const land = new THREE.ExtrudeGeometry(landShape(1.0), {
    depth: MAP_TOP - 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 1
  });
  land.rotateX(-Math.PI / 2);
  land.translate(0, baseY, 0);
  parts.push(paint(land, 0x7cc46a));

  // 中央山脈：一串低多邊形小山，玉山最高
  const ridge = [[121.42, 24.55, 0.42], [121.30, 24.25, 0.55], [121.18, 23.95, 0.6], [120.96, 23.47, 0.85],
    [121.05, 23.70, 0.62], [120.98, 23.15, 0.58], [120.90, 22.80, 0.48], [120.86, 22.50, 0.36]];
  ridge.forEach(([lon, lat, h], i) => {
    const [x, z] = llToXZ([lon, lat]);
    const m = new THREE.ConeGeometry(0.34 + h * 0.18, h, 6);
    m.rotateY(i * 0.7);
    m.translate(x, baseY + MAP_TOP + h / 2 - 0.02, z);
    parts.push(paint(m, i === 3 ? 0x5e8c4a : 0x4f9a52));
    if (i === 3) {   // 玉山雪頂
      const top = new THREE.ConeGeometry(0.16, 0.2, 6);
      top.rotateY(i * 0.7);
      top.translate(x, baseY + MAP_TOP + h - 0.1, z);
      parts.push(paint(top, 0xffffff));
    }
  });

  // 台北 101：一節一節往上
  const [tx, tz] = llToXZ([121.56, 25.03]);
  for (let k = 0; k < 6; k++) {
    const w = 0.13 - k * 0.012;
    const b = new THREE.BoxGeometry(w, 0.11, w);
    b.translate(tx + 0.12, baseY + MAP_TOP + 0.06 + k * 0.105, tz + 0.05);
    parts.push(paint(b, k % 2 ? 0x7fb3c8 : 0x5f9fb8));
  }
  const spire = new THREE.CylinderGeometry(0.008, 0.02, 0.22, 4);
  spire.translate(tx + 0.12, baseY + MAP_TOP + 0.74, tz + 0.05);
  parts.push(paint(spire, 0xbdc3c7));

  // 墾丁鵝鑾鼻燈塔
  const [lx, lz] = llToXZ([120.86, 21.92]);
  const tower = new THREE.CylinderGeometry(0.05, 0.07, 0.32, 8);
  tower.translate(lx + 0.12, baseY + MAP_TOP + 0.16, lz);
  parts.push(paint(tower, 0xffffff));
  const cap = new THREE.ConeGeometry(0.07, 0.1, 8);
  cap.translate(lx + 0.12, baseY + MAP_TOP + 0.37, lz);
  parts.push(paint(cap, 0xe74c3c));

  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 文字／emoji 畫成看板
export function textSprite(draw, w, h, scale) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  sp.scale.set(scale * w / h, scale, 1);
  sp.redraw = (...args) => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, ...args); tex.needsUpdate = true; };
  return sp;
}

const ROUTE_DOTS = 96;
const WALKED = new THREE.Color(0xff7f3f), TODO = new THREE.Color(0xffffff);
const PIN_DONE = new THREE.Color(0xf1c40f), PIN_TODO = new THREE.Color(0x95a5a6);

// 環島地圖：回傳 { group, interactive: [...], setProgress(info), tick(t) }
export function createTaiwanMap(baseY) {
  const group = new THREE.Group();
  group.rotation.y = 0.34;   // 鏡頭從右前方看過來：轉一點讓台灣北邊正對畫面上方
  const land = buildLand(baseY);
  group.add(land);
  const routeY = baseY + MAP_TOP + 0.05;

  // 路線：一顆一顆小圓點（走過的變橘色）
  const dotGeo = new THREE.IcosahedronGeometry(0.045, 0);
  const dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial(), ROUTE_DOTS);
  const total = JOURNEY[JOURNEY.length - 1].km;
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < ROUTE_DOTS; i++) {
    const [x, z] = llToXZ(journeyPoint((i + 0.5) / ROUTE_DOTS * total));
    dots.setMatrixAt(i, m4.makeTranslation(x, routeY, z));
    dots.setColorAt(i, TODO);
  }
  group.add(dots);

  // 站牌：細桿＋圓頭（走到的變金色）
  const pole = new THREE.CylinderGeometry(0.014, 0.014, 0.26, 5).translate(0, 0.13, 0);
  const head = new THREE.SphereGeometry(0.07, 8, 6).translate(0, 0.28, 0);
  const pinGeo = mergeGeometries([pole.toNonIndexed(), head.toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; }));
  const stops = JOURNEY.slice(0, -1);   // 最後一站「環島成功」就是高雄
  const pins = new THREE.InstancedMesh(pinGeo, new THREE.MeshStandardMaterial({ roughness: 0.5 }), stops.length);
  stops.forEach((st, i) => {
    const [x, z] = llToXZ(st.ll);
    pins.setMatrixAt(i, m4.makeTranslation(x, baseY + MAP_TOP, z));
    pins.setColorAt(i, PIN_TODO);
  });
  pins.castShadow = true;
  group.add(pins);

  // 走路的小人＋公里數與城鎮
  const walker = textSprite((g, label) => {
    g.font = '150px serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🚶‍♀️', 180, 96);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.roundRect(12, 188, 336, 60, 30); g.fill();
    g.strokeStyle = '#ff7f3f'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#2c3e50';
    g.font = `bold ${label.length > 9 ? 32 : 36}px "Noto Sans TC", sans-serif`;
    g.fillText(label, 180, 220);
  }, 360, 256, 1.5);
  walker.center.set(0.5, -0.12);   // 浮在路線上方一點，不要被站牌擋住
  group.add(walker);

  // 島名看板（大字）
  const sign = textSprite(g => {
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.roundRect(8, 8, 496, 144, 40); g.fill();
    g.strokeStyle = '#ff7f3f'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#2c3e50';
    g.font = 'bold 66px "Noto Sans TC", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('👣 走路環島', 256, 84);
  }, 512, 160, 0.62);
  sign.redraw();
  sign.position.set(1.6, baseY + 2.2, -3.0);
  group.add(sign);

  let walkerXZ = [0, 0];
  return {
    group,
    interactive: [land, walker, sign],
    setProgress(info) {
      const lapKm = info ? info.lapKm : 0;
      for (let i = 0; i < ROUTE_DOTS; i++) dots.setColorAt(i, (i + 0.5) / ROUTE_DOTS * total <= lapKm ? WALKED : TODO);
      dots.instanceColor.needsUpdate = true;
      stops.forEach((st, i) => pins.setColorAt(i, (info && (info.done || info.km >= st.km)) ? PIN_DONE : PIN_TODO));
      pins.instanceColor.needsUpdate = true;
      walkerXZ = llToXZ(journeyPoint(lapKm));
      walker.redraw(`${(info ? info.km : 0).toFixed(0)}公里・${journeyTown(lapKm)}`);
      walker.position.set(walkerXZ[0], routeY, walkerXZ[1]);
    },
    tick(t) {
      walker.position.y = routeY + Math.abs(Math.sin(t * 3.2)) * 0.06;   // 走路一跳一跳
    }
  };
}

// 🏆 獎盃：杯身用旋轉曲線做，加兩個把手、底座（合成 1 個網格）
export function createTrophy() {
  const prof = [[0, 0], [0.55, 0], [0.55, 0.12], [0.42, 0.14], [0.42, 0.26], [0.12, 0.3], [0.09, 0.55],
    [0.16, 0.62], [0.5, 0.78], [0.62, 1.05], [0.64, 1.38], [0.58, 1.4], [0.5, 1.12], [0.0, 0.95]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.LatheGeometry(prof, 16);
  // 把手：半圈圓環，左右各一個往外彎
  const handles = [-1, 1].map(side => {
    const h = new THREE.TorusGeometry(0.24, 0.055, 6, 12, Math.PI);
    h.rotateZ(-side * Math.PI / 2);
    h.translate(side * 0.6, 1.08, 0);
    return h;
  });
  const star = new THREE.OctahedronGeometry(0.16, 0);
  star.translate(0, 1.62, 0);
  handles.push(star);
  const parts = [cup, ...handles].map(g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; });
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.2, roughness: 0.32, emissive: 0x8a5a00, emissiveIntensity: 0.4, flatShading: true });
  const mesh = new THREE.Mesh(geo, gold);
  mesh.castShadow = true;
  return mesh;
}

// 獎盃旁邊閃閃發亮的小星點
export function createSparkles(count, radius, height) {
  const pos = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.5 + Math.random() * radius;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.4 + Math.random() * height; pos[i * 3 + 2] = Math.sin(a) * r;
    seeds.push({ a, r, y: pos[i * 3 + 1], sp: 0.3 + Math.random() * 0.5 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff3b0, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false }));
  pts.tick = (t) => {
    seeds.forEach((s, i) => {
      const a = s.a + t * s.sp;
      pos[i * 3] = Math.cos(a) * s.r; pos[i * 3 + 2] = Math.sin(a) * s.r;
      pos[i * 3 + 1] = s.y + Math.sin(t * 2 + i) * 0.15;
    });
    geo.attributes.position.needsUpdate = true;
    pts.material.opacity = 0.65 + Math.sin(t * 4) * 0.25;
  };
  return pts;
}
