# TripFlow 私隱政策

生效日期：2027 年 1 月 2 日 · 適用於 TripFlow iOS app 1.2 或以上版本

TripFlow 冇廣告，亦唔會追蹤你。唔登入都用得，行程會留喺你部機。用 Apple 登入之後，行程會同步去我哋嘅伺服器，等你換機或者同朋友一齊改。

## TripFlow 會接觸咩資料

| 資料 | 幾時會離開你部機 | 用途 |
|---|---|---|
| 電郵地址同帳戶編號 | 你用 Apple 登入嗰陣。你可以揀 Apple 嘅「隱藏我的電郵」。 | 登入同認得你嘅帳戶 |
| 行程名、日期、景點、時間同備註 | 登入之後自動同步。冇登入就唔會同步。 | 換機、同朋友一齊編輯 |
| 旅伴名、有付款人嘅開支同找數記錄 | 有旅伴嘅行程，用 Apple 登入之後。其他開支唔會上傳。 | 計預算、同旅伴夾錢 |
| 推送編號 | 你開咗「朋友改行程通知我」嗰陣 | 通知你朋友加入、話會去或者改咗行程 |
| 你留低嘅名（唔使登入） | 你喺邀請連結入面撳「我會去」嗰陣 | 話畀行程入面嘅人知你會去 |
| 裝置位置 | 你撳「我嘅位置」並批准之後先會讀取，只喺部機用，唔會傳去我哋嘅伺服器。喺你附近搵地方，會將位置傳去 Apple 地圖；你撳開 Google Maps 就會傳去 Google。 | 喺地圖顯示你喺邊、計距離同幾時出發、搵附近地方 |
| 探索嘅城市座標或者搜尋字眼 | 你用「探索」嗰陣 | 搵景點、餐廳同酒店 |
| 當日行程中心點嘅座標同日期 | 你撳「AI 補齊」嗰陣 | 搵附近景點、營業時間同人流 |
| 人流回報 | 你撳「少／中／多」嗰陣 | 校準人流估計 |
| 地點回報（「執咗」／「時間唔啱」） | 你撳嗰兩個掣嗰陣 | 更正景點資料 |
| 行程地點嘅座標 | 顯示天氣嗰陣，傳去 MET Norway | 天氣預報 |
| 景點名稱同座標 | 搵景點相片嗰陣，傳去 Wikipedia 同 Wikimedia | 景點相片 |

## 伺服器會儲存咩

- **帳戶**：電郵地址、帳戶編號同 Apple 登入編號。我哋唔會問 Apple 攞你個名。
- **已同步嘅行程**：行程名、日期、交通方式，同埋每個景點嘅名、地址、座標、時間、備註同完成狀態。
- **夾錢資料**：有旅伴嘅行程入面嘅旅伴名、有付款人嘅開支同找數記錄。
- **推送編號**：你開咗「朋友改行程通知我」，部機嘅推送編號會連住你個帳戶存喺伺服器（Supabase，新加坡），經 Apple 送通知。熄咗、登出或者刪除帳戶就會刪走；熄或者登出嗰陣連唔到網，就可能要遲啲先刪到。
- **最後改動**：有人一齊編輯嘅行程，伺服器會為每個景點、航班同行程日期，記低最後一次係邊個帳戶加、改或者刪，同埋時間；只記最後一次，唔記改咗咩內容。同一行程嘅人先睇到。刪咗行程，app 入面就睇唔到，但記錄會留喺伺服器，直到管理行程嗰個人刪除帳戶。你刪除帳戶，交返俾朋友嘅行程只會留低「有人改過」，唔再同你有關；連同行程一齊刪嘅，記錄都會刪走。
- **航班、每日開始同地區**：由 2.1 版起，登入之後，行程入面嘅航班（航班編號、航空公司、機場、時間同你寫嘅備註）、每日開始時間、每日去邊個地區、你定咗嘅時間同停留幾耐，都會同步去伺服器。同一行程嘅人都睇到，所以唔好喺備註寫唔想朋友見到嘅嘢，例如訂位編號。票據同 QR code 唔會上傳。
- **你喺行程入面嘅名**：加入行程之後你揀或者打嘅名，會存喺伺服器，同一行程嘅人都睇到。離開行程或者刪除帳戶，會連你嘅成員記錄一齊刪除；旅伴名單同開支入面嘅名會留喺行程。
- **聯絡我哋**：你用「聯絡我哋」寄電郵俾我哋，我哋會收到你嘅電郵地址、你寫嘅內容，同埋電郵入面列出嘅 app 版本、iOS 版本、手機型號同語言；回報地點錯處就仲有嗰個地點嘅名同位置。寄出之前你全部見到，亦可以刪走。呢啲資料只用嚟覆你同修正問題。
- **「我會去」**：你喺邀請連結入面留低嘅名，會同一個隨機編號一齊存喺嗰個行程。行程入面嘅人睇到，亦可以刪走。
- **人流回報**：地點、當地星期同鐘數、人流等級，同一個隨機編號嘅雜湊值。編號喺你第一次回報時產生，只用嚟防止重複回報，唔會連去你嘅帳戶。你傳嚟嘅原始座標唔會寫入資料庫。
- **地點回報（「執咗」／「時間唔啱」）**：撳咗先會傳送嗰個地點（名同座標，有代號就連埋代號）同一個隨機裝置編號。伺服器會保存地點、回報類別、編號嘅雜湊值同時間，只用嚟避免重複計算，唔會連去你嘅帳戶。
- **網絡地址雜湊**：傳送人流或者地點回報時，伺服器會儲存你網絡地址嘅不可還原雜湊（用一條秘密密碼匙整），只用嚟分辨唔同嘅回報者同防止重複回報，唔會將地址本身同回報一齊儲存。
- **伺服器記錄**：伺服器供應商 Supabase 可能會短暫保留連線記錄，入面可能有 IP 地址、搜尋字眼同查詢座標。我哋只會用嚟維持服務同查錯。

## 由電郵匯入門票（可以唔用）

如果你自己選擇連接電郵，部 iPhone 會直接用 IMAP 連去你嘅郵件供應商，只讀取、唔會改動或者寄出郵件，用嚟搵機票、酒店同門票。應用程式密碼存喺部機嘅鑰匙圈。郵件同搵到嘅門票只留喺部機，唔會傳去我哋嘅伺服器（除非你整 Apple Wallet 票，見下面）。

## Apple Wallet 票（可以唔用）

票據（機票、酒店、門票）儲存喺你部機，唔會同步或者分享畀同行嘅人。只有整 Apple Wallet 票嗰陣（你撳加入 Wallet，或者開咗「機票自動加入 Wallet」），碼嘅內容（例如登機證條碼）、乘客姓名同航班或者票嘅資料會傳去我哋嘅伺服器簽發，伺服器唔會保存；相片同 PDF 本身永遠唔會傳出去。

## 同朋友共用行程

有邀請連結嘅人，唔使登入都睇到行程名、日期同每日嘅地點名。有邀請碼嘅人登入之後就可以加入行程，睇到同改到入面嘅景點、時間同備註。邀請碼最多 14 日有效。唔想朋友見到嘅嘢，唔好寫喺共用行程嘅備註。

## 同旅伴夾錢

有旅伴嘅行程，用 Apple 登入之後，旅伴名、揀咗邊個畀嘅開支（金額、貨幣、類別、備註、邊個有份）同找數記錄會上傳去我哋嘅伺服器（Supabase，新加坡），行程入面嘅每個人都睇到同改到。其他開支只留喺你部機。刪除帳戶時，你可以揀將共享行程嘅呢啲資料留低（唔再同你帳戶有關）或者刪除。匯率由 Frankfurter 提供，只會發出貨幣代號，唔會傳送開支。

## 刪除資料

- **刪除帳戶**：設定 → 刪除帳戶。帳戶、登入資料同只有你一個人用嘅行程會喺伺服器刪除。
- **共用行程**：刪除帳戶嗰陣由你揀。可以留俾朋友繼續用，你加過嘅景點會留低，但唔會再連去你嘅帳戶。亦可以一齊刪除，朋友嗰邊都會消失。
- **人流回報同地點回報**：因為冇連去帳戶，刪除帳戶唔會刪走已經交咗嘅回報。
- **你部機嘅資料**：刪除帳戶唔會刪走部機入面嘅行程同開支。刪除 App 會刪走部機嘅資料，但唔會刪除已同步嘅行程，要先刪除帳戶。
- **匯出備份**：設定 → 匯出備份會產生一個 JSON 檔案，由你決定存去邊。

## 第三方服務

- **Apple**：登入、地圖、地點搜尋、路線同 Trip Pass 付款。TripFlow 唔會收到你嘅付款資料。
- **Supabase**：帳戶、同步同景點資料嘅伺服器。
- **MET Norway**：天氣預報。
- **Frankfurter**（api.frankfurter.dev）：夾錢同開支換算匯率。只會傳貨幣代號，唔會傳金額。
- **Wikipedia 同 Wikimedia**：景點相片。
- **Klook、KKday、Trip.com、GetYourGuide、Agoda**：你撳購票連結之後，由嗰個網站嘅私隱政策規管。部分連結有聯盟參數，你買飛我哋可能有佣金，但唔會知道你買咗咩。

## 冇廣告、冇追蹤

App 冇廣告或者分析 SDK，唔會跨 app 追蹤你，亦唔會將你嘅資料賣俾或者分享俾資料中介。

## 兒童

TripFlow 唔係為 13 歲以下兒童設計，我哋亦唔會明知而收集兒童資料。

## 變更同聯絡

政策有重大變更時，頁頂嘅生效日期會更新。有問題請電郵 [wuchunkin123@gmail.com](mailto:wuchunkin123@gmail.com)。

## English summary

TripFlow has no advertising and no tracking. You can use it without an account, and your trips then stay on your device.

If you sign in with Apple, we store your email address (which can be an Apple private relay address), account IDs and synced trips: names, dates, stops, coordinates, times and notes. Anyone with an invite link can see the trip’s name, dates and the names of its places without signing in. Anyone who signs in and joins with your invite code can see and edit that trip. For trips with companions, once you sign in with Apple, companion names, expenses that have a payer (amount, currency, category, note, who shares it) and settle-up records are uploaded to our server (Supabase, Singapore). Everyone in the trip can see and change them. Other expenses stay on your phone. When you delete your account, you choose whether this data in shared trips stays, no longer linked to your account, or is deleted. Exchange rates come from Frankfurter, which receives only currency codes, never your expenses.

Notifications: if you turn on notices about friends’ changes, your phone’s push ID is kept with your account on our server (Supabase, Singapore) and notices are sent through Apple. It is deleted when you turn this off, sign out or delete your account; if the phone is offline when you turn this off or sign out, it may be deleted later. If you tap “I’m going” on an invite link, the name you leave is stored with that trip and a random ID, without an account. People in the trip can see it and remove it.

For a trip that more than one person can edit, the server notes which account last added, changed or deleted each stop, each flight and the trip’s dates, and when. Only the last time is kept, and not what was changed. Only the people in that trip can see it. If the trip is deleted, it no longer shows in the app, but the notes stay on the server until the trip’s owner deletes their account. If you delete your account, trips left to friends keep a note that someone made the change, no longer linked to you; for trips deleted with your account, the notes are deleted too.

From version 2.1, when you are signed in, the flights in a trip (number, airline, airports, times and any note you write), each day’s start time and town, the times you set and how long you plan to stay are synced to the server. Everyone in the trip can see them, so don’t put anything in a note that friends shouldn’t see, such as a booking number. Tickets and QR codes are not uploaded.

The name you pick or type after joining a trip is kept on the server, and everyone in the trip can see it. It is deleted with your membership when you leave the trip or delete your account. Names in the trip’s list of companions and its expenses stay with the trip.

If you email us from "Contact us", we receive your email address, what you write, and the app version, iOS version, phone model and language listed in the email; if you report a wrong place, also that place’s name and position. You see all of it before sending and can remove any of it. We use it only to answer you and fix problems.

TripFlow reads your phone’s position only after you tap “My location” and allow it. It is used on your phone, for the map, distances and when to leave, and is never sent to our server. Searching for places near you sends it to Apple Maps, and to Google if you open Google Maps. Explore sends a city’s coordinates or your search words to our server. “AI 補齊” sends the centre of that day’s stops and the date. Place coordinates also go to MET Norway for weather, and place names and coordinates to Wikipedia and Wikimedia for photos.

A crowd report stores the place, the local weekday and hour, the crowd level and a hash of a random per-install ID. If you tap “closed” or “wrong hours” on a place, the app sends that place (name, coordinates and ID if it has one) and the random per-install ID; our server keeps the place, the kind of report, a hash of that ID and the time. When you send a report, the server keeps a one-way hash of your network address, made with a secret key, only to tell reporters apart and stop repeats. The address itself is not stored with the report. These reports are not linked to your account. Our server provider, Supabase, may briefly keep connection logs that can include IP addresses, search words and coordinates.

You can delete your account in Settings. This removes your account and the trips only you use. You choose whether shared trips stay with your friends or are deleted for everyone. Deleting the app alone does not delete synced trips.

Email import is optional. If you connect a mailbox, your iPhone connects straight to your mail provider over IMAP, read-only, to find bookings. The app password is kept in the iOS Keychain. Mail and imported tickets stay on your device and never reach our server, except as described for Apple Wallet. When you make an Apple Wallet pass (tap add to Wallet, or turn on automatic adding for flights), the code content (for example a boarding pass barcode), passenger name and flight or ticket details are sent to our server to sign the pass and are not kept there; photos and PDFs are never sent.

Currency conversion for expenses uses Frankfurter (api.frankfurter.dev); only currency codes are sent, never amounts.

Some ticket links carry affiliate parameters; TripFlow never sees what you buy. Questions: [wuchunkin123@gmail.com](mailto:wuchunkin123@gmail.com).
