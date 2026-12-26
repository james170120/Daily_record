// 🌡️ 高雄氣溫顯示與低溫提醒（Open-Meteo 即時氣溫，免金鑰）
// 規則：每小時自動檢查並顯示高雄目前氣溫；低於 20°C 小提醒、低於 15°C 增加力道、低於 10°C 再加強一次
// 測試用：網址加 ?temp=24 / ?temp=18 / ?temp=13 / ?temp=8

const TEMP_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=22.62&longitude=120.30&current=temperature_2m&timezone=Asia%2FTaipei';
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // 每小時檢查一次

const LEVELS = [
  {
    max: 10,
    cls: 'level-3',
    icon: '🥶',
    title: '寒流低溫提醒',
    short: (t) => `高雄只有 ${t}°C！務必穿厚外套戴帽，多喝溫水注意血壓`,
    advice: '現在氣溫非常低，外出一定要穿厚外套、戴帽子和圍巾，在家也要注意室內保暖，多喝溫開水並留意血壓變化喔！'
  },
  {
    max: 15,
    cls: 'level-2',
    icon: '🧣',
    title: '天冷保暖提醒',
    short: (t) => `高雄降到 ${t}°C 了！出門記得穿暖一點、戴圍巾喔`,
    advice: '天氣變冷了，早晚溫差大，出門記得多穿一件保暖衣物或戴圍巾，手腳暖呼呼才健康！'
  },
  {
    max: 20,
    cls: 'level-1',
    icon: '🧥',
    title: '微涼小提醒',
    short: (t) => `高雄 ${t}°C，早晚有點涼，記得加件外套喔`,
    advice: '現在氣溫微涼，出門或晚上休息時記得加件薄外套，別著涼囉！'
  },
  {
    max: Infinity,
    cls: 'level-0',
    icon: '🌡️',
    title: '高雄目前氣溫',
    short: (t) => `高雄 ${t}°C`,
    advice: '現在氣溫很舒適，祝您今天也有好心情，記得多喝水、輕鬆活動一下喔！'
  }
];

function roundTemp(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
}

function fmtTemp(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function parseForcedTemp() {
  const raw = new URLSearchParams(location.search).get('temp');
  if (raw === null || raw.trim() === '') return null;
  const n = parseFloat(raw.trim());
  return Number.isNaN(n) ? null : roundTemp(n);
}

async function fetchKaohsiungTemp() {
  const res = await fetch(TEMP_URL + '&_=' + Date.now());
  if (!res.ok) throw new Error('氣溫回應異常 ' + res.status);
  const json = await res.json();
  return roundTemp(json?.current?.temperature_2m);
}

export function createTempAlert({ openModal }) {
  const el = document.getElementById('temp-alert');
  let latest = null;
  let lastCheck = 0;
  let timer = 0;

  function render(temp) {
    if (!el) return;
    if (temp === null) {
      el.style.display = 'none';
      return;
    }
    const level = LEVELS.find(l => temp < l.max) || LEVELS[LEVELS.length - 1];
    latest = { level, temp };
    el.className = `temp-alert ${level.cls}`;
    el.innerHTML = `<span class="temp-icon">${level.icon}</span><span class="temp-text">${level.short(fmtTemp(temp))}</span>`;
    el.style.display = '';
  }

  el?.addEventListener('click', () => {
    if (!latest) return;
    const { level, temp } = latest;
    openModal(level.icon, level.title, `高雄目前氣溫：${fmtTemp(temp)}°C\n\n${level.advice}`);
  });

  async function checkTemperature() {
    lastCheck = Date.now();
    const forced = parseForcedTemp();
    if (forced !== null) {
      render(forced);
      return;
    }
    try {
      const temp = await fetchKaohsiungTemp();
      render(temp);
    } catch (e) {
      console.warn('無法取得高雄氣溫資料', e);
    }
  }

  function startHourly() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!document.hidden) checkTemperature();
    }, CHECK_INTERVAL_MS);
  }

  function checkIfDue() {
    if (Date.now() - lastCheck >= CHECK_INTERVAL_MS) checkTemperature();
  }

  return {
    checkTemperature() {
      startHourly();
      return checkTemperature();
    },
    checkIfDue
  };
}
