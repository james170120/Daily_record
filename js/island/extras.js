// 🏅 紀念、👣 走路環島、📮 每週回顧、💧 喝水進度（只做計算，畫面在 main.js / gallery.js）
import { addDays, prettyDate } from './daily-bloom.js';

// ---------- 💧 喝水 ----------
export const WATER_GOAL_ML = 1500;   // 達標：算 1 天
export const WATER_HALF_ML = 1200;   // 差一點：算半天（不要讓媽媽覺得「反正達不到」）
export function waterMlOf(recs) {
  return (recs || []).filter(r => r.type === '喝水').reduce((s, r) => s + (parseInt(r.content) || 0), 0);
}
export function waterCredit(ml) {
  return ml >= WATER_GOAL_ML ? 1 : ml >= WATER_HALF_ML ? 0.5 : 0;
}
// 依日期順序累加，回傳 [{ date, total }]（total = 到這天為止累計幾天）
export function waterTimeline(recordsByDate) {
  let total = 0;
  return Object.keys(recordsByDate || {}).sort().map(date => {
    total += waterCredit(waterMlOf(recordsByDate[date]));
    return { date, total };
  });
}
export function fmtDays(n) { return Number.isInteger(n) ? String(n) : n.toFixed(1); }

// ---------- 👣 步數 ----------
// 一天可能上傳好幾次（捷徑會更新），取當天最大的那筆
export function stepsOf(recs) {
  const s = (recs || []).filter(r => r.type === '步數').map(r => parseInt(r.content) || 0);
  return s.length ? Math.max(...s) : 0;
}
export const STEP_METERS = 0.5;   // 長輩一步大約 50 公分
// 走路環島：從高雄出發，往南經墾丁、東海岸往北、再從西海岸回到高雄（公里數是大約的路程）
// ll = [經度, 緯度]，環島小島的地圖用來擺站牌和小人
export const JOURNEY = [
  { km: 0,   name: '高雄', emoji: '⛴️', note: '從高雄港出發囉！', ll: [120.30, 22.63] },
  { km: 25,  name: '屏東', emoji: '🥭', note: '芒果和蓮霧的家鄉。', ll: [120.49, 22.67] },
  { km: 105, name: '墾丁', emoji: '🏖️', note: '台灣最南端，看見大海了！', ll: [120.80, 21.97] },
  { km: 225, name: '台東', emoji: '🎈', note: '熱氣球飛上天。', ll: [121.14, 22.76] },
  { km: 395, name: '花蓮', emoji: '⛰️', note: '太魯閣的山好壯觀。', ll: [121.60, 23.98] },
  { km: 510, name: '宜蘭', emoji: '♨️', note: '泡個溫泉，休息一下。', ll: [121.75, 24.75] },
  { km: 570, name: '台北', emoji: '🏙️', note: '台北 101 好高喔！', ll: [121.52, 25.04] },
  { km: 615, name: '桃園', emoji: '✈️', note: '飛機起起落落的地方。', ll: [121.30, 24.99] },
  { km: 655, name: '新竹', emoji: '🌬️', note: '風好大的風城，記得帶件外套。', ll: [120.97, 24.80] },
  { km: 695, name: '苗栗', emoji: '🍓', note: '大湖的草莓正好吃。', ll: [120.82, 24.56] },
  { km: 750, name: '台中', emoji: '🧋', note: '珍珠奶茶的故鄉。', ll: [120.68, 24.15] },
  { km: 770, name: '彰化', emoji: '🗿', note: '八卦山大佛在跟您揮手。', ll: [120.54, 24.08] },
  { km: 810, name: '雲林', emoji: '🥜', note: '花生又香又脆。', ll: [120.43, 23.70] },
  { km: 840, name: '嘉義', emoji: '🌲', note: '阿里山的日出好美。', ll: [120.45, 23.48] },
  { km: 900, name: '台南', emoji: '🏯', note: '古蹟和小吃，慢慢逛。', ll: [120.20, 22.99] },
  { km: 960, name: '環島成功', emoji: '🏆', note: '回到高雄，走完台灣一整圈，太了不起了！', ll: [120.30, 22.63] }
];
export const JOURNEY_KM = JOURNEY[JOURNEY.length - 1].km;

// 沿路經過的鄉鎮市區（依公里數查目前走到哪個城鎮）
const JOURNEY_TOWNS = [
  [0, '高雄市'], [10, '大寮區'], [18, '屏東市'], [28, '潮州鎮'], [42, '新埤鄉'],
  [56, '枋寮鄉'], [74, '車城鄉'], [90, '恆春鎮'], [105, '墾丁'], [112, '大武鄉'],
  [135, '太麻里'], [168, '知本'], [198, '台東市'], [230, '卑南鄉'], [260, '池上鄉'],
  [295, '玉里鎮'], [330, '光復鄉'], [365, '花蓮市'], [400, '新城鄉'], [435, '蘇澳鎮'],
  [468, '羅東鎮'], [492, '宜蘭市'], [515, '頭城鎮'], [535, '瑞芳區'], [555, '台北市'],
  [575, '板橋區'], [595, '桃園區'], [620, '中壢區'], [640, '新竹市'], [660, '竹南鎮'],
  [680, '苗栗市'], [705, '大甲區'], [730, '台中市'], [755, '彰化市'], [775, '員林市'],
  [795, '斗六市'], [815, '民雄鄉'], [830, '嘉義市'], [850, '新營區'], [875, '台南市'],
  [905, '岡山區'], [935, '高雄市']
];
export function journeyTown(lapKm) {
  let name = JOURNEY_TOWNS[0][1];
  for (const [km, t] of JOURNEY_TOWNS) {
    if (lapKm >= km) name = t;
    else break;
  }
  return name;
}

// 走到第幾公里 → 地圖上的 [經度, 緯度]（兩站之間直線內插）
export function journeyPoint(lapKm) {
  for (let i = 1; i < JOURNEY.length; i++) {
    const a = JOURNEY[i - 1], b = JOURNEY[i];
    if (lapKm <= b.km) {
      const u = (lapKm - a.km) / (b.km - a.km);
      return [a.ll[0] + (b.ll[0] - a.ll[0]) * u, a.ll[1] + (b.ll[1] - a.ll[1]) * u];
    }
  }
  return JOURNEY[0].ll;
}
export function journeyInfo(recordsByDate) {
  let steps = 0;
  const dates = {};   // 每一站是哪一天走到的
  Object.keys(recordsByDate || {}).sort().forEach(date => {
    steps += stepsOf(recordsByDate[date]);
    const km = steps * STEP_METERS / 1000;
    JOURNEY.forEach(j => { if ((j.km > 0 ? km >= j.km : steps > 0) && !dates[j.name]) dates[j.name] = date; });
  });
  const km = steps * STEP_METERS / 1000;
  const reached = JOURNEY.filter(j => km >= j.km);
  const next = JOURNEY.find(j => km < j.km) || null;
  const done = km >= JOURNEY_KM;
  const lap = Math.floor(km / JOURNEY_KM) + 1;          // 第幾圈（走完一圈之後可以繼續走）
  const lapKm = km - (lap - 1) * JOURNEY_KM;
  return { steps, km, reached, at: reached[reached.length - 1], next, dates, done, doneDate: dates['環島成功'] || null, lap, lapKm };
}

// ---------- 🏅 紀念時刻 ----------
// value(p)：目前的數字；goals：達到就解鎖
export const MILESTONE_GROUPS = [
  { id: 'records', emoji: '📝', unit: '筆', label: (n) => `累計記錄 ${n} 筆`, goals: [100, 500, 1000, 2000, 3000, 5000] },
  { id: 'days', emoji: '📅', unit: '天', label: (n) => `有記錄的日子 ${n} 天`, goals: [30, 100, 200, 365, 500] },
  { id: 'streak', emoji: '🔥', unit: '天', label: (n) => `連續記錄 ${n} 天`, goals: [100, 200, 365] }
];
// p: { records, days, streak }
export function milestoneList(p) {
  const out = [];
  MILESTONE_GROUPS.forEach(g => g.goals.forEach(n => out.push({
    key: `${g.id}:${n}`, group: g.id, emoji: g.emoji, goal: n, now: p[g.id] || 0,
    title: g.label(n), done: (p[g.id] || 0) >= n
  })));
  return out;
}

// ---------- 📮 每週回顧 ----------
// 每週日起可以看「上一週（日～六）」；週日之前的那個星期天當成這週的代號
export function recapWeekStart(today) {
  const [y, m, d] = today.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();     // 0 = 週日
  return addDays(today, -dow - 7);                  // 上一週的週日
}
const avg = (a) => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null;
function bpOf(r) {
  const m = String(r.content).match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  return m ? [parseInt(m[1]), parseInt(m[2])] : null;
}
function isEvening(r) {
  return /晚|睡前/.test(r.period || '') || parseInt(String(r.time || '').slice(0, 2)) >= 17;
}
export function weeklyRecap(recordsByDate, startDate) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(startDate, i));
  const recs = days.map(d => (recordsByDate || {})[d] || []);
  const recorded = recs.filter(r => r.length).length;
  const total = recs.reduce((s, r) => s + r.length, 0);
  const water = recs.map(waterMlOf).filter(x => x > 0);
  const waterGoal = recs.filter(r => waterMlOf(r) >= WATER_GOAL_ML).length;
  const steps = recs.map(stepsOf).filter(x => x > 0);
  const bpAM = [], bpPM = [];
  recs.flat().filter(r => r.type === '血壓').forEach(r => { const v = bpOf(r); if (v) (isEvening(r) ? bpPM : bpAM).push(v); });
  const glu = recs.flat().filter(r => r.type === '血糖').map(r => parseInt(r.content)).filter(x => x > 0);
  const bpTxt = (a) => a.length ? `${avg(a.map(v => v[0]))}/${avg(a.map(v => v[1]))}（${a.length} 次）` : '沒有紀錄';

  const lines = [
    `📅 ${prettyDate(days[0])} ～ ${prettyDate(days[6])}`,
    '',
    `✏️ 記錄了 ${recorded} / 7 天，一共 ${total} 筆`,
    water.length ? `💧 喝水平均每天 ${avg(water)} ml，達標 ${waterGoal} 天` : '💧 這週沒有喝水紀錄',
    steps.length ? `👣 走路平均每天 ${avg(steps).toLocaleString()} 步，最多 ${Math.max(...steps).toLocaleString()} 步` : '👣 這週沒有步數紀錄',
    `🩺 早上血壓平均 ${bpTxt(bpAM)}`,
    `🌙 晚上血壓平均 ${bpTxt(bpPM)}`,
    glu.length ? `🩸 血糖平均 ${avg(glu)}（最低 ${Math.min(...glu)}、最高 ${Math.max(...glu)}）` : '🩸 這週沒有血糖紀錄'
  ];
  let cheer;
  if (recorded === 7) cheer = '一週七天都有記錄，真的好棒！🌟';
  else if (recorded >= 4) cheer = '這週記得很認真，下週繼續加油 🌱';
  else cheer = '沒關係，下週慢慢來，花園會等您 🌤️';
  lines.push('', cheer, '', '（看醫生的時候，可以把這張給醫生看喔）');
  return { start: days[0], end: days[6], recorded, text: lines.join('\n') };
}
