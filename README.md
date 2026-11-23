# 🛡️ AvengerBot 管理後台 (前端)

這是 AvengerBot 的專屬管理網頁，使用 **Vue 3 (Composition API)** 搭配 **Tailwind CSS v4** 與 **TypeScript** 打造。

整體介面設計成神盾局科技感的深色主題（黑底、霓虹冷光與毛玻璃效果），主要讓管理員可以直接在網頁上視覺化維護英雄資料、調整打王難度數值、上傳英雄圖庫，還能隨時查看各個 LINE 群組的錯字統計分析。

- **使用技術**：Vue 3.5、Vite 8、TypeScript、Tailwind CSS v4、Pinia、Vue Router、Vite-PWA、Axios

---

## 🖥️ 核心功能模組

### 1. 🔐 登入驗證與全域路由守衛

- **Token 憑證授權**：進入後台需輸入管理員安全金鑰，登入後憑證會安全儲存在瀏覽器的 `localStorage` 中。
- **自動帶入標頭**：Axios 請求攔截器會在每次呼叫 API 時，自動在 Header 補上 `X-Admin-Token`，簡化各頁面 API 呼叫流程。
- **逾期自動登出**：當憑證失效或後端回傳 401/403 時，系統會自動清除儲存的 Token 並重新導回登入頁。
- **全域路由防護 (Route Guard)**：Vue Router 內建頁面守衛，未登入者無法任意存取 `/admin/*` 頁面，未經授權的連線一律被攔截導回登入頁。

### 2. 🦸 英雄管理模組 (`HeroList.vue`)

- **英雄清單與即時搜尋**：快速篩選與瀏覽目前系統內的所有英雄名單，支援新增、修改名稱與刪除。
- **等級數值曲線調控**：直覺調整英雄各等級的基礎生命值 (HP)、攻擊力 (ATK)、防禦力 (DEF) 與升級所需的經驗值 (EXP)。
- **英雄圖庫彈窗管理**：點開英雄卡片即可檢視所有已綁定的照片、上傳新照片，並具備防呆確認刪除機制，防止手滑誤刪。

### 3. 👾 Boss 首領數值調控 (`BossList.vue`)

- **首領名冊維護**：管理遊戲中出現的各種對戰 Boss 資料。
- **階級強度設定**：調整 Boss 各等級對應的血量上限與擊倒後獲得的經驗值回饋，輕鬆平衡 RPG 遊戲的挑戰難度。

### 4. 📱 PWA (Progressive Web App) 支援

- **離線快取**：透過 Service Worker 快取靜態資源，第二次開啟時載入極為迅速。
- **應用程式模式**：支援在 Chrome、Edge 與手機瀏覽器上直接「安裝應用程式」，像桌面軟體一樣在獨立視窗內全螢幕運行。

---

## 🚀 嵌入式架構特點

本專案與後端採用緊密整合的嵌入式架構：

- **後端整合託管**：前端編譯打包後，靜態資源由後端 Web 伺服器直接提供，SPA 視圖則直接交給 Laravel Fallback 路由分發。
- **零獨立前端伺服器**：不需要額外維護一套獨立的 Node.js 或 Nginx 前端伺服器，有效節省伺服器記憶體與維護成本。
- **自動環境適配**：藉由環境變數切換，不管是本機開發或是上線部署至子目錄路徑（例如帶有前綴的路徑），資源網址與 Router Base 都會自動對齊。

---

## 📂 檔案目錄結構

```text
CharlieVue/AvengerBot/
├── src/
│   ├── assets/
│   │   └── tailwind.css         # Tailwind CSS v4 入口與深色主題樣式定義
│   ├── composables/             # 邏輯抽取層
│   │   ├── useHeroes.ts         # 英雄資料與圖片上傳商業邏輯
│   │   └── useBosses.ts         # Boss 數值與等級調控邏輯
│   ├── layouts/
│   │   └── AppLayout.vue        # 後台整體外框（側邊導航列、頂部狀態、登出操作）
│   ├── router/
│   │   └── index.ts             # 路由定義與權限檢查守衛 (beforeEach)
│   ├── utils/
│   │   └── axios.ts             # Axios 實體（請求攔截自動帶入 Token、401 統一處理）
│   ├── views/                   # 各頁面視圖
│   │   ├── AdminLogin.vue       # 管理員登入頁面
│   │   ├── HeroList.vue         # 英雄與圖片庫管理頁面
│   │   └── ossList.vue          # Boss 數值曲線管理頁面
│   ├── App.vue                  # 根元件
│   └── main.ts                  # 入口檔案（掛載 Pinia、Router、PWA）
├── deploy.mjs                   # 自動同步至後端專案目錄的搬移程式
└── vite.config.ts               # Vite 核心設定（包含 Proxy、PWA、Tailwind 支援）
```

---

## 📜 版本更新記錄

詳細的過往版本變更與更新歷程，請參閱 [CHANGELOG.md](./CHANGELOG.md)。
