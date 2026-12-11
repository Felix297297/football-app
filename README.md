# ⚽ PitchPulse 球壇脈搏 — 即時足球資訊 PWA

一個免費部署於 **GitHub Pages**、結合 **GitHub Actions 定時自動更新** 同 **前端即時連線刷新** 嘅足球資訊 Web App / PWA。

## 主要功能
- **涵蓋賽事**：歐洲五大聯賽（英超、西甲、德甲、意甲、法甲）、歐聯 (UCL)、歐霸 (UEL)、世界盃、歐國盃、國際友誼賽
- **即時賽程與比分**：直播中 / 即將開波 / 已完場篩選，自動轉換至本地時區
- **正選及後備陣容 (Starting XI & Substitutes)**：點擊任何賽事即可查看陣式、正選 11 人、後備名單、入替/換出標示、關鍵入球紅黃牌事件及球隊技術統計
- **積分榜 (Standings)**：顯示歐戰晉級區、降班區色條，點擊球隊直達一隊球員名單
- **球隊陣容 (Squads)**：按龍門、後衛、中場、前鋒分類，顯示波衫號碼、年齡及國籍
- **聯賽章程 (Regulations)**：各聯賽賽制、輪次、計分、同分準則及晉級/降班席位
- **足球新聞 (News)**：自動聚合 ESPN FC 與 BBC Sport 最新足球新聞
- **三語即時切換**：繁體中文（香港常用足球譯名，如阿仙奴、車路士、熱刺、利華古遜等）／ English ／ 日本語
- **PWA 支援**：手機瀏覽器可直接「加至主畫面」當 App 使用

## 本地開發與測試
```bash
npm install
npm run fetch-data   # 抓取最新賽事、積分榜、球隊及新聞快照到 public/data/
npm run dev          # 啟動本地預覽伺服器
npm run build        # 編譯生產版本到 dist/
```

## 掛上 GitHub Pages 及啟用自動更新
1. 在 GitHub 建立一個新的公開 Repository（例如 `football-app`）。
2. 將本專案推上 GitHub：
   ```bash
   git init
   git add .
   git commit -m "feat: initial PitchPulse football PWA"
   git branch -M main
   git remote add origin https://github.com/<你的用戶名>/<你的Repo名>.git
   git push -u origin main
   ```
3. 進入 GitHub Repository → **Settings** → **Pages**：
   - **Source** 選擇 **GitHub Actions**。
4. 進入 **Settings** → **Actions** → **General** → **Workflow permissions**：
   - 確認勾選 **Read and write permissions**（讓 `.github/workflows/update-data.yml` 每 15 分鐘自動抓取最新數據並 commit）。
5. 完成！每次 push 或數據自動更新後，`.github/workflows/deploy.yml` 會自動重新建置並發佈到：
   `https://<你的用戶名>.github.io/<你的Repo名>/`
