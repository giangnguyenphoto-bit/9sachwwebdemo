# 9 Sạch • Phòng duyệt BOD trên Vercel

Đây là bản chạy thử để quyết định phạm vi đầu tư VPS. Không trỏ tên miền website hiện tại vào dự án. Không dùng dữ liệu cá nhân, tài khoản kinh doanh, token KiotViet hoặc tiền thật. Gói VPS được giữ riêng.

## V5 · Trang chủ chuyển động

Sau khi nhập mật khẩu, đường dẫn / mở trang chủ ba vị bánh. Dùng Đặt bánh để vào cửa hàng, Phòng BOD để mở /home.html, xem biên bản hoặc thoát. Hiệu ứng và hình ảnh nằm trong web/trang-chu. Ba vị là nội dung giới thiệu. Giá và khả năng đặt lấy từ danh mục thử của cửa hàng, không tự thêm bánh vào giỏ.

Trước khi cập nhật, xuất CSV biên bản. Giải nén gói cập nhật đúng phiên bản, chép đè vào thư mục có vercel.json, giữ nguyên đường dẫn. Với bản đầy đủ, dùng nội dung bên trong 9Sach-Vercel-BOD. Giữ tên miền, chế độ lưu, BOD_PASSWORD và BOD_ROUND. Đưa mã đã giải nén lên nhánh thử nghiệm, kiểm tra bản Preview trước khi đổi bản BOD. Kiểm tra chuyển vị, xem cận cảnh, tách lớp, khuyến mãi, chọn chi nhánh và biên bản. Để quay lại giao diện cũ, dùng lại bản triển khai trước đó.

## Cập nhật V4 từ V3

Chép đè nội dung gói cập nhật vào thư mục gốc của bản V3. Giữ nguyên cấu hình Vercel và triển khai lại. Hai giao diện khách hàng đã đổi Yêu thích thành Khuyến mãi và gỡ các nút trái tim. Dữ liệu cũ không bị xóa.

Trong luồng BOD, mở Khuyến mãi, chọn BOD20 nếu còn hiệu lực rồi thêm bánh. Mở giỏ để kiểm tra mã được điền sẵn. Có thể đổi hoặc bỏ mã trước khi kiểm tra đơn. Danh sách lấy từ mã đã kích hoạt trong Marketing & CRM. Mỗi đơn có tối đa một mã, chỉ tính giảm giá sau khi kiểm tra điều kiện. Bộ mô phỏng dùng danh sách M11 riêng theo chi nhánh.

## Cập nhật V3 từ V2

Tải CSV biên bản để có bản lưu. Giải nén gói cập nhật V3, chép đè các tệp giữ nguyên đường dẫn vào thư mục gốc V2 có vercel.json. Commit và triển khai lại dự án BOD. Nếu dùng gói đầy đủ, lấy nội dung thư mục 9Sach-Vercel-BOD. Giữ nguyên BOD_PASSWORD, BOD_ROUND, chế độ lưu và tên miền để tiếp tục phiên V2. Kho riêng yêu cầu cùng hồ sơ trình duyệt. Không cần xóa dữ liệu hoặc đổi mật khẩu để thêm hai mục này.

Mở trang khách hàng và bấm Giới thiệu hoặc Tin tức. Liên kết trực tiếp lần lượt là /khach-hang/index.html#gioi-thieu và /khach-hang/index.html#tin-tuc. Khi đọc tin, người xem có thể lọc chuyên mục, mở bài, theo liên kết nguồn hoặc quay về chọn bánh. Giỏ giữ nguyên khi chuyển mục trong cùng trang.

Trong Phòng duyệt → Quản trị tổng → Giới thiệu & Tin tức, vai trò chủ hệ thống có thể sửa giới thiệu, viết bài, chọn hình, ẩn hoặc hiện nội dung. Bài mới mặc định ẩn. Các thay đổi dùng kho của luồng chính. Mở lại trang khách để xem bản vừa lưu. Hai mục này cũng xuất hiện trên giao diện khách của bộ mô phỏng. M19 vẫn có kho mô phỏng riêng. Không tự động đồng bộ website 9sach.com.vn.

Nội dung ban đầu tóm tắt trang Giới thiệu và ba bài về Than Tre Lava, bánh dẻo Trung thu 2026, kem sô-cô-la trái cây trên website chính thức. Liên kết bài gốc nằm trong từng mục. Các bản tin lưu trữ không đại diện cho ưu đãi đang áp dụng.

## Ghi chú phiên bản V2 trước đây

Nếu đã có dự án Vercel kết nối GitHub, tải CSV biên bản cũ trước. Chép đè nội dung gói cập nhật vào thư mục chứa vercel.json của bản BOD cũ, giữ nguyên đường dẫn api, lib, web, tests. Commit các thay đổi và triển khai lại đúng dự án BOD. Không cần tạo dự án thứ hai. Giữ BOD_PASSWORD và các biến kho hiện tại. Đăng nhập lại sau khi cập nhật. Nếu dùng bản ZIP đầy đủ, giải nén và chép nội dung bên trong 9Sach-Vercel-BOD. Không đưa cả tệp ZIP lên kho.

V2 sử dụng vùng lưu riêng cho luồng chính để tránh gán nhầm đơn cũ khi đổi danh mục. Biên bản và đơn V1 không tự chuyển sang V2. Bản V1 không bị xóa bởi mã V2. Bộ M00–M20 chạy riêng với dữ liệu mô phỏng. Nên mở bộ mô phỏng trong hồ sơ trình duyệt mới nếu đã có dữ liệu thử cũ.

- Danh mục thử theo 40 điểm hiển thị trong 24 nhóm trên https://9sach.com.vn/pages/he-thong-cua-hang khi đối chiếu ngày 16/12/2026. Đã chuẩn hóa cách viết địa chỉ. Mã CN theo thứ tự trên trang. Không dùng làm mã KiotViet. Chưa xác nhận trạng thái hoạt động và hình thức sở hữu. Mọi phân loại công ty/đối tác trong mô phỏng chỉ để thử phân quyền.
- Màn hình Xử lý tại quầy trong phòng duyệt dùng vai trò điều hành thử để chọn đủ điểm. Quản lý đơn chi nhánh, nhân viên và đối tác vẫn bị giới hạn theo điểm được giao. Chọn đúng cửa hàng khi kiểm thử trên hai máy.
- Thêm bánh chỉ cập nhật số lượng trong giỏ. Thành tiền là tổng dòng bánh trước ưu đãi. Tổng số tiền thanh toán là tiền bánh sau giảm, chưa gồm phí giao. Giao tận nơi cần địa chỉ và cho phép chọn giờ mong muốn theo giờ Việt Nam. Không tạo vận đơn hoặc báo phí thật.
- Chỉ dùng dữ liệu giả lập. Không nhập tên, số điện thoại hoặc địa chỉ thật. Chọn Điền thông tin mẫu. Thông tin thử lưu cùng đơn ở dạng mã hóa, quản lý mở chi tiết có lý do. Không có thông báo cho thao tác chuyển bước thông thường. Hủy đơn vẫn yêu cầu lý do.
- Kiểm tra chuỗi đặt thử, ghi nhận tiền đúng giá đơn, báo cáo, ẩn thông tin, giao theo giờ và chuyển bước bằng npm test. Giao diện kiểm thử bằng DOM mô phỏng. Cần kiểm tra trên trình duyệt qua Vercel của công ty.

## Cách nhanh trên Windows

1. Giải nén. Mở thư mục có package.json, vercel.json, api, web. Cài Node.js 24 và npm. Mở PowerShell trong thư mục này.
2. Chạy các lệnh sau lần lượt. Chọn đúng tài khoản Vercel của công ty, tạo dự án MỚI tên riêng như 9sach-bod-uat, thư mục gốc là dấu chấm. Không liên kết với dự án đang phục vụ khách. Không cần thêm Supabase hoặc cài thư viện cho ứng dụng.
   
~~~powershell
node -v
npm.cmd test
npx.cmd vercel@latest login
npx.cmd vercel@latest link
npx.cmd vercel@latest env add BOD_PASSWORD production
~~~

3. Khi được hỏi giá trị, nhập mật khẩu ngẫu nhiên riêng cho buổi duyệt, tối thiểu 20 ký tự. Có thể tạo bằng trình quản lý mật khẩu. Không điền mật khẩu vào mã nguồn. Muốn dùng nhiều thiết bị, cấu hình kho chung bên dưới trước khi triển khai. Nếu chỉ dùng một máy thì bỏ qua bước kho chung.
4. Triển khai vào dự án thử vừa tạo.

~~~powershell
npx.cmd vercel@latest --prod
~~~

5. Mở URL .vercel.app của dự án riêng. Từ production ở đây chỉ chỉ định tên miền ổn định của dự án thử BOD. Không gắn tên miền kinh doanh. Chỉ chuyển URL và mật khẩu qua các kênh riêng cho người được phép. Nếu nhóm Vercel bật Deployment Protection, cấp quyền truy cập riêng cho người duyệt. Khi đổi biến môi trường cần triển khai lại.

## Cách khác qua GitHub Private

Đẩy nội dung thư mục đã giải nén vào kho riêng, giữ nguyên cả public/robots.txt. Vercel → Add New → Project → Import. Chọn đúng thư mục chứa vercel.json, Framework Preset Other, Node.js 24.x, giữ cấu hình build mặc định trong dự án. Thêm BOD_PASSWORD trước khi Deploy. Không đưa tệp mật khẩu, .env hoặc .vercel lên Git. Không tải riêng web/ hoặc public/ lên hosting tĩnh.

## Chọn chế độ

- Chỉ có BOD_PASSWORD. Phiên thử được máy chủ xử lý rồi trả trạng thái mã hóa về trình duyệt. Mở các bước trên cùng tên miền, cùng hồ sơ trình duyệt. Không dùng cửa sổ riêng tư nếu muốn giữ kết quả. Đóng thẻ làm mất liên kết tra cứu đơn của khách. Luồng cửa hàng và biên bản còn trong trình duyệt. Dùng nút khôi phục dưới cuối trang sau khi tải CSV.
- Nhiều người, nhiều thiết bị. Tạo kho Upstash Redis RIÊNG cho thử nghiệm. Dùng endpoint REST HTTPS với quyền ghi và hỗ trợ lệnh GET, EVAL. Trong Vercel Project Settings → Environment Variables thêm UPSTASH_REDIS_REST_URL và UPSTASH_REDIS_REST_TOKEN vào môi trường Production của dự án thử. Hoặc dùng cặp KV_REST_API_URL và KV_REST_API_TOKEN nếu tích hợp cung cấp. Không dùng token chỉ đọc. Redeploy. Trang chủ phải hiện “Kho thử chung · Nhiều thiết bị”. Nếu cấu hình lỗi, hệ thống báo lỗi thay vì tự chuyển kho riêng. Kiểm tra từ hai máy trước buổi họp, mở cùng URL và bấm Cập nhật số liệu hoặc Tải lại.
- Kho chung chỉ dành cho luồng bán hàng chính và biên bản 6 mục. Dữ liệu lưu một bản trạng thái mã hóa, giới hạn khoảng 500 KB sau nén và mã hóa. Bản ghi Redis hết hạn 7 ngày sau lần ghi cuối và có thể mất sớm theo cấu hình nhà cung cấp. Ghi có kiểm tra xung đột. Không có cập nhật tức thời. Không dùng để bán thật.
- BOD_ROUND là biến tùy chọn, mặc định 01. Đổi sang tên đợt mới rồi triển khai lại để bắt đầu đợt trống. Đổi mật khẩu cũng tách kho. Tải CSV trước khi thay đổi. Không dùng lại ID đợt cũ nếu không muốn thấy kết quả cũ.
- Bộ mô phỏng M00–M20 và S01–S12 luôn lưu riêng từng trình duyệt, không liên thông với các đơn thử của luồng chính. Đổi BOD_ROUND không xóa bộ mô phỏng này. Dùng trình duyệt riêng cho buổi họp hoặc xóa dữ liệu trang sau khi đã xuất kết quả.

## Kịch bản buổi duyệt 10–15 phút

1. Trang chủ → Bắt đầu đặt bánh. Chọn CN 01 · Hồ Chí Minh – Quận 5, bánh truyền thống 159.000 ₫, nhập BOD20, kiểm tra còn 139.000 ₫. Bấm Giỏ hàng sau khi thêm bánh. Ở bước xác nhận, chọn Điền thông tin mẫu, chọn hình thức, thời gian và đồng ý điều khoản. Chọn nhận tin nếu cần xem CRM. Đặt thử, lưu mã đơn. Bấm đường dẫn BOD ở đầu trang để quay về. Nếu muốn lặp lại cùng giỏ trong cùng thẻ, chờ 2 phút do kiểm soát trùng.
2. Xử lý tại quầy → Nhận đơn → Đã chuẩn bị xong → Hoàn tất · Thu 139.000 ₫. Không cần nhập số tiền, không thu tiền thật. Chỉ xử lý đúng mã đơn vừa tạo.
3. Xem doanh thu → Đối chiếu doanh thu ngày theo giờ Việt Nam tăng 139.000 ₫. Ô doanh thu ở trang chủ cộng toàn đợt. Marketing → kiểm tra nguồn BOD, lượt dùng mã và số đã che.
4. Góc nhìn đối tác CN 10 không được hiển thị đơn của CN 01. Chủ hệ thống xem nhật ký và thử dừng nhận đơn. Nhớ bật lại cho lượt kế tiếp. Khi chọn vai trò hãy bấm trực tiếp vào ô tương ứng trên trang chủ trong cùng thẻ.
5. Xem bộ phân hệ mở rộng, mở M20 để chạy bài thử và xem danh mục kiểm thử thủ công. Các tính năng KiotViet, giao hàng, tích điểm, Affiliate, chatbot, hoàn tiền và phân quyền tại đây là mô phỏng.
6. Ghi kết quả từng mục ở cuối trang chủ. Chọn Cần sửa phải có lý do. Tải CSV trước khi kết thúc. Chỉ kết quả mới nhất mỗi mục được tính vào số mục đạt. Tệp giữ lịch sử ý kiến, không thay chữ ký. Với chế độ riêng, mỗi máy tải CSV riêng.

## Giới hạn và kết thúc

Không có tài khoản thật. Mật khẩu phòng dùng chung và cookie 8 giờ. Các vai trò trong phòng do người thử tự chọn. Không coi đây là kiểm thử xác thực, phân quyền sản xuất hoặc hệ thống biểu quyết định danh. Nên hạn chế quyền truy cập dự án trong Vercel và chỉ dùng trong thời gian nghiệm thu. Sau buổi họp, xuất CSV, thoát, thu hồi quyền, tắt hoặc xóa deployment thử kể cả URL cũ và dọn kho thử khi không cần. Không tải dữ liệu thử vào máy chủ sau này.

Giao diện và quy tắc xử lý đơn chính kế thừa mã nguồn VPS. SQLite chỉ chạy trong bộ nhớ cho từng lần xử lý và không lưu tệp trên Vercel. Không mang các phần xác thực phòng duyệt, lưu trạng thái, dữ liệu mẫu hoặc chuyển vai trò này sang VPS. Khi chuyển sang vận hành cần áp dụng lại các thay đổi đã duyệt, kiểm tra kiểu cột ảnh sản phẩm (dùng INTEGER hoặc chuẩn hóa 6.0 thành 6 trước khi tạo URL), kiểm định quyền và liên kết dữ liệu trên VPS riêng.

npm test kiểm tra cú pháp JS, hồi quy bộ mô phỏng và máy chủ HTTP cục bộ. Kho dùng chung trong bài kiểm tra được giả lập. Không có kiểm thử trực tiếp hạ tầng Vercel, Upstash, trình duyệt thật, hiệu năng hoặc kiểm định bảo mật độc lập trong gói này.
