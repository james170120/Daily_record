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
// 走路環島：順時針繞台灣一圈（公里數是大約的路程）
export const JOURNEY = [
  { km: 0, name: '台北', emoji: '🏙️', note: '從家裡出發囉！' },
  { km: 45, name: '桃園', emoji: '✈️', note: '飛機起起落落的地方。' },
  { km: 75, name: '新竹', emoji: '🌬️', note: '風好大的風城，記得帶件外套。' },
  { km: 115, name: '苗栗', emoji: '🍓', note: '大湖的草莓正好吃。' },
  { km: 170, name: '台中', emoji: '🧋', note: '珍珠奶茶的故鄉。' },
  { km: 190, name: '彰化', emoji: '🗿', note: '八卦山大佛在跟您揮手。' },
  { km: 230, name: '雲林', emoji: '🥜', note: '花生又香又脆。' },
  { km: 260, name: '嘉義', emoji: '🌲', note: '阿里山的日出好美。' },
  { km: 320, name: '台南', emoji: '🏯', note: '古蹟和小吃，慢慢逛。' },
  { km: 365, name: '高雄', emoji: '⛴️', note: '港邊吹吹海風。' },
  { km: 390, name: '屏東', emoji: '🥭', note: '芒果和蓮霧的家鄉。' },
  { km: 470, name: '墾丁', emoji: '🏖️', note: '台灣最南端，看見大海了！' },
  { km: 590, name: '台東', emoji: '🎈', note: '熱氣球飛上天。' },
  { km: 760, name: '花蓮', emoji: '⛰️', note: '太魯閣的山好壯觀。' },
  { km: 880, name: '宜蘭', emoji: '♨️', note: '泡個溫泉，休息一下。' },
  { km: 960, name: '環島成功', emoji: '🏆', note: '走完台灣一整圈，太了不起了！' }
];
export function journeyInfo(recordsByDate) {
  const steps = Object.values(recordsByDate || {}).reduce((s, recs) => s + stepsOf(recs), 0);
  const km = steps * STEP_METERS / 1000;
  const reached = JOURNEY.filter(j => km >= j.km);
  const next = JOURNEY.find(j => km < j.km) || null;
  return { steps, km, reached, at: reached[reached.length - 1], next };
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
