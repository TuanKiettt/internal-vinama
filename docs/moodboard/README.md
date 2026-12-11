# Moodboard Vạn Xuân Awards

Khảo sát ngày 11/12/2026: https://quangcaosangtaovietnam.com/

## Quan sát trực tiếp
- Nền đen; key visual là rèm đỏ sân khấu, cúp vàng, ánh sáng vàng.
- Be Vietnam Pro cho giao diện; tiêu đề sans-serif đậm. Heading nội dung đo được weight 600, các hạng giải 700–800.
- Màu đo từ DOM: vàng #FDDA7A, đỏ #D11313, đỏ sâu #670707 / #410505, chữ trắng. Xem source.json.
- Nút chính dạng pill, chữ đỏ đậm #491010 trên nền vàng.
- Ảnh reference.png và reference-details.png là bằng chứng, không dùng banner chứa nội dung nộp giải làm nền app.

## Áp dụng vào photobooth
Nền đen pha đỏ nhung, vàng cho CTA và lựa chọn, trắng ấm cho chữ chính. Đỏ làm bối cảnh sân khấu; ảnh trang phục ba miền giữ màu thật. Font Be Vietnam Pro dùng xuyên suốt; bỏ serif nghiêng. Chân dung dạng poster góc nhỏ thay khung vòm, giảm trang trí ngôi sao và vòng halo. Header dùng logo sẵn có với kích thước cố định. Luồng chọn phong cách, vùng miền, camera/crop, xuất video giữ nguyên.

Các màu UI được diễn giải bằng OKLCH, không tuyên bố là bộ guideline chính thức. Màu nền video dùng hex tương ứng vì Canvas API. Không thêm năm hoặc lịch sự kiện vào app.

## Token chính
| Vai trò | Trước | Sau |
|---|---|---|
| Nền | #10110E olive | oklch(.135 .012 20) đen ấm |
| Surface | #191B15 | oklch(.21 .035 20) đỏ đen |
| Vàng | #DFBC73 | oklch(.898 .122 89.4), gần #FDDA7A |
| Chữ | #F6F1E7 | oklch(.98 .009 85) |
| Chữ phụ | #B0B1A2 | oklch(.78 .023 30) |
| Viền | #383B2B | oklch(.36 .04 20) |

## Kiểm tra
Build TypeScript/Vite; luồng upload/crop/export, camera mobile, bàn phím carousel, reduced motion; xem ảnh desktop/mobile/landscape. Skill áp dụng: emil-design-foundations, emil-color, emil-typography; review bằng emil-ui-review, emil-unslop-design, emil-touch-and-accessibility, emil-unslop-code và emil-unslop-writing.
