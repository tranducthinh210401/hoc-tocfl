# Máy chủ trung gian cho Trợ lý TILO (Cloudflare Workers AI — miễn phí)

Không cần khóa AI. Dùng hạn mức miễn phí mỗi ngày của tài khoản Cloudflare; hết hạn mức thì trợ lý báo "hết lượt" và tự dùng lại khi Cloudflare đặt lại hạn mức.

## Cài đặt tự động (khuyên dùng, làm 1 lần ~5 phút, chạy được trên điện thoại)
1. Tạo tài khoản miễn phí tại https://dash.cloudflare.com
2. Mục *My Profile → API Tokens → Create Token*, chọn mẫu **Edit Cloudflare Workers** → tạo và chép token. (Account ID đã ghi sẵn trong `wrangler.toml`.)
3. Vào repo GitHub → *Settings → Secrets and variables → Actions → New repository secret*, thêm 1 secret tên `CLOUDFLARE_API_TOKEN`
4. Vào tab *Actions → Deploy TILO worker → Run workflow*. Khi chạy xong, log in ra địa chỉ dạng `https://tro-ly-tocfl.<tên-bạn>.workers.dev`.
5. Mở `tro-ly.js`, dán địa chỉ đó vào dòng `var API='...'` ở đầu file rồi commit.

## Ghi chú
- Mô hình đổi trong `wrangler.toml` (biến `MODEL`).
- Nếu địa chỉ web của bạn khác `https://tranducthinh210401.github.io`, sửa `ALLOWED_ORIGINS`.
- Có thể bật giới hạn theo IP (xem `wrangler.toml`).

## Học qua video: lấy phụ đề YouTube tự động (tuỳ chọn, miễn phí)
YouTube thường chặn địa chỉ IP của Cloudflare, nên dán link mà không lấy được phụ đề. Cách chạy ổn định là dùng dịch vụ lấy phụ đề **Supadata** (gói miễn phí 100 lượt/tháng, không cần thẻ):
1. Đăng ký tại https://supadata.ai → vào Dashboard → chép **API key**.
2. Mở https://dash.cloudflare.com → *Workers & Pages* → chọn worker `tro-ly-tocfl` → *Settings → Variables and Secrets → Add*.
3. Loại **Secret**, tên `SUPADATA_KEY`, dán key → *Deploy*.
Không cần sửa mã. Mỗi video lấy phụ đề tốn 1 lượt; hết lượt hoặc khóa lỗi thì web tự thử cách trực tiếp, vẫn không được thì người học dán phụ đề thủ công.
Tuỳ chọn: `VIDEO_DAILY` (số video/ngày/IP, mặc định 5, cần bật KV `LIMITS`), `VIDEO_MAX_MIN` (phút tối đa, mặc định 20).
