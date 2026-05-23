# 🛡️ AvengerBot Admin Dashboard (神盾局管理後台)

這是一個極具 **科幻 / 賽博龐克 (Cyberpunk) 風格** 的深色主題管理後台。作為 AvengerBot 的前端介面，本專案採用 Vue 3 (Composition API) 構建，並深度整合 Laravel 後端 API，提供流暢的 SPA (單頁應用程式) 體驗。

---

## ✨ 核心特色功能

- **科幻儀表板 UI**：全站深色模式，帶有霓虹發光特效、毛玻璃背景與終端機風格字體。
- **英雄與首領管理 (Hero & Boss Management)**：一站式的 CRUD 泡泡視窗 (Modal) 操作，無需跳轉頁面。
- **動態雷達能力圖**：即時預覽英雄與首領在不同等級下的能力數值 (HP, EXP, ATK, DEF)。
- **專屬影像資料庫 (Gallery)**：支援多圖上傳、預覽、以及帶有防呆警告的永久刪除機制。
- **自動化混合部署 (Embedded SPA)**：透過客製化腳本，一鍵編譯並無縫整合至 Laravel 後端託管。

---

## 🛠️ 技術堆疊 (Tech Stack)

- **框架**: [Vue 3](https://vuejs.org/) (Composition API / `<script setup>`)
- **建置工具**: Vite
- **路由**: Vue Router (支援動態基底路徑切換)
- **樣式**: Tailwind CSS
- **HTTP 客戶端**: Axios
- **狀態與提示**: `vue3-toastify` (全域通知)

---

## ⚙️ 環境變數設定

專案會根據指令自動讀取對應的環境變數檔。請在專案根目錄建立以下兩個檔案：

### 1. 本地開發用 (`.env.development`)
```env
# 本地開發時，前端是從根目錄啟動的
VITE_ROUTER_BASE=/
# 本地開發時，API 直接打 /api，再交由 Vite Proxy 轉發給 Laravel 8000
VITE_API_BASE_URL=/api
# 系統版本號
VITE_APP_VERSION=1.0-dev
```

### 2. 正式上線用 (`.env.production`)
```env
# 正式上線時，Laravel 會將靜態檔案放在 /Avenger/ 子目錄下
VITE_ROUTER_BASE=/dir/
# 正式上線時，打 API 必須加上前綴
VITE_API_BASE_URL=/dir/api
# 系統版本號 (每次大更新請調整此數值以破除快取)
VITE_APP_VERSION=1.0
```

---

## 🚀 開發與部署指令

本專案已配備客製化的 `deploy.mjs` 腳本，可自動清理並搬移打包檔案至鄰近的 Laravel 專案 (`../../laravel`) 中。

### 📦 專案安裝
```sh
npm install
```

### 🧑‍💻 本地開發模式 (HMR)
啟動 Vite 開發伺服器，支援熱更新。API 請求將自動透過 proxy 轉發至 `http://localhost:8000`。
```sh
npm run dev
```

### 🕵️‍♂️ 本地整合部署測試
以 `development` 模式打包，並將檔案部署到本地端的 Laravel public 目錄。適用於測試 Laravel 整合效果 (`http://127.0.0.1:8000/admin`)。
```sh
npm run deploy:local
```

### ☁️ 正式上線部署
以 `production` 模式打包，加上 `/dir` 子目錄前綴，並將檔案部署到本地 Laravel 資料夾。
```sh
npm run deploy
```
> **⚠️ 部署後續動作**：執行完畢後，請至 Laravel 專案進行 `git commit` 與 `git push`，然後在 Unraid 伺服器上執行 `git pull` 與 `php artisan view:clear` 即可完成網站更新。

---

## 📂 目錄結構重點

```text
CharlieVue/AvengerBot/
 ├── src/
 │   ├── assets/        # Tailwind 與全域 CSS
 │   ├── composables/   # 共用邏輯 (useHeroes, useBosses)
 │   ├── layouts/       # 頁面外框 (AppLayout, 包含側邊欄與登出邏輯)
 │   ├── router/        # Vue Router (包含登入攔截守衛)
 │   ├── utils/         # 工具函式 (axios 實體封裝)
 │   └── views/         # 頁面視圖 (AdminLogin, HeroList, BossList)
 ├── deploy.mjs         # 🌟 自動化搬移部署腳本
 ├── vite.config.ts     # Vite 設定 (包含 Proxy 與動態 base 路徑)
 └── tailwind.config.js # Tailwind 設計系統設定
```

---

> **System Status**: `ONLINE`  
> **Security Level**: `MAXIMUM`  
> **Access**: `AUTHORIZED PERSONNEL ONLY`