# 版本更新記錄 (Changelog)

本專案遵循 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/) 格式記錄重要變更，版號與 [AvengerBot 後端專案](../../CharliePHP/AvengerBot/CHANGELOG.md) 的後台發佈里程碑對齊。

---

## [Unreleased]

## [v2.2.4] - 2027-01-02
### 調整 (Changed)
- `mirror-to-gitlab.yml` 新增監聽 `release` 事件，發布或編輯 GitHub Release 時自動將標題、說明與所有附件同步至 GitLab Release
- [調整] GitLab 同步流程支援自動同步 Release 與附件（共異動 1 個檔案）

## [v2.2.3] - 2026-12-29
### 調整 (Changed)
- [調整] 移動規範至 AGENTS.md（共異動 4 個檔案）

## [v2.2.2] - 2026-12-29
### 調整 (Changed)
- [調整] 更新 AGENTS.md（共異動 1 個檔案）

## [v2.2.1] - 2026-12-29
### 調整 (Changed)
- [調整] 關閉 AI 代筆標註（共異動 2 個檔案）

## [v2.2.0] - 2026-12-29
### 新增 (Added)
- [新增] 同步 GitLab（共異動 1 個檔案）

## [v2.1.5] - 2026-12-26
### 調整 (Changed)
- 更新專案說明文件 `README.md` (`eb1082a`, 2026-11-03)
- [調整] 調整 Git Hook（共異動 3 個檔案）

## [v2.1.4] - 2026-12-10

### 調整 (Changed)
- 更新 deploy.mjs 目標路徑與 package-lock.json

---

## [v2.1.3] - 2026-12-09

### 調整 (Changed)
- README.md

---

## [v2.1.2] - 2026-11-23

### 調整 (Changed)
- [版本記錄]

---

## [v2.1.1] - 2026-05-28

### 新增 (Added)
- 新增 **PWA (Progressive Web App)** 支援，提供離線快取與桌面安裝體驗 (`790b44f`)

### 修正 (Fixed)
- 修正 PWA 啟動時會出現空白畫面的問題 (`a0d661b`)
- 修正英雄列表與 Boss 列表的 RWD 響應式排版跑版問題 (`a0d661b`)

---

## [v2.1.0] - 2026-05-27

### 新增 (Added)
- 新增**錯字排行圖表列表** (`TypoStats.vue`)，提供群組錯字統計與個人明細檢視 (`3ef3ec5`)

### 調整 (Changed)
- 調整與修正頁面 UI 跑版問題 (`f078fa3`)

---

## [v2.0.0] - 2026-05-23

### 新增 (Added)
- 新增開發文件 (`04a2b90`)

### 調整 (Changed)
- 強化英雄圖片庫的圖片上傳、排序與刪除功能 (`c784997`)

### 移除 (Removed)
- 刪除不需要的專案檔案 (`b2e3952`)

---

## [v2.0.0-alpha] - 2026-05-07 ~ 2026-05-22

### 新增 (Added)
- 專案初始化 (`0896e40`)
- 建立 **TypeScript + Vue 3** 機器人後台管理系統，包含登入驗證、英雄與 Boss 管理功能 (`9d96c01`)

### 修正 (Fixed)
- 修正 Build 後的靜態資源 URL 路徑錯誤 (`d3daa49`)
- 修正無法讀取 `/admin` 頁面與版號處理問題 (`819b705`)
- 調整前後端對接的 API 路徑設定 (`33e842f`)
