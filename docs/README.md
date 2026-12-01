# OKINAWA TRAVEL JOURNAL｜沖繩四日・海島旅行手冊

此資料夾是 GitHub Pages 靜態網站來源。正式發布仍以 main 分支 /docs 為準；目前完整重建位於 redesign/okinawa-travel-journal 分支，尚未發布。

## 功能入口

1. HOME：航班、住宿、倒數、四日摘要與優先待辦。
2. ITINERARY：四日總覽、每日切換與時間軸。
3. TRANSPORT：已知路線、費用、四人搭乘注意事項與地圖導航。
4. FOOD：13 間店家，依區域篩選，逐店展開地址、營業時間、備註與來源。
5. BOOKINGS：已完成／尚未完成預約、付款狀態與 KOURI SHRIMP App 取餐提醒。
6. BUDGET：TWD、JPY、USD 分開列示，不進行未授權的匯率換算。
7. PREPARATION：天氣、入境、付款、網路、電源、藥品、行李、待辦、來源與待補資訊。

## 檔案結構

- index.html：網站語意結構與導覽外殼。
- app.css：Design System、Editorial 版面與響應式樣式。
- app.js：資料載入、各功能頁渲染、導覽、篩選、勾選及墨點海洋 Canvas 2D 動畫。
- trip-data.json：網站讀取的 JSON 資料副本，由根目錄 trip_data.json 同步。
- manifest.webmanifest：PWA 名稱、啟動畫面與主畫面設定。
- sw.js：Network-first 與離線 App Shell 快取。
- icon.svg：主畫面圖示。

## 本機預覽

在 docs 資料夾使用：

~~~bash
python3 -m http.server 8000
~~~

再開啟 http://localhost:8000/。不要用 file://，因為網站會從同源載入 trip-data.json。

## PWA 與離線

Service Worker 快取網站外殼與旅行資料 JSON。首次使用時需要連網開啟一次；離線可讀取已快取的頁面與資料。當有新版上線後，連網重新開啟或按右上角「更新」讓 Service Worker 檢查版本。

旅行待辦使用 localStorage 的 okinawa-trip-checks key，保留同一裝置既有勾選狀態；這不是雲端同步，多位同行者在不同手機上的勾選不會自動互通。

## 資料規則

根目錄 trip_data.json 是主要資料來源，更新時同步到 docs/trip-data.json。不替缺失資訊補造店家價格、交通時間、免稅規定或緊急聯絡電話；未知值以「未記錄／待確認」顯示。

## 發布

正式發布來源：Repository Settings → Pages → Deploy from a branch → main → /docs。當前重建分支尚未合併，因此不會變更既有公開網站。

## Browser QA（2026-12-01）

- GitHub Actions：https://github.com/Zucker710/okinawa-family-trip-2026/actions/runs/46624647295
- 測試環境：Playwright + Chromium。
- 視窗尺寸：390 × 844、430 × 932、768 × 1024、1440 × 900。
- 通過項目：無水平溢出、桌面／手機導覽、More 面板顯示與關閉、四日行程切換、Day 3 KOURI SHRIMP、交通路線卡、美食地區篩選、預約狀態、TWD／JPY／USD 分開顯示、11 項待辦勾選與重新整理後保存、reduced-motion。
- 截圖：workflow artifact okinawa-journal-qa，包含四種視窗的 HOME／PREPARATION 截圖及 reduced-motion 截圖。
- 這次僅在 redesign/okinawa-travel-journal 分支測試，未部署至 GitHub Pages 的 main。
