# KHUNG THIẾT KẾ & HƯỚNG DẪN CHUYỂN GIAO HỆ THỐNG HƯỚNG NGHIỆP CHO TRƯỜNG THPT

> **Phụ lục Hồ sơ Đề tài Nghiên cứu KHKT 2026**  
> **Mô hình:** SocraCareer — Phiên bản Chuyển giao Đa trường (Lõi chuẩn cố định + Lớp tùy biến theo trường)  
> **Mã tài liệu:** `PL-TK-2026-SOCRACAREER`  
> **Đối tượng áp dụng:** Ban Giám hiệu, Tổ Tư vấn Hướng nghiệp và Tổ Tin học các trường THPT  
> **Chi phí vận hành gợi ý:** ~0 VNĐ ở quy mô trường học (Gói Free Tier: GitHub + Vercel + Supabase)

---

## Phần 1. Tổng quan & Kiến trúc 2 lớp (Chuyển giao đa trường)

Để bất kỳ trường THPT nào cũng có thể kế thừa và xây dựng website hướng nghiệp riêng cho trường mình mà không phải viết lại mã nguồn từ đầu, hệ thống được tổ chức theo mô hình **2 lớp tách biệt**:

| Lớp kiến trúc | Thành phần bao gồm | Nguyên tắc chuyển giao |
| :--- | :--- | :--- |
| **Lớp 1: Lõi quy trình chuẩn** *(Giữ nguyên)* | • Luồng 5 bước phản tư tuần tự (có khóa bước tránh làm tắt).<br>• Kịch bản AI Socrates phản tư 4 chủ đề, trung tính, chống lặp câu hỏi.<br>• Khung đối chiếu 4 trụ cột cho cả nhánh Đại học/Cao đẳng và Học nghề.<br>• Tiêu chí gợi ý mức hỗ trợ Bước 4 (10 phút / 20 phút).<br>• Nhật ký 5 vòng (lưu phiên bản `v1, v2...`) và bộ xuất A4/CSV/JSON. | Bảo toàn tính khoa học hành vi, tính công bằng dữ liệu và khả năng so sánh kết quả thống nhất giữa nhiều trường THPT. |
| **Lớp 2: Cấu hình riêng của trường** *(Tùy biến)* | • Tên trường, tỉnh/thành phố, logo, màu sắc nhận diện.<br>• Tiền tố mã học sinh ẩn danh & tên đợt khảo sát (Cohort).<br>• Danh mục trường ĐH, CĐ, cơ sở giáo dục nghề nghiệp tại địa phương.<br>• Đội ngũ giáo viên hướng nghiệp, GVCN, Mentor & phòng tư vấn.<br>• Hạn mức chi phí tham chiếu, tài khoản Supabase và khóa API AI riêng. | Nhà trường chỉ cần chỉnh sửa **1 tệp cấu hình** và khai báo **4 biến môi trường** trên Vercel, không can thiệp logic nghiệp vụ. |

> **Giá trị thực tiễn:** Mỗi trường tiếp nhận bộ khung có thể tự chủ 100% dữ liệu học sinh trên hạ tầng Supabase riêng của nhà trường, bảo đảm an toàn thông tin nội bộ và dễ dàng mở rộng cho các năm học tiếp theo.

---

## Phần 2. Sơ đồ kiến trúc kỹ thuật 3 tầng & Cơ sở dữ liệu

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ TẦNG 1: GIAO DIỆN NGƯỜI DÙNG (FRONTEND SPA)                                │
│ React 18 • Vite • Tailwind CSS • React Router v6 • Recharts                │
│ • 2 cổng: Cổng Học sinh (5 bước + Nhật ký 5 vòng) & Cổng Quản trị (5 tab)  │
│ • Lưu tạm offline (localStorage), tự xuất A4 (PDF/HTML), CSV BOM, JSON     │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │ /api/socrates-chat                 │ supabase-js (RLS)
                    ▼                                    ▼
┌─────────────────────────────────────────┐ ┌────────────────────────────────┐
│ TẦNG 2: XỬ LÝ AI SERVERLESS             │ │ TẦNG 3: CSDL & LƯU TRỮ         │
│ Vercel Function (api/socrates-chat.js)  │ │ Supabase PostgreSQL + Storage  │
│ kết nối Gemini API (ẩn GEMINI_API_KEY)  │ │ RLS • Realtime • Bucket tệp    │
│ 4 chủ đề, chống lặp, phản hồi thấu cảm  │ │ (reflection-attachments)       │
└─────────────────────────────────────────┘ └────────────────────────────────┘
```

### Danh mục 7 nhóm bảng dữ liệu cốt lõi trên Supabase

| Tên bảng PostgreSQL | Bước liên quan | Nội dung dữ liệu lưu trữ chính |
| :--- | :--- | :--- |
| `profiles` | Hệ thống | Tài khoản, vai trò (`student / teacher / counselor / admin`), khối lớp. |
| `test_results` | Bước 1 | Điểm 6 nhóm RIASEC, mã nổi trội, nhóm ngành gợi ý ban đầu. |
| `step2_reflective_records` | Bước 2 | Bản chụp nguyện vọng B1, tóm tắt 4 nội dung tự báo cáo, danh sách câu hỏi cần kiểm chứng B3, toàn văn hội thoại AI Socrates & dấu thời gian. |
| `metacognitive_matrix` | Bước 3 & Bước 5 | Minh chứng đối chiếu 4 trụ cột (ĐH/CĐ & Học nghề), nguồn tra cứu, phân tích rủi ro, quyết định nguyện vọng cuối cùng. |
| `counseling_sessions` | Bước 4 | Lịch hẹn tham vấn 1-1, phân công Mentor, trạng thái duyệt & xác nhận hoàn thành mở khóa Bước 5. |
| `student_reflections` | Tổng hợp Admin | Dữ liệu tổng hợp tiến độ 5 bước, thời lượng phiên Mentor và phân loại chuyển hóa quyết định cấp trường. |
| `student_reflection_journals` & `journal_mentor_feedbacks` | Xuyên suốt 5 vòng | Nhật ký 4 câu hỏi cốt lõi, sản phẩm đặc thù từng vòng, lịch sử phiên bản (`v1, v2...`), tệp đính kèm và nhận xét độc lập của giáo viên/Mentor. |

---

## Phần 3. Chuẩn hóa luồng 5 bước học sinh & Nhật ký xuyên suốt

Cổng học sinh được thiết kế theo cơ chế **mở khóa tuần tự**, thống nhất tên 5 bước trên menu, dashboard, tiêu đề trang và nhật ký:

| STT | Tên bước chuẩn hóa | Chức năng & nội dung trọng tâm | Đầu ra & điều kiện chuyển bước |
| :---: | :--- | :--- | :--- |
| **1** | **Nguyện vọng ban đầu** | Khai báo ngành/trường dự kiến, lý do lựa chọn, mức tự tin (1–10) và làm 30 câu hỏi trắc nghiệm thiên hướng Holland RIASEC. | Lưu `test_results` & hồ sơ ban đầu → mở khóa Bước 2. |
| **2** | **AI Socrates phản tư** | Đối thoại tự nhiên 4 chủ đề: (1) lý do lựa chọn, (2) hiểu biết thực tế về nghề, (3) cơ hội việc làm, (4) sự chuẩn bị cần thiết. Chống lặp câu hỏi, hỗ trợ tạm dừng lưu nháp. | Học sinh xem lại & xác nhận biên bản → lưu `step2_reflective_records` → mở khóa Bước 3. |
| **3** | **Đối chiếu lựa chọn với dữ liệu thực tế** | Tách 2 nhánh (**Đại học/Cao đẳng** và **Học nghề**), đối chiếu đủ **4 trụ cột**: (1) *Điều kiện xét tuyển* (chỉ so điểm cùng phương thức & thang điểm), (2) *Yêu cầu học tập và công việc*, (3) *Chi phí học tập* (4 mức đáp ứng), (4) *Cơ hội việc làm*. Mỗi phần có **Nguồn**, **Ngày tra cứu** và ô *"Chưa tìm được thông tin"*. | Lưu `metacognitive_matrix` + tính **Tiêu chí gợi ý mức hỗ trợ** (10 phút hoặc 20 phút) → mở khóa Bước 4. |
| **4** | **Tham vấn 1-1** | Đặt lịch & trao đổi trực tiếp/trực tuyến cùng giáo viên hoặc Mentor theo 2 nhánh: **tinh gọn (10 phút)** hoặc **chuyên sâu (20 phút)**. *Không có nút bỏ qua Bước 4.* Chỉ số CRS chỉ dùng đánh giá ở cấp nhóm nghiên cứu. | Lưu `counseling_sessions`, ghi nhận thu hoạch và xác nhận hoàn thành → mở khóa Bước 5. |
| **5** | **Tam giác nguyện vọng** | Thiết lập Tam giác nguyện vọng 3 nấc (*Mục tiêu – Vừa sức – An toàn*), kế hoạch hành động theo khối lớp 10/11/12, cập nhật độ tự tin sau hiệu chuẩn & xuất phiếu A4. | Lưu `metacognitive_matrix` / `student_reflections` + xuất PDF/JSON. |
| **★** | **Nhật ký & Sản phẩm 5 vòng** *(Xuyên suốt)* | Tự viết 4 câu hỏi ngắn sau mỗi vòng kèm tệp sản phẩm. Hỗ trợ lưu nháp, lưu phiên bản (`v1, v2...`) và nhập lại từ bản giấy. | Lưu `student_reflection_journals` để giáo viên rà soát & nhận xét độc lập. |

---

## Phần 4. Cổng Quản trị nhà trường (5 phân hệ vận hành & xuất báo cáo)

Khu vực Quản trị được bảo vệ bằng mật khẩu phiên (`VITE_ADMIN_PASSWORD`) và có nút khóa phiên sau khi sử dụng:

| Tab | Tên phân hệ | Chức năng quản lý chính | Định dạng xuất hỗ trợ |
| :---: | :--- | :--- | :--- |
| **1** | **Điều phối tổng thể** | Theo dõi tiến độ theo khối lớp, xác nhận mở khóa Bước 5, cập nhật thời lượng phiên Mentor (10p/20p) và phân loại chuyển hóa quyết định. | CSV thô (SPSS/R), Báo cáo tổng hợp (CSV/Excel), In hàng loạt hồ sơ A4 (PDF/HTML). |
| **2** | **Báo cáo tổng hợp cấp trường** | Hiển thị các chỉ số thống kê và biểu đồ đối chiếu trước–sau ở cấp nhóm nghiên cứu. | Xuất CSV tổng hợp & ảnh biểu đồ phục vụ báo cáo. |
| **3** | **Biên bản phản tư Bước 2** | Đọc & lọc toàn bộ biên bản AI Socrates thật từ Supabase và trình duyệt; tách bạch rõ dữ liệu thật với dữ liệu minh họa. | CSV UTF-8 BOM, JSON, TXT từng học sinh, Mẫu biên bản trống A4 & Biên bản A4 (PDF/HTML). |
| **4** | **Quản lý lịch hẹn 1-1** | Tiếp nhận lịch đặt Realtime, duyệt giờ, gắn link họp/phòng gặp và xác nhận hoàn thành Bước 4. | Theo dõi trạng thái trực tiếp (`pending / confirmed / completed`). |
| **5** | **Sổ quản lý Nhật ký 5 vòng** | Lọc theo đợt khảo sát (Cohort), vòng (1–5), trạng thái nộp và mã HS; mở tệp đính kèm; gửi nhận xét Mentor tách biệt bài gốc. | CSV bản mới nhất, CSV toàn bộ lịch sử (chống lỗi công thức Excel). |

---

## Phần 5. Khung cấu hình riêng cho trường (`schoolConfig.js` & Biến môi trường)

```js
// src/config/schoolConfig.js — MẪU CẤU HÌNH DÀNH CHO TRƯỜNG THPT TIẾP NHẬN
export const SCHOOL_CONFIG = {
  // 1. Nhận diện nhà trường
  schoolName: "Trường THPT [Tên Trường]",
  province: "[Tỉnh / Thành phố]",
  appName: "Hướng nghiệp [Tên viết tắt trường]",
  logoUrl: "/logo-truong.png",
  primaryColor: "#0f766e",

  // 2. Quản lý đợt khảo sát & mã hóa ẩn danh
  defaultCohort: "THPT-XYZ-2026-DOT1",
  studentCodePrefix: "HS",          // Ví dụ: HS_01, HS_02... (không dùng họ tên thật)
  grades: ["10", "11", "12"],

  // 3. Ngữ cảnh tuyển sinh & nghề nghiệp địa phương
  localUniversities: [
    "ĐH [Trường công lập tại tỉnh/khu vực]",
    "CĐ Nghề [Trường cao đẳng / trung cấp nghề địa phương]"
  ],
  defaultFamilyBudgetMillion: 20,   // Ngưỡng tham chiếu cảnh báo chi phí (triệu/năm)

  // 4. Đội ngũ giáo viên / Mentor phụ trách Bước 4
  counselors: [
    {
      id: "GV_01",
      name: "Thầy/Cô [A] - Tổ Tư vấn Hướng nghiệp",
      field: "Kỹ thuật & CNTT",
      room: "Phòng Tư vấn tâm lý học đường"
    },
    {
      id: "GV_02",
      name: "Thầy/Cô [B] - Giáo viên Chủ nhiệm",
      field: "Kinh tế & Xã hội",
      room: "Google Meet / Trực tiếp"
    }
  ],

  // 5. Quy tắc gợi ý mức hỗ trợ Bước 4
  triageRules: {
    fastTrackDurationMinutes: 10,   // Nhánh tinh gọn
    inDepthDurationMinutes: 20,     // Nhánh chuyên sâu
    scoreGapThreshold: -1.0         // Thấp hơn điểm chuẩn từ 1.0đ -> gợi ý 20 phút
  }
};
```

### 4 biến môi trường cần khai báo khi triển khai lên Vercel

| Tên biến môi trường | Nơi lấy giá trị | Mục đích & lưu ý bảo mật |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase Project Settings → API | Địa chỉ máy chủ CSDL riêng của nhà trường (`https://xxxx.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Supabase Project Settings → API | Khóa công khai kết nối giao diện web với CSDL đã bật RLS. |
| `GEMINI_API_KEY` | Google AI Studio | **Chỉ đặt trên máy chủ (Vercel Serverless)**, tuyệt đối không gắn tiền tố `VITE_` để tránh lộ khóa AI ra trình duyệt. |
| `VITE_ADMIN_PASSWORD` | Nhà trường tự đặt | Mật khẩu mở khóa Cổng Quản trị dành cho Ban Giám hiệu và Giáo viên hướng nghiệp. |

---

## Phần 6. Quy chuẩn Đạo đức, Bảo mật & Ngôn ngữ học đường

| Nhóm quy chuẩn | Yêu cầu bắt buộc khi nhân rộng tại trường THPT |
| :--- | :--- |
| **1. Ẩn danh hóa dữ liệu** | Học sinh đăng nhập và xuất biên bản bằng **Mã học sinh ẩn danh** (`HS_01`, `CT_01`...). Không in họ tên thật, số CCCD hoặc chữ ký cá nhân lên các phụ lục báo cáo tổng hợp. |
| **2. Ngôn ngữ sư phạm, không phán xét** | Dùng cách diễn đạt tích cực, gần gũi (*"xem lại lý do lựa chọn"*, *"xác định điều cần kiểm chứng"*, *"tiêu chí gợi ý mức hỗ trợ"*). **Không hiển thị** các nhãn như *"bẫy tư duy"*, *"thiên lệch"* hay ký hiệu đo lường nghiên cứu (T0/T2) trên giao diện học sinh. |
| **3. Tách bạch dữ liệu & nguồn tin** | Mọi thông tin học sinh chia sẻ ở Bước 2 đều gắn chú thích *"dữ liệu tự báo cáo, chưa được xác minh"*. Ở Bước 3, chỉ tính chênh lệch điểm khi **cùng phương thức và cùng thang điểm**; cho phép chọn *"Chưa tìm được thông tin"*. |
| **4. An toàn kỹ thuật & toàn vẹn bài làm** | Bật RLS trên tất cả các bảng Supabase. Không nhúng API key AI ở frontend. Giáo viên/Mentor chỉ ghi nhận xét vào bảng riêng (`journal_mentor_feedbacks`), không chỉnh sửa làm sai lệch bài gốc của học sinh. |
| **5. Giới hạn sử dụng chỉ số nghiên cứu** | Chỉ số hiệu chuẩn nhận thức (CRS) chỉ diễn giải ở **cấp nhóm nghiên cứu**. Việc gợi ý thời lượng tham vấn cá nhân (10p/20p) căn cứ vào độ vênh điểm số thực tế, điều kiện tài chính, thông tin còn thiếu và nhu cầu hỗ trợ của học sinh. |

---

## Phần 7. Lộ trình 6 bước triển khai & Bảng kiểm nghiệm thu (30–60 phút)

### 7.1. Quy trình 6 bước thiết lập web riêng cho trường THPT

| Bước | Công việc thực hiện | Hướng dẫn ngắn gọn | Người phụ trách |
| :---: | :--- | :--- | :--- |
| **1** | Nhân bản mã nguồn | Fork/Clone kho mã nguồn mẫu trên GitHub về tài khoản của nhà trường. | Tổ Tin học / Nhóm dự án |
| **2** | Khởi tạo CSDL Supabase | Tạo 1 dự án Supabase miễn phí, mở **SQL Editor** chạy tệp SQL tạo đủ các bảng cốt lõi & bật RLS; tạo bucket `reflection-attachments` nếu thu ảnh/PDF đính kèm. | Tổ Tin học |
| **3** | Tạo khóa API AI | Đăng ký khóa Gemini API tại Google AI Studio để kích hoạt đối thoại Bước 2. | Tổ Tin học |
| **4** | Cấu hình riêng của trường | Cập nhật tên trường, logo, màu sắc, danh sách giáo viên/Mentor, mã đợt khảo sát và các trường ĐH/CĐ/nghề địa phương. | Tổ Hướng nghiệp & Tin học |
| **5** | Triển khai lên Vercel | Kết nối repo GitHub với Vercel, khai báo đủ 4 biến môi trường (Phần 5) rồi nhấn **Deploy**. | Tổ Tin học |
| **6** | Kiểm thử khép kín & phát hành | Chạy thử 1 mã học sinh qua đủ 5 bước, kiểm tra dữ liệu vào Supabase, thử xuất CSV/A4 trên Admin rồi phát hành. | Ban Giám hiệu & Tổ Hướng nghiệp |

### 7.2. Bảng kiểm nghiệm thu trước khi triển khai toàn trường (10 tiêu chí)

- [ ] **1.** Đã hiển thị đúng tên trường, logo, màu nhận diện và đợt khảo sát riêng của trường.
- [ ] **2.** Đã đồng nhất đúng tên 5 bước trên menu, dashboard, tiêu đề trang và nhật ký phản tư.
- [ ] **3.** Chức năng khóa tuần tự hoạt động đúng (học sinh không thể bỏ qua Bước 4 sang Bước 5).
- [ ] **4.** AI Socrates ở Bước 2 phản hồi đúng tiếng Việt, không lặp câu hỏi và có lưu dấu đồng bộ Supabase.
- [ ] **5.** Bước 3 hiển thị đủ 4 trụ cột cho cả nhánh ĐH/CĐ & Học nghề; có ô nguồn, ngày tra cứu và không lỗi thiếu thang điểm.
- [ ] **6.** Bước 4 thống nhất 2 nhánh thời lượng gợi ý (10 phút / 20 phút) và cập nhật Realtime lịch hẹn.
- [ ] **7.** Cổng Quản trị đã đổi mật khẩu riêng (`VITE_ADMIN_PASSWORD`) và không để lộ `GEMINI_API_KEY` ở frontend.
- [ ] **8.** CSDL Supabase bật RLS và truy cập thành công đầy đủ các bảng cốt lõi (trạng thái HTTP 200).
- [ ] **9.** Đã xuất thử thành công file CSV (không lỗi font tiếng Việt trên Excel) và bản in A4 PDF.
- [ ] **10.** Đã kiểm tra bảo mật ẩn danh: toàn bộ mã học sinh & phụ lục xuất ra không lộ họ tên thật hay chữ ký cá nhân.

> **Lưu ý bàn giao:** Trước khi vận hành chính thức, Tổ Tin học nên xóa các bản ghi chạy thử (test) trên Supabase hoặc tách riêng bằng nhãn đợt khảo sát (`DEMO-SANDBOX`) để số liệu báo cáo nhà trường luôn sạch và chính xác.
