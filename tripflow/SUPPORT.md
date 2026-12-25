# TripFlow 支援

iPhone · TripFlow · iOS 17 或以上

有嘢唔啱用，或者個行程睇落唔對？先睇下面，唔得再 email 我。

## 開始使用

- **建立行程**：開 App → 新增行程 → 揀日期同日數 → 喺每日加景點。
- **AI 補齊**：任何一日撳「AI 補齊」，會自動補上早餐、午餐、下午茶、晚餐同最多 3 個景點， 然後成日重新排順路。唔啱可以即刻還原。
- **探索**：由 TripFlow 伺服器搵景點、餐廳同酒店，要有網絡。卡片有評分、開放時間、人流同最佳到訪時間，長按可以拖上地圖加入當日行程。
- **導航**：撳景點嘅導航掣會交俾你上次用過嘅地圖 app（Apple 地圖／Google Maps／Waze）。
- **Widget**：長按主畫面 → 加入 Widget → TripFlow，可以放主畫面或者鎖機畫面。

## 疑難排解

| 症狀 | 試吓 |
|---|---|
| Widget 冇資料或者冇更新 | Widget 同 App 讀同一份本機資料（App Group）。打開 App 一次就會刷新；Widget 幾時更新由 iOS 決定。 |
| 「AI 補齊」冇反應 | 需要網絡：餐廳用 Apple 地圖搜尋，景點用 TripFlow 伺服器。離線時可以手動加景點。 |
| 地圖冇顯示我嘅位置 | 設定 → 私隱與安全性 → 定位服務 → TripFlow → 揀「使用 App 期間」。就算唔俾位置，地圖、行程同 AI 補齊都照樣用得。 |
| 撳「導航」冇反應 | 會交俾上次用過嘅地圖 app。未裝 Google Maps 或 Waze 就會用 Apple 地圖。 |
| 人流回報失敗 | 同一個地點一個鐘內只可以回報一次；伺服器喺該位置搵唔到景點都會失敗。 |
| 還原備份失敗 | 確認個檔係 TripFlow「設定 → 匯出備份」出嚟嘅 JSON 檔。 |
| 行程唔見咗 | 冇用 Apple 登入嘅話，行程只儲存喺呢部機；換機或者刪 App 之前，請先登入同步或者「設定 → 匯出備份」。除咗有旅伴嘅行程入面有付款人嘅開支，其他開支唔會同步，要用備份。 |

## 常見問題

- **要唔要網絡？** 行程、預算同已載入嘅地圖可以離線用。探索、AI 補齊（景點用 TripFlow 伺服器、餐廳用 Apple 地圖）、同步、天氣、景點相片同人流回報就要網絡。
- **探索分頁啲景點係咩嚟？** 由 TripFlow 伺服器提供。連唔到伺服器嗰陣會顯示內置示範景點，畫面會標示「示範數據」。
- **要唔要開帳戶？** 唔使。想換機同步或者同朋友一齊編輯，先要用 Apple 登入。
- **行程資料會唔會上傳？** 冇登入就唔會。用 Apple 登入之後，行程會同步去 TripFlow 伺服器；開支只有喺有旅伴嘅行程、而且揀咗邊個畀嗰啲先會上傳。
- **支援 iPad 同 Mac 嗎？** 而家只支援 iPhone（iOS 17 或以上）。
- **人流數據準唔準？** 人流係模型估計加用戶回報，只供參考，唔保證準確。
- **TripFlow 會唔會賣飛？** 唔會。購票連結會帶你去 Klook、KKday、Trip.com 或者 GetYourGuide， 部分連結係聯盟連結。
- **點樣刪除所有資料？** 用過 Apple 登入嘅話，先去「設定 → 刪除帳戶」刪除伺服器上嘅資料，再刪除 App。冇登入過，刪除 App 就得。

## 聯絡

Email [wuchunkin123@gmail.com](mailto:wuchunkin123@gmail.com)，順便講埋 App 版本 （設定 → 關於）同你用緊嘅 iPhone 型號。支援郵件係我自己回覆，通常一兩日內。資料處理嘅詳情請睇 [私隱政策](PRIVACY.md)。

## English summary

TripFlow is an offline-first itinerary app for iPhone (iOS 17 or later). No account is needed. If you sign in with Apple, trips sync to the TripFlow server so you can switch phones or edit with friends; only expenses with a payer in trips with companions are uploaded. You can delete the account in Settings.

Explore, AI 補齊, sync, weather, place photos and crowd reports use the network. Common fixes: open the app once to refresh the widget; location access only controls the blue dot on the map (Settings → Privacy & Security → Location Services → TripFlow → While Using the App); sign in or export a backup (Settings → Export Backup) before switching phones or deleting the app.

Support: [wuchunkin123@gmail.com](mailto:wuchunkin123@gmail.com) — please include the app version (Settings → About) and your iPhone model. See the [privacy policy](PRIVACY.md) for data handling.
