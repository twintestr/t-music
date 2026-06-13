# Kế hoạch phát triển chi tiết từng bước (Step-by-Step) cho dự án Music Streaming Platform

Bản kế hoạch này chia nhỏ quá trình phát triển ứng dụng phát nhạc tương tự Spotify thành **8 giai đoạn cụ thể**, đi sâu vào từng bước kỹ thuật và nghiệp vụ phát hành nhạc.

---

## Giai đoạn 1: Chuẩn bị & Thiết kế Hệ thống (Tuần 1 - 2)

### Bước 1.1: Thiết kế Cơ sở Dữ liệu & Lược đồ (Database Schema)
*   **PostgreSQL (Metadata):** Thiết kế cấu trúc các bảng:
    *   `users`: ID, email, password_hash, subscription_type (Free/Premium), country, created_at.
    *   `artists`: ID, name, bio, avatar_url, verified_status.
    *   `albums`: ID, artist_id, title, cover_url, release_date, upc_code, status (Draft/Pending/Published).
    *   `tracks`: ID, album_id, title, duration, isrc_code, lyrics_url, play_count, audio_manifest_url.
    *   `track_contributors`: track_id, contributor_name, role (Singer, Composer, Producer), split_percentage.
    *   `playlists`: ID, user_id, title, is_private, cover_url.
*   **Cassandra / DynamoDB (Streaming Logs):** Thiết kế bảng lưu trữ log lượt nghe khổng lồ:
    *   `stream_logs`: user_id, track_id, timestamp, duration_listened, device_type, ip_address (dùng để đối soát bản quyền tác giả).
*   **Redis (Caching):** Lưu trữ hàng đợi nhạc, thông tin session người dùng.

### Bước 1.2: Thiết kế Kiến trúc Microservices & API Gateway
*   Phân chia các service độc lập: Auth, Catalog, Streaming, Search, Social, Billing, Artist-Portal, Royalty-Engine.
*   Cấu hình **Kong API Gateway** làm cửa ngõ duy nhất đón nhận request từ Client, tích hợp JWT Verification và Rate Limiting.

### Bước 1.3: Cài đặt Môi trường Phát triển (DevOps & Infrastructure)
*   Cấu hình Docker Compose cho môi trường phát triển local (Postgres, Redis, Elasticsearch, Kafka).
*   Thiết lập pipeline CI/CD cơ bản bằng GitHub Actions/GitLab CI để tự động chạy Unit Test và build image Docker.

---

## Giai đoạn 2: Phát triển Core Backend & Hệ thống Lưu trữ (Tuần 3 - 5)

### Bước 2.1: Xây dựng Service Xác thực (Auth Service)
*   Viết Service đăng ký/đăng nhập bằng Golang/Node.js, hỗ trợ xác thực 2 lớp (OTP) và liên kết tài khoản Google, Apple, Facebook.
*   Phát hành JWT (Access Token ngắn hạn và Refresh Token lưu trong HTTP-only Cookie bảo mật).

### Bước 2.2: Thiết lập Object Storage & CDN phân phối nhạc
*   Cấu hình **Cloudflare R2** (hoặc AWS S3) chia thành 2 bucket chính:
    *   `raw-audio-bucket`: Lưu trữ file nhạc gốc chất lượng cao (.flac, .wav), chỉ cấp quyền ghi cho worker.
    *   `public-assets-bucket`: Lưu trữ ảnh bìa album, ảnh nghệ sĩ công khai.
*   Cấu hình Cloudflare CDN trỏ về R2. Thiết lập cơ chế **Cloudflare Signed URLs / Signed Cookies** để hạn chế quyền truy cập luồng nhạc, chỉ cho phép các URL được ký mã hóa bởi backend truy xuất dữ liệu nhạc trong vòng 1-2 tiếng.

### Bước 2.3: Xây dựng Core Catalog Service
*   Viết các API CRUD cho nhạc sĩ, nghệ sĩ, album, playlist, bài hát.
*   Tối ưu hóa các truy vấn danh sách bài hát nổi bật, bảng xếp hạng (charts) bằng cách cache kết quả vào Redis với TTL là 10 phút.

---

## Giai đoạn 3: Hạ tầng Xử lý Nhạc (Audio Transcoding & Ingestion Pipeline) (Tuần 6 - 8)

### Bước 3.1: Xây dựng Worker xử lý chuyển đổi định dạng (Transcoding Pipeline)
*   Sử dụng hàng đợi tin nhắn (Kafka hoặc RabbitMQ) để đẩy tác vụ xử lý âm thanh khi nghệ sĩ tải nhạc lên.
*   Viết worker chạy ngầm sử dụng **FFmpeg**:
    *   Chuẩn hóa âm lượng (Audio Normalization) về tiêu chuẩn của ngành (khoảng -14 LUFS) để đảm bảo âm lượng các bài hát đồng đều khi phát liên tục.
    *   Nén và chuyển đổi (transcode) file gốc thành các phiên bản: **AAC 96kbps** (chất lượng thấp), **AAC 160kbps** (chất lượng tiêu chuẩn), **AAC 320kbps** (chất lượng cao).

### Bước 3.2: Đóng gói luồng phát thích ứng (Adaptive Streaming - HLS/DASH)
*   Sử dụng FFmpeg cắt nhỏ file nhạc thành các phân đoạn 4 giây (segment) dạng `.ts` hoặc `.m4s`.
*   Tạo file manifest `.m3u8` hoặc `.mpd` liên kết các phân đoạn trên.
*   Áp dụng mã hóa **AES-128** cho các phân đoạn. Khóa giải mã (decryption key) sẽ được cấp phát qua một endpoint bảo mật của Auth Service.

### Bước 3.3: Tích hợp DRM (Digital Rights Management) nâng cao
*   Tích hợp SDK của **Google Widevine Modular** và **Apple FairPlay Streaming** để bảo vệ bản quyền nhạc trực tuyến ở các gói nội dung cao cấp, ngăn chặn người dùng sao chép hoặc ghi lại luồng audio khi phát.

---

## Giai đoạn 4: Phát triển Ứng dụng Di động & Trình phát Nhạc (Tuần 9 - 12)

### Bước 4.1: Xây dựng Core Audio Player trên Mobile (React Native / Flutter)
*   Sử dụng thư viện native chuyên sâu về audio (`react-native-track-player` trên React Native hoặc `just_audio` trên Flutter) để quản lý luồng âm thanh ở tầng hệ điều hành.
*   Xử lý phát nhạc ngầm (Background Audio), hiển thị widget điều khiển nhạc trên màn hình khóa (Lockscreen Control) và thanh thông báo.
*   Xử lý các sự kiện ngắt quãng âm thanh (Audio Interruptions) như có cuộc gọi đến, người dùng rút tai nghe ra thì ứng dụng tự động tạm dừng phát nhạc.

### Bước 4.2: Thiết kế & Xây dựng Giao diện Người dùng (UI/UX)
*   Màn hình Home: Slide banner, danh sách gợi ý nhạc cá nhân hóa, bảng xếp hạng bài hát.
*   Màn hình Player:
    *   Thiết kế giao diện kính mờ (glassmorphism) đẹp mắt, tự động đổi màu nền theo tông màu chính của bìa đĩa (Album Art Palette Extraction).
    *   Trình quản lý hàng đợi (Up Next / Queue UI) cho phép kéo thả sắp xếp thứ tự phát nhạc.
    *   Trình phát lời bài hát đồng bộ chạy chữ karaoke theo thời gian thực (Synced Lyrics Player).

### Bước 4.3: Phát triển tính năng nghe nhạc ngoại tuyến (Offline Mode)
*   Thiết kế cơ sở dữ liệu cục bộ (SQLite/WatermelonDB) để lưu metadata của các bài hát đã tải về.
*   Tải các phân đoạn nhạc mã hóa về thiết bị, lưu trữ ở thư mục nội bộ (Internal Storage) của ứng dụng. Khóa mã hóa được lưu trữ bảo mật trong **Secure Enclave** (iOS) hoặc **Keystore** (Android). Khi mất kết nối mạng, trình phát nhạc sẽ đọc trực tiếp từ bộ nhớ này và giải mã on-the-fly.

---

## Giai đoạn 5: Tìm kiếm Thông minh, Mạng Xã hội & AI Gợi ý (Tuần 13 - 16)

### Bước 5.1: Xây dựng hệ thống tìm kiếm thông minh bằng Elasticsearch
*   Đồng bộ dữ liệu bảng `tracks`, `artists`, `albums` sang Elasticsearch thông qua CDC (Change Data Capture) hoặc định kỳ mỗi 5 phút.
*   Xây dựng API Tìm kiếm hỗ trợ:
    *   Fuzzy Search (tìm kiếm khi gõ sai chữ hoặc viết không dấu).
    *   Autocomplete (hiển thị kết quả gợi ý ngay khi đang gõ).
    *   Search by Lyrics (tìm kiếm bài hát dựa trên một đoạn lời).

### Bước 5.2: Xây dựng tính năng chia sẻ & Nghe nhạc nhóm (Social & Jam)
*   Sử dụng **WebSockets / Socket.io** để xây dựng tính năng:
    *   *Friend Activity:* Cập nhật thời gian thực bài hát bạn bè đang nghe.
    *   *Jam Session:* Trưởng nhóm tạo phòng nghe nhạc chung, phát tín hiệu đồng bộ (Play/Pause/Seek) tới tất cả các thành viên trong phòng qua WebSocket, cho phép mọi người cùng thêm bài hát vào hàng đợi chung.

### Bước 5.3: Phát triển Động cơ Gợi ý Nhạc (AI Recommendation Engine)
*   Thu thập log từ Cassandra để huấn luyện mô hình gợi ý định kỳ:
    *   *Collaborative Filtering:* Dự đoán sở thích dựa trên hành vi của các user có hành vi nghe nhạc tương tự.
    *   *Content-based Filtering:* Phân tích cấu trúc bài hát (sử dụng thư viện Python Librosa để phân tích BPM, khóa nhạc, độ nảy) để đưa ra đề xuất các bài hát có đặc tính tương đồng.
    *   *Discover Weekly Pipeline:* Tự động chạy cronjob hàng tuần để tạo playlist gợi ý độc bản cho từng người dùng.

---

## Giai đoạn 6: Thương mại hóa, Đăng ký Gói & Quảng cáo (Tuần 17 - 18)

### Bước 6.1: Tích hợp Hệ thống Đăng ký Gói (Subscriptions & Payments)
*   Thiết lập gói dịch vụ Free (có giới hạn tính năng) và Premium (Không quảng cáo, Offline mode, High Quality).
*   Tích hợp SDK thanh toán:
    *   **Stripe & PayPal:** Phục vụ thanh toán thẻ quốc tế.
    *   **Apple In-App Purchase & Google Play Billing:** Tích hợp trực tiếp trên ứng dụng di động để thanh toán nhanh qua kho ứng dụng.
    *   **Ví điện tử nội địa (MoMo, ZaloPay):** Phục vụ thị trường đặc thù như Việt Nam thông qua API Redirect.

### Bước 6.2: Xây dựng Hệ thống Chèn Quảng cáo (Audio Ads Insertion)
*   Xây dựng API quảng cáo liên kết với các Ads Server (như Google Ad Manager).
*   Với tài khoản Free, sau khi nghe 3-4 bài hát (hệ thống theo dõi số lượt nghe trên Client), Client sẽ gửi request lên Ads Server để lấy link audio quảng cáo (15s/30s).
*   Trình phát nhạc sẽ bắt buộc người dùng nghe hết file quảng cáo này (khóa nút tua nhạc - Seek Bar) trước khi tự động chuyển sang bài hát tiếp theo.

---

## Giai đoạn 7: Cổng Thông tin Nghệ sĩ & Hệ thống Đối soát Bản quyền (Tuần 19 - 22)

### Bước 7.1: Xây dựng Artist Portal (Trang quản lý dành cho Nghệ sĩ)
*   Xây dựng luồng đăng ký tài khoản nghệ sĩ, xác minh danh tính và cấp tích xanh.
*   Giao diện upload nhạc nâng cao: Cho phép nghệ sĩ trực tiếp đăng nhạc, nhập thông tin chi tiết (ISRC, ISWC, Composer, Lyricist, Label).
*   Giao diện thiết lập **Split Sheets**: Cho phép thêm các đồng tác giả/nhà sản xuất âm nhạc và cấu hình % chia doanh thu cho từng người.

### Bước 7.2: Hệ thống Phân tích Chỉ số (Analytics Dashboard)
*   Xây dựng hệ thống thu thập log stream nhạc thời gian thực (Real-time Streaming Analytics) thông qua Apache Spark / Flink xử lý luồng dữ liệu từ Kafka.
*   Hiển thị biểu đồ lượt nghe theo giờ, theo quốc gia, độ tuổi, giới tính của khán giả trên Dashboard của nghệ sĩ.

### Bước 7.3: Hệ thống tính toán và chi trả tiền bản quyền (Royalty Settlement Engine)
*   Định kỳ mỗi tháng, chạy tác vụ tổng hợp dữ liệu nghe nhạc thu về từ Cassandra:
    *   Tính tổng doanh thu khả dụng (sau khi trừ thuế và phí cửa hàng 30%).
    *   Tính tổng số lượt stream hợp lệ (bài hát được nghe trên 30 giây).
    *   Áp dụng công thức Pro-rata hoặc User-centric để chia tiền bản quyền về tài khoản của từng nghệ sĩ và đối tác phát hành.
*   Tạo báo cáo chi tiết thu nhập của nghệ sĩ (Royalty Statements). Hỗ trợ thanh toán tự động qua cổng Stripe Connect hoặc Payoneer.

---

## Giai đoạn 8: Tối ưu hóa, Thử nghiệm & Phát hành (Tuần 23 - 24)

### Bước 8.1: Tối ưu hóa băng thông & Tải máy chủ
*   **WebRTC Peer-to-Peer Assistance (dành cho Web):** Thiết lập cơ chế cho phép các tab web của người dùng trong cùng mạng nội bộ (mạng LAN văn phòng/nhà riêng) chia sẻ trực tiếp các phân đoạn nhạc đã tải cho nhau, giảm tới 40-50% chi phí băng thông máy chủ CDN.
*   **Edge Caching:** Cấu hình Cloudflare Cache Rules để lưu các manifest `.m3u8` ở các server biên gần người dùng nhất.

### Bước 8.2: Load Testing & Security Audit
*   Sử dụng công cụ **K6** viết script giả lập kịch bản người dùng nghe nhạc đồng loạt: Bấm Play cùng lúc, chuyển đổi chất lượng nhạc liên tục để đo đạc độ trễ mạng và độ ổn định của API Gateway.
*   Kiểm tra lỗ hổng bảo mật: SQL Injection, rò rỉ JWT Token, thử nghiệm lấy trích xuất file audio ngoại tuyến để đảm bảo nhạc được bảo vệ hoàn toàn.

### Bước 8.3: Phát hành Lên Cửa Hàng Ứng Dụng (App Store & Google Play)
*   Chuẩn bị hình ảnh mô tả, video giới thiệu, tài liệu chính sách bảo mật thông tin người dùng.
*   Cấu hình ứng dụng chạy production, cấu hình Proguard/R8 trên Android để mã hóa ngược code (Obfuscation), tối ưu dung lượng app di động.
*   Nộp ứng dụng lên Apple App Store và Google Play Store và thực hiện các điều chỉnh theo yêu cầu từ đội ngũ duyệt ứng dụng của họ.

---

## Kế hoạch xác minh & Thử nghiệm (Verification Plan)

### Kiểm thử Tự động (Automated Tests)
*   **Unit Tests:** Kiểm tra các hàm logic cốt lõi như tính toán phân chia doanh thu bản quyền (Royalty Split), mã hóa/giải mã token.
*   **E2E Integration Tests:** Giả lập chạy một pipeline hoàn chỉnh từ lúc nghệ sĩ upload nhạc lên hệ thống -> transcode thành công ra file `.m3u8` -> phân phối qua CDN -> Client play nhạc thành công.

### Kiểm thử Thủ công (Manual Verification)
*   **Background Audio Test:** Chạy nhạc ngầm, tắt màn hình, mở ứng dụng khác (Facebook, Game) để đảm bảo nhạc không bị hệ điều hành tắt ngầm do thiếu RAM.
*   **Network Transition Test:** Đang đi xe ngoài đường, mạng chuyển từ Wifi sang 4G và ngược lại để kiểm định thuật toán tự động đổi chất lượng nhạc (Adaptive Streaming) có chạy mượt mà không bị vấp/ngắt quãng bài hát.
*   **DRM Protection Test:** Dùng tính năng Screen Recording trên thiết bị iOS/Android khi phát nhạc xem hệ thống có làm đen màn hình/tắt âm thanh quảng cáo/nhạc bản quyền hay không.

---

## Các câu hỏi mở cần thảo luận trước khi triển khai (Open Questions)

> [!WARNING]
> **Các vấn đề bản quyền pháp lý và hạ tầng cực kỳ quan trọng cần làm rõ:**
> 1. **Dự án có kế hoạch đăng ký mã ISRC riêng hay không?** Nếu chúng ta tự phát hành nhạc cho các nghệ sĩ độc lập giống như một nhà phân phối (Distributor), chúng ta cần đăng ký tư cách thành viên của tổ chức cấp mã ISRC quốc gia để tự cấp mã ISRC cho các nghệ sĩ khi họ upload nhạc.
> 2. **Chính sách lưu trữ file gốc:** Chúng ta sẽ giữ lại file gốc FLAC/WAV mãi mãi trong hệ thống, hay chỉ lưu giữ tạm thời trong vòng 30 ngày (đủ thời gian transcode và đối soát chất lượng) rồi xóa/đẩy sang Archive Storage (Amazon Glacier) để tối ưu chi phí lưu trữ?
> 3. **Cơ chế chống gian lận lượt stream (Click-farm protection):** Chúng ta có cần phát triển bộ lọc thông minh dựa trên AI để loại bỏ các lượt stream ảo (bot nghe nhạc liên tục 24/7 để cày view kiếm tiền bản quyền) ngay từ phiên bản đầu tiên không?

---
*Bản kế hoạch chi tiết từng bước này sẽ được dùng làm tài liệu kỹ thuật cốt lõi trong suốt vòng đời của dự án.*
