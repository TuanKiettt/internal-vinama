# VIANMA · Vạn Xuân Awards Photobooth

Ứng dụng React + TypeScript + Vite + Tailwind CSS 4. Giữ thiết kế đen–vàng của bản cũ (`7779ddf`), tách thành component thay cho HTML/DOM script.

## Chạy tại máy

```powershell
npm install
npm run dev
```

Mở địa chỉ localhost Vite in ra. `npm run build` kiểm tra TypeScript và tạo `dist`; `npm run preview` xem bản build. Đưa `dist` lên hosting tĩnh có HTTPS để chia sẻ; bản live hiện có chưa được thay thế.

## Luồng và công nghệ

- Chế độ demo mở thẳng Welcome → giới tính → vùng miền → chụp ảnh → xác nhận → kết quả video và ảnh.
- Three.js CSS3DRenderer dựng carousel với camera phối cảnh, giữ nút HTML truy cập được bằng bàn phím. Vuốt, phím mũi tên, Home/End hoặc nút chọn vùng.
- Chuyển cảnh kiosk được bật mặc định. Trình duyệt hỗ trợ View Transition API hiển thị hai màn đồng thời, còn GSAP tạo chuyển động cho màn mới khi trình duyệt bỏ qua ảnh chụp chuyển cảnh. Hiệu ứng trang trí bên trong từng màn vẫn tôn trọng cài đặt giảm chuyển động.
- Camera căn giữa và phản chiếu ảnh theo khung dọc 3:4, rồi xuất JPEG.
- Camera cần HTTPS hoặc localhost và dừng khi chụp xong hoặc rời màn hình.
- Mặc định, trang kết quả dùng video và ảnh demo theo vùng miền và giới tính. Ảnh chụp ở bước xác nhận không được tải lên InWonder trong chế độ này. Mã QR demo chứa địa chỉ `about:blank`.
- Đặt `VITE_ENABLE_AI_GENERATION=true` nếu cần bật lại luồng tạo chân dung InWonder. API hiện chỉ trả ảnh, nên ô video sẽ báo chưa có video.
- Khi bật tạo ảnh thật, kiosk dùng đăng nhập thiết bị InCloud. Khi chưa có phiên hợp lệ, ứng dụng yêu cầu nhân viên đăng nhập trước khi mở Welcome. Khi phiên hết hạn trong lúc tạo ảnh, đăng nhập lại sẽ tiếp tục lượt đang xử lý.

## Cấu hình InWonder

Sao chép `.env.example` thành `.env.local` và điền khóa Supabase **anon công khai**. `VITE_KIOSK_DOMAIN` phải khớp domain đã cấp quyền cho tài khoản thiết bị. Cấu hình mặc định dùng workflow Phú Mỹ Hưng từ dự án tham chiếu. Với brand được cấp riêng, đặt `VITE_INWONDER_BRAND` và `VITE_INWONDER_APP` theo cấu hình quản trị. Mật khẩu chỉ nhập vào form đăng nhập.

Vite chuyển tiếp `/inwonder` khi chạy dev và preview. Khi triển khai `dist`, cấu hình reverse proxy cùng đường dẫn tới backend hoặc đặt `VITE_API_URL1` trước khi build nếu backend đã cho phép CORS từ origin của kiosk. Storage trả ảnh kết quả cũng cần cho phép origin của kiosk đọc ảnh để tải về.

## Cấu trúc

`src/App.tsx`: luồng ứng dụng. `src/components`: giao diện, camera, carousel. `src/hooks`: object URL và reduced motion. `src/styles/base.css`: phong cách cũ + Tailwind; `react.css`: bố cục React. `public/assets`: tư liệu ảnh vùng miền gốc. Three.js được tải ở bước chọn vùng.

## Kiểm tra

`npm run test:e2e` chạy Playwright với Microsoft Edge, camera giả lập để kiểm tra luồng chụp ảnh, tạo ảnh với API giả lập và bố cục. Camera vật lý và chất lượng ảnh thật cần nghiệm thu trên thiết bị sự kiện.
