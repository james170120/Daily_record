// 🎄🏮🎊🎂 節日活動：只在那幾天出現，過了就自動收起來
//   聖誕節（12/20～12/26）：花園下小雪、守護大樹掛上彩球和星星
//   元旦（1/1）：飄著紅燈籠＋新年祝福
//   媽媽生日（2/1）：花瓣星光＋生日祝福
//   農曆新年（除夕前 2 天～初十）：主花島旁邊飄著紅燈籠，晚上會亮
// 效能：雪／星光 = 1 個點雲（1 次繪製）；彩球 1 次、燈籠 2 次（InstancedMesh）
// 測試：網址加 ?holiday=xmas、?holiday=newyear、?holiday=bday 或 ?holiday=cny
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
  if (force === 'xmas' || force === 'cny' || force === 'newyear' || force === 'bday') return force;
  const md = today.slice(5);
  if (md === '02-01') return 'bday';
  if (md === '01-01') return 'newyear';
  if (md >= '12-20' && md <= '12-26') return 'xmas';
  if (CNY.some(d => today >= shift(d, -3) && today <= shift(d, 9))) return 'cny';
  return null;
}

export const HOLIDAY_TIP = {
  xmas: '🎄 聖誕快樂！花園下起小雪，大樹也掛上彩球了',
  newyear: '🎊 元旦快樂！新的一年開始了，祝您身體健康、天天開心',
  bday: '🎂 媽媽生日快樂！全島的花朵與小動物都祝您健康開心 💐',
  cny: '🧧 新年快樂！主花島旁邊飄著紅燈籠，祝您身體健康、萬事如意'
};

export const HOLIDAY_GREETING = {
  xmas: {
    icon: '🎄',
    title: '聖誕快樂 · 平安喜樂',
    desc:
      '花園下起溫柔的小雪，守護大樹也掛滿彩球囉 ✨\n\n' +
      '祝您聖誕快樂、天天好心情，\n' +
      '身體健康、吃好睡飽、平平安安暖暖過冬天！'
  },
  newyear: {
    icon: '🎊',
    title: '🎊 元旦快樂 · 迎接新的一年 🎊',
    desc:
      '新的一年第一天，花園祝您元旦快樂！\n\n' +
      '💪 祝您身體健康、精神滿滿、吃好睡飽\n' +
      '🌸 每天都像花園一樣充滿好心情、平安順心！'
  },
  bday: {
    icon: '🎂',
    title: '🎂 媽媽生日快樂！ 💐',
    desc:
      '今天是您最特別的日子，花園裡的花朵都為您綻放 🌸\n\n' +
      '祝福親愛的媽媽：\n' +
      '💪 身體健健康康、吃得香、睡得甜\n' +
      '😊 每天都開開心心、笑口常開\n' +
      '🏡 平安喜樂、幸福滿滿、福壽綿延！'
  },
  cny: {
    icon: '🧧',
    title: '🏮 恭賀新禧 · 新年快樂 🏮',
    desc:
      '主花島點起喜氣紅燈籠，全島一起向您拜年啦！\n\n' +
      '祝您新的一年：\n' +
      '💪 身體健康、龍馬精神、天天有活力\n' +
      '😊 笑口常開、心情愉快、煩惱通通散\n' +
      '🏡 闔家平安、福壽雙全、萬事順心如意！\n\n' +
      '新的一年也一起在花園種滿健康與幸福的花吧 🌺'
  }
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

// ---------- ✨ 生日星光彩屑 ----------
function makeSparkles(count = 140) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [0xff85a2, 0xffd166, 0xff6b81, 0xf8a5c2, 0xffeaa7].map(c => new THREE.Color(c));
  const seeds = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 1] = Math.random() * 7;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    const c = palette[i % palette.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seeds.push({ speed: 0.28 + Math.random() * 0.28, phase: Math.random() * 6, x: pos[i * 3] });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.13, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false
  }));
  pts.frustumCulled = false;
  return {
    object: pts,
    update(dt, t, center) {
      pts.position.set(center.x, 0, center.z);
      const a = geo.attributes.position.array;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        a[i * 3 + 1] += s.speed * dt;
        a[i * 3] = s.x + Math.sin(t * 1.1 + s.phase) * 0.25;
        if (a[i * 3 + 1] > 7.5) a[i * 3 + 1] = -0.5;
      }
      geo.attributes.position.needsUpdate = true;
    }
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
  } else if (kind === 'cny' || kind === 'newyear') {
    const l = makeLanterns(main.cfg.radius);
    main.group.add(l.object);
    parts.push(l);
  } else if (kind === 'bday') {
    const sp = makeSparkles();
    scene.add(sp.object);
    parts.push(sp);
  }
  return {
    kind,
    setNight(on) { parts.forEach(p => p.setNight && p.setNight(on)); },
    update(dt, t, center) { parts.forEach(p => p.update(dt, t, center)); }
  };
}
