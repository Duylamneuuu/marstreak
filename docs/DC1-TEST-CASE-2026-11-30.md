# MarStreak DC1 · Test Case nghiệm thu Lab

[Test case riêng ngày 26/12 · Daily Choice, Marketing Quiz và cách chọn ba nhiệm vụ](LAB-QUESTIONS.md#kiem-thu) · Chỉ dùng trong Lab.

[Bổ sung ngày 26/12 · Đổi nhiệm vụ, hai tài khoản, tải và khôi phục](QA-2026-12-26.md)

Kiểm thử nội bộ ngày 30/11/2026 trên Discord Lab bằng tài khoản thành viên thường. Bộ nhiệm vụ của lượt thử gồm Voice 2 phút, Reaction và `/coinflip` của Wheat. Ảnh được chụp từ giao diện Discord và cắt để giữ nội dung liên quan. Thông báo hoàn thành qua DM được tắt. Thành viên mở `/quests` hoặc bấm **Xem tiến độ mới** để xem kết quả.

## Kiểm thử nội bộ trên Discord Lab

| Mã | Chức năng | Điều kiện | Bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LAB-01 | Xem trước khi điểm danh | Chưa điểm danh trong ngày | Gọi `/quests` của Marstreakk | Có hướng dẫn điểm danh riêng | Hiện hướng dẫn dùng `/checkin` | PASS | [Chưa điểm danh](qa-evidence/2026-11-30/01-chua-diem-danh.jpg) |
| LAB-02 | Điểm danh và nhận nhiệm vụ | Chưa điểm danh trong ngày | Gọi `/checkin` | Xác nhận streak và gửi ba nhiệm vụ khác nhau | Thẻ báo streak 1 ngày, bảng riêng hiển thị đúng ba nhiệm vụ ở 0/3 | PASS | [Điểm danh](qa-evidence/2026-11-30/02-diem-danh.jpg) · [Bảng 0/3](qa-evidence/2026-11-30/02-bang-0-3.jpg) |
| LAB-03 | Hướng dẫn làm nhiệm vụ | Có bảng nhiệm vụ | Bấm **Cách làm nhiệm vụ**, sau đó xem lại tiến độ | Mở hướng dẫn riêng, giữ nguyên tiến độ | Có bước thao tác và đích cần tới. Bảng giữ nguyên 0/3 | PASS | [Hướng dẫn](qa-evidence/2026-11-30/03-huong-dan.jpg) |
| LAB-04 | Chọn nhầm bot | Được giao lệnh của Wheat | Gọi `/coinflip` của Zodiac, sau đó gọi `/quests` | Kết quả của Zodiac không được tính | Zodiac có phản hồi, bảng vẫn 0/3 | PASS | [Menu chọn ứng dụng](qa-evidence/2026-11-30/04-menu-coinflip.png) · [Bảng vẫn 0/3](qa-evidence/2026-11-30/04-nham-bot-van-0-3.jpg) |
| LAB-05 | Reaction | Được giao nhiệm vụ thả emoji | Thả một emoji mới vào tin nhắn bot nhìn thấy, sau đó mở tiến độ | Đánh dấu đúng nhiệm vụ Reaction | Bảng chuyển lên 1/3, dòng Reaction có dấu hoàn thành | PASS | [Reaction 1/3](qa-evidence/2026-11-30/06-reaction-1-3.jpg) |
| LAB-06 | Thiếu thời gian Voice | Được giao Voice 2 phút | Vào phòng hợp lệ, rời sau 15 giây, rồi xem tiến độ | Lưu thời gian đã ở, chưa đánh dấu hoàn thành | Bảng hiển thị 0:15 / 2:00 và giữ 1/3 | PASS | [Voice chưa đủ](qa-evidence/2026-11-30/07-voice-chua-du.jpg) |
| LAB-07 | Voice cộng dồn | Đã có 15 giây hợp lệ | Vào lại phòng, ở đủ thời gian còn thiếu rồi xem tiến độ | Cộng dồn và đánh dấu Voice khi đạt 2 phút | Bảng hiện Voice đã đạt 2:00 / 2:00 và tiến độ 2/3 | PASS | [Voice 2/3](qa-evidence/2026-11-30/08-voice-2-3.jpg) |
| LAB-08 | Giữ tiến độ qua restart | Đã đạt 2/3 | Nhân sự kiểm thử khởi động lại bot. Thành viên mở `/quests` | Giữ nguyên ba nhiệm vụ, Voice và hai dấu hoàn thành | Bản chạy sau restart vẫn hiện 2/3 và đúng ba nhiệm vụ | PASS | [Sau restart](qa-evidence/2026-11-30/09-sau-khoi-dong-2-3.jpg) |
| LAB-09 | Đúng lệnh của Wheat và hoàn thành ngày | Voice và Reaction đã xong | Chọn `/coinflip` của Wheat trong kênh hướng dẫn. Bấm **Xem tiến độ mới** | Wheat được tính, bảng hiện 3/3 và thẻ hoàn thành | Wheat phản hồi công khai. Bản bàn giao tự đánh dấu Wheat và hiện 3/3 | PASS | [Hoàn thành 3/3](qa-evidence/2026-11-30/10-hoan-thanh-3-3.jpg) |
| LAB-10 | Điểm danh lặp và xem lại | Đã đạt 3/3 trong ngày | Gọi lại `/checkin`, sau đó mở tiến độ | Streak và bộ nhiệm vụ giữ nguyên | Bot báo đã điểm danh, streak vẫn 1 và bảng vẫn 3/3 | PASS | [Điểm danh lặp](qa-evidence/2026-11-30/11-diem-danh-lap.jpg) |

## Chuỗi điểm danh

Với hai ngày điểm danh đã tạo sẵn trên Lab, gọi `/checkin` tăng chuỗi lên **3 ngày liên tiếp**. Đạt.

![Phản hồi riêng của bot khi điểm danh ngày thứ ba](qa-evidence/streak-checkin.jpg)

## Kiểm thử tự động trên máy phát triển

| Mã | Chức năng | Điều kiện | Bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AUTO-01 | Bộ kiểm thử MarStreak | Mã nguồn bản bàn giao, dữ liệu kiểm thử riêng | Chạy `npm test` | Tất cả bài kiểm thử đạt | 60/60 đạt | PASS | [Các bài kiểm thử](../test/) |
| AUTO-02 | Lệnh bot ngoài và thời điểm reset | Sự kiện mô phỏng, ngày và giờ xác định trước | Thử khớp và sai ứng dụng, phản hồi trùng, lệch đồng hồ và giao ngày | Chỉ ghi sự kiện phù hợp một lần trong ngày đang giao nhiệm vụ | Ca lệch 550 ms trong ngày được tính. Quá 2 giây, qua ngày hoặc trùng sự kiện không được tính | PASS | [Kiểm thử lệnh bot ngoài](../test/slash-command-quests.test.js) |

Các ảnh ghi lại lượt kiểm thử đầu tiên, trong đó bảng giữ 2/3 qua restart và đạt 3/3 trên bản bàn giao. Lượt thử lại bắt đầu với dữ liệu riêng trên bản bàn giao cũng đạt 3/3 lúc 23:45. Lệnh nhầm ứng dụng vẫn giữ 0/3 trong lượt này. Cả hai lượt dùng cùng một tài khoản thành viên.

Ca qua giờ reset được kiểm thử tự động. Các loại nhiệm vụ khác, chế độ DM khi đạt 3/3 và thao tác trên môi trường triển khai chưa được thử lại trong phiên này. [Kết quả Lab hai tài khoản ngày 27/11](QA-2026-11-27.md)

## Kiểm thử bổ sung ngày 25/12/2026

Bản bàn giao giữ Forum tắt. LAB-14 nằm ngoài phạm vi nghiệm thu. Bộ kiểm thử tự động của MarStreak đạt 67/67 trên máy phát triển.

Các lượt Lab dưới đây dùng một tài khoản thành viên. Kết quả được ghi lại theo thao tác trong Discord. Ảnh minh họa bốn ngày trong tài liệu không dùng làm bằng chứng cho lượt này.

| Mã | Chức năng | Điều kiện | Bước thực hiện | Mong đợi | Thực tế | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LAB-11 | Xem chuỗi | Chưa điểm danh | Gọi `/streak`, điểm danh rồi bấm **Xem chuỗi** | Xem không tăng chuỗi | 0 → 1, vẫn 1 sau 3/3 | PASS | Discord 18:19–18:24 |
| LAB-12 | Reply, Tarot, Reaction | Nhận đúng ba việc | Trả lời thành viên khác, gọi Wheat, xem bảng rồi thả sao | Chỉ tính việc đã làm | 0/3 → 2/3 → 3/3 | PASS | Discord 18:20–18:23, SQLite giữ ba kết quả sau khởi động lại |
| LAB-13 | Góp chuyện | Lượt độc lập có Chat, Voice và Reaction | Gửi một tin thường trong kênh được chỉ định, xem lại bảng | Chỉ Chat được tính | 0/3 → 1/3 | PASS | Discord 18:28–18:29 |
| LAB-14 | Diễn đàn | Cần diễn đàn và bài đang mở | Thả emoji vào bình luận rồi vào tin đầu, xem lại tiến độ | Chỉ tin đầu được tính một lần | Lab chưa bật Community | Chưa chạy | [Điều kiện của Discord](https://support.discord.com/hc/en-us/articles/6208479917079-Forum-Channels-FAQ) |
| AUTO-02 | Diễn đàn trên máy | Dữ liệu mô phỏng | Thử đúng bài, sai tin, khác người, khác ngày, lặp | Một lượt đúng | Chỉ một nhiệm vụ được tính | PASS local | [Bài kiểm thử](../test/member-quests.test.js) |

## Nghiệm thu cùng Lead Product

| Mã | Chức năng | Điều kiện | Bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-01 | Trải nghiệm thành viên | Bot online, tài khoản mới hoặc sang ngày mới trong môi trường thử | Thực hiện LAB-01 đến LAB-04, làm ba nhiệm vụ, kiểm tra 3/3 và thử điểm danh lặp | Tự thực hiện được theo hướng dẫn trên Discord và đọc được tiến độ | Chờ buổi nghiệm thu | Chờ xác nhận | Điền ngày, phiên bản và kết quả khi nghiệm thu |
| UAT-02 | Cấu hình trước triển khai | Có danh sách kênh và người vận hành | Xác nhận nhiệm vụ được bật, luật Voice, cách thông báo và bàn giao vận hành | Có quyết định về phạm vi và người theo dõi bot | Chờ quyết định | Chờ xác nhận | [Hướng dẫn bàn giao](HANDOFF.md) |

## Tài liệu chạy thử

[Hướng dẫn cài đặt](SETUP.md) · [Hướng dẫn thành viên](MEMBER-GUIDE.md) · [Demo hình ảnh](demo/README.md)
