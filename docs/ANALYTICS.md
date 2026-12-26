# Đọc số liệu hoạt động

Người vận hành chạy báo cáo trên bản sao SQLite đã kiểm tra. Dùng Node.js 24, thay đường dẫn, ID server và ngày cần xem. Lệnh chỉ đọc và in số tổng hợp ra màn hình. Không cần token hay kết nối Discord.

```sh
node scripts/analytics.js --db "data/backups/THU_MUC/checkins.sqlite" --guild ID_SERVER --date 2026-12-26
```

Chọn ngày theo giờ làm mới của bot. Với mốc 04:30, hoạt động lúc 03:00 thuộc ngày trước. Nên đợi hết ngày mới so sánh.

| Trường | Cách đọc |
| --- | --- |
| checkins | Số người điểm danh, kể cả người chưa được giao đủ việc. |
| assigned | Số người có đủ ba nhiệm vụ. Nếu thấp hơn checkins, kiểm tra quyền và số nhóm khả dụng. |
| completed | Số người hoàn thành 3/3. Chia cho assigned để tính tỷ lệ hoàn thành trên số người đã nhận đủ bộ. |
| exchanges | Số người đổi thành công. Bản sao cũ chưa có bảng đổi trả về null. |
| streak7 | Số người điểm danh đủ 7 ngày kết thúc vào ngày báo cáo, kể cả người có chuỗi dài hơn. |
| activities | Số lượt giao và hoàn thành theo loại trong bộ cuối cùng. Việc đã bị đổi ra không nằm trong mẫu số. |
| retention | Với n bằng 1, 7 hoặc 30, cohort là số người lần đầu điểm danh đúng n ngày trước. returned là số người trong nhóm đó điểm danh lại đúng ngày báo cáo. |

Ví dụ nếu D7 có 40 người và 10 người quay lại, tỷ lệ D7 là 25%. Khi mẫu số bằng 0, ghi “chưa có dữ liệu”. Dữ liệu được tính theo lịch sử còn lưu trong bản sao. Ngày đầu điểm danh có thể khác ngày tham gia Discord.

Không dùng các số trên để khẳng định bot làm tăng hoạt động toàn server. Chỉ số đếm lượt làm nhiệm vụ đã giao, chưa đo số phút thoại hay lượng tin nhắn toàn cộng đồng. So sánh các tuần cùng cấu hình và ghi nhận thay đổi về quyền hoặc lịch sự kiện.

Giữ bản sao và báo cáo trong phạm vi người được phân công. Tránh công bố nhóm quá ít người. Báo cáo không in ID người dùng, tin nhắn, token hoặc nội dung trả lời của bot khác.
