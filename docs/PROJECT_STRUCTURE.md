# 專案檔案結構

~~~text
okinawa-family-trip-2026/
├── README.md
├── trip_data.json                 # 主要旅行資料（canonical）
├── CHANGELOG.md
├── CLAUDE_HANDOFF_PROMPT.md
├── GITHUB_BEGINNER_GUIDE.md
├── assets/
│   ├── Okinawa_Trip_Planner_Mobile.xlsx
│   ├── Okinawa_Family_Trip_Presentation.pptx
│   └── day3_bus_tour_listing.png
└── docs/                          # GitHub Pages 靜態網站
    ├── index.html                 # 語意結構與導覽
    ├── app.css                    # Design System 與響應式樣式
    ├── app.js                     # 資料渲染與互動
    ├── trip-data.json             # 根目錄資料的瀏覽器副本
    ├── manifest.webmanifest       # PWA 設定
    ├── sw.js                      # 離線快取
    ├── icon.svg                   # App 圖示
    ├── README.md
    └── PROJECT_STRUCTURE.md
~~~

## 維護原則

- trip_data.json 是主要旅行資料；修改後同步至 docs/trip-data.json。
- UI 版面與互動集中於 docs/app.css、docs/app.js，不在多處重複硬編碼行程。
- docs/app.js 以原生 JavaScript 讀取同源 JSON，沒有前端 Framework 或建置步驟。
- Service Worker 的快取清單要包含網站 CSS、JavaScript、JSON 與 PWA 檔案。
- 未提供的價格、時間、電話與免稅資訊需標記待補，不自行推定。
