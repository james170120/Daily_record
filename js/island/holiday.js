// 🎄🏮 節日活動：只在那幾天出現，過了就自動收起來
//   聖誕節（12/20～12/26）：花園下小雪、守護大樹掛上彩球和星星
//   農曆新年（除夕前 2 天～初十）：主花島旁邊飄著紅燈籠，晚上會亮
// 效能：雪 = 1 個點雲（1 次繪製）；彩球 1 次、燈籠 2 次（InstancedMesh）
// 測試：網址加 ?holiday=xmas 或 ?holiday=cny
import * as THREE from 'three';

// 農曆大年初一（之後幾年先寫好）
const CNY = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23'];

function shift(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export function holidayOf(today) {
  const force = new URLSearchParams(location.search).get('holiday');
  if (force === 'xmas' || force === 'cny') return force;
  const md = today.slice(5);
  if (md >= '12-20' && md <= '12-26') return 'xmas';
  if (CNY.some(d => today >= shift(d, -3) && today <= shift(d, 9))) return 'cny';
  return null;
}

export const HOLIDAY_TIP = {
  xmas: '🎄 聖誕快樂！花園下起小雪，大樹也掛上彩球了',
  cny: '🧧 新年快樂！主花島旁邊飄著紅燈籠，祝您身體健康、萬事如意'
};

// ---------- ❄️ 雪 ----------
function makeSnow(count = 260) {
  const pos = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 1] = Math.random() * 9 - 1;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    seeds.push({ speed: 0.35 + Math.random() * 0.35, phase: Math.random() * 6, x: pos[i * 3] });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false
  }));
  pts.frustumCulled = false;
  return {
    object: pts,
    update(dt, t, center) {
      pts.position.set(center.x, 0, center.z);
      const a = geo.attributes.position.array;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        a[i * 3 + 1] -= s.speed * dt;
        a[i * 3] = s.x + Math.sin(t * 0.8 + s.phase) * 0.3;   // 輕輕飄
        if (a[i * 3 + 1] < -1.5) a[i * 3 + 1] = 8;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

// ---------- 🎄 大樹的彩球和星星 ----------
function decorateTree(tree) {
  tree.parent.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tree).applyMatrix4(tree.parent.matrixWorld.clone().invert());   // 換成島上的座標
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  // 彩球：貼在樹冠表面（樹冠大約是包圍盒上半部的一顆橢圓球）
  const colors = [0xe74c3c, 0xf1c40f, 0x3498db, 0xffffff, 0xe67e22];
  const N = 26;
  const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial(), N);
  const m = new THREE.Matrix4();
  const cy = box.min.y + size.y * 0.66, ry = size.y * 0.33, rx = size.x * 0.5, rz = size.z * 0.5;
  for (let i = 0; i < N; i++) {
    const y = 0.85 - (i + 0.5) / N * 1.5;            // 球面上 y 從 0.85 到 -0.65（底部看不到就不放）
    const r = Math.sqrt(1 - y * y), a = i * 2.39996;   // 黃金角，平均散開
    m.makeTranslation(c.x + Math.cos(a) * r * rx * 1.02, cy + y * ry * 1.02, c.z + Math.sin(a) * r * rz * 1.02);
    balls.setMatrixAt(i, m);
    balls.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  }
  group.add(balls);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffd54f }));
  star.position.set(c.x, box.max.y + 0.12, c.z);
  group.add(star);
  return { object: group, update(dt, t) { star.rotation.y = t * 1.2; } };
}

// ---------- 🏮 紅燈籠 ----------
function makeLanterns(radius, count = 8) {
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 0.85, 1),
    new THREE.MeshStandardMaterial({ color: 0xd63031, emissive: 0xc0392b, emissiveIntensity: 0.35, flatShading: true }), count);
  const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1c40f, flatShading: true }), count);
  const list = Array.from({ length: count }, (_, i) => ({
    a: (i / count) * Math.PI * 2 + 0.3, r: radius + 0.6 + (i % 2) * 0.5, y: 1.9 + (i % 3) * 0.45, phase: i * 1.3
  }));
  const g = new THREE.Group();
  g.add(body, caps);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const place = (t) => {
    list.forEach((l, i) => {
      p.set(Math.cos(l.a) * l.r, l.y + Math.sin(t * 0.9 + l.phase) * 0.12, Math.sin(l.a) * l.r);
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 0.7 + l.phase) * 0.08);
      body.setMatrixAt(i, m.compose(p, q, s));
      caps.setMatrixAt(i, m.compose(p, q, s));
    });
    body.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return {
    object: g,
    setNight(on) { body.material.emissiveIntensity = on ? 1.1 : 0.35; },
    update(dt, t) { place(t); }
  };
}

// scene：整個場景；main：主花島（world.byId.main）；tree：守護大樹
export function createHoliday(kind, { scene, main, tree }) {
  const parts = [];
  if (kind === 'xmas') {
    const snow = makeSnow();
    scene.add(snow.object);
    parts.push(snow);
    if (tree) {
      const d = decorateTree(tree);
      tree.parent.add(d.object);
      parts.push(d);
    }
  } else if (kind === 'cny') {
    const l = makeLanterns(main.cfg.radius);
    main.group.add(l.object);
    parts.push(l);
  }
  return {
    kind,
    setNight(on) { parts.forEach(p => p.setNight && p.setNight(on)); },
    update(dt, t, center) { parts.forEach(p => p.update(dt, t, center)); }
  };
}
