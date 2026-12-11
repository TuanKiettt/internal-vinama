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

## Kiosk LG dọc
- Layout riêng tại chiều rộng CSS ≥ 900px, chiều cao ≥ 1400px, tỷ lệ ≤ 3:4; bao gồm 2160×3840 và 1080×1920 khi scale 200%.
- Hero phía trên, ảnh phía dưới. Chọn giới tính và tiếp tục nằm liền nhau ở nửa trên.
- Chọn miền và tiếp tục đặt trước carousel; mở camera/chụp/tạo video đặt trước preview; công cụ và xác nhận crop đặt trước canvas; nút tải/làm lại đặt trước video.
- Vùng chạm 72–120 CSS px, ảnh hero được scale theo không gian kiosk. Hướng dẫn dùng nút ? ở header; bỏ nút hướng dẫn trùng ở footer kiosk.
- tests/kiosk.spec.ts kiểm tra vị trí và kích thước nút ở hai viewport. Chưa chạy được vì hệ thống xét duyệt chạy browser hết hạn mức.

## Kết quả xác minh hiện tại
- Build đã thành công cho bản moodboard; build kiosk được chạy lại sau thay đổi.
- Đã xem ảnh desktop 1440×900, mobile 390×844, landscape 844×390 trước khi thêm kiosk.
- Test cũ chạy được upload, crop, camera và xuất video nhưng cả ba fail ở kiểm tra chiều cao trang. Vùng chạm mở rộng của nút footer vượt mép dưới viewport; đã sửa cho vùng chạm mở rộng lên trên. Chưa chạy lại browser để xác nhận bản sửa.
- Không tuyên bố test E2E hoặc kiểm tra trực quan kiosk đã pass. Cần chạy npm run test:e2e khi quyền chạy browser khả dụng.

## Cập nhật bố cục theo ảnh LG
- Dùng emil-ui-polish cùng emil-design-foundations, emil-typography và emil-ui-review để chỉnh tỷ lệ nội dung kiosk.
- Chữ nội dung 24–48px, nút 80–144px; tiêu đề theo chiều rộng màn hình.
- Welcome giới hạn vùng ảnh thay vì căn giữa trong toàn bộ chiều cao dư.
- Giới tính: nút tiếp tục ở trên, thẻ lớn cao tối đa 48vh; tên và trạng thái lựa chọn ở đỉnh thẻ.
- Vùng miền: vùng ảnh tối đa 45vh, chú thích ngay sau vùng ảnh thay vì sát footer.
- Loading: bỏ max-width 570px kế thừa; nội dung rộng 82%, tiêu đề hai dòng và thanh tiến độ tương ứng.
- Xác minh mới nhất: npm run build thành công; npm run test:e2e đạt 5/5, bao gồm kiosk 2160×3840 và 1080×1920. Kết quả này thay thế ghi chú chưa chạy browser ở trên.
- Đã xem ảnh thực tế kiosk-welcome.png, kiosk-gender.png, kiosk-region.png và kiosk-loading.png tại viewport 2160×3840 (ảnh lưu ở mật độ 0.4 để tiện xem).

## Đồng bộ chụp ảnh, crop và kết quả
- Cụm thao tác đặt trước vùng xem; vùng ảnh/video giới hạn chiều cao để không bị kéo giãn bởi phần dư của kiosk.
- Chụp ảnh 44vh, crop tối đa 47vh, video 46vh; canh giữa, khoảng cách dùng chung token kiosk.
- Thanh công cụ crop và tay nắm lớn hơn; nhãn, trạng thái, nút tải/làm lại theo tỷ lệ chữ kiosk.
- Build thành công. Kiểm thử kiosk mở rộng đến xác nhận crop và xuất video, kiểm tra nút trên vùng ảnh và trong nửa trên màn hình ở 2160×3840 và 1080×1920.
- Ảnh kiểm tra: test-results/kiosk-capture-2160.png, kiosk-crop-2160.png, kiosk-result-2160.png (tương tự ở 1080).

Crop LG: workspace có aspect-ratio 3/4, chiều rộng tự tính theo chiều cao. Cropper viewMode=3 và autoCropArea=1 để ảnh phủ kín vùng chỉnh, kể cả sau zoom-out/xoay/reset. Thanh công cụ vẫn ở trên; ảnh ngang được cắt phủ khung, không kéo méo.
