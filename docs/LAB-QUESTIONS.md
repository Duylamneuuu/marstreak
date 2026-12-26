# Thử nghiệm Daily Choice và Marketing Quiz

**Chỉ dành cho Discord Lab · 26/12/2026**. Hai nhiệm vụ mặc định tắt. Thử nghiệm nhằm giúp người ít dùng Discord làm nhiệm vụ bằng nút bấm ngay trên bảng. Không cần lập kênh, đăng câu hỏi hằng ngày hay bật Message Content Intent.

## Thành viên làm thế nào?

1. Gõ `/checkin`, chọn ứng dụng điểm danh và gửi. Nếu đã điểm danh, mở `/quests`.
2. Nếu có **Chọn hôm nay**, bấm nút cùng tên rồi chọn một trong hai phương án. Ví dụ, với câu “Bạn muốn tìm hiểu phần nào của một chiến dịch?”, chọn **Lúc tìm ý tưởng** hoặc **Lúc đọc kết quả** đều được. MarStreak chỉ lưu việc đã hoàn thành, không lưu phương án để thống kê sở thích.
3. Nếu có **Đố vui Marketing**, bấm nút rồi chọn một trong ba đáp án. Chọn sai thì thử lại ở câu hỏi phía trên. Chọn đúng sẽ thấy lời giải thích ngắn. Ví dụ, trang mở ra sau cú nhấp vào quảng cáo là **trang đích**.
4. Bấm **Xem tiến độ mới** hoặc mở lại `/quests`. Bảng cũ giữ nguyên. Câu hỏi và phản hồi chỉ người bấm nhìn thấy. Tiến độ nhiệm vụ độc lập với chuỗi điểm danh.

[Ngân hàng câu hỏi](../src/question-bank.js) gồm 50 câu lựa chọn và 50 câu đố. Mỗi loại xoay vòng sau 50 ngày theo ngày điểm danh của server. Cùng ngày, những người nhận cùng loại sẽ thấy cùng câu. Bỏ qua một ngày không cần làm bù. Mỗi dòng đố có câu hỏi, đáp án đúng, hai đáp án nhiễu và lời giải thích. Bot đổi vị trí đáp án đúng khi hiển thị. Giữ nguyên thứ tự và nội dung trong một đợt thử để các nút cũ không đổi nghĩa.

## Tần suất gặp từng nhóm

Mỗi bảng lấy ba nhóm khác nhau. Tỷ lệ dưới đây tính trên **số bảng được giao lần đầu**, trước khi thành viên đổi việc. Ví dụ, 25% nghĩa là khoảng một trong bốn bảng có một lệnh bot ngoài. Mỗi cột mục tiêu cộng lại bằng 300% vì một bảng có ba việc.

| Nhóm | Ngày điểm danh 1–3 | Mô phỏng | Từ ngày thứ 4 | Mô phỏng |
| --- | ---: | ---: | ---: | ---: |
| Góp chuyện hoặc Trả lời | 85% | 84,91% | 75% | 74,93% |
| Thả emoji | 85% | 84,94% | 75% | 74,83% |
| Voice | 20% | 19,99% | 30% | 29,89% |
| Lệnh bot ngoài | 0% | 0% | 25% | 25,14% |
| Chọn hôm nay | 65% | 65,27% | 55% | 54,95% |
| Đố vui Marketing | 45% | 44,88% | 40% | 40,27% |

Ba ngày đầu tính theo ba ngày điểm danh khác nhau, kể cả khi bị ngắt chuỗi. Bot loại lệnh ngoài cả khi đổi việc trong ba ngày này. Từ ngày thứ tư, tỷ lệ 25% chỉ áp dụng khi đủ sáu nhóm. Nếu thiếu nhóm, bot phân bổ lại cho các nhóm khả dụng. Khi chưa đủ ba nhóm hợp lệ, bot giữ lượt điểm danh và chờ thành viên mở lại bảng. Mỗi ngày chỉ đổi thành công một lần.

## Cách mở thử riêng

Dùng nhánh `lab/daily-choice-quiz`, Node.js 24 trở lên và ứng dụng dành cho Lab theo [hướng dẫn cài đặt](SETUP.md). Dừng đúng tiến trình Lab trước khi dùng lại cùng ứng dụng. Giữ bản cấu hình cũ. Trong cấu hình riêng của bản thử, dùng ID server Lab cho cả `DISCORD_GUILD_ID` và `LAB_TRIAL_GUILD_ID`. Kiểm tra thủ công đây là server thử, vì phép so khớp hai ID không xác minh tên server.

```dotenv
LAB_QUESTION_TRIAL=true
LAB_TRIAL_GUILD_ID=<ID server thử nghiệm>
CHECKIN_DB_PATH=data/trial-buttons.sqlite
LAB_QUEST_POOL=choice,quiz,reaction
LAB_REACTION_MODE=any
QUEST_COMPLETION_DM=false
```

- **Thử nút** với ba việc cố định như trên. Không có việc dự phòng để đổi.
- **Thử ngẫu nhiên** bằng cách chuyển sang `data/trial-mixed-new.sqlite` chưa sử dụng, lấy dòng `LAB_QUEST_POOL` trong [.env.example](../.env.example) và thêm `,choice,quiz` ở cuối. Điền đủ ID kênh và ứng dụng cần thiết theo SETUP. Không xóa dữ liệu cũ để rút lại nhiệm vụ.
- Chạy `npm start` trong thư mục bản thử. Chỉ dùng một tiến trình. Mở bảng mới sau khi đổi cấu hình.
- **Kết thúc** bằng cách dừng bản thử rồi khởi động lại bản Lab ban đầu với cấu hình và SQLite ban đầu. Không gộp dữ liệu thử. Nút câu hỏi trên bảng cũ hết tác dụng khi tắt thử nghiệm.

<a id="kiem-thu"></a>
## Kết quả kiểm thử

### Discord Lab · hai tài khoản thành viên

Hai lượt chạy dùng hai tệp SQLite riêng. Bằng chứng dưới đây là ghi nhận thao tác trên Discord và số liệu tổng hợp từ SQLite. Không công bố ID, nội dung chat hoặc dữ liệu từng người.

| Mã | Điều kiện và thao tác | Mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- | --- |
| Q01 | Bộ cố định, A và B gửi `/checkin` | Mỗi người có bảng riêng, đủ ba việc | Cả hai thấy 0/3 và hai nút câu hỏi | PASS |
| Q02 | A chọn Hộp thư rồi Trang đích | Sai không cộng, đúng có giải thích | Bot cho thử lại, sau đó giải thích và báo 1/3 | PASS |
| Q03 | B chọn một phương án rồi bấm phương án kia | Chỉ ghi một lần | Lượt đầu 1/3, lượt sau báo đã làm | PASS |
| Q04 | A thêm emoji, xem lại rồi làm Choice. B làm Quiz rồi thêm emoji | Hai thứ tự đều hoàn tất | A thấy 2/3 rồi 3/3. B thấy 2/3, sau đó SQLite ghi đủ ba việc | PASS |
| Q05 | Khởi động lại với cùng SQLite, cả hai mở `/quests` | Giữ kết quả | Cả hai thấy 3/3 với đúng ba việc và thứ tự của từng người | PASS |
| Q06 | Bật 15 loại, hai tài khoản điểm danh lần đầu | Ba nhóm riêng, không giao lệnh ngoài | A nhận Choice, emoji, Quiz. B nhận Choice, chat, emoji | PASS |
| Q07 | A mở hướng dẫn rồi làm mới bảng | Giữ nhiệm vụ và tiến độ | Cùng ba việc, vẫn 0/3 | PASS |
| Q08 | B mở Choice, đổi sang Quiz rồi trả lời Choice cũ | Chặn nút cũ, giữ hai việc kia | Bot báo việc không còn trong bộ. Quiz đúng sau đó mới lên 1/3 | PASS |
| Q09 | A làm Quiz, Choice, emoji. B làm Quiz, gửi tin trong kênh Lab và thêm emoji | Hai bảng đạt 3/3 | Cả hai mở `/quests` và thấy 3/3 | PASS |

Đối chiếu báo cáo `scripts/analytics.js` trong hai lượt chạy cho kết quả sau.

| Lượt | Điểm danh | Đạt 3/3 | Lần đổi | Số việc hoàn thành theo loại |
| --- | ---: | ---: | ---: | --- |
| Cố định | 2 | 2 | 0 | 2 Choice, 2 Quiz, 2 emoji |
| Ngẫu nhiên | 2 | 2 | 1 | 1 Choice, 2 Quiz, 2 emoji, 1 chat |

### Kiểm thử tự động

- `npm test` đạt 84/84. [Các ca riêng](../test/questions.test.js) kiểm tra cấu hình tách biệt, chu kỳ câu hỏi, trả lời sai, bấm lặp, sai người, sai server, nút hết ngày, thời điểm trước khi giao, đổi việc và lịch sử điểm danh 60 ngày mô phỏng.
- `node scripts/simulate-questions.js` kiểm tra 50.000 bảng cho mỗi giai đoạn với đầy đủ điều kiện. Cả 100.000 bảng đều có đúng ba nhóm khác nhau. Tỷ lệ trong bảng là kết quả một lần chạy, có thể dao động.
- Đổi ngày và tần suất từ ngày thứ tư mới kiểm tra cục bộ. Chưa theo dõi thành viên thật trong 50 ngày, chưa đánh giá mức độ yêu thích, chưa nghiệm thu Product hoặc triển khai chính thức.
