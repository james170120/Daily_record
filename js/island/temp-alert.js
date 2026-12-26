// 🌡️ 氣溫提醒：偵測仁武與高雄目前氣溫（Open-Meteo 即時氣溫，免金鑰）
// 規則：任一地點低於 20°C 顯示小提醒；低於 15°C 增加力道；低於 10°C 再加強一次
// 測試用：網址加 ?temp=18 / ?temp=13 / ?temp=8（或 ?temp=14,18 分別指定仁武,高雄）

const TEMP_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=22.70,22.62&longitude=120.35,120.30&current=temperature_2m&timezone=Asia%2FTaipei';

const LEVELS = [
  {
    max: 10,
    cls: 'level-3',
    icon: '🥶',
    title: '寒流低溫提醒',
    short: (place, t) => `${place}只有 ${t}°C！務必穿厚外套戴帽，多喝溫水注意血壓`,
    advice: '現在氣溫非常低，外出一定要穿厚外套、戴帽子和圍巾，在家也要注意室內保暖，多喝溫開水並留意血壓變化喔！'
  },
  {
    max: 15,
    cls: 'level-2',
    icon: '🧣',
    title: '天冷保暖提醒',
    short: (place, t) => `${place}降到 ${t}°C 了！出門記得穿暖一點、戴圍巾喔`,
    advice: '天氣變冷了，早晚溫差大，出門記得多穿一件保暖衣物或戴圍巾，手腳暖呼呼才健康！'
  },
  {
    max: 20,
    cls: 'level-1',
    icon: '🧥',
    title: '微涼小提醒',
    short: (place, t) => `${place} ${t}°C，早晚有點涼，記得加件外套喔`,
    advice: '現在氣溫微涼，出門或晚上休息時記得加件薄外套，別著涼囉！'
  }
];

function roundTemp(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
}

function fmtTemp(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function parseForcedTemps() {
  const raw = new URLSearchParams(location.search).get('temp');
  if (raw === null || raw.trim() === '') return null;
  const parts = raw.split(',').map(s => parseFloat(s.trim()));
  if (parts.some(n => Number.isNaN(n))) return null;
  const renwu = roundTemp(parts[0]);
  const kaohsiung = roundTemp(parts.length > 1 ? parts[1] : parts[0]);
  return { renwu, kaohsiung };
}

async function fetchRealtimeTemps() {
  const res = await fetch(TEMP_URL + '&_=' + Date.now());
  if (!res.ok) throw new Error('氣溫回應異常 ' + res.status);
  const json = await res.json();
  const list = Array.isArray(json) ? json : [json];
  return {
    renwu: roundTemp(list[0]?.current?.temperature_2m),
    kaohsiung: roundTemp(list[1]?.current?.temperature_2m)
  };
}

function pickColdPlace(renwu, kaohsiung) {
  const entries = [
    { name: '仁武', temp: renwu },
    { name: '高雄', temp: kaohsiung }
  ].filter(x => x.temp !== null);
  if (!entries.length) return null;
  entries.sort((a, b) => a.temp - b.temp);
  return { lowest: entries[0], entries };
}

export function createTempAlert({ openModal }) {
  const el = document.getElementById('temp-alert');
  let latest = null;

  function render(temps) {
    if (!el) return;
    const picked = pickColdPlace(temps?.renwu ?? null, temps?.kaohsiung ?? null);
    if (!picked) {
      el.style.display = 'none';
      return;
    }
    const { lowest, entries } = picked;
    const level = LEVELS.find(l => lowest.temp < l.max);
    if (!level) {
      latest = null;
      el.style.display = 'none';
      el.className = 'temp-alert';
      return;
    }
    latest = { level, entries, lowest };
    const bothCold = entries.length === 2 && entries[0].temp < 20 && entries[1].temp < 20;
    const placeLabel = bothCold ? '仁武・高雄' : lowest.name;
    el.className = `temp-alert ${level.cls}`;
    el.innerHTML = `<span class="temp-icon">${level.icon}</span><span class="temp-text">${level.short(placeLabel, fmtTemp(lowest.temp))}</span>`;
    el.style.display = '';
  }

  el?.addEventListener('click', () => {
    if (!latest) return;
    const { level, entries } = latest;
    const lines = entries.map(e => `${e.name}目前氣溫：${fmtTemp(e.temp)}°C`);
    openModal(level.icon, level.title, `${lines.join('\n')}\n\n${level.advice}`);
  });

  async function checkTemperature() {
    const forced = parseForcedTemps();
    if (forced) {
      render(forced);
      return;
    }
    try {
      const temps = await fetchRealtimeTemps();
      render(temps);
    } catch (e) {
      console.warn('無法取得氣溫資料', e);
    }
  }

  return { checkTemperature };
}
