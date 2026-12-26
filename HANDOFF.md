# 換手說明（給接手維護的 AI／工程師）

> 最後更新：2026-12-26（提交 `b2b0d33` 之後）
> 這份文件是公開的（repo 是 public），**不要把任何金鑰、通行碼、個人健康數字寫進來**。

---

## 1. 這是什麼

一個給**長輩（使用者的媽媽）**每天記錄飲食與健康資料的網頁 App（PWA，加到 iPhone 主畫面使用）。
記錄會變成 3D「漂浮群島花園」裡的花、寵物、魚、裝飾品，讓記錄變得好玩。

- 正式網址：<https://james170120.github.io/Daily_record/>（GitHub Pages，推到 `main` 幾分鐘後就上線）
- 家人寫信頁：<https://james170120.github.io/Daily_record/family.html>
- 舊版 2.5D 花園保留在 `record.html`（群島裡沒有連結過去，但資料共用）

### 使用者（最重要的設計原則）

玩家是長輩、眼睛不好、用舊 iPhone：

- **字大、字少、正面鼓勵、不懲罰**（沒記錄不會扣東西、不會枯萎）
- **舊手機不能卡**：新功能先量繪製次數（draw calls）與記憶體，會卡就不做
- 介紹用「長按 1 秒」打開；輕點 = 飛過去／小互動
- 畫面要「符合實際的東西」（使用者很在意，例如狗要像狗、台灣地圖要像台灣）
- 引用的暖心小語自己寫，不去網路上抓

---

## 2. 架構一覽

```
手機（index.html + js/island/*.js，Three.js 0.160，純前端，沒有建置步驟）
   │  fetch，header 帶 X-Garden-Auth（花園通行碼）
   ▼
n8n（pikapod 主機）webhook ──► 資料庫（健康紀錄、遊戲進度 game_progress 表）
   ▲
   │ 讀紀錄
homeserver 上的 push-server（pm2 排程，晚上 9 點網頁推播）
iPhone 捷徑「上傳步數」──► 直接 POST 到 n8n
```

- **沒有 npm / bundler**：所有 JS 都是瀏覽器原生 ES modules，Three.js 從 unpkg CDN 用 import map 載入（見 `index.html`）。
- **後端完全在 n8n**：前端程式碼裡沒有任何秘密。通行碼對不對由 n8n 判斷（401/403 = 通行碼錯）。
- webhook 網址在 `js/config.js`：
  - `get-health-records`（讀全部紀錄）、`health-record`（新增／修改紀錄）
  - `get-game-progress`、`save-game-progress`（遊戲進度同步）

### 紀錄資料格式

每筆紀錄：`{ id, date, time, period, type, content, category }`

- `type`：記錄項目，例如 `喝水`、`步數`、`血壓`、`血糖`、`胰島素`……（一天共 11 種，見 `FULL_DAY_TYPES`）
- `category` 有三種**不是健康紀錄**的特殊值，所有統計都必須過濾掉：
  - `'error'`：前端自動回報的錯誤（`js/api.js` 的 `sendErrorLog`）
  - `'push'`：推播訂閱資料（`js/island/push.js` 存的）
  - `'message'`：家人寫的信（`family.html` 送的）
  - 過濾點：`js/island/records.js` 的 `NOT_RECORDS`、`js/api.js`、`record.html`。**新增特殊 category 時三處都要加。**
- `period` 寫法不一致（`早`/`早上`、`晚`/`晚上`、`捷徑` = iPhone 捷徑上傳的步數），統計時要容錯。
- 步數一天可能有好幾筆（捷徑會重傳），**取當天最大值**（`extras.js` 的 `stepsOf`）。

---

## 3. 檔案地圖

| 檔案 | 內容 |
|---|---|
| `index.html` | 群島主頁：HTML、CSS、HUD、彈窗、import map |
| `js/island/main.js` | 主程式（最大、約 1700 行）：場景、鏡頭、讀紀錄、解鎖邏輯、通知佇列、點擊、渲染迴圈 |
| `js/island/config.js` | **島嶼設定檔**：新增一座島 = 在 `ISLANDS` 加一段 + `BRIDGES` 加橋；畫質、效能預算 |
| `js/island/world.js` | 島身、島上物件（`CONTENT_BUILDERS`，每種島一個建構函式）、浮石橋、模型載入快取 |
| `js/island/daily-bloom.js` | 「今日之花」規則：一天合成一朵，等級（小花／大朵／金光） |
| `js/island/records.js` | 讀紀錄、快取、抽花（新品種機率、稀有色） |
| `js/island/flowers.js` | 花的 InstancedMesh + shader（搖曳、光暈、稀有色色相） |
| `js/island/extras.js` | 純計算：喝水、步數、走路環島路線、紀念章、每週回顧 |
| `js/island/journey-island.js` | 環島小島的卡通台灣地圖、獎盃、星點 |
| `js/island/holiday.js` | 節日：聖誕下雪＋大樹彩球、農曆年紅燈籠 |
| `js/island/pets.js` / `critters.js` / `pond.js` | 狗、鳥（程式做的低多邊形）、蝴蝶蜜蜂、池塘魚 |
| `js/island/gallery.js` | 圖鑑（花／寵物／魚／裝飾／紀念／信件／改版 七頁） |
| `js/island/versions.js` | **改版紀錄**（圖鑑「📜 改版」頁 + 開啟時的「大驚喜」視窗） |
| `js/island/record-panel.js` / `history-panel.js` | 記錄面板、月曆與血壓血糖表 |
| `js/island/push.js` | 🔔 網頁推播訂閱 |
| `js/island/models-catalog.js` / `thumbs.js` | 3D 模型清單（`models/*.glb`）、圖鑑小圖 |
| `js/data-*.js` | 花、寵物、魚、裝飾品、暖心小語的資料（新舊版共用） |
| `js/store.js` | 遊戲進度存 localStorage 並同步到後端（只同步 `SYNCED_KEYS`） |
| `js/api.js` / `js/config.js` | 舊版共用：通行碼、webhook 網址、錯誤回報 |
| `family.html` | 家人寫信頁 |
| `sw.js` | Service Worker：快取圖片、函式庫、頁面 |
| `push-server/` | 晚上 9 點推播程式（部署在 homeserver，見該資料夾 README） |

---

## 4. 遊戲規則（目前版本）

- **今日之花**：一天的紀錄合成一朵，隔天開花。
  - 2026-12-22 起看「11 種項目記了幾種」：1–5 種小花、6–10 種大朵、11 種金光花。之前的日子維持舊的「筆數」規則（不讓舊花降級）。
  - 主花島 50 朵上限，滿了解鎖下一座花島（粉紅花海島）。
  - 新品種機率：小花／大朵 10%、金光花 20%；全部收集完後改成開「稀有色」（花瓣換色、葉子不變）。
- **寵物**：連續記錄 7 天小柴犬（同時打開寵物島）、30 天德國牧羊犬、60 天青鳥；第一次 11 種全記齊 → 綠繡眼。
- **魚**：喝水累計天數 3/10/20/40/60（≥1500 ml 算 1 天、≥1200 ml 算半天）。
- **裝飾品**：有記錄的日子每累計 7 天解鎖一個（共 25 個）。
- **紀念章**：累計筆數、有記錄的天數、連續天數到達門檻（`extras.js` 的 `MILESTONE_GROUPS`）。
- **走路環島**：一步算 0.5 公尺，從高雄出發 → 屏東 → 墾丁 → 東海岸往北 → 台北 → 西海岸回高雄，一圈 960 km。
  - 「👣 環島小島」地圖顯示目前位置；走完一圈解鎖「🏆 獎盃島」（永久），之後可以繼續走第二圈。
  - 2026-12-22 起點從台北改成高雄，看過的站改記在 `island_journey2_seen`。
- **家人的信**：`family.html` 送出 → 媽媽下次打開時「青鳥送信來了」→ 收進圖鑑「💌 信件」。
- **每週回顧**：每週第一次打開，跳上週（日～六）的回顧明信片（喝水、步數、早晚血壓、血糖平均）。
- **節日**：聖誕 12/20–12/26、農曆年（除夕前 3 天～後 9 天，`holiday.js` 內有 2027–2031 的日期表，**2032 年起要補**）。
- **晚上提醒**：使用者按 🔔 開啟後，台灣時間 21:00 若今天還沒步數就推播。

「看過了」的通知都記在 `island_*_seen` 這類 key，加進 `SYNCED_KEYS` 才會跨手機同步，否則換手機會重複跳。

---

## 5. 開發與測試

### 本機預覽

```powershell
py -m http.server 8125 --directory D:\VScodeCreate\Daily_record
```

- `http://localhost:8125/?demo=1` → **展示模式**：全部解鎖、假資料、進度存在 `demo_` 開頭的 key，**不會上傳、不碰媽媽的資料**。開發測試一律用這個。
- 直接點兩下 `index.html`（file://）打不開，一定要用伺服器。
- 不加 `demo` 就是正式模式，需要花園通行碼，會讀寫真實資料。**不要在正式模式亂測試寫入。**

### 測試用網址參數

| 參數 | 作用 |
|---|---|
| `?demo=1` | 展示模式 |
| `&debug=1` | 右上角顯示 FPS、繪製次數（預算 80）、三角形數 |
| `&whatsnew=1` | 再跳一次改版大驚喜視窗 |
| `&holiday=xmas` / `cny` | 強制顯示節日裝飾 |
| `&recap=1` | 再跳一次每週回顧 |
| `&rain=1` / `rain=0` | 強制下雨／晴天 |

展示模式右上角還有「白天／下雨／過一天／圖鑑」測試按鈕；正式版只有 記錄／月曆／省電。
大樹連點 5 下 = 強制更新到最新版（清 Service Worker 快取）。

### 語法檢查

沒有測試框架。改完 JS 至少跑：

```powershell
node --check --input-type=module < js/island/main.js
```

（每個改過的檔案都跑一次；`FULL_DAY_TYPES` 等共用資料在 `js/data-*.js`，是全域變數不是 import），再到 `?demo=1&debug=1` 實際看畫面、看主控台有沒有錯。

### 效能預算

- 群島全景時繪製次數目前約 78／80（展示模式全部解鎖時），**已經接近上限**。新增島或物件要用 InstancedMesh、合併幾何（`mergeGeometries` + 頂點顏色）、或放進 `detailGroup`（只有正在看的島才畫）。
- 待機時 24 fps、省電模式 12 fps；彈窗打開時 3D 完全暫停。

---

## 6. 常見修改怎麼做

- **改版**：在 `js/island/versions.js` 最上面加一項，換新的 `id`，寫 `popup`（50 字內）→ 媽媽下次打開會跳「🎉 大驚喜」一次。同一個月的卡會一起標 🆕。
- **新增一座島**：`config.js` 的 `ISLANDS` 加設定（`content` 指向 `world.js` 的 `CONTENT_BUILDERS` 新函式）＋ `BRIDGES` 加橋；解鎖條件寫在 `main.js`（參考 `checkTrophy`、寵物島的 `unlockIsland`）。注意別跟雲朵重疊（`main.js` 的 `spawnCloud`）。
- **新增一種通知只跳一次**：用 `seenSet(key)` / `saveSeen(key, set)`，並把 key 加進 `js/store.js` 的 `SYNCED_KEYS`。
- **新增花／寵物／魚／裝飾**：改 `js/data-*.js`；3D 模型放 `models/` 並登記在 `models-catalog.js`。

---

## 7. 部署

- **前端**：commit 後 `git push origin main`，GitHub Pages 自動上線（幾分鐘）。頁面與 JS 是「先抓網路、沒網路才用快取」（`sw.js` 的 `networkFirst`），所以媽媽下次打開就是新版；手機沒抓到的話大樹連點 5 下。
  - 注意：`.png`、`.glb` 是「有快取就用快取」，**換圖或換模型要改檔名**，不然舊手機會一直顯示舊的。
- **推播程式**：`push-server/` 用 `git subtree push --prefix push-server homeserver main` 推到家裡的伺服器（homeserver，SSH 別名），pm2 名稱 `garden-push`。測試與 log 指令見 `push-server/README.md`。伺服器時區是 Asia/Taipei。
- **n8n**：在 pikapod 上，用網頁介面改 workflow，不在這個 repo 裡。

---

## 8. 規矩（一定要遵守）

1. **repo 是公開的**：不要提交任何金鑰或通行碼。VAPID 私鑰、花園通行碼只放在伺服器的 `.env`。
2. **不要上傳 `.claude/`、`.mcp.json`**（已在 `.gitignore`）。
3. `D:\VScodeCreate\Daily_record_backup` 是舊備份，**不要改**；裡面有舊的 `index_dev.html`、`old_index20261104.html` 含舊通行碼，**絕對不能上傳**。
4. 使用者說「commit」= commit + 推到 GitHub `main`（目前直接在 main 上開發）。
5. 不要幫使用者輸入 sudo 密碼。
6. 測試一律用 `?demo=1`，不要寫入真實資料。
7. 跟使用者溝通用**繁體中文**，用詞白話。

---

## 9. 已知待辦／注意事項

- 「走完環島一圈 → 跳通知 → 長出獎盃島」整個流程只用假資料驗證過計算，還沒在真實資料上發生過。
- 家人信（`category: 'message'`）尚未實際送一封確認 n8n 存得下來；建議第一次寄時確認媽媽那邊收得到。
- 推播：媽媽按開 🔔 之後，可以用 `node send.js --test` 驗證一次。
- 農曆新年日期表只到 2031 年。
- 全景繪製次數接近預算上限（見第 5 節）。
- 舊 iPhone 上還沒實測 12 月新增的功能（節日下雪、環島小島）的效能；若卡，可以讓省電模式不顯示節日效果（`main.js` 裡建立 `createHoliday` 的條件，目前省電模式也會顯示）。
