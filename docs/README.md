# 沖繩旅行手機頁面

此資料夾是 GitHub Pages 靜態網站來源。

## 發布設定
1. Repository → Settings → Pages。
2. Build and deployment 的 Source 選 Deploy from a branch。
3. Branch 選 main，資料夾選 /docs，按 Save。
4. 等待 GitHub Pages 部署完成。

網站預定網址： https://zucker710.github.io/okinawa-family-trip-2026/

## 技術內容
- index.html：響應式行程網站
- manifest.webmanifest：加入手機主畫面的設定
- sw.js：網站外殼快取，支援再次開啟時的基本離線瀏覽
- icon.svg：網站圖示

此網站是公開頁面，任何取得連結的人都可以瀏覽。頁面未提供訂單 QR Code、訂位代碼或完整住宿門牌。不要在此處加入護照、付款或登入資訊。

## 更新與快取

- `sw.js` 採 network-first，不會長期只讀舊版 HTML 快取。
- 有網路時重新向 GitHub Pages 取得最新內容；離線才回退到本機快取。
- 更新頁面時提交 `docs/index.html`；如果變更 Service Worker 行為，再同步更新 `docs/sw.js`。
- 使用者可以按網站右上角「更新」重新檢查版本並載入最新頁面。


## 網站內容更新（2026-11-30）
- 新增「天氣＆行前須知」分頁，整理 12/15–12/18 那霸溫度參考、穿搭、入境、付款、網路、常備藥與不自駕提醒。
- 每日天氣數字標示為歷史趨勢參考，非即時預報；出發前請再核對逐日天氣。
- 氣候基準採日本氣象廳那霸 1991–2020 氣候平年值；行前須知摘要參考 Blueice 網友文章。
