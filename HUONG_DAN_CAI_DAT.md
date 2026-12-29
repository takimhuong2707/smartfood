# 🥗 Hướng dẫn Cài đặt & Sử dụng Ứng dụng SmartFood

Tài liệu này hướng dẫn từng bước để cài đặt, cấu hình và chạy toàn bộ hệ thống **SmartFood** (App nhận diện món ăn, ước lượng khẩu phần, theo dõi dinh dưỡng, thống kê, quản trị và trợ lý AI Chatbot) trên **Windows**.

---

## 1. Kiến trúc hệ thống

Hệ thống gồm **4 thành phần**:

```text
[ Điện thoại / Expo App (frontend) ]
          │  HTTP (EXPO_PUBLIC_API_URL -> cổng 5000)
          ▼
[ Node.js Express API (backend) ] ◄──────────────► [ MongoDB Atlas / Local ]
          │
          ├──► [ AI Service Python FastAPI (ai-service, cổng 8000) ]
          │      └── 3 mô hình: detect_to_mon.pt, food_cls.pt, portion_best.pt + nutrition_v2.csv
          │
          └──► [ Chatbot Server trên Google Colab (ngrok) ] (Tùy chọn)
                 └── Qwen2.5-3B + LoRA + RAG (ChromaDB)
```

---

## 2. Yêu cầu phần mềm (Cài trước 1 lần)

1. **Node.js** (khuyên dùng **v20 trở lên**, dự án đang chạy ổn định trên **v24**) kèm `npm`:
   - Tải tại: https://nodejs.org
   - Kiểm tra sau khi cài:
     ```powershell
     node -v
     npm -v
     ```
2. **Python 3.10** (khuyên dùng đúng **3.10.x** để tương thích tốt nhất với các gói trong `requirements.txt`):
   - Tải tại: https://www.python.org/downloads/
   - Khi cài trên Windows nhớ tích chọn **Add Python to PATH**.
   - Kiểm tra:
     ```powershell
     python --version
     ```
3. **MongoDB Atlas** (tài khoản miễn phí tại https://www.mongodb.com/atlas) hoặc MongoDB cài trên máy.
4. **Ứng dụng Expo Go** trên điện thoại Android / iOS (tải từ CH Play / App Store) để test trực tiếp bằng camera thật.
5. *(Tùy chọn cho Chatbot AI)*: Tài khoản **Google** (dùng Google Colab GPU T4 + Google Drive) và tài khoản **ngrok** (https://dashboard.ngrok.com).

---

## 3. Kiểm tra mã nguồn & file Model AI

Mở thư mục dự án `smartfood` (ví dụ `d:\Download\ki1_nam4\dacn2\smartfood`).

Kiểm tra thư mục `ai-service/models/` phải có đủ **6 file** sau để dịch vụ nhận diện món ăn hoạt động:
- `detect_to_mon.pt` (Mô hình 1: YOLOv8 phát hiện tô/đĩa)
- `food_cls.pt` (Mô hình 2: YOLOv8 phân loại 30 món ăn Việt Nam)
- `portion_best.pt` (Mô hình 3: PortionNet ước lượng khẩu phần)
- `portion_classes.json` (Danh sách 30 lớp món ăn)
- `portion_config.json` (Cấu hình ngưỡng hệ số `k`)
- `nutrition_v2.csv` (Bảng dinh dưỡng 30 món ăn)

---

## 4. Cài đặt AI Service (`ai-service/`)

Mở PowerShell và chạy các lệnh sau:

```powershell
cd d:\Download\ki1_nam4\dacn2\smartfood\ai-service

# 1. Tạo môi trường ảo Python (nếu chưa có thư mục venv)
python -m venv venv

# 2. Cài đặt toàn bộ thư viện AI (FastAPI, Uvicorn, PyTorch, Ultralytics, Pillow...)
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

> **Kiểm tra chạy thử AI Service:**
> ```powershell
> .\venv\Scripts\uvicorn.exe main:app --host 0.0.0.0 --port 8000
> ```
> Mở trình duyệt vào `http://127.0.0.1:8000/health` — nếu thấy `{"ok":true,"foods":30,...}` là thành công.

---

## 5. Cấu hình Database & Cài đặt Backend (`backend/`)

### 5.1. Cài đặt gói Node.js
```powershell
cd d:\Download\ki1_nam4\dacn2\smartfood\backend
npm install
```

### 5.2. Cấu hình MongoDB Atlas (nếu dùng Atlas)
1. Vào MongoDB Atlas -> **Database Access** -> tạo user (lấy username & password).
2. Vào **Network Access** -> **IP Access List** -> bấm **+ ADD IP ADDRESS**:
   - Chọn **Add Current IP Address** (hoặc chọn `0.0.0.0/0` nếu thường xuyên đổi mạng Wi-Fi để tránh lỗi không kết nối được DB).
3. Lấy chuỗi kết nối `MONGODB_URI` (dạng `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smartfood?retryWrites=true&w=majority`).

### 5.3. Tạo file cấu hình `backend/.env`
Copy từ `backend/.env.example` thành `backend/.env` và điền đầy đủ thông tin:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smartfood?retryWrites=true&w=majority
JWT_SECRET=<nhap_chuoi_bi_mat_ngau_nhien_dai>
AI_URL=http://127.0.0.1:8000

# Cấu hình Chatbot AI (lấy ở Bước 7 khi chạy Colab)
CHATBOT_URL=https://<ten-mien-ngrok>.ngrok-free.app
CHATBOT_API_KEY=<chuoi_bi_mat_khop_voi_colab>
CHATBOT_TIMEOUT_MS=60000

# Cấu hình tạo tài khoản Admin & giới hạn request (tùy chọn)
ADMIN_EMAIL=admin@smartfood.local
ADMIN_PASSWORD=<mat_khau_admin>
DISABLE_RATE_LIMIT=false
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_AUTH_MAX=10
RATE_LIMIT_ADMIN_MAX=300
RATE_LIMIT_ADMIN_HEAVY_MAX=10
```

> **Mẹo tạo chuỗi bí mật ngẫu nhiên cho `JWT_SECRET` hoặc `CHATBOT_API_KEY`:**
> ```powershell
> node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
> ```

### 5.4. Khởi tạo dữ liệu (Chạy nếu cần)
- **Tạo tài khoản Admin** (đọc từ `ADMIN_EMAIL` và `ADMIN_PASSWORD` trong `backend/.env`):
  ```powershell
  npm run seed:admin
  ```
- **Dữ liệu 30 món ăn**: Lần đầu gọi API món ăn hoặc nhận diện, backend tự động đọc `ai-service/models/nutrition_v2.csv` để nạp vào MongoDB nếu collection `Food` đang trống.
- **Nếu nâng cấp từ database cũ**: Chạy script đồng bộ trường dữ liệu món ăn:
  ```powershell
  node src/scripts/migrateFoods.js
  ```
- *(Tùy chọn)* Tạo / xóa dữ liệu demo cho mục thống kê & admin:
  ```powershell
  node src/scripts/seedDemoData.js
  node src/scripts/clearDemoData.js
  ```

### 5.5. Kiểm tra chạy thử Backend
```powershell
npm run dev
```
Thấy hiện `MongoDB connected` và `API chạy ở cổng 5000` là thành công. Kiểm tra thêm tại `http://127.0.0.1:5000/api/health` (trả về `{"ok":true}`).

---

## 6. Cài đặt & Cấu hình Frontend (`frontend/`)

### 6.1. Cài đặt gói Node.js
```powershell
cd d:\Download\ki1_nam4\dacn2\smartfood\frontend
npm install
```

### 6.2. Lấy địa chỉ IP LAN của máy tính
Để điện thoại chạy Expo Go kết nối được vào Backend trên máy tính:
1. Đảm bảo **máy tính và điện thoại dùng chung một mạng Wi-Fi**.
2. Chạy lệnh trên PowerShell:
   ```powershell
   ipconfig
   ```
3. Tìm mục **Wireless LAN adapter Wi-Fi** -> xem dòng **IPv4 Address** (ví dụ: `192.168.1.11`).

### 6.3. Tạo file cấu hình `frontend/.env`
Tạo file `frontend/.env` với nội dung (thay bằng IPv4 máy bạn):

```env
EXPO_PUBLIC_API_URL=http://192.168.1.11:5000/api
```

> **Lưu ý:** Không dùng `localhost` hoặc `127.0.0.1` nếu chạy app trên điện thoại thật qua Expo Go, vì trên điện thoại `localhost` sẽ trỏ vào chính chiếc điện thoại chứ không phải máy tính.

### 6.4. Chạy thử Frontend
```powershell
npx expo start -c
```
*(Cờ `-c` giúp xóa cache để Expo nhận đúng giá trị mới trong `.env`).*

---

## 7. Cài đặt Server Chatbot AI trên Google Colab (Tùy chọn)

Nếu muốn sử dụng tính năng **Chatbot tư vấn dinh dưỡng (Qwen2.5-3B + LoRA + RAG)**:

1. Đảm bảo Google Drive của bạn đã có gói dữ liệu `chatbot_v3.zip` và thư mục mô hình `lora_nutri_v3`.
2. Đăng nhập **ngrok** tại https://dashboard.ngrok.com:
   - Lấy **Your Authtoken**.
   - *(Khuyên dùng)* Vào mục **Domains** tạo 1 domain tĩnh miễn phí để link không bị đổi mỗi lần khởi động lại Colab.
3. Mở file `smartfood_chatbot_server_colab_v2.ipynb` trong thư mục gốc lên **Google Colab** (**File -> Upload notebook**).
4. Trên Colab, chọn **Runtime -> Change runtime type -> T4 GPU -> Save**.
5. Ở cột bên trái Colab, mở biểu tượng chìa khóa (**Secrets**), thêm và bật công tắc **Notebook access** cho:
   - `NGROK_TOKEN`: token ngrok vừa lấy.
   - `CHATBOT_API_KEY`: chuỗi bí mật trùng khớp với `CHATBOT_API_KEY` trong `backend/.env`.
   - `NGROK_DOMAIN` *(tùy chọn)*: tên miền tĩnh ngrok (nếu có).
6. Chạy lần lượt các ô từ trên xuống dưới (Bước 1 đến Bước 7).
7. Ở Bước 6, copy dòng `CHATBOT_URL = https://....ngrok-free.app` dán vào biến `CHATBOT_URL` trong `backend/.env`, sau đó khởi động lại Backend.
8. **Giữ tab Colab luôn mở** trong suốt quá trình sử dụng app.

---

## 8. Quy trình chạy toàn bộ App mỗi lần sử dụng

Mở **3 cửa sổ PowerShell riêng biệt** và chạy lần lượt:

1. **Terminal 1 — AI Service (cổng 8000):**
   ```powershell
   cd d:\Download\ki1_nam4\dacn2\smartfood\ai-service
   .\venv\Scripts\uvicorn.exe main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Terminal 2 — Backend Node.js (cổng 5000):**
   ```powershell
   cd d:\Download\ki1_nam4\dacn2\smartfood\backend
   npm run dev
   ```

3. **Terminal 3 — Frontend Expo:**
   ```powershell
   cd d:\Download\ki1_nam4\dacn2\smartfood\frontend
   npx expo start
   ```
   - **Điện thoại thật:** Mở app **Expo Go** và quét mã QR trên terminal (iOS quét trực tiếp bằng Camera).
   - **Giả lập Android:** Nhấn phím `a` trong terminal Expo (hoặc chạy `npm run android`).
   - **Trình duyệt Web:** Nhấn phím `w` trong terminal Expo (hoặc chạy `npm run web`).

---

## 9. Các bước sử dụng cơ bản trong App

1. **Đăng ký / Đăng nhập**: Tạo tài khoản mới hoặc đăng nhập bằng tài khoản sẵn có.
2. **Cập nhật Hồ sơ thể trạng (Tab `Hồ sơ`)**: Nhập họ tên, giới tính, năm sinh, chiều cao, cân nặng, mức độ vận động và mục tiêu (`Giảm cân`, `Duy trì`, `Tăng cơ`, `Cân bằng`) -> bấm **Lưu**. Hệ thống tự tính chỉ số **BMI, BMR, TDEE** và mục tiêu kcal/Đạm/Carb/Béo hằng ngày.
3. **Nhận diện món ăn (Nút `Camera` ở giữa)**: Chụp hoặc chọn ảnh từ thư viện -> AI tự nhận diện số lượng tô (`Tô #1`, `Tô #2`...), tên món ăn Top 3 và ước lượng khối lượng (g) -> chọn buổi (`Sáng / Trưa / Tối / Phụ`) và bấm **Lưu bữa ăn**. Nếu AI đoán nhầm, có thể chọn lại món hoặc bấm gửi **Góp ý**.
4. **Theo dõi theo ngày (Tab `Hôm nay`)**: Chạm vào từng ngày trên thanh lịch tuần (`T2`–`CN`) để xem calo và các món đã ăn trong ngày đó.
5. **Xem báo cáo & cập nhật cân nặng (Tab `Thống kê`)**: Xem biểu đồ cột `7 / 14 / 30 ngày`, chạm vào từng cột để xem chi tiết món ăn ngày đó, xem tỷ lệ Đạm–Carb–Béo và cập nhật cân nặng nhanh.
6. **Hỏi đáp dinh dưỡng (Tab `Chatbot`)**: Hỏi về calo món ăn, gợi ý thực đơn còn lại trong ngày, thông tin hồ sơ hoặc lịch sử bữa ăn trong tuần.

---

## 10. Khắc phục các lỗi thường gặp

| Hiện tượng / Lỗi | Nguyên nhân | Cách xử lý |
| :--- | :--- | :--- |
| `MongoDB` không kết nối được | IP mạng hiện tại chưa có trong MongoDB Atlas | Vào MongoDB Atlas -> **Network Access** -> thêm IP hiện tại (hoặc `0.0.0.0/0`). |
| `ERR_MODULE_NOT_FOUND: Cannot find package '...'` ở Backend | Thiếu thư viện trong `node_modules` | Chạy lại `cd backend` rồi `npm install`. |
| App báo *"Không kết nối được máy chủ (Port 5000)"* | Sai IP trong `frontend/.env`, khác Wi-Fi, hoặc Firewall chặn cổng `5000` | Kiểm tra lại IPv4 bằng `ipconfig`, sửa `frontend/.env`, chạy `npx expo start -c`, và kiểm tra Windows Firewall cho phép Node.js qua mạng Private. |
| Chụp món nào cũng ra kết quả mẫu cố định (`Bún bò Huế 92%`) | `ai-service` chưa được bật hoặc chưa chạy ở cổng `8000` | Bật Terminal 1 chạy `uvicorn main:app --host 0.0.0.0 --port 8000` và kiểm tra `AI_URL=http://127.0.0.1:8000` trong `backend/.env`. |
| Chatbot báo `ERR_NGROK_3200` hoặc lỗi `503` | Google Colab bị ngắt phiên hoặc link ngrok đã đổi | Mở Colab chạy lại notebook, lấy `CHATBOT_URL` mới dán vào `backend/.env` và restart backend. |
| Gọi API test bằng `curl` trên PowerShell báo lỗi `-Headers` | Trong PowerShell, `curl` mặc định trỏ tới `Invoke-WebRequest` | Dùng `curl.exe` hoặc lệnh `Invoke-RestMethod` của PowerShell. |
