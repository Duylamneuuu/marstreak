# Ba nhiệm vụ mỗi ngày

[Cách thử hai nhiệm vụ bằng nút bấm](LAB-QUESTIONS.md) · Quy tắc bên dưới áp dụng khi không bật bản thử.

Gõ `/checkin`, chọn đúng ứng dụng MarStreak rồi nhấn Enter hoặc nút gửi. Bấm tên kênh trong từng nhiệm vụ để mở đúng nơi. Bấm **Xem tiến độ mới** sau khi làm xong. Nếu mất bảng, gõ `/quests`. Nút **🔥 Xem chuỗi** hoặc `/streak` mở lịch riêng 7 ngày và không tạo lượt điểm danh.

| Hoạt động | Cách làm |
| --- | --- |
| Góp chuyện | Chạm ô nhập ở cuối kênh chat được chỉ định, viết một lời chào và gửi. |
| Trả lời | Nhấn giữ tin của thành viên khác hoặc nhấp chuột phải, chọn Reply, viết và gửi. Không chọn tin bot hay tin của chính mình. |
| Thả emoji | Nhấn giữ tin hoặc rê chuột lên tin rồi bấm mặt cười. Chọn biểu tượng mới. |
| Diễn đàn | Mở bài đang hoạt động rồi thả emoji vào tin đầu tiên của bài. |
| Voice | Bấm tên phòng, chọn Join Voice. Có thể tắt mic. Thời gian cộng dồn trong ngày. |
| Bot khác | Gõ dấu / và tên lệnh. Kiểm tra tên ứng dụng ở dòng gợi ý vì nhiều bot có lệnh giống nhau. Chọn dòng đó, điền các ô bắt buộc rồi gửi. |

## Cấu hình

Bản bàn giao dùng 13 nhiệm vụ và không cần bật Community. Diễn đàn là tùy chọn dự phòng, nằm ngoài phạm vi nghiệm thu lần này. Giữ trống `LAB_FORUM_CHANNEL_ID` và không thêm `forum` vào danh sách mặc định.

Điền ID kênh văn bản vào `LAB_CHAT_CHANNEL_ID` cho chat và reply. Để dùng diễn đàn, thêm `forum` vào `LAB_QUEST_POOL` và điền ID kênh diễn đàn vào `LAB_FORUM_CHANNEL_ID`. Bot cần xem kênh và đọc lịch sử. Thành viên cần quyền gửi tin hoặc thêm cảm xúc tương ứng. Chỉ giao forum khi có bài công khai đang mở mà bot thấy. Không cần Message Content Intent.

Mẫu tối giản dùng `LAB_QUEST_POOL=voice,reaction,chat,reply` cùng `LAB_REACTION_MODE=any`. Cần ID Voice và kênh chat. Giữ ít nhất ba nhóm khả dụng. Nếu thiếu, bot vẫn giữ điểm danh và chờ đủ nhóm khi mở lại bảng.

Mỗi ngày chọn tối đa một mục mỗi nhóm gồm Voice, chat/reply, reaction/forum và lệnh ngoài. Nhóm lệnh ưu tiên Tarot, tung xu và xúc xắc. Cấu hình thử cũ chỉ có lệnh ngoài vẫn cho phép ba lệnh. Mở lại bảng không rút lại nhiệm vụ.

## Cách chọn và đổi việc

- Ba lần điểm danh đầu tính theo số ngày đã điểm danh trong server, kể cả khi cách ngày. Khi đủ cả bốn nhóm mặc định, ưu tiên trò chuyện và cảm xúc. Việc còn lại là Voice hoặc một lệnh dễ. Nếu hôm qua đã có Voice thì ưu tiên lệnh.
- Từ lần thứ tư, giảm khả năng gặp Voice khi hôm qua đã có. Trong một nhóm, ưu tiên việc khác hôm qua nếu còn lựa chọn. Lịch sử dùng bộ cuối ngày, sau khi đổi. Các bộ vẫn có thể trùng khi ít lựa chọn.
- Chỉ giao Trả lời khi bot tìm thấy tin của người khác trong tối đa 25 tin gần nhất. Không lưu nội dung tin. Phòng Voice đầy không được gợi ý cho người đang ở ngoài. Quyền gọi từng lệnh do ứng dụng nguồn quyết định, cần thử lại bằng vai trò thành viên.
- Cấu hình thiếu ba nhóm sẽ dừng ngay khi mở bot. Nếu cấu hình hợp lệ nhưng một thành viên thiếu quyền, giữ điểm danh và chờ đủ nhóm. Không bật Poll hay Forum để bù.
- Mỗi thành viên được đổi thành công một việc chưa xong mỗi ngày. Ưu tiên đổi qua lại giữa Góp chuyện và Trả lời nếu đủ điều kiện. Với các việc khác, ưu tiên nhóm mới. Nếu không có gì thay thế, giữ nguyên lượt. Việc đã xong không đổi được. Lượt đổi và thời điểm giao mới được lưu cùng giao dịch SQLite.
- Thao tác đổi có hiệu lực ngay. Hai việc giữ lại không mất tiến độ. Nếu bỏ Voice, thời gian của việc bị bỏ cũng mất. Bảng cũ không tự cập nhật. Dùng /quests để mở lại.

[Kết quả kiểm thử ngày 26/12](QA-2026-12-26.md)

## Kiểm thử nội bộ 25/12/2026

Discord Lab, một tài khoản phụ. Xem chuỗi trước điểm danh được 0, sau điểm danh được 1. Bảng từ 0/3 lên 2/3 sau Wheat Tarot và Reply, lên 3/3 sau khi thêm emoji. Xem lại chuỗi vẫn là 1. Một lượt độc lập với dữ liệu riêng xác nhận gửi tin thường tăng Góp chuyện lên 1/3. Forum chỉ kiểm thử mô phỏng vì Lab chưa có diễn đàn. Chưa nghiệm thu trên server chính.
