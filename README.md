# Distributor P&L Simulator · HCM Zone 2 & 3

Công cụ mô phỏng P&L nhà phân phối (tháng M-1, tham chiếu M-2), triển khai qua GitHub Pages với 2 cấp truy cập.

| Quyền | Tab hiển thị |
|---|---|
| **Admin** | P&L, Giá bán, Chi phí vận hành, Khấu hao, Bài nộp NPP, Chốt số & GIS, Dữ liệu & cài đặt |
| **NPP** | P&L, Giá bán, Chi phí vận hành, Khấu hao |

- **Bài nộp NPP**: bài NPP đã gửi khi bấm Hoàn tất và bảng đối chiếu chi phí vận hành.
- **Chốt số & GIS**: Verify giá bán, xăng dầu, nhân sự (bước 1–4) và bảng GIS Input để nhập hệ thống (bước 5).
- **Dữ liệu & cài đặt**: tháng đã có của từng file nguồn, lịch sử upload, bảng Channel theo Outlet type, quy tắc tính.

## Cài đặt một lần

1. **Settings → Secrets and variables → Actions → Secrets**, tạo:
   - `ADMIN_PASSWORD`: mật khẩu Admin
   - `NPP_PASSWORD`: mật khẩu dùng chung cho tất cả NPP
   - `DATA_KEY`: khoá giải mã dữ liệu nguồn (được cung cấp riêng, không đưa lên repo)
   - `API_URL`: địa chỉ Web app Google Apps Script nhận bài nộp NPP (xem `server/README.md`)
   - `INBOX_KEY`: khoá bí mật mở kho dữ liệu nguồn `input/vault/bundle.enc` (và gói cũ `src/inbox.sealed`), được cung cấp riêng
2. **Settings → Secrets and variables → Actions → Variables** (tuỳ chọn): `ADMIN_USER` nếu muốn đổi tên Admin (mặc định `admin`).
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Vào tab **Actions → Deploy P&L Tool → Run workflow** (hoặc push lên `main`).

## Tài khoản NPP

- Tên đăng nhập = **DisID** trong PnL Detail (ví dụ `10260147`).
- Mật khẩu dùng chung cho tất cả NPP: lấy từ secret `NPP_PASSWORD`.
- Xem danh sách DisID để cấp tài khoản:

```bash
DATA_KEY=... NPP_PASSWORD=... node scripts/npp-accounts.mjs
```

## Bảo mật

- Repo public nhưng dữ liệu chỉ lưu dạng mã hoá (`src/data.enc`, AES-256-GCM).
- Trang deploy mã hoá toàn bộ code + dữ liệu; mật khẩu nào mở được sẽ quyết định quyền (PBKDF2 310k vòng).
- Mật khẩu NPP dùng chung nên không ngăn được một NPP đăng nhập vào DisID của NPP khác. Phân quyền NPP hiện chỉ là phân quyền giao diện: dữ liệu của tất cả NPP nằm trong trang đã mã hoá, nên người có kỹ thuật vẫn có thể xem được. Để cách ly thật sự, cần chuyển phần dữ liệu sang máy chủ.
- NPP bấm **Hoàn tất & gửi về hệ thống** ở tab Chi phí vận hành: Giá bán + Chi phí vận hành được ghi vào Google Sheet, Admin xem ở tab **Bài nộp NPP** (tự nạp bài mới vào tool).

## Cập nhật dữ liệu

```bash
DATA_KEY=<khoá> node scripts/seal-data.mjs path/to/data.plain.js   # ghi lại src/data.enc
git add src/data.enc && git commit -m "Update data" && git push
```

Không commit file dữ liệu thô.

### Cập nhật dữ liệu hằng tháng (không cần chạy lệnh)

1. Mở thư mục **`input/`** trên trang GitHub của repo, bấm **Add file → Upload files**.
2. Kéo thả các file export của tháng vừa chốt, có thể thả nhiều file cùng lúc. Không cần đổi tên file.
3. Bấm **Commit changes** và đợi khoảng 2–3 phút. Tab **Actions** hiện dấu ✓ xanh là xong, Admin và NPP đều thấy số mới.

| File | Tiêu đề cột để nhận dạng | Dùng cho |
|---|---|---|
| PnL Detail | `Year_Month`, `DisID`, `TenantName` và các cột 1–21 | Số chốt từng tháng |
| EDE Input PnL (PnL GIS Input) | `Discode`, `Name`, `Val01` (`Val02`, `Val03`, `InputDate`, `GroupLvl01`) | Giá Sdis / On-Off, chi phí, vốn |
| SaleIn Amount | `Distributor_ID`, `Date_ID`, `ShortCode`, `Sales_Volume`, `Sales_Amount` | Giá mua theo SKU, Current account |
| SaleOut by Segment | `Seller_ID`, `Outlet_Segment`, `ShortCode`, `Quantity`, `FullDelivDateTime_Month` | Tách sản lượng SDIS / OFF / ON |
| TMS Order Detail | `TenantName`, `PlanNumber` (`Assigned_Quantity`, `TMS_Planned_Distance`, `DriverName`…) | Số chuyến, km, tài xế để tính Petro fee |

- Tool nhận loại file theo **tiêu đề cột**, không theo tên file. Nhận `.xlsx`, `.csv`, `.txt`; file `.xls` cũ cần lưu lại thành `.xlsx`.
- Nạp tiếp nối: mỗi file chỉ ghi đè đúng NPP × tháng có trong file, các tháng khác giữ nguyên.
- Sau khi xử lý, workflow **xoá file gốc** khỏi `input/`. Dữ liệu được giữ trong kho mã hoá `input/vault/bundle.enc` (khoá dẫn xuất từ secret `INBOX_KEY`). Lần chạy đầu tự chuyển số từ `src/inbox.sealed` cũ vào kho.
- File sai loại hoặc lỗi: bị bỏ qua, lượt chạy hiện **dấu ✗ đỏ** và GitHub gửi email cho người upload. Chi tiết ở mục **Summary** của lượt chạy; các file đúng vẫn được cập nhật.
- **Làm sạch và nạp lại từ đầu:** tab **Actions** → **Deploy P&L Tool** → **Run workflow** → chọn **Xoá kho và nạp lại từ đầu** → **Run workflow**. Kho dữ liệu nguồn và `src/inbox.sealed` bị xoá. Sau đó upload lại toàn bộ file vào `input/`. Số PnL Detail gốc trong `data.enc` vẫn giữ.
- Admin xem tháng đã có và lịch sử upload ở tab **Dữ liệu & cài đặt**.
- Repo public: file Excel đã upload vẫn còn trong lịch sử commit dù đã bị xoá khỏi thư mục.

Thẻ P&L tháng đã chốt có EDE tính như sau: sản lượng tổng theo PnL Detail; SDIS × giá Val01; On-Off = phần còn lại; giá OFF/ON từng SKU = giá mua tháng (SaleIn Amount, có VAT 10%, H025 8%) + biên T9 (giá NPP nhập trên web − giá mua T9), cộng/trừ đều cho OFF và ON để khớp doanh thu PnL Detail; OFF làm tròn 500 đ, ON làm tròn 1.000 đ; phần lệch còn lại cộng/trừ vào giá ON (SKU sản lượng ON lớn trước). Chi phí = VND (Val02) × % share (Val03), riêng thuê kho = m² × đơn giá × % share. Market investment, Capital cost = Val01 × Val02%. Current account, Credit for Outlets = Val01. Remaining value hiển thị Val01, tính P&L = Val01 × (% share khấu hao xe tải + xe nâng + thiết bị VP) ÷ 3. CD, DIP, Other income, Inventory, CD hold, Cash deposit lấy PnL Detail.

### Cập nhật sổ TSCĐ (tab Khấu hao)

```bash
DATA_KEY=<khoá> node scripts/seal-fa.mjs path/to/fa.csv   # ghi lại src/fa.enc
git add src/fa.enc && git commit -m "Update fixed assets" && git push
```

File CSV có header `DisID,Tên TSCĐ,Loại TSCĐ,Nguyên giá,Ngày bắt đầu` (cột thứ 6 `Số tháng KH` không bắt buộc, mặc định 60) (ngày dd/mm/yyyy, tên không chứa dấu phẩy). CSV chỉ dùng để mã hoá, không commit.

## Build thử trên máy

```bash
DATA_KEY=... ADMIN_PASSWORD=... NPP_PASSWORD=... node scripts/build.mjs
npx serve dist
```

Admin cũng có thể thêm, xoá tài sản ngay trong tab Khấu hao rồi bấm **Lưu sổ TSCĐ**; cần cập nhật Apps Script theo `server/README.md`.
