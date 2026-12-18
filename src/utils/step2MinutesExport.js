import { SOCRATIC_CHAT_LOGS, IN_DEPTH_AUDIT_LOGS } from '../data/adaptiveCommitments';

const escapeHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const stripHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str).replace(/<[^>]*>/g, '');
};

const sanitizeRoundTitle = (title) => {
  if (!title) return '';
  return String(title)
    .replace(/\(T[0₀2₂]\)/gi, '')
    .replace(/T[0₀2₂]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const BASE_A4_CSS = `
  @page {
    size: A4 portrait;
    margin: 12mm 14mm 12mm 18mm;
  }
  * {
    box-sizing: border-box;
  }
  body {
    margin: 0;
    padding: 0;
    background: #e2e8f0;
    color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 11px;
    line-height: 1.48;
  }
  #standalone-toolbar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: #0f172a;
    color: #f8fafc;
    padding: 10px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid #334155;
  }
  #standalone-toolbar .tb-title {
    font-weight: 700;
    font-size: 13px;
  }
  #standalone-toolbar .tb-btn {
    background: #14b8a6;
    color: #0f172a;
    border: none;
    border-radius: 6px;
    padding: 7px 14px;
    font-weight: 800;
    font-size: 12px;
    cursor: pointer;
  }
  #standalone-toolbar .tb-btn:hover {
    background: #2dd4bf;
  }
  .a4-page {
    width: 210mm;
    min-height: 273mm;
    margin: 14px auto;
    padding: 14mm 16mm;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
    page-break-after: always;
    break-after: page;
  }
  .a4-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .header-box {
    border-bottom: 2px solid #0f766e;
    padding-bottom: 8px;
    margin-bottom: 12px;
  }
  .header-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 9.5px;
    color: #0f766e;
    font-weight: 700;
    text-transform: uppercase;
  }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 9.5px;
    font-weight: 700;
    border: 1px solid #99f6e4;
    background: #f0fdfa;
    color: #0f766e;
  }
  .badge-amber {
    border-color: #fde68a;
    background: #fffbeb;
    color: #92400e;
  }
  h1.doc-title {
    margin: 6px 0 2px 0;
    font-size: 14.5px;
    font-weight: 900;
    text-align: center;
    color: #0f172a;
    text-transform: uppercase;
    letter-spacing: 0.2px;
  }
  .doc-subtitle {
    text-align: center;
    font-size: 10px;
    color: #475569;
    margin: 0;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px 14px;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 9px 12px;
    margin-bottom: 10px;
    font-size: 10.5px;
  }
  .meta-row {
    display: flex;
    gap: 4px;
    align-items: baseline;
  }
  .meta-label {
    font-weight: 700;
    color: #334155;
    white-space: nowrap;
  }
  .meta-val {
    color: #0f172a;
    flex: 1;
  }
  .dotted {
    border-bottom: 1px dotted #94a3b8;
    min-height: 14px;
  }
  .note-box {
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-left: 3px solid #d97706;
    border-radius: 4px;
    padding: 6px 10px;
    font-size: 10px;
    color: #78350f;
    margin-bottom: 10px;
  }
  .section-title {
    font-size: 11px;
    font-weight: 800;
    color: #0f766e;
    text-transform: uppercase;
    margin: 10px 0 6px 0;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 3px;
  }
  .qa-block {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    padding: 7px 10px;
    margin-bottom: 7px;
    background: #ffffff;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .qa-label {
    font-weight: 700;
    color: #1e293b;
    font-size: 10.5px;
    margin-bottom: 3px;
  }
  .write-lines {
    min-height: 36px;
    border-top: 1px dashed #cbd5e1;
    padding-top: 4px;
    color: #0f172a;
    white-space: pre-wrap;
  }
  .write-line-row {
    height: 18px;
    border-bottom: 1px dotted #cbd5e1;
  }
  table.clean-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10px;
    margin-bottom: 8px;
  }
  table.clean-table th, table.clean-table td {
    border: 1px solid #cbd5e1;
    padding: 5px 7px;
    text-align: left;
    vertical-align: top;
  }
  table.clean-table th {
    background: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
  }
  .bubble {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 6px 9px;
    margin-bottom: 6px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .bubble-ai {
    background: #f8fafc;
    border-left: 3px solid #6366f1;
  }
  .bubble-student {
    background: #f0fdfa;
    border-left: 3px solid #0f766e;
  }
  .bubble-sender {
    font-weight: 800;
    font-size: 10px;
    color: #334155;
    margin-bottom: 2px;
  }
  .highlight-box {
    background: #f5f3ff;
    border: 1px solid #c4b5fd;
    border-left: 4px solid #7c3aed;
    border-radius: 6px;
    padding: 8px 11px;
    margin: 8px 0;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .footer-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid #cbd5e1;
    text-align: center;
    font-size: 10px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .footer-role {
    font-weight: 800;
    color: #0f172a;
    text-transform: uppercase;
  }
  .footer-sub {
    font-size: 9px;
    color: #64748b;
    font-style: italic;
    margin-top: 2px;
  }
  .footer-code {
    margin-top: 16px;
    font-weight: 700;
    color: #0f766e;
  }
  @media print {
    body {
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #standalone-toolbar, .no-print {
      display: none !important;
    }
    .a4-page {
      width: auto;
      min-height: auto;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
    }
  }
`;

const wrapA4Document = (title, bodyPagesHtml) => `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>${BASE_A4_CSS}</style>
</head>
<body>
  <div id="standalone-toolbar" class="no-print">
    <span class="tb-title">${escapeHtml(title)}</span>
    <button type="button" class="tb-btn" onclick="window.print()">🖨️ In / Lưu PDF (A4)</button>
  </div>
  ${bodyPagesHtml}
  <script>
    if (window.self !== window.top) {
      var el = document.getElementById('standalone-toolbar');
      if (el) el.style.display = 'none';
    }
  </script>
</body>
</html>`;

export const downloadHtmlFile = (html, filename) => {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const buildBlankStep2TemplateHtml = () => {
  const pageHtml = `
  <div class="a4-page">
    <div class="header-box">
      <div class="header-top">
        <span>SocraCareer • Nghiên cứu KHKT 2026</span>
        <span class="badge">MẪU BIỂU CHÍNH THỨC • BƯỚC 2</span>
      </div>
      <h1 class="doc-title">BIÊN BẢN ĐỐI THOẠI PHẢN TƯ — BƯỚC 2: AI SOCRATES PHẢN TƯ</h1>
      <p class="doc-subtitle">Hệ thống Hỗ trợ Ra quyết định Nghề nghiệp Có căn cứ (SocraCareer) • Mẫu biểu nghiên cứu</p>
    </div>

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Mã học sinh (ẩn danh):</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Khối lớp:</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Ngày thực hiện:</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Mã RIASEC:</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Nguyện vọng ban đầu:</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Trường / Cơ sở dự kiến:</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Mức tự tin ban đầu (1–10):</span><span class="meta-val dotted"></span></div>
      <div class="meta-row"><span class="meta-label">Trạng thái phiên:</span><span class="meta-val">☐ Đã trao đổi đủ nội dung &nbsp;&nbsp; ☐ Tạm dừng</span></div>
    </div>

    <div class="note-box">
      <strong>Lưu ý:</strong> Thông tin học sinh ghi trong biên bản là dữ liệu tự báo cáo, chưa được xác minh. Tuyệt đối không ghi họ tên thật để bảo mật danh tính.
    </div>

    <div class="section-title">A. Tiến trình 4 câu hỏi trọng tâm &amp; Phát biểu tự báo cáo</div>

    <div class="qa-block">
      <div class="qa-label">1. Xem lại lý do lựa chọn (Vì sao em quan tâm ngành/nghề này?)</div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="qa-block">
      <div class="qa-label">2. Hiểu biết thực tế về nghề (Điều em biết &amp; nguồn thông tin đã nghe/đọc)</div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="qa-block">
      <div class="qa-label">3. Cơ hội việc làm (Hình dung của em về công việc sau tốt nghiệp)</div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="qa-block">
      <div class="qa-label">4. Sự chuẩn bị cần thiết (Những điều em cần chuẩn bị về học tập, kỹ năng)</div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="qa-block">
      <div class="qa-label">Nội dung còn chưa rõ / băn khoăn cần trao đổi thêm:</div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="section-title">B. Nội dung cần kiểm chứng ở Bước 3 &amp; Nhu cầu hỗ trợ</div>
    <table class="clean-table">
      <thead>
        <tr>
          <th style="width: 36px; text-align: center;">STT</th>
          <th>Nội dung cần kiểm chứng ở Bước 3</th>
          <th style="width: 38%;">Nguồn gợi ý tra cứu</th>
        </tr>
      </thead>
      <tbody>
        <tr><td style="text-align:center;">1</td><td style="height:22px;"></td><td></td></tr>
        <tr><td style="text-align:center;">2</td><td style="height:22px;"></td><td></td></tr>
        <tr><td style="text-align:center;">3</td><td style="height:22px;"></td><td></td></tr>
      </tbody>
    </table>
    <div style="font-size:10.5px; margin-bottom:6px;">
      <strong>Nhu cầu trao đổi với Mentor ở Bước 4:</strong> &nbsp; ☐ Có &nbsp;&nbsp; ☐ Chưa cần ngay &nbsp;&nbsp;
      (Ghi chú câu hỏi: ...........................................................................)
    </div>

    <div class="section-title">C. Tóm tắt điểm chuyển biến / Ghi chép hội thoại tiêu biểu</div>
    <div class="qa-block">
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
      <div class="write-line-row"></div>
    </div>

    <div class="footer-grid">
      <div>
        <div class="footer-role">Học sinh xác nhận</div>
        <div class="footer-sub">(Chỉ ghi mã HS ẩn danh, không ghi họ tên thật)</div>
        <div class="footer-code">Mã HS: ........................................</div>
      </div>
      <div>
        <div class="footer-role">Cố vấn / Giáo viên tiếp nhận</div>
        <div class="footer-sub">(Xác nhận đã rà soát dữ liệu Bước 2)</div>
        <div class="footer-code">Ban Cố vấn Dự án SocraCareer</div>
      </div>
    </div>
  </div>`;
  return wrapA4Document('Mẫu Biên Bản Phản Tư Bước 2 (Trống)', pageHtml);
};

const buildRealStep2RecordPageHtml = (rec, indexLabel = '') => {
  const snap = rec?.step1_snapshot || {};
  const stmt = rec?.confirmed_summary?.student_statements || {};
  const aiSug = rec?.confirmed_summary?.ai_suggestions_for_step3 || {};
  const msgs = Array.isArray(rec?.messages) ? rec.messages : [];
  const questions = Array.isArray(aiSug.questions_to_verify) ? aiSug.questions_to_verify : [];
  const timeText = rec?.created_at ? new Date(rec.created_at).toLocaleString('vi-VN') : 'Chưa rõ';

  const questionsRows =
    questions.length > 0
      ? questions
          .map((q, i) => {
            const qText = typeof q === 'string' ? q : q?.question || '';
            const srcText = typeof q === 'string' ? '' : q?.suggestedSourceType || '';
            return `<tr><td style="text-align:center;">${i + 1}</td><td>${escapeHtml(qText)}</td><td>${escapeHtml(srcText)}</td></tr>`;
          })
          .join('')
      : '<tr><td colspan="3" style="text-align:center;color:#64748b;">Chưa có câu hỏi kiểm chứng được ghi nhận</td></tr>';

  const transcriptHtml =
    msgs.length > 0
      ? msgs
          .map((m) => {
            const isAi = m?.role === 'model';
            const cls = isAi ? 'bubble bubble-ai' : 'bubble bubble-student';
            const sender = isAi ? '🤖 AI Socrates' : `🧑‍🎓 Học sinh (${escapeHtml(rec?.student_code || 'HS')})`;
            const timePart = m?.time ? ` • ${escapeHtml(m.time)}` : '';
            return `<div class="${cls}">
              <div class="bubble-sender">${sender}${timePart}</div>
              <div style="white-space:pre-wrap;">${escapeHtml(m?.text || '')}</div>
            </div>`;
          })
          .join('')
      : '<p style="color:#64748b;font-style:italic;">Không có tin nhắn chi tiết.</p>';

  return `
  <div class="a4-page">
    <div class="header-box">
      <div class="header-top">
        <span>SocraCareer • Biên bản Bước 2 (Dữ liệu thực tế)${indexLabel ? ` • ${escapeHtml(indexLabel)}` : ''}</span>
        <span class="badge">${escapeHtml(rec?.record_id || '')}</span>
      </div>
      <h1 class="doc-title">BIÊN BẢN ĐỐI THOẠI PHẢN TƯ — BƯỚC 2: AI SOCRATES PHẢN TƯ</h1>
      <p class="doc-subtitle">Thời gian ghi nhận: ${escapeHtml(timeText)} • Trạng thái: ${escapeHtml(rec?.session_status || 'Đã lưu biên bản')}</p>
    </div>

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Mã học sinh:</span><span class="meta-val"><strong>${escapeHtml(rec?.student_code || 'HS')}</strong></span></div>
      <div class="meta-row"><span class="meta-label">Mã RIASEC:</span><span class="meta-val">${escapeHtml(snap.hollandCode || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Nguyện vọng ban đầu (B1):</span><span class="meta-val">${escapeHtml(snap.targetMajor || 'Chưa ghi')}</span></div>
      <div class="meta-row"><span class="meta-label">Ngành sau trao đổi:</span><span class="meta-val">${escapeHtml(snap.shiftedMajor || snap.targetMajor || 'Chưa ghi')}</span></div>
      <div class="meta-row"><span class="meta-label">Trường / Cơ sở dự kiến:</span><span class="meta-val">${escapeHtml(snap.targetSchool || 'Chưa ghi')}</span></div>
      <div class="meta-row"><span class="meta-label">Mức tự tin ban đầu:</span><span class="meta-val">${escapeHtml(snap.initialConfidence ?? '--')}/10</span></div>
    </div>

    <div class="note-box">
      <strong>Lưu ý:</strong> Thông tin học sinh nêu trong biên bản là dữ liệu tự báo cáo, cần tiếp tục đối chiếu tại Bước 3: Đối chiếu lựa chọn với dữ liệu thực tế.
    </div>

    <div class="section-title">A. Tóm tắt 4 nội dung tự báo cáo của học sinh</div>
    <div class="qa-block">
      <div class="qa-label">1. Lý do lựa chọn ngành/nghề:</div>
      <div>${escapeHtml(stmt.reasons || 'Chưa có thông tin')}</div>
    </div>
    <div class="qa-block">
      <div class="qa-label">2. Thông tin &amp; nguồn đã nêu về nghề:</div>
      <div>${escapeHtml(stmt.mentioned_info_and_sources || 'Chưa có thông tin')}</div>
    </div>
    <div class="qa-block">
      <div class="qa-label">3. Quan điểm về cơ hội việc làm:</div>
      <div>${escapeHtml(stmt.job_opportunity_view || 'Chưa có thông tin')}</div>
    </div>
    <div class="qa-block">
      <div class="qa-label">4. Sự chuẩn bị tự báo cáo:</div>
      <div>${escapeHtml(stmt.self_reported_preparation || 'Chưa có thông tin')}</div>
    </div>
    <div class="qa-block">
      <div class="qa-label">Nội dung chưa rõ / thiếu cần kiểm chứng thêm:</div>
      <div>${escapeHtml(stmt.unverified_or_missing_items || 'Không có')}</div>
      ${stmt.distress_note ? `<div style="margin-top:4px;color:#92400e;"><strong>Ghi nhận băn khoăn:</strong> ${escapeHtml(stmt.distress_note)}</div>` : ''}
    </div>

    <div class="section-title">B. Nội dung cần kiểm chứng ở Bước 3 &amp; Đề xuất tham vấn</div>
    <table class="clean-table">
      <thead>
        <tr>
          <th style="width: 36px; text-align: center;">STT</th>
          <th>Nội dung cần kiểm chứng</th>
          <th style="width: 35%;">Nguồn gợi ý tra cứu</th>
        </tr>
      </thead>
      <tbody>${questionsRows}</tbody>
    </table>
    <div style="font-size:10.5px; margin-bottom:6px;">
      <strong>Đề xuất tham vấn Mentor (Bước 4):</strong> ${escapeHtml(aiSug.mentor_consultation_suggestion || 'Không có ghi chú thêm')}
    </div>

    <div class="section-title">C. Chi tiết hội thoại đối thoại (${msgs.length} lượt)</div>
    ${transcriptHtml}

    <div class="footer-grid">
      <div>
        <div class="footer-role">Học sinh xác nhận</div>
        <div class="footer-sub">(Đã xem và xác nhận biên bản phản tư)</div>
        <div class="footer-code">${escapeHtml(rec?.student_code || 'HS')}</div>
      </div>
      <div>
        <div class="footer-role">Cố vấn / Giáo viên tiếp nhận</div>
        <div class="footer-sub">(Xác nhận lưu vết Bước 2)</div>
        <div class="footer-code">Ban Cố vấn Dự án SocraCareer</div>
      </div>
    </div>
  </div>`;
};

export const buildRealStep2RecordA4Html = (rec) => {
  const code = rec?.student_code || 'HS';
  return wrapA4Document(`Biên Bản Bước 2 - ${code}`, buildRealStep2RecordPageHtml(rec));
};

export const buildRealStep2BundleA4Html = (records = []) => {
  const total = records.length;
  const pages = records
    .map((rec, idx) => buildRealStep2RecordPageHtml(rec, `BẢN #${idx + 1}/${total}`))
    .join('');
  return wrapA4Document(`Tập Biên Bản Phản Tư Bước 2 (${total} bản thật)`, pages);
};

export const buildSampleStep2CasePageHtml = (student = {}, chatLog = null, indexLabel = '') => {
  const studentId = student?.id || chatLog?.id || 'CT_XX';
  const hasFullChat = Boolean(chatLog);
  const auditLog = IN_DEPTH_AUDIT_LOGS.find((a) => a.id === studentId) || null;
  const badgeClass = hasFullChat ? 'badge' : 'badge badge-amber';
  const badgeText = hasFullChat ? 'MẪU ĐỐI THOẠI ĐIỂN HÌNH (N=30)' : 'BIÊN BẢN TÓM TẮT DỮ LIỆU BƯỚC 2 (N=30)';

  const r1Title = sanitizeRoundTitle(chatLog?.round1?.title || 'Vòng 1: Chia sẻ nguyện vọng ban đầu');
  const r2Title = sanitizeRoundTitle(chatLog?.round2?.title || 'Vòng 2: Xem lại lý do lựa chọn & thiên hướng');
  const r3Title = sanitizeRoundTitle(chatLog?.round3?.title || 'Vòng 3: Xác định điều cần kiểm chứng thực tế');

  const auditSectionHtml = auditLog
    ? `
    <div class="section-title">D. Ghi nhận đối chiếu chuyên sâu (Bước 4)</div>
    <div class="qa-block">
      <div><strong>Nội dung hiệu chuẩn trọng tâm:</strong> ${escapeHtml(auditLog.calibration || '--')}</div>
      <div style="margin-top:3px;"><strong>Thời gian phiên:</strong> ${escapeHtml(auditLog.time || '--')} (${escapeHtml(auditLog.duration || '20 phút')})</div>
      <div style="margin-top:3px;"><strong>Cố vấn / Mentor:</strong> ${escapeHtml(auditLog.mentor || '--')}</div>
    </div>`
    : '';

  const bodySection = hasFullChat
    ? `
    <div class="section-title">Chi tiết 3 vòng đối thoại phản tư cùng AI Socrates</div>
    <div class="qa-block">
      <div class="qa-label">${escapeHtml(r1Title)}</div>
      <div class="bubble bubble-student" style="margin-bottom:0;">
        <div class="bubble-sender">${escapeHtml(chatLog.studentInitial || `Học sinh (${studentId})`)}</div>
        <div>"${escapeHtml(stripHtml(chatLog.round1?.student || ''))}"</div>
      </div>
    </div>

    <div class="qa-block">
      <div class="qa-label">${escapeHtml(r2Title)}</div>
      <div class="bubble bubble-ai">
        <div class="bubble-sender">AI Socrates</div>
        <div>${escapeHtml(stripHtml(chatLog.round2?.ai || ''))}</div>
      </div>
      <div class="bubble bubble-student" style="margin-bottom:0;">
        <div class="bubble-sender">${escapeHtml(chatLog.studentInitial || `Học sinh (${studentId})`)}</div>
        <div>"${escapeHtml(stripHtml(chatLog.round2?.student || ''))}"</div>
      </div>
    </div>

    <div class="qa-block">
      <div class="qa-label">${escapeHtml(r3Title)}</div>
      <div class="bubble bubble-ai">
        <div class="bubble-sender">AI Socrates</div>
        <div>${escapeHtml(stripHtml(chatLog.round3?.ai || ''))}</div>
      </div>
      <div class="bubble bubble-student" style="margin-bottom:0;">
        <div class="bubble-sender">${escapeHtml(chatLog.studentInitial || `Học sinh (${studentId})`)}</div>
        <div>"${escapeHtml(stripHtml(chatLog.round3?.student || ''))}"</div>
      </div>
    </div>

    <div class="highlight-box">
      <div style="font-weight:800;color:#5b21b6;margin-bottom:3px;text-transform:uppercase;font-size:10px;">
        Kết quả phản tư &amp; Điểm chuyển biến
      </div>
      <div>${escapeHtml(chatLog.turningPoint?.desc || '')}</div>
      <div style="margin-top:4px;font-weight:700;color:#0f766e;">Hướng chuyển tiếp: ${escapeHtml(chatLog.turningPoint?.action || 'Bước 3')}</div>
      ${student?.studentQuestion ? `<div style="margin-top:4px;"><strong>Câu hỏi học sinh đặt ra:</strong> "${escapeHtml(student.studentQuestion)}"</div>` : ''}
    </div>`
    : `
    <div class="section-title">A. Trích dẫn điểm chuyển biến ghi nhận tại Bước 2</div>
    <div class="highlight-box">
      <div style="font-weight:800;color:#5b21b6;margin-bottom:4px;text-transform:uppercase;font-size:10px;">
        Ghi nhận điểm chuyển biến nhận thức tại Bước 2
      </div>
      <div style="font-size:11.5px;line-height:1.55;">
        ${
          student?.turningPointQuote
            ? `"${escapeHtml(student.turningPointQuote)}"`
            : 'Nhóm nhận thức thực chất — lựa chọn ban đầu tương thích với năng lực và hoàn cảnh, không xuất hiện điểm chuyển biến đột ngột.'
        }
      </div>
    </div>

    <div class="section-title">B. Câu hỏi học sinh đặt ra mang sang Bước 3 / Bước 4</div>
    <div class="qa-block">
      <div>${escapeHtml(student?.studentQuestion || 'Chưa ghi nhận câu hỏi riêng')}</div>
    </div>

    <div class="section-title">C. Bảng đối chiếu mục tiêu &amp; phân công hỗ trợ</div>
    <table class="clean-table">
      <thead>
        <tr>
          <th style="width:36%;">Nội dung đối chiếu</th>
          <th>Thông tin ghi nhận trong hồ sơ N=30</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Nguyện vọng ban đầu (Bước 1)</strong></td><td>${escapeHtml(student?.majorT0 || student?.major || '--')}</td></tr>
        <tr><td><strong>Nguyện vọng sau đối chiếu (Bước 5)</strong></td><td>${escapeHtml(student?.majorT2 || student?.major || '--')}</td></tr>
        <tr><td><strong>Chênh lệch điểm (Bước 3)</strong></td><td>${escapeHtml(student?.deltaScore || '--')}</td></tr>
        <tr><td><strong>Mức độ tự tin (Trước → Sau)</strong></td><td>${escapeHtml(student?.conf || '--')}</td></tr>
        <tr><td><strong>Nhánh gợi ý mức hỗ trợ (Bước 4)</strong></td><td>${escapeHtml(student?.triage || '--')}</td></tr>
        <tr><td><strong>Cố vấn / Mentor phụ trách</strong></td><td>${escapeHtml(student?.assignedMentor || 'Ban Cố vấn Dự án')}</td></tr>
      </tbody>
    </table>

    ${auditSectionHtml}

    <div class="note-box" style="margin-top:8px;">
      <strong>Ghi chú minh bạch dữ liệu:</strong> Đây là biên bản tóm tắt dữ liệu tổng hợp từ hồ sơ N=30 đã lưu trên hệ thống (không chứa toàn văn từng lượt hội thoại AI Socrates).
    </div>`;

  return `
  <div class="a4-page">
    <div class="header-box">
      <div class="header-top">
        <span>SocraCareer • Phụ lục Bước 2${indexLabel ? ` • ${escapeHtml(indexLabel)}` : ''}</span>
        <span class="${badgeClass}">${badgeText}</span>
      </div>
      <h1 class="doc-title">BIÊN BẢN ĐỐI THOẠI PHẢN TƯ — BƯỚC 2: AI SOCRATES PHẢN TƯ</h1>
      <p class="doc-subtitle">Đối tượng nghiên cứu ẩn danh: ${escapeHtml(studentId)} • Nhóm Can thiệp (N=30)</p>
    </div>

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Mã HS:</span><span class="meta-val"><strong>${escapeHtml(studentId)}</strong></span></div>
      <div class="meta-row"><span class="meta-label">Khối / Học lực:</span><span class="meta-val">${escapeHtml(student?.grade || chatLog?.grade || '--')} / ${escapeHtml(student?.academicRank || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Mã RIASEC:</span><span class="meta-val">${escapeHtml(student?.riasec || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Độ lệch điểm Bước 3:</span><span class="meta-val">${escapeHtml(student?.deltaScore || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Nguyện vọng ban đầu:</span><span class="meta-val">${escapeHtml(student?.majorT0 || student?.major || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Nguyện vọng sau đối chiếu:</span><span class="meta-val">${escapeHtml(student?.majorT2 || student?.major || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Độ tự tin (Trước → Sau):</span><span class="meta-val">${escapeHtml(student?.conf || '--')}</span></div>
      <div class="meta-row"><span class="meta-label">Nhánh hỗ trợ Bước 4:</span><span class="meta-val">${escapeHtml(student?.triage || '--')}</span></div>
    </div>

    ${bodySection}

    <div class="footer-grid">
      <div>
        <div class="footer-role">Học sinh tham gia (Ẩn danh)</div>
        <div class="footer-sub">(Bảo mật danh tính theo chuẩn nghiên cứu)</div>
        <div class="footer-code">${escapeHtml(studentId)}</div>
      </div>
      <div>
        <div class="footer-role">Ban Cố vấn Dự án</div>
        <div class="footer-sub">(Xác nhận đối chiếu hồ sơ Bước 2)</div>
        <div class="footer-code">SocraCareer 2026</div>
      </div>
    </div>
  </div>`;
};

export const buildSampleStep2SingleA4Html = (studentId, cbasStudents = []) => {
  const student = cbasStudents.find((s) => s.id === studentId) || { id: studentId };
  const chatLog = SOCRATIC_CHAT_LOGS[studentId] || null;
  const pageHtml = buildSampleStep2CasePageHtml(student, chatLog);
  return wrapA4Document(`Biên Bản Bước 2 - ${studentId}`, pageHtml);
};

export const buildSampleStep2Top5A4Html = (cbasStudents = []) => {
  const topIds = ['CT_08', 'CT_02', 'CT_13', 'CT_21', 'CT_30'];
  const pages = topIds
    .map((id, idx) => {
      const student = cbasStudents.find((s) => s.id === id) || { id };
      const chatLog = SOCRATIC_CHAT_LOGS[id] || null;
      return buildSampleStep2CasePageHtml(student, chatLog, `CA ĐIỂN HÌNH #${idx + 1}/${topIds.length}`);
    })
    .join('');
  return wrapA4Document('5 Biên Bản Điển Hình Bước 2 (A4)', pages);
};

export const buildSampleStep2BundleA4Html = (cbasStudents = []) => {
  const total = cbasStudents.length;
  const pages = cbasStudents
    .map((student, idx) => {
      const chatLog = SOCRATIC_CHAT_LOGS[student.id] || null;
      return buildSampleStep2CasePageHtml(student, chatLog, `BẢN #${idx + 1}/${total}`);
    })
    .join('');
  return wrapA4Document(`Bộ ${total} Biên Bản Bước 2 Nhóm Can Thiệp (N=${total})`, pages);
};
