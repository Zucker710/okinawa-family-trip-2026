# GitHub 新手操作指南（Windows 版）

## 這個專案推薦的方式

使用 GitHub 網站建立私人 Repository，再使用免費的 GitHub Desktop 管理檔案。整個流程不需要寫程式，也不需要使用命令列。

## 一、先理解 4 個名詞

- **Repository（儲存庫）**：放整個沖繩旅行專案的雲端資料夾。
- **Commit（提交）**：替目前的檔案狀態存一個版本紀錄，像是「存檔並寫下這次改了什麼」。
- **Push（推送）**：把電腦上的新版本同步到 GitHub 雲端。
- **Private（私人）**：只有妳授權的人可以看到；旅行資料建議使用私人儲存庫。

## 二、建立 GitHub Repository

1. 開啟 https://github.com 並登入帳號。
2. 點右上角 **+**，選 **New repository**。
3. Repository name 輸入：`okinawa-family-trip-2026`
4. Description 可填：`Okinawa family trip planner | Dec 15–18, 2026`
5. Visibility 選 **Private**。
6. 因為接下來會放入本專案的 README 和檔案，建議先不要勾選 Add a README file，也不要先選 `.gitignore` 或 License，避免首次上傳時出現檔案衝突。
7. 按 **Create repository**。

## 三、安裝 GitHub Desktop

1. 開啟 https://desktop.github.com/ 下載 Windows 版本並安裝。
2. 開啟 GitHub Desktop，選 **Sign in to GitHub.com**，用瀏覽器完成登入授權。
3. 回到 GitHub Desktop，選 **File → Clone repository**。
4. 切到 GitHub.com 分頁，選剛建立的 `okinawa-family-trip-2026`。
5. 選擇電腦上要存放的位置，例如 Documents\GitHub，按 **Clone**。

## 四、把旅行資料放進 Repository

1. 將本專案 ZIP 解壓縮。
2. 打開解壓縮後的 `okinawa-family-trip-2026` 資料夾。
3. 將裡面的 `README.md`、`trip_data.json`、`CHANGELOG.md`、`GITHUB_BEGINNER_GUIDE.md`、`assets` 資料夾，複製到 GitHub Desktop 剛剛 Clone 出來的本機 Repository 資料夾。
4. 若 Windows 詢問是否合併或覆蓋檔案，因為新建的 Repository 原本是空的，通常可直接放入；若看到不確定的檔案，不要急著覆蓋，先檢查。
5. 回到 GitHub Desktop，左側應該會看到新增檔案清單。

## 五、第一次上傳（Commit + Push）

1. 在 GitHub Desktop 左下方的 Summary 輸入：`Add Okinawa family trip project`
2. 按 **Commit to main**。
3. 上方按 **Push origin**（第一次有時會顯示 Publish repository；若看到 Publish repository，確認 Repository 是 Private 再發布）。
4. 按 **View on GitHub**，確認網頁上看得到 README、assets、trip_data.json 等檔案。

## 六、以後如何更新行程

例如改了 Excel：
1. 開啟本機 Repository 的 `assets/Okinawa_Trip_Planner_Mobile.xlsx`，更新並儲存。
2. 回到 GitHub Desktop，檢查 Changes 分頁出現的變更。
3. Summary 寫簡短紀錄，例如 `Update Day 3 tour booking status`。
4. 按 **Commit to main**，再按 **Push origin**。
5. GitHub 網頁重新整理後，就會看到最新版本。

建議每次修改行程時，也同步更新 `README.md`、`trip_data.json` 和 `CHANGELOG.md`，讓家人與其他 AI 助理看到的資料一致。

## 七、重要安全提醒

- 不要把 Repository 設為 Public；旅遊日期、飯店和集合資訊不適合公開。
- 不要上傳護照、身分證、信用卡、訂單 QR Code、訂位代碼、登入密碼、API Token 或其他機密資料。
- 若分享給女友或家人，請在 GitHub Repository 的 **Settings → Collaborators** 中只邀請需要的人。
- GitHub 是版本管理與檔案保存工具，不會自動同步 Google 試算表。修改 Excel 後，仍需透過 GitHub Desktop Commit 和 Push 更新雲端版本。

## 官方新手教學

- Create a repository: https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository
- GitHub Desktop first repository: https://docs.github.com/en/desktop/overview/creating-your-first-repository-using-github-desktop
- GitHub Desktop getting started: https://docs.github.com/en/desktop/overview/getting-started-with-github-desktop
