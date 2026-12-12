<div align="center">

<img src="./public/icon.svg" alt="PitchPulse Logo" width="96" height="96" />

# ⚽ PitchPulse 球壇脈搏

**即時足球賽程比分・Apple Sports 風格陣式球場圖・積分榜・細分位置球員名單・足球新聞 PWA**

[![Live Demo](https://img.shields.io/badge/🌐_Live_App-立即開啟_PitchPulse-10b981?style=for-the-badge)](https://felix297297.github.io/football-app/)
[![Deploy to GitHub Pages](https://img.shields.io/github/actions/workflow/status/Felix297297/football-app/deploy.yml?branch=main&style=for-the-badge&label=Pages_Deploy)](https://github.com/Felix297297/football-app/actions/workflows/deploy.yml)
[![Auto-Update Football Data](https://img.shields.io/github/actions/workflow/status/Felix297297/football-app/update-data.yml?branch=main&style=for-the-badge&label=Auto_Data_Sync)](https://github.com/Felix297297/football-app/actions/workflows/update-data.yml)

![PWA Ready](https://img.shields.io/badge/PWA-支援手機加至主畫面-38bdf8?style=flat-square)
![Languages](https://img.shields.io/badge/語言-繁中(香港譯名)_|_EN_|_日本語-facc15?style=flat-square)
![Tech](https://img.shields.io/badge/Stack-React_19_+_TypeScript_+_Vite_6-a855f7?style=flat-square)
![Zero API Key](https://img.shields.io/badge/API_Key-免_Key_全自動更新-22c55e?style=flat-square)

### 👉 線上體驗：**[https://felix297297.github.io/football-app/](https://felix297297.github.io/football-app/)**

</div>

---

## ✨ 核心功能亮點

| 功能模組 | 詳細特色 |
| :--- | :--- |
| 🏆 **10 大頂級賽事覆蓋** | **歐洲五大聯賽**（英超、西甲、德甲、意甲、法甲）、**歐戰**（歐聯 UCL、歐霸 UEL）及**國際大賽**（世界盃、歐國盃、國際友誼賽）全賽程收錄。 |
| ⭐ **喜愛的球隊（跨賽事追蹤）** | 一鍵加星收藏愛隊（球會或國家隊），自動跨賽事整合該隊喺**國內聯賽 + 歐聯/歐霸 + 國際賽**嘅所有賽程、高亮積分榜、球員名單及相關新聞。 |
| 📅 **Apple Sports 風格賽程卡** | 按日期（今日 / 明日 / 昨日）清晰分組；未開波賽事同場顯示兩隊 **勝-和-負戰績** 與本地開波時間；直播及完場賽事以特大比數呈現。 |
| 🏟️ **直向立體戰術陣式圖** | 點擊任何賽事即可切換主客隊陣式（如 `4-2-3-1`、`4-3-3`），按真實球場座標排列 **龍門、左右閘、左右中堅、後腰、中場中、前腰、左右邊鋒、中鋒**，配球員頭像、波衫號碼、換人標記及後備席名單。 |
| 📊 **雙邊比例技術統計 & 事件軸** | 控球率、射門、命中目標、傳球、角球、越位、紅黃牌均附有**左右雙段比例對比條**，並完整翻譯入球、十二碼、VAR 及換人時間軸。 |
| 👥 **細分戰術位置一隊名單** | 結合批量 **Wikipedia / Wikidata (`P413`)** 與 **TheSportsDB** 自動補齊球員大頭相與精準戰術位置，徹底告別粗略分類，清楚拆開中堅、左右閘/翼衛、後腰、前腰、左右邊鋒及中鋒。 |
| 📖 **聯賽章程一覽** | 詳列各大聯賽及盃賽（包括新制 36 隊瑞士制歐聯/歐霸、48 隊世界盃）賽制、輪次、計分、同分排名準則及歐戰/降班席位色標。 |
| 📰 **即時足球新聞聚合** | 自動聚合 **ESPN FC** 各大聯賽專區及 **BBC Sport Football** 最新焦點新聞，支援按聯賽或喜愛球隊篩選。 |
| 🇭🇰 **香港地道譯名 + 英/日三語** | 內置數百支球會、國家隊及球星**香港常用廣東話譯名**（如阿仙奴、車路士、熱刺、利華古遜、麥巴比、比寧咸、雲尼斯奧斯等），右上角一鍵無縫切換 **繁中(港) / EN / 日本語**。 |

---

## 📱 手機安裝教學（當原生 App 用）

**PitchPulse 球壇脈搏** 支援完整 PWA（Progressive Web App），無需經 App Store / Google Play 下載：

1. 用手機瀏覽器打開 **[https://felix297297.github.io/football-app/](https://felix297297.github.io/football-app/)**
2. **iPhone / iPad (Safari)**：
   - 點擊底部 **「分享」** 按鈕（向上箭咀圖示）→ 向下滑動選擇 **「加至主畫面」(Add to Home Screen)** → 點擊右上角 **「新增」**。
3. **Android (Chrome)**：
   - 點擊右上角 **`⋮` 選單** → 選擇 **「安裝應用程式」(Install App)** 或 **「加至主畫面」**。
4. 完成後即可喺手機主畫面直接全螢幕啟動！

---

## ⚡ 雙層全自動即時更新架構

無需申請或付費購買任何 API Key，透過「後端定時快照 + 前端毫秒級直連」雙軌運作：

```mermaid
flowchart LR
    subgraph Sources["免費公開數據源"]
        A["ESPN Soccer JSON API<br/>賽程 / 比分 / 陣式 / 積分榜 / 新聞"]
        B["BBC Sport RSS<br/>全球焦點足球新聞"]
        C["Wikipedia + Wikidata P413<br/>& TheSportsDB 頭像與精準位置"]
    end

    subgraph GitHub["GitHub 自動化基建"]
        D["GitHub Actions<br/>每 15 分鐘定時抓取"] --> E["public/data/*.json<br/>靜態高速快照"]
        E --> F["GitHub Pages<br/>全球 CDN 自動部署"]
    end

    subgraph Client["前端 PWA 瀏覽器"]
        G["首屏秒開載入快照"]
        H["進行中賽事 10–15 秒<br/>自動無感即時刷新"]
    end

    A & B --> D
    F --> G
    A & C --> H
```

- **秒開體驗**：首次打開網頁即讀取 GitHub Actions 每 15 分鐘預先抓好嘅 `public/data/*.json` 快照。
- **直播級即時度**：當偵測到有球賽進行中（`LIVE`），列表每 **15 秒**自動刷新比分；打開賽事詳情視窗時更會每 **10 秒**自動同步最新比數、比賽鐘數、入球換人事件同技術統計。

---

## 🛠️ 本地開發與自建部署

### 環境需求
- **Node.js** `v20+`（推薦 `v22`）
- **npm** `v10+`

### 本地啟動
```bash
# 1. Clone 專案
git clone https://github.com/Felix297297/football-app.git
cd football-app

# 2. 安裝依賴
npm install

# 3. 抓取最新賽事、積分榜、球隊及新聞數據快照至 public/data/
npm run fetch-data

# 4. 啟動本地開發伺服器 (http://localhost:5173)
npm run dev

# 5. 編譯生產環境靜態檔案至 dist/
npm run build
```

---

## 📂 專案目錄結構

```text
football-app/
├── .github/workflows/
│   ├── update-data.yml          # 每 15 分鐘自動更新足球數據並 Commit
│   └── deploy.yml               # 自動建置並部署至 GitHub Pages
├── public/
│   ├── data/                    # 自動生成之賽程、積分榜、球隊及新聞 JSON 快照
│   ├── icon.svg                 # App 矢量圖示
│   ├── manifest.webmanifest     # PWA 安裝描述檔
│   └── sw.js                    # Network-First 自動更新 Service Worker
├── scripts/
│   └── fetch-football-data.mjs  # Node.js 零依賴多聯賽數據與新聞抓取腳本
└── src/
    ├── components/
    │   ├── MatchCard.tsx        # Apple Sports 風格橫向對稱比賽卡
    │   ├── MatchDetailModal.tsx # 賽事中心（比分、事件軸、雙邊比例統計條）
    │   ├── TacticalPitch.tsx    # 直向草地球場正選 11 人站位圖與後備席
    │   ├── StandingsView.tsx    # 聯賽積分榜（支援晉級/降班色標與加星收藏）
    │   ├── TeamsView.tsx        # 細分 8 大戰術位置之一隊名單
    │   ├── FavoriteTeamsModal.tsx # 喜愛球隊跨聯賽搜尋與管理視窗
    │   ├── PlayerAvatar.tsx     # 球員頭像組件（自動回退波衫號碼徽章）
    │   ├── NewsView.tsx         # 足球新聞卡片牆
    │   └── RulesView.tsx        # 各項聯賽與盃賽章程簡介
    ├── data/
    │   └── leagues.ts           # 10 大聯賽設定與三語章程資料
    ├── i18n/
    │   ├── teamNames.ts         # 球會及國家隊 香港繁中 / 日文 譯名庫
    │   ├── playerNames.ts       # 球星香港繁中 / 日文譯名及精準位置庫
    │   ├── matchTerms.ts        # 賽事技術統計與關鍵事件三語翻譯
    │   └── translations.ts      # 介面、戰術位置及 70+ 國籍三語字典
    └── services/
        ├── footballApi.ts       # 快照載入與即時賽事 API 服務
        └── playerEnrichment.ts  # 批量 Wikipedia / Wikidata P413 / TheSportsDB 補完引擎
```

---

<div align="center">
  <sub>Built with ⚽ for Football Fans · Deployed on <a href="https://felix297297.github.io/football-app/">GitHub Pages</a></sub>
</div>
