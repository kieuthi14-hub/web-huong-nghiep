import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import {
  RefreshCw,
  FileSpreadsheet,
  Download,
  Eye,
  Copy,
  Check,
  X,
  AlertTriangle,
  Database,
  HardDrive,
  Search,
  FileText,
  MessageSquare,
  Printer
} from 'lucide-react';
import {
  buildBlankStep2TemplateHtml,
  buildRealStep2RecordA4Html,
  buildRealStep2BundleA4Html,
  buildSampleStep2Top5A4Html,
  buildSampleStep2BundleA4Html,
  downloadHtmlFile
} from '../../utils/step2MinutesExport';

const sanitizeCsvCell = (value) => {
  if (value === null || value === undefined) return '""';
  let str = String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/^[\=\+\-\@\t\r]/.test(str)) {
    str = "'" + str;
  }
  str = str.replace(/"/g, '""');
  return `"${str}"`;
};

const formatTranscript = (messages = []) => {
  if (!Array.isArray(messages) || messages.length === 0) return '';
  return messages
    .map((m) => {
      const roleLabel = m?.role === 'model' ? 'AI Socrates' : 'Học sinh';
      const timePart = m?.time ? `[${m.time}] ` : '';
      return `${timePart}${roleLabel}: ${m?.text || ''}`;
    })
    .join('\n');
};

const formatQuestions = (questions = []) => {
  if (!Array.isArray(questions) || questions.length === 0) return '';
  return questions
    .map((q, idx) => {
      if (typeof q === 'string') return `${idx + 1}. ${q}`;
      const src = q?.suggestedSourceType ? ` (${q.suggestedSourceType})` : '';
      return `${idx + 1}. ${q?.question || ''}${src}`;
    })
    .join('\n');
};

const downloadBlob = (content, mime, filename) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const SOURCE_LABELS = {
  supabase: 'Supabase',
  local: 'Trình duyệt (Local)',
  draft: 'Bản nháp (Local)'
};

const buildSingleTxt = (rec) => {
  const snap = rec?.step1_snapshot || {};
  const stmt = rec?.confirmed_summary?.student_statements || {};
  const aiSug = rec?.confirmed_summary?.ai_suggestions_for_step3 || {};
  const msgs = Array.isArray(rec?.messages) ? rec.messages : [];
  const timeText = rec?.created_at ? new Date(rec.created_at).toLocaleString('vi-VN') : 'Chưa rõ';

  const lines = [
    '=================================================================',
    '   BIÊN BẢN ĐỐI THOẠI PHẢN TƯ BƯỚC 2 - AI SOCRATES (SOCRACAREER)',
    '=================================================================',
    `Mã bản ghi: ${rec?.record_id || ''}`,
    `Nguồn dữ liệu: ${SOURCE_LABELS[rec?._source] || rec?._source || ''}`,
    `Mã học sinh: ${rec?.student_code || ''}`,
    `Thời gian lưu: ${timeText}`,
    `Phiên bản quy trình: ${rec?.workflow_version || 'N/A'}`,
    `Trạng thái phiên: ${rec?.session_status || 'Đã lưu'}`,
    '',
    '--- THÔNG TIN BƯỚC 1 ---',
    `• Ngành mục tiêu B1: ${snap.targetMajor || 'Chưa ghi'}`,
    `• Ngành sau trao đổi: ${snap.shiftedMajor || snap.targetMajor || 'Chưa ghi'}`,
    `• Trường / Cơ sở dự kiến: ${snap.targetSchool || 'Chưa ghi'}`,
    `• Mã RIASEC: ${snap.hollandCode || 'Chưa ghi'}`,
    `• Mức tự tin B1: ${snap.initialConfidence ?? 'N/A'}/10`,
    '',
    '--- TÓM TẮT PHẢN TƯ CỦA HỌC SINH ---',
    `• Lý do chọn nghề: ${stmt.reasons || 'Chưa có thông tin'}`,
    `• Thông tin & nguồn đã nêu: ${stmt.mentioned_info_and_sources || 'Chưa có thông tin'}`,
    `• Quan điểm cơ hội việc làm: ${stmt.job_opportunity_view || 'Chưa có thông tin'}`,
    `• Sự chuẩn bị tự báo cáo: ${stmt.self_reported_preparation || 'Chưa có thông tin'}`,
    `• Nội dung chưa rõ / thiếu: ${stmt.unverified_or_missing_items || 'Không có'}`,
    `• Ghi nhận băn khoăn: ${stmt.distress_note || 'Không có'}`,
    '',
    '--- ĐỀ XUẤT KIỂM CHỨNG BƯỚC 3 & MENTOR ---',
    formatQuestions(aiSug.questions_to_verify) || 'Không có câu hỏi đề xuất',
    `• Đề xuất tham vấn Mentor: ${aiSug.mentor_consultation_suggestion || 'Không có'}`,
    '',
    `--- CHI TIẾT HỘI THOẠI (${msgs.length} lượt) ---`,
    formatTranscript(msgs) || '(Không có tin nhắn)',
    '================================================================='
  ];
  return lines.join('\n');
};

export default function Step2RecordsPanel({ cbasStudents = [] }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [printPreview, setPrintPreview] = useState(null);
  const iframeRef = useRef(null);

  const openA4Preview = (title, filename, html) => {
    setPrintPreview({ title, filename, html });
  };

  const loadStep2Records = useCallback(async () => {
    setLoading(true);
    setDbError('');
    const collected = new Map();
    const priority = { supabase: 3, local: 2, draft: 1 };

    const putRecord = (rec) => {
      if (!rec || !rec.record_id) return;
      const existing = collected.get(rec.record_id);
      if (!existing || (priority[rec._source] || 0) > (priority[existing._source] || 0)) {
        collected.set(rec.record_id, rec);
      }
    };

    try {
      if (supabase && typeof supabase.from === 'function') {
        const { data, error } = await supabase
          .from('step2_reflective_records')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          const msg = `${error.code || ''} ${error.message || ''}`;
          if (/PGRST205|404|does not exist|schema cache/i.test(msg)) {
            setDbError(
              'Bảng step2_reflective_records chưa tồn tại trên Supabase — hãy chạy file supabase_migration_step2_reflective_records.sql trong Supabase SQL Editor.'
            );
          } else {
            setDbError(`Không thể tải dữ liệu Supabase: ${error.message || 'Lỗi kết nối'}`);
          }
        } else if (Array.isArray(data)) {
          data.forEach((row) => {
            putRecord({
              ...row,
              _source: 'supabase'
            });
          });
        }
      }
    } catch (e) {
      setDbError(`Lỗi truy vấn Supabase: ${e?.message || 'Không xác định'}`);
    }

    try {
      const addLocal = (r) => {
        if (!r || !r.record_id) return;
        putRecord({
          ...r,
          created_at: r.server_timestamp || r.created_at || '',
          _source: 'local'
        });
      };

      const listRaw = localStorage.getItem('cbas_step2_v2_records');
      if (listRaw) {
        const parsedList = JSON.parse(listRaw);
        if (Array.isArray(parsedList)) {
          parsedList.forEach(addLocal);
        }
      }

      const latestRaw = localStorage.getItem('cbas_step2_v2_latest');
      if (latestRaw) {
        addLocal(JSON.parse(latestRaw));
      }

      const draftRaw = localStorage.getItem('cbas_step2_v21_draft');
      if (draftRaw) {
        const draft = JSON.parse(draftRaw);
        if (draft && Array.isArray(draft.messages) && draft.messages.length >= 2) {
          const draftId = draft.savedRecordMeta?.recordId || 'draft_local_current';
          if (!collected.has(draftId)) {
            putRecord({
              record_id: draftId,
              student_code: localStorage.getItem('cbas_student_id') || 'Bản nháp',
              workflow_version: draft.workflowVersion || '',
              session_status: 'Bản nháp chưa xác nhận lưu',
              step1_snapshot: {},
              confirmed_summary: draft.summaryDraft
                ? {
                    student_statements: {
                      reasons: draft.summaryDraft.studentReasons,
                      mentioned_info_and_sources: draft.summaryDraft.mentionedInfoAndSources,
                      job_opportunity_view: draft.summaryDraft.jobOpportunityView,
                      self_reported_preparation: draft.summaryDraft.selfReportedPreparation,
                      unverified_or_missing_items: draft.summaryDraft.unverifiedOrMissingItems,
                      distress_note: draft.summaryDraft.distressNote
                    },
                    ai_suggestions_for_step3: {
                      questions_to_verify: draft.summaryDraft.questionsForStep3,
                      mentor_consultation_suggestion: draft.summaryDraft.mentorRecommendation
                    }
                  }
                : {},
              messages: draft.messages,
              created_at: draft.updatedAt || '',
              _source: 'draft'
            });
          }
        }
      }
    } catch (e) {
      // Ignore localStorage parse errors
    }

    const sorted = Array.from(collected.values()).sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });

    setRecords(sorted);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadStep2Records();
  }, [loadStep2Records]);

  const counts = useMemo(() => {
    const supa = records.filter((r) => r._source === 'supabase').length;
    const local = records.filter((r) => r._source === 'local' || r._source === 'draft').length;
    return { supa, local };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((r) => {
      if (sourceFilter === 'supabase' && r._source !== 'supabase') return false;
      if (sourceFilter === 'local' && r._source !== 'local' && r._source !== 'draft') return false;
      if (q) {
        const code = (r.student_code || '').toLowerCase();
        const major1 = (r.step1_snapshot?.targetMajor || '').toLowerCase();
        const major2 = (r.step1_snapshot?.shiftedMajor || '').toLowerCase();
        const recId = (r.record_id || '').toLowerCase();
        if (!code.includes(q) && !major1.includes(q) && !major2.includes(q) && !recId.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [records, searchTerm, sourceFilter]);

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      setNotice('Chưa có biên bản Bước 2 nào khớp bộ lọc để xuất CSV.');
      return;
    }

    const headers = [
      'STT',
      'Mã bản ghi',
      'Nguồn dữ liệu',
      'Mã học sinh',
      'Thời gian lưu',
      'Phiên bản',
      'Trạng thái phiên',
      'Ngành mục tiêu B1',
      'Ngành sau trao đổi',
      'Trường dự kiến',
      'Mã RIASEC',
      'Tự tin B1',
      'Lý do chọn nghề',
      'Thông tin & nguồn đã nêu',
      'Quan điểm cơ hội việc làm',
      'Sự chuẩn bị tự báo cáo',
      'Nội dung chưa rõ / thiếu',
      'Ghi nhận băn khoăn',
      'Câu hỏi cần kiểm chứng B3',
      'Đề xuất tham vấn Mentor',
      'Số lượt trao đổi',
      'Toàn văn hội thoại'
    ];

    const rows = filteredRecords.map((rec, idx) => {
      const snap = rec.step1_snapshot || {};
      const stmt = rec.confirmed_summary?.student_statements || {};
      const aiSug = rec.confirmed_summary?.ai_suggestions_for_step3 || {};
      const msgs = Array.isArray(rec.messages) ? rec.messages : [];
      const timeStr = rec.created_at ? new Date(rec.created_at).toLocaleString('vi-VN') : '';

      return [
        sanitizeCsvCell(idx + 1),
        sanitizeCsvCell(rec.record_id || ''),
        sanitizeCsvCell(SOURCE_LABELS[rec._source] || rec._source || ''),
        sanitizeCsvCell(rec.student_code || ''),
        sanitizeCsvCell(timeStr),
        sanitizeCsvCell(rec.workflow_version || ''),
        sanitizeCsvCell(rec.session_status || 'Đã lưu'),
        sanitizeCsvCell(snap.targetMajor || ''),
        sanitizeCsvCell(snap.shiftedMajor || snap.targetMajor || ''),
        sanitizeCsvCell(snap.targetSchool || ''),
        sanitizeCsvCell(snap.hollandCode || ''),
        sanitizeCsvCell(snap.initialConfidence ?? ''),
        sanitizeCsvCell(stmt.reasons || ''),
        sanitizeCsvCell(stmt.mentioned_info_and_sources || ''),
        sanitizeCsvCell(stmt.job_opportunity_view || ''),
        sanitizeCsvCell(stmt.self_reported_preparation || ''),
        sanitizeCsvCell(stmt.unverified_or_missing_items || ''),
        sanitizeCsvCell(stmt.distress_note || ''),
        sanitizeCsvCell(formatQuestions(aiSug.questions_to_verify)),
        sanitizeCsvCell(aiSug.mentor_consultation_suggestion || ''),
        sanitizeCsvCell(msgs.length),
        sanitizeCsvCell(formatTranscript(msgs))
      ].join(',');
    });

    const csv = '\uFEFF' + [headers.map((h) => sanitizeCsvCell(h)).join(','), ...rows].join('\n');
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadBlob(csv, 'text/csv;charset=utf-8;', `Bien_Ban_Phan_Tu_Buoc2_${dateSlug}.csv`);
    setNotice(`Đã xuất ${filteredRecords.length} biên bản Bước 2 ra file CSV.`);
  };

  const handleExportJson = () => {
    if (filteredRecords.length === 0) {
      setNotice('Chưa có biên bản Bước 2 nào khớp bộ lọc để xuất JSON.');
      return;
    }
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadBlob(
      JSON.stringify(filteredRecords, null, 2),
      'application/json;charset=utf-8;',
      `Bien_Ban_Phan_Tu_Buoc2_${dateSlug}.json`
    );
    setNotice(`Đã xuất ${filteredRecords.length} biên bản Bước 2 ra file JSON.`);
  };

  const handleExportSampleTurningPoints = () => {
    if (!Array.isArray(cbasStudents) || cbasStudents.length === 0) {
      setNotice('Không có dữ liệu mẫu 30 Turning Points để xuất.');
      return;
    }

    const headers = [
      'STT',
      'Mã HS',
      'Khối',
      'Học lực',
      'RIASEC',
      'Ngành B1',
      'Ngành B5',
      'Điểm bẻ gãy (Turning Point)'
    ];

    const rows = cbasStudents.map((st, idx) =>
      [
        sanitizeCsvCell(idx + 1),
        sanitizeCsvCell(st.id || ''),
        sanitizeCsvCell(st.grade || ''),
        sanitizeCsvCell(st.academicRank || ''),
        sanitizeCsvCell(st.riasec || ''),
        sanitizeCsvCell(st.majorT0 || st.major || ''),
        sanitizeCsvCell(st.majorT2 || st.major || ''),
        sanitizeCsvCell(st.turningPointQuote || 'Nhóm thực chất (không bẻ gãy)')
      ].join(',')
    );

    const csv = '\uFEFF' + [headers.map((h) => sanitizeCsvCell(h)).join(','), ...rows].join('\n');
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadBlob(csv, 'text/csv;charset=utf-8;', `Tong_Hop_Buoc2_TurningPoints_N30_${dateSlug}.csv`);
    setNotice(`Đã xuất file tổng hợp ${cbasStudents.length} Turning Points mẫu.`);
  };

  const handleDownloadSingleTxt = (rec) => {
    const content = buildSingleTxt(rec);
    const code = (rec.student_code || 'HS').replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadBlob(content, 'text/plain;charset=utf-8;', `Bien_ban_Buoc2_${code}_${dateSlug}.txt`);
  };

  const handleCopyModalText = async (rec) => {
    try {
      await navigator.clipboard.writeText(buildSingleTxt(rec));
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch (e) {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="bg-white border-2 border-indigo-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <span>DỮ LIỆU PHẢN TƯ BƯỚC 2 THỰC TẾ (BIÊN BẢN AI SOCRATES)</span>
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <Database className="w-3 h-3" />
              Supabase: {counts.supa}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <HardDrive className="w-3 h-3" />
              Local/Nháp: {counts.local}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Thu thập biên bản đối thoại phản tư thật do học sinh xác nhận lưu ở Bước 2 (khác với dữ liệu minh họa N=30 phía dưới).
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadStep2Records}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Xuất CSV Bước 2</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>

          {filteredRecords.length > 0 && (
            <button
              type="button"
              onClick={() =>
                openA4Preview(
                  `Tập Biên Bản Bước 2 (${filteredRecords.length} bản thật)`,
                  `Bien_Ban_Phan_Tu_Buoc2_Ban_That_${new Date().toISOString().slice(0, 10)}.html`,
                  buildRealStep2BundleA4Html(filteredRecords)
                )
              }
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>📄 In/Tải A4 (Bản thật)</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportSampleTurningPoints}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            title="Xuất bảng 30 Turning Points mẫu nghiên cứu N=30"
          >
            <FileText className="w-3.5 h-3.5 text-purple-600" />
            <span>Xuất 30 Turning Points mẫu (CSV)</span>
          </button>
        </div>
      </div>

      {/* A4 Templates Row */}
      <div className="flex flex-wrap items-center gap-2 bg-teal-50/70 border border-teal-200 rounded-lg px-3.5 py-2.5 text-xs">
        <span className="font-extrabold text-teal-900 mr-1">Mẫu biên bản A4 (In PDF / Tải HTML):</span>
        <button
          type="button"
          onClick={() =>
            openA4Preview(
              'Mẫu Biên Bản Phản Tư Bước 2 (Trống - Chuẩn A4)',
              'Mau_Bien_Ban_Phan_Tu_Buoc2_Trong.html',
              buildBlankStep2TemplateHtml()
            )
          }
          className="px-3 py-1.5 rounded-lg bg-white hover:bg-teal-100 text-teal-900 border border-teal-300 font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
        >
          <span>📄 Mẫu biên bản trống (A4)</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openA4Preview(
              '5 Biên Bản Điển Hình Bước 2 (CT_08, CT_02, CT_13, CT_21, CT_30)',
              'Bien_Ban_Buoc2_5_Ca_Dien_Hinh.html',
              buildSampleStep2Top5A4Html(cbasStudents)
            )
          }
          className="px-3 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-300 font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
        >
          <span>📄 5 Biên bản điển hình (A4)</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openA4Preview(
              `Bộ ${cbasStudents.length} Biên Bản Bước 2 Nhóm Can Thiệp (N=${cbasStudents.length})`,
              `Bien_Ban_Buoc2_${cbasStudents.length}_HS_N${cbasStudents.length}.html`,
              buildSampleStep2BundleA4Html(cbasStudents)
            )
          }
          className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center gap-1.5 cursor-pointer transition shadow-xs"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>📄 Bộ 30 Biên bản N=30 (A4)</span>
        </button>
      </div>

      {/* Warning banner on Supabase error */}
      {dbError && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">{dbError}</div>
        </div>
      )}

      {/* Status notice */}
      {notice && (
        <div className="px-3 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs flex items-center justify-between gap-2">
          <span className="font-semibold">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-indigo-600 hover:text-indigo-900 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã HS, ngành..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white font-medium text-slate-800"
          />
        </div>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-semibold text-slate-700 cursor-pointer"
        >
          <option value="ALL">Tất cả nguồn</option>
          <option value="supabase">Supabase</option>
          <option value="local">Trình duyệt này (Local/Nháp)</option>
        </select>
      </div>

      {/* Table or Empty State */}
      {filteredRecords.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2 text-xs text-slate-600">
          <p className="font-bold text-slate-800 text-sm">Chưa có biên bản phản tư Bước 2 nào được ghi nhận.</p>
          <p className="max-w-2xl mx-auto leading-relaxed">
            Học sinh cần bấm <strong>✅ Xác nhận &amp; Lưu biên bản</strong> (hoặc <strong>⏸️ Lưu &amp; tạm dừng</strong>) ở Bước 2 để dữ liệu được lưu lại.
            Nếu học sinh làm trên máy khác khi chưa tạo bảng trên Supabase, dữ liệu hiện chỉ nằm trên trình duyệt đó — học sinh có thể bấm <strong>Sao chép</strong> hoặc <strong>Tải .txt</strong> trực tiếp trên trang Bước 2.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10.5px]">
                <th className="p-2.5">Mã HS</th>
                <th className="p-2.5">Ngành mục tiêu</th>
                <th className="p-2.5">Nguồn</th>
                <th className="p-2.5">Trạng thái</th>
                <th className="p-2.5">Thời gian</th>
                <th className="p-2.5 text-center">Số tin nhắn</th>
                <th className="p-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => {
                const snap = rec.step1_snapshot || {};
                const major = snap.shiftedMajor || snap.targetMajor || 'Chưa ghi nhận';
                const msgsCount = Array.isArray(rec.messages) ? rec.messages.length : 0;
                const timeStr = rec.created_at ? new Date(rec.created_at).toLocaleString('vi-VN') : '--';
                return (
                  <tr key={rec.record_id} className="hover:bg-slate-50/80 transition">
                    <td className="p-2.5 font-mono font-bold text-indigo-700">
                      {rec.student_code || 'HS'}
                    </td>
                    <td className="p-2.5 font-semibold text-slate-800 max-w-[220px] truncate" title={major}>
                      {major}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                          rec._source === 'supabase'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : rec._source === 'local'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {SOURCE_LABELS[rec._source] || rec._source}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-600">{rec.session_status || 'Đã lưu biên bản'}</td>
                    <td className="p-2.5 text-slate-500 whitespace-nowrap">{timeStr}</td>
                    <td className="p-2.5 text-center font-mono font-bold text-slate-700">{msgsCount}</td>
                    <td className="p-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCopiedId(false);
                            setSelectedRecord(rec);
                          }}
                          className="px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Xem</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openA4Preview(
                              `Biên Bản Bước 2 — ${rec.student_code || 'HS'}`,
                              `Bien_Ban_Buoc2_${(rec.student_code || 'HS').replace(/[^a-zA-Z0-9_-]/g, '_')}.html`,
                              buildRealStep2RecordA4Html(rec)
                            )
                          }
                          className="px-2.5 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Biên bản A4</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleTxt(rec)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Tải .txt</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h4 className="font-black text-sm text-slate-900">
                  Biên Bản Phản Tư Bước 2 — {selectedRecord.student_code || 'HS'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {selectedRecord.record_id} • {SOURCE_LABELS[selectedRecord._source] || selectedRecord._source}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyModalText(selectedRecord)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId ? 'Đã chép' : 'Sao chép'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openA4Preview(
                      `Biên Bản Bước 2 — ${selectedRecord.student_code || 'HS'}`,
                      `Bien_Ban_Buoc2_${(selectedRecord.student_code || 'HS').replace(/[^a-zA-Z0-9_-]/g, '_')}.html`,
                      buildRealStep2RecordA4Html(selectedRecord)
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Biên bản A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingleTxt(selectedRecord)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải .txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Step 1 snapshot */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 font-semibold">Ngành mục tiêu B1:</span>{' '}
                  <strong>{selectedRecord.step1_snapshot?.targetMajor || 'Chưa ghi'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Ngành sau trao đổi:</span>{' '}
                  <strong>
                    {selectedRecord.step1_snapshot?.shiftedMajor || selectedRecord.step1_snapshot?.targetMajor || 'Chưa ghi'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Trường dự kiến:</span>{' '}
                  <strong>{selectedRecord.step1_snapshot?.targetSchool || 'Chưa ghi'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">RIASEC / Tự tin B1:</span>{' '}
                  <strong>
                    {selectedRecord.step1_snapshot?.hollandCode || '--'} ({selectedRecord.step1_snapshot?.initialConfidence ?? '--'}/10)
                  </strong>
                </div>
              </div>

              {/* Confirmed summary */}
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-1.5 leading-relaxed">
                <h5 className="font-extrabold text-indigo-900 uppercase text-[11px]">
                  Tóm Tắt Phản Tư &amp; Đề Xuất Kiểm Chứng Bước 3
                </h5>
                <p>
                  <strong>Lý do chọn nghề:</strong>{' '}
                  {selectedRecord.confirmed_summary?.student_statements?.reasons || 'Chưa có thông tin'}
                </p>
                <p>
                  <strong>Thông tin &amp; nguồn đã nêu:</strong>{' '}
                  {selectedRecord.confirmed_summary?.student_statements?.mentioned_info_and_sources || 'Chưa có thông tin'}
                </p>
                <p>
                  <strong>Quan điểm cơ hội việc làm:</strong>{' '}
                  {selectedRecord.confirmed_summary?.student_statements?.job_opportunity_view || 'Chưa có thông tin'}
                </p>
                <p>
                  <strong>Sự chuẩn bị tự báo cáo:</strong>{' '}
                  {selectedRecord.confirmed_summary?.student_statements?.self_reported_preparation || 'Chưa có thông tin'}
                </p>
                <p>
                  <strong>Nội dung chưa rõ / thiếu:</strong>{' '}
                  {selectedRecord.confirmed_summary?.student_statements?.unverified_or_missing_items || 'Không có'}
                </p>
                {selectedRecord.confirmed_summary?.student_statements?.distress_note && (
                  <p className="text-amber-800">
                    <strong>Ghi nhận băn khoăn:</strong>{' '}
                    {selectedRecord.confirmed_summary.student_statements.distress_note}
                  </p>
                )}
                {Array.isArray(selectedRecord.confirmed_summary?.ai_suggestions_for_step3?.questions_to_verify) &&
                  selectedRecord.confirmed_summary.ai_suggestions_for_step3.questions_to_verify.length > 0 && (
                    <div className="pt-1">
                      <strong>Câu hỏi cần kiểm chứng Bước 3:</strong>
                      <ul className="list-disc pl-5 mt-0.5 space-y-0.5">
                        {selectedRecord.confirmed_summary.ai_suggestions_for_step3.questions_to_verify.map((q, i) => (
                          <li key={q?.id || i}>
                            {typeof q === 'string' ? q : q?.question}
                            {q?.suggestedSourceType ? ` (${q.suggestedSourceType})` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                {selectedRecord.confirmed_summary?.ai_suggestions_for_step3?.mentor_consultation_suggestion && (
                  <p>
                    <strong>Đề xuất tham vấn Mentor:</strong>{' '}
                    {selectedRecord.confirmed_summary.ai_suggestions_for_step3.mentor_consultation_suggestion}
                  </p>
                )}
              </div>

              {/* Full messages */}
              <div className="space-y-2">
                <h5 className="font-extrabold text-slate-700 uppercase text-[11px]">
                  Toàn Văn Hội Thoại ({Array.isArray(selectedRecord.messages) ? selectedRecord.messages.length : 0} lượt)
                </h5>
                <div className="space-y-2 max-h-72 overflow-y-auto p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {Array.isArray(selectedRecord.messages) && selectedRecord.messages.length > 0 ? (
                    selectedRecord.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border leading-relaxed ${
                          m?.role === 'model'
                            ? 'bg-white border-slate-200 text-slate-800'
                            : 'bg-teal-50 border-teal-200 text-teal-950'
                        }`}
                      >
                        <div className="font-bold text-[10.5px] mb-0.5 text-slate-500">
                          {m?.role === 'model' ? '🤖 AI Socrates' : '🧑‍🎓 Học sinh'} {m?.time ? `(${m.time})` : ''}
                        </div>
                        <div className="whitespace-pre-wrap">{m?.text || ''}</div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 italic">Không có tin nhắn chi tiết.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* A4 Print / HTML Preview Modal */}
      {printPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPrintPreview(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-slate-800 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-400" />
                <span>{printPreview.title}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    iframeRef.current?.contentWindow?.focus();
                    iframeRef.current?.contentWindow?.print();
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>🖨️ In / Lưu PDF (A4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadHtmlFile(printPreview.html, printPreview.filename)}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-teal-300 border border-teal-500/30 font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>💾 Tải file HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreview(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold cursor-pointer transition"
                >
                  Đóng
                </button>
              </div>
            </div>
            <iframe
              ref={iframeRef}
              title={printPreview.title}
              srcDoc={printPreview.html}
              className="w-full h-[78vh] bg-slate-200 border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
