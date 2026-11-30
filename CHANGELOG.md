# Changelog

## 2026-11-29
- 建立 GitHub 專案初始版本。
- 更新 12/16 吉伊卡哇餐廳：已購買餐券並預約 19:00、4 人 BOX 沙發座；餐券面額 JPY 6,000，使用者回報付款 TWD 1,380。
- 更新 12/16 首里城：正殿參觀時段尚未預約。
- 更新 12/17 中北部巴士一日遊：商品 ID 54136374，尚未購買，起價 TWD 1,719／人；首選 Palette Kumoji 08:35 集合、08:45 出發，預計 19:25 縣廳前解散。
- 加入最新手機／電腦雲端適用版 Excel 與家庭旅行簡報。
- 明確區分主行程與已被取代的舊版 117／Airport Shuttle 備案。


## 2026-11-30
- 新增 `docs/index.html` 手機／電腦響應式旅行網站。
- 新增 PWA manifest、service worker、SVG app icon 與 `.nojekyll`，支援加入手機主畫面及基本離線快取。
- 加入五個導覽區：旅程首頁、每日行程、預約與票券、旅費一覽、出發準備。
- 加入景點 Google Maps 快速入口、美食清單與可在本機裝置勾選的待辦。
- GitHub Pages 尚待手動設定為 `main` 分支 `/docs` 資料夾。

## 2026-11-30（更新策略）
- Service Worker 改為 network-first：連網時優先取得最新頁面，離線時才使用快取。
- Cache 版本更新為 `okinawa-family-trip-v2`，啟用時清除舊版快取。
- 頁面載入時主動檢查 Service Worker 更新。
- 首頁右上角新增「更新」按鈕，供手機使用者手動檢查並重新載入。
