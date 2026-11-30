import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { 
  AlertTriangle, 
  CheckCircle2, 
  School, 
  Scissors, 
  DollarSign, 
  Clock, 
  Building2, 
  FileCheck, 
  TrendingUp, 
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Search,
  Calendar,
  HelpCircle,
  BookOpen,
  Briefcase
} from 'lucide-react';

export default function Step3VocationalVerification({ profile, onComplete }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Đọc dữ liệu mỏ neo hoặc hồ sơ nếu không truyền trực tiếp qua props
  const initialBudget = profile?.family_budget_limit || (() => {
    try {
      const raw = localStorage.getItem("cbas_anchor_data") || localStorage.getItem("userAnchorData");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.family_budget_limit) return parseFloat(parsed.family_budget_limit);
        if (parsed.familyBudget) return parseFloat(parsed.familyBudget);
      }
    } catch (e) {}
    return 20.0;
  })();

  const fallbackMajorName = (profile?.target_career || profile?.targetMajor || 'Học nghề thực hành').trim();
  const fallbackSchoolName = (profile?.target_university || profile?.targetSchool || '').trim();

  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem('cbas_step3_vocational');
      if (saved) {
        const p = JSON.parse(saved);
        return {
          trainingType: p.trainingType || 'formal',
          academyName: p.academyName || fallbackSchoolName || '',
          targetMajor: p.targetMajor || fallbackMajorName || '',
          admissionMethod: p.admissionMethod || 'Xét học bạ THCS/THPT',
          admissionCriteria: p.admissionCriteria || 'Tốt nghiệp THPT / THCS & đủ sức khỏe',
          lookupSource1: p.lookupSource1 || '',
          lookupDate1: p.lookupDate1 || new Date().toISOString().slice(0, 10),
          noInfo1: Boolean(p.noInfo1),
          admissionReflection: p.admissionReflection || '',

          vocationalRequirement1: p.vocationalRequirement1 || '',
          vocationalRequirement2: p.vocationalRequirement2 || '',
          vocationalDifficulty: p.vocationalDifficulty || '',
          lookupSource2: p.lookupSource2 || '',
          lookupDate2: p.lookupDate2 || new Date().toISOString().slice(0, 10),
          noInfo2: Boolean(p.noInfo2),
          skillsReflection: p.skillsReflection || '',

          trainingDuration: p.trainingDuration || '6 tháng',
          tuitionFee: p.tuitionFee || '',
          toolkitCost: p.toolkitCost || '',
          livingCost6Months: p.livingCost6Months || '',
          financialFeasibility: p.financialFeasibility || 'CAN_MANAGE',
          lookupSource3: p.lookupSource3 || '',
          lookupDate3: p.lookupDate3 || new Date().toISOString().slice(0, 10),
          noInfo3: Boolean(p.noInfo3),
          financialReflection: p.financialReflection || '',

          weeksUntilRealHaircut: p.weeksUntilRealHaircut || '',
          hasWrittenContract: Boolean(p.hasWrittenContract),
          freeRetrainingIfFailed: Boolean(p.freeRetrainingIfFailed),

          targetJobRole: p.targetJobRole || '',
          jobRequirement1: p.jobRequirement1 || '',
          jobRequirement2: p.jobRequirement2 || '',
          startingSalary: p.startingSalary || '',
          experienceYearsBeforeOpening: p.experienceYearsBeforeOpening || '',
          startupBudgetEstimate: p.startupBudgetEstimate || '',
          hasSurveyedCompetitors: Boolean(p.hasSurveyedCompetitors),
          lookupSource4: p.lookupSource4 || '',
          lookupDate4: p.lookupDate4 || new Date().toISOString().slice(0, 10),
          noInfo4: Boolean(p.noInfo4),
          jobReflection: p.jobReflection || '',

          understoodMore: p.understoodMore || '',
          mentorQuestionsText: p.mentorQuestionsText || ''
        };
      }
    } catch (e) {}
    return {
      trainingType: 'formal',
      academyName: fallbackSchoolName || '',
      targetMajor: fallbackMajorName || '',
      admissionMethod: 'Xét tuyển học bạ',
      admissionCriteria: 'Tốt nghiệp THPT / THCS & đủ sức khỏe',
      lookupSource1: '',
      lookupDate1: new Date().toISOString().slice(0, 10),
      noInfo1: false,
      admissionReflection: '',

      vocationalRequirement1: '',
      vocationalRequirement2: '',
      vocationalDifficulty: '',
      lookupSource2: '',
      lookupDate2: new Date().toISOString().slice(0, 10),
      noInfo2: false,
      skillsReflection: '',

      trainingDuration: '1 năm',
      tuitionFee: '',
      toolkitCost: '',
      livingCost6Months: '',
      financialFeasibility: 'CAN_MANAGE',
      lookupSource3: '',
      lookupDate3: new Date().toISOString().slice(0, 10),
      noInfo3: false,
      financialReflection: '',

      weeksUntilRealHaircut: '',
      hasWrittenContract: false,
      freeRetrainingIfFailed: false,

      targetJobRole: '',
      jobRequirement1: '',
      jobRequirement2: '',
      startingSalary: '',
      experienceYearsBeforeOpening: '',
      startupBudgetEstimate: '',
      hasSurveyedCompetitors: false,
      lookupSource4: '',
      lookupDate4: new Date().toISOString().slice(0, 10),
      noInfo4: false,
      jobReflection: '',

      understoodMore: '',
      mentorQuestionsText: ''
    };
  });

  const [warnings, setWarnings] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFormal = data.trainingType === 'formal';
  const trainingTypeLabel = isFormal 
    ? 'Trường Cao đẳng/Trung cấp chính quy' 
    : 'Cơ sở đào tạo tư nhân/Salon';

  // Tính toán chi phí Giai đoạn 1 & thâm hụt tài chính
  const tuition = parseFloat(data.tuitionFee || 0);
  const toolkit = parseFloat(data.toolkitCost || 0);
  const living = parseFloat(data.livingCost6Months || 0);
  const totalPhase1Cost = tuition + toolkit + living;
  const userSavings = initialBudget;
  const deficit = totalPhase1Cost - userSavings;
  const hasDeficit = deficit > 0;

  const handleVerify = async () => {
    let currentWarnings = [];

    // Kiểm tra điền thiếu thông tin cơ bản
    if (!data.academyName.trim()) {
      currentWarnings.push('⚠️ Vui lòng nhập tên trường hoặc cơ sở đào tạo nghề.');
    }
    if (!data.tuitionFee || !data.toolkitCost || !data.livingCost6Months) {
      currentWarnings.push('⚠️ Vui lòng nhập đầy đủ chi phí: Học phí, Đồ nghề/giáo trình và Sinh hoạt phí.');
    }
    if (!data.weeksUntilRealHaircut) {
      currentWarnings.push('⚠️ Vui lòng nhập thời gian bắt đầu thực hành xưởng/mẫu thật.');
    }

    // 1. Kiểm toán chi phí đào tạo giai đoạn 1 & thâm hụt
    if (totalPhase1Cost > userSavings) {
      currentWarnings.push(
        `🚨 CẢNH BÁO THÂM HỤT TÀI CHÍNH: Tổng chi phí là ${totalPhase1Cost.toFixed(1)} triệu, vượt ${deficit.toFixed(1)} triệu so với khả năng gia đình (${userSavings} triệu). Cần có phương án hỗ trợ hoặc giãn tiến độ đóng phí!`
      );
    }

    // 2. Kiểm tra tính pháp lý của thỏa thuận đào tạo
    if (!data.hasWrittenContract) {
      currentWarnings.push(
        isFormal 
          ? `🚨 BÁO ĐỘNG PHÁP LÝ: Trường chính quy bắt buộc phải có Giấy báo trúng tuyển / Hợp đồng đào tạo bằng văn bản!`
          : `🚨 BÁO ĐỘNG RỦI RO: Thỏa thuận miệng tiềm ẩn nguy cơ bị cơ sở tận dụng làm phụ việc mà không truyền nghề lõi. BẮT BUỘC phải có Hợp đồng bằng văn bản!`
      );
    }

    // 3. Kiểm tra tiến độ thực hành lâm sàng nghề
    if (parseInt(data.weeksUntilRealHaircut || 0) > 8) {
      currentWarnings.push(
        '⚠️ CẢNH BÁO TIẾN ĐỘ THỰC HÀNH: Thời gian chờ thực hành quá muộn (> 8 tuần). Cần kiểm tra kỹ phân bổ giờ lý thuyết và thực hành!'
      );
    }

    // 4. Kiểm tra kỳ vọng lương khởi điểm
    const startingSalaryNum = parseFloat(data.startingSalary || 0);
    if (startingSalaryNum > 10.0) {
      currentWarnings.push(
        `⚠️ CẢNH BÁO MỨC LƯƠNG KHỞI ĐIỂM: Mức lương dự kiến ${startingSalaryNum} triệu/tháng là khá cao đối với người mới bắt đầu. Cần kiểm chứng thực tế cùng mentor.`
      );
    }

    setWarnings(currentWarnings);

    if (data.academyName.trim()) {
      setIsSubmitting(true);

      const verifiedResult = {
        trainingType: data.trainingType,
        trainingTypeLabel,
        academyName: data.academyName.trim(),
        targetMajor: data.targetMajor || fallbackMajorName,
        tuitionFee: tuition,
        toolkitCost: toolkit,
        livingCost6Months: living,
        totalPhase1Cost,
        userSavings,
        deficit: hasDeficit ? parseFloat(deficit.toFixed(1)) : 0,
        weeksUntilRealHaircut: data.weeksUntilRealHaircut,
        hasWrittenContract: data.hasWrittenContract,
        freeRetrainingIfFailed: data.freeRetrainingIfFailed,
        startingSalary: startingSalaryNum,
        experienceYearsBeforeOpening: data.experienceYearsBeforeOpening,
        startupBudgetEstimate: parseFloat(data.startupBudgetEstimate || 0),
        hasSurveyedCompetitors: data.hasSurveyedCompetitors,
        financialFeasibility: data.financialFeasibility,
        understoodMore: data.understoodMore,
        mentorQuestionsText: data.mentorQuestionsText,
        verified: true,
        status: 'VOCATIONAL_CALIBRATED',
        timestamp: new Date().toISOString()
      };

      // Bản tóm tắt hồ sơ đối chất nghề chuẩn
      const profileSummary = [
        `[HỒ SƠ ĐỐI CHIẾU HỌC NGHỀ THỰC HÀNH - BƯỚC 3]`,
        `1. Điều kiện xét tuyển: ${verifiedResult.academyName} | Ngành: ${verifiedResult.targetMajor} | Phương thức: ${data.admissionMethod}`,
        `2. Yêu cầu học & làm nghề: Yêu cầu 1: ${data.vocationalRequirement1 || 'Kỹ năng tay nghề'} | Khó khăn: ${data.vocationalDifficulty || 'Áp lực rèn luyện'}`,
        `3. Chi phí học tập: Học phí ${verifiedResult.tuitionFee}tr + Đồ nghề ${verifiedResult.toolkitCost}tr + Sinh hoạt ${verifiedResult.livingCost6Months}tr = Tổng ${verifiedResult.totalPhase1Cost.toFixed(1)}tr (Vốn gia đình: ${userSavings}tr | ${hasDeficit ? `Thâm hụt: -${deficit.toFixed(1)}tr` : `Đủ vốn, dư +${Math.abs(deficit).toFixed(1)}tr`})`,
        `4. Cơ hội việc làm: Vị trí: ${data.targetJobRole || 'Kỹ thuật viên'} | Lương khởi điểm: ${verifiedResult.startingSalary}tr/tháng | Hợp đồng văn bản: ${verifiedResult.hasWrittenContract ? 'Có' : 'Chưa có'}`,
        `• Câu hỏi gửi Mentor: "${data.mentorQuestionsText || 'Cần thêm thông tin thị trường nghề'}"`
      ].join('\n');

      const step3Evidence = {
        cutoff_score: isFormal 
          ? 'Xét tuyển học bạ / tốt nghiệp THPT' 
          : 'Học nghề thực hành (Tuyển thẳng / Đăng ký)',
        tuition: `${verifiedResult.tuitionFee} triệu (Tổng GĐ1: ${verifiedResult.totalPhase1Cost.toFixed(1)} triệu)`,
        employment_rate: `Lương khởi điểm: ${verifiedResult.startingSalary} tr/tháng | Thời gian tích lũy: ${verifiedResult.experienceYearsBeforeOpening || '1-2 năm'}`,
        vocational: verifiedResult,
        triage: {
          reflectionText: profileSummary,
          pathway: 'vocational',
          triage_code: hasDeficit ? 'PHAN_LUONG_1' : 'PHAN_LUONG_2'
        },
        timestamp: new Date().toLocaleString(),
        verified_at: new Date().toISOString()
      };

      // 1. Lưu vào LocalStorage
      try {
        localStorage.setItem("cbas_step3_vocational", JSON.stringify(verifiedResult));
        localStorage.setItem("cbas_step3_evidence", JSON.stringify(step3Evidence));
        localStorage.setItem("cbas_step3_reflection", profileSummary);
        localStorage.setItem("career_evidence_task", JSON.stringify({
          cutoffScores: step3Evidence.cutoff_score,
          tuitionFees: step3Evidence.tuition,
          admissionQuota: step3Evidence.employment_rate,
          completedAt: step3Evidence.timestamp
        }));
        localStorage.setItem("cbas_step3_triage", JSON.stringify({
          triageResult: hasDeficit ? 'In-depth (20 phút)' : 'Fast-track (10 phút)',
          triage_code: hasDeficit ? 'PHAN_LUONG_1' : 'PHAN_LUONG_2',
          pathway: 'vocational',
          targetMajor: verifiedResult.targetMajor,
          targetSchool: verifiedResult.academyName,
          reflectionText: profileSummary,
          vocationalData: verifiedResult
        }));
        localStorage.setItem('cbas_step4_active_stage', '4A');
        localStorage.setItem('cbas_step4_active_triage', hasDeficit ? 'PHAN_LUONG_1' : 'PHAN_LUONG_2');
      } catch (e) {
        console.warn('Lỗi ghi LocalStorage:', e);
      }

      // 2. Lưu trực tiếp vào Supabase
      try {
        let activeUserId = user?.id;
        if (!activeUserId) {
          const { data: authData } = await supabase.auth.getUser();
          activeUserId = authData?.user?.id;
        }

        if (activeUserId) {
          await supabase.from('metacognitive_matrix').insert([
            {
              student_id: activeUserId,
              target_major: verifiedResult.targetMajor,
              evidence: profileSummary,
              verified_sources: `Thẩm định ${trainingTypeLabel}`,
              risk_analysis: hasDeficit 
                ? `Cảnh báo thâm hụt tài chính -${deficit.toFixed(1)} triệu VNĐ. Cần trao đổi phương án giãn tiến độ nộp phí.` 
                : 'Ngân sách học tập cân đối an toàn trong hạn mức vốn của gia đình.',
              bias_check: 'Đối chiếu 4 nội dung nghề nghiệp thực tế với dữ liệu thị trường.',
              detected_bias: 'DEBIASED_SYSTEM_2',
              final_decision: 'VOCATIONAL_CALIBRATED'
            }
          ]);
        }
      } catch (dbErr) {
        console.warn('Lỗi ghi Supabase Bước 3 (Vocational):', dbErr);
      }

      setIsSuccess(true);
      setIsSubmitting(false);

      // 3. Tự động điều hướng sang Bước 4 (Tham vấn 1-1)
      setTimeout(() => {
        if (typeof onComplete === 'function') {
          onComplete(verifiedResult);
        } else {
          navigate('/student/booking');
        }
      }, 700);
    }
  };

  return (
    <div className="p-6 bg-slate-900 text-white rounded-2xl max-w-3xl mx-auto shadow-2xl border border-amber-500/30 transition-all space-y-6">
      {/* Header Phân hệ */}
      <div>
        <div className="flex items-center space-x-2.5 mb-2">
          <span className="px-2.5 py-1 bg-amber-500 text-slate-950 text-xs font-black rounded uppercase tracking-wide">
            PHÂN HỆ HỌC NGHỀ THỰC HÀNH
          </span>
          <h2 className="text-xl font-bold text-amber-400">BƯỚC 3: ĐỐI CHIẾU LỰA CHỌN VỚI DỮ LIỆU THỰC TẾ</h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Đối chiếu 4 nội dung cốt lõi: Điều kiện xét tuyển, Yêu cầu học & làm nghề, Chi phí học tập và Cơ hội việc làm để chuẩn bị cho buổi tham vấn 1-1 cùng Mentor.
        </p>
      </div>

      {/* LỰA CHỌN LOẠI HÌNH ĐÀO TẠO NGHỀ */}
      <div className="p-4 bg-slate-800/90 rounded-xl border border-slate-700 space-y-3">
        <label className="block text-xs font-bold text-cyan-400 uppercase tracking-wider">
          🎯 Chọn Loại Hình Đào Tạo Nghề:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setData({ ...data, trainingType: 'formal' })}
            className={`flex items-start space-x-3 p-3 rounded-lg border text-left transition-all cursor-pointer ${
              isFormal 
                ? 'bg-amber-500/15 border-amber-400 text-amber-200 ring-2 ring-amber-400/40' 
                : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <School className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isFormal ? 'text-amber-400' : 'text-slate-500'}`} />
            <div>
              <div className="font-bold text-sm text-white">Trường Cao đẳng / Trung cấp chính quy</div>
              <div className="text-xs text-slate-400 mt-0.5">Bằng chính quy • Học phí theo kỳ • Xét tốt nghiệp THPT/học bạ</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setData({ ...data, trainingType: 'private' })}
            className={`flex items-start space-x-3 p-3 rounded-lg border text-left transition-all cursor-pointer ${
              !isFormal 
                ? 'bg-amber-500/15 border-amber-400 text-amber-200 ring-2 ring-amber-400/40' 
                : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <Scissors className={`w-5 h-5 flex-shrink-0 mt-0.5 ${!isFormal ? 'text-amber-400' : 'text-slate-500'}`} />
            <div>
              <div className="font-bold text-sm text-white">Cơ sở đào tạo tư nhân / Salon</div>
              <div className="text-xs text-slate-400 mt-0.5">Truyền nghề thực hành • Học việc tại chỗ • Yêu cầu hợp đồng tay nghề</div>
            </div>
          </button>
        </div>
      </div>

      {/* =========================================================================
          PHẦN 1: ĐIỀU KIỆN XÉT TUYỂN
          ========================================================================= */}
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
            <School className="w-4 h-4 text-amber-400" />
            <span>1. Điều Kiện Xét Tuyển / Tuyển Sinh</span>
          </h3>
          <span className="text-xs text-slate-400">Trường, ngành & tiêu chuẩn đầu vào</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Tên trường hoặc Cơ sở đào tạo nghề: <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-amber-400 focus:outline-none"
              placeholder={isFormal ? "VD: Cao đẳng Nghề Kỹ thuật Công nghệ..." : "VD: Viện tóc Barber Academy, Seoul Spa..."}
              value={data.academyName}
              onChange={(e) => setData({ ...data, academyName: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Ngành hoặc Nghề đào tạo cụ thể: <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-amber-400 focus:outline-none"
              placeholder="VD: Tạo mẫu tóc, Kỹ thuật ô tô, Làm bánh Á-Âu..."
              value={data.targetMajor}
              onChange={(e) => setData({ ...data, targetMajor: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Phương thức xét tuyển / tuyển sinh:</label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-amber-400 focus:outline-none"
              placeholder="VD: Xét học bạ THPT, tốt nghiệp THCS, đăng ký trực tiếp..."
              value={data.admissionMethod}
              onChange={(e) => setData({ ...data, admissionMethod: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Điều kiện trúng tuyển / yêu cầu đầu vào:</label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-amber-400 focus:outline-none"
              placeholder="VD: Tốt nghiệp THPT, đủ sức khỏe, phỏng vấn năng khiếu..."
              value={data.admissionCriteria}
              onChange={(e) => setData({ ...data, admissionCriteria: e.target.value })}
            />
          </div>
        </div>

        {/* Ô ghi nguồn & ngày tra cứu */}
        <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-amber-400" />
              Nguồn và ngày tra cứu thông tin tuyển sinh:
            </span>
            <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={data.noInfo1}
                onChange={(e) => setData({ ...data, noInfo1: e.target.checked })}
                className="rounded bg-slate-800 border-slate-600 text-amber-500"
              />
              <span className="text-[11px]">Chưa tìm được thông tin</span>
            </label>
          </div>
          {!data.noInfo1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                placeholder="Nguồn (Website trường, thông báo tuyển sinh...)"
                className="sm:col-span-2 bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupSource1}
                onChange={(e) => setData({ ...data, lookupSource1: e.target.value })}
              />
              <input
                type="date"
                className="bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupDate1}
                onChange={(e) => setData({ ...data, lookupDate1: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* Câu hỏi đối chiếu Phần 1 */}
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg space-y-1.5">
          <label className="block text-xs font-bold text-amber-300">
            ❓ Câu hỏi đối chiếu: Em đã đáp ứng điều kiện nào, còn cần chuẩn bị thêm điều gì?
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-xs focus:border-amber-400 focus:outline-none"
            placeholder="Ghi lại nhận định của em về khả năng đáp ứng điều kiện xét tuyển..."
            value={data.admissionReflection}
            onChange={(e) => setData({ ...data, admissionReflection: e.target.value })}
          />
        </div>
      </div>

      {/* =========================================================================
          PHẦN 2: YÊU CẦU HỌC TẬP VÀ CÔNG VIỆC
          ========================================================================= */}
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-teal-400" />
            <span>2. Yêu Cầu Học Tập Và Công Việc</span>
          </h3>
          <span className="text-xs text-slate-400">Kỹ năng thực hành & khó khăn thực tế</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Yêu cầu quan trọng 1 khi học và làm nghề:
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-teal-400 focus:outline-none"
              placeholder="VD: Khéo tay, tư duy thẩm mỹ, cẩn thận tỉ mỉ..."
              value={data.vocationalRequirement1}
              onChange={(e) => setData({ ...data, vocationalRequirement1: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Yêu cầu quan trọng 2 khi học và làm nghề:
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-teal-400 focus:outline-none"
              placeholder="VD: Kỹ năng giao tiếp khách hàng, khả năng chịu áp lực..."
              value={data.vocationalRequirement2}
              onChange={(e) => setData({ ...data, vocationalRequirement2: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Một khó khăn thực tế của việc học hoặc làm nghề này:
          </label>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-teal-400 focus:outline-none"
            placeholder="VD: Phải đứng liên tục nhiều giờ, tiếp xúc hóa chất, ca kíp muộn..."
            value={data.vocationalDifficulty}
            onChange={(e) => setData({ ...data, vocationalDifficulty: e.target.value })}
          />
        </div>

        {/* Tiến độ thực hành & Hợp đồng */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Sau bao nhiêu tuần học viên được tự tay thực hành xưởng/mẫu thật?
            </label>
            <input
              type="number"
              min="1"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-sm focus:border-teal-400 focus:outline-none"
              placeholder="VD: 4 (nếu quá 8 tuần là bất thường)"
              value={data.weeksUntilRealHaircut}
              onChange={(e) => setData({ ...data, weeksUntilRealHaircut: e.target.value })}
            />
          </div>

          <div className="space-y-2 pt-5">
            <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={data.hasWrittenContract}
                onChange={(e) => setData({ ...data, hasWrittenContract: e.target.checked })}
                className="rounded bg-slate-900 border-slate-600 text-teal-500"
              />
              <span>Có Hợp đồng đào tạo / Giấy cam kết bằng VĂN BẢN</span>
            </label>
            <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={data.freeRetrainingIfFailed}
                onChange={(e) => setData({ ...data, freeRetrainingIfFailed: e.target.checked })}
                className="rounded bg-slate-900 border-slate-600 text-teal-500"
              />
              <span>Cam kết đào tạo lại miễn phí nếu chưa vững tay nghề</span>
            </label>
          </div>
        </div>

        {/* Ô ghi nguồn & ngày tra cứu */}
        <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-teal-400" />
              Nguồn và ngày tra cứu yêu cầu nghề:
            </span>
            <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={data.noInfo2}
                onChange={(e) => setData({ ...data, noInfo2: e.target.checked })}
                className="rounded bg-slate-800 border-slate-600 text-teal-500"
              />
              <span className="text-[11px]">Chưa tìm được thông tin</span>
            </label>
          </div>
          {!data.noInfo2 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                placeholder="Nguồn (Hỏi thợ đi trước, tin tuyển dụng, video nghề...)"
                className="sm:col-span-2 bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupSource2}
                onChange={(e) => setData({ ...data, lookupSource2: e.target.value })}
              />
              <input
                type="date"
                className="bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupDate2}
                onChange={(e) => setData({ ...data, lookupDate2: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* Câu hỏi đối chiếu Phần 2 */}
        <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-lg space-y-1.5">
          <label className="block text-xs font-bold text-teal-300">
            ❓ Câu hỏi đối chiếu: Em có điểm mạnh hoặc trải nghiệm nào phù hợp với các yêu cầu trên? Em cần rèn luyện thêm điều gì?
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-xs focus:border-teal-400 focus:outline-none"
            placeholder="Ghi lại điểm mạnh của bản thân và điều cần rèn luyện..."
            value={data.skillsReflection}
            onChange={(e) => setData({ ...data, skillsReflection: e.target.value })}
          />
        </div>
      </div>

      {/* =========================================================================
          PHẦN 3: CHI PHÍ HỌC TẬP
          ========================================================================= */}
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span>3. Chi Phí Học Tập & Sinh Hoạt</span>
          </h3>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300">Đơn vị: Triệu VNĐ</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Thời gian đào tạo & Học phí:
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="VD: 15 (triệu)"
              value={data.tuitionFee}
              onChange={(e) => setData({ ...data, tuitionFee: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Mua đồ nghề / vật tư thực hành:
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="VD: 5 (triệu)"
              value={data.toolkitCost}
              onChange={(e) => setData({ ...data, toolkitCost: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Chi phí sinh hoạt dự kiến:
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="VD: 12 (triệu / 6 tháng)"
              value={data.livingCost6Months}
              onChange={(e) => setData({ ...data, livingCost6Months: e.target.value })}
            />
          </div>
        </div>

        {/* 4 mức khả năng đáp ứng */}
        <div>
          <label className="block text-xs text-slate-400 mb-2 font-semibold">
            Khả năng đáp ứng chi phí của gia đình:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'CAN_MANAGE', label: 'Có thể đáp ứng' },
              { id: 'NEED_SUPPORT', label: 'Cần hỗ trợ' },
              { id: 'NEED_FAMILY_TALK', label: 'Cần trao đổi với gia đình' },
              { id: 'UNCLEAR', label: 'Chưa rõ' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setData({ ...data, financialFeasibility: opt.id })}
                className={`p-2 rounded-lg text-xs font-bold border transition cursor-pointer text-center ${
                  data.financialFeasibility === opt.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 ring-1 ring-emerald-400'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Thâm hụt tài chính cảnh báo */}
        {hasDeficit && (
          <div className="p-3 rounded-lg bg-red-950/80 border border-red-500 text-xs text-red-200">
            ⚠️ <strong>Cảnh báo thâm hụt:</strong> Tổng chi phí ({totalPhase1Cost.toFixed(1)} triệu) vượt hạn mức gia đình ({userSavings} triệu) là -{deficit.toFixed(1)} triệu. Cần lên phương án vừa học vừa làm hoặc giãn nợ học phí!
          </div>
        )}

        {/* Ô ghi nguồn & ngày tra cứu */}
        <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-emerald-400" />
              Nguồn và ngày tra cứu học phí & chi phí:
            </span>
            <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={data.noInfo3}
                onChange={(e) => setData({ ...data, noInfo3: e.target.checked })}
                className="rounded bg-slate-800 border-slate-600 text-emerald-500"
              />
              <span className="text-[11px]">Chưa tìm được thông tin</span>
            </label>
          </div>
          {!data.noInfo3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                placeholder="Nguồn (Bảng học phí cơ sở, khảo sát trọ/đồ nghề...)"
                className="sm:col-span-2 bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupSource3}
                onChange={(e) => setData({ ...data, lookupSource3: e.target.value })}
              />
              <input
                type="date"
                className="bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupDate3}
                onChange={(e) => setData({ ...data, lookupDate3: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* Câu hỏi đối chiếu Phần 3 */}
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg space-y-1.5">
          <label className="block text-xs font-bold text-emerald-300">
            ❓ Câu hỏi đối chiếu: Em dự kiến làm gì nếu chi phí vượt khả năng của gia đình?
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-xs focus:border-emerald-400 focus:outline-none"
            placeholder="Phương án dự phòng tài chính của em..."
            value={data.financialReflection}
            onChange={(e) => setData({ ...data, financialReflection: e.target.value })}
          />
        </div>
      </div>

      {/* =========================================================================
          PHẦN 4: CƠ HỘI VIỆC LÀM
          ========================================================================= */}
      <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-700 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h3 className="text-sm font-bold text-sky-400 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <span>4. Cơ Hội Việc Làm & Lộ Trình Nghề</span>
          </h3>
          <span className="text-xs text-slate-400">Vị trí, lương khởi điểm & yêu cầu tuyển dụng</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Một vị trí công việc học sinh muốn làm sau tốt nghiệp:
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-sky-400 focus:outline-none"
              placeholder="VD: Thợ phụ, Thợ chính, Kỹ thuật viên bảo dưỡng..."
              value={data.targetJobRole}
              onChange={(e) => setData({ ...data, targetJobRole: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Mức lương khởi điểm dự kiến (Triệu VNĐ/tháng):
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-sky-400 focus:outline-none"
              placeholder="VD: 6 (thực tế 5 - 7 triệu)"
              value={data.startingSalary}
              onChange={(e) => setData({ ...data, startingSalary: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Yêu cầu tuyển dụng 1 đối với người mới ra trường:
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-sky-400 focus:outline-none"
              placeholder="VD: Nắm vững quy trình thao tác cơ bản..."
              value={data.jobRequirement1}
              onChange={(e) => setData({ ...data, jobRequirement1: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Yêu cầu tuyển dụng 2 đối với người mới ra trường:
            </label>
            <input
              type="text"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-sm focus:border-sky-400 focus:outline-none"
              placeholder="VD: Chăm chỉ, đúng giờ, sẵn sàng học việc..."
              value={data.jobRequirement2}
              onChange={(e) => setData({ ...data, jobRequirement2: e.target.value })}
            />
          </div>
        </div>

        {/* Ô ghi nguồn & ngày tra cứu */}
        <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-sky-400" />
              Nguồn và ngày tra cứu cơ hội việc làm:
            </span>
            <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={data.noInfo4}
                onChange={(e) => setData({ ...data, noInfo4: e.target.checked })}
                className="rounded bg-slate-800 border-slate-600 text-sky-500"
              />
              <span className="text-[11px]">Chưa tìm được thông tin</span>
            </label>
          </div>
          {!data.noInfo4 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                placeholder="Nguồn (Trang tuyển dụng việc làm, hỏi trực tiếp cơ sở...)"
                className="sm:col-span-2 bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupSource4}
                onChange={(e) => setData({ ...data, lookupSource4: e.target.value })}
              />
              <input
                type="date"
                className="bg-slate-800 border border-slate-600 rounded p-2 text-white"
                value={data.lookupDate4}
                onChange={(e) => setData({ ...data, lookupDate4: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* Câu hỏi đối chiếu Phần 4 */}
        <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded-lg space-y-1.5">
          <label className="block text-xs font-bold text-sky-300">
            ❓ Câu hỏi đối chiếu: Em cần chuẩn bị gì để đáp ứng yêu cầu công việc này? Điều gì em muốn hỏi thêm mentor?
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white text-xs focus:border-sky-400 focus:outline-none"
            placeholder="Điều em cần chuẩn bị và thắc mắc gửi mentor..."
            value={data.jobReflection}
            onChange={(e) => setData({ ...data, jobReflection: e.target.value })}
          />
        </div>
      </div>

      {/* =========================================================================
          TỔNG KẾT CUỐI BƯỚC 3
          ========================================================================= */}
      <div className="bg-slate-800/90 p-5 rounded-xl border border-indigo-500/40 space-y-3">
        <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-wide flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <span>Tổng Kết Đối Chiếu & Câu Hỏi Mang Sang Buổi Tham Vấn 1-1</span>
        </h3>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Điều em đã hiểu thêm sau khi đối chiếu dữ liệu thực tế:
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-xs focus:border-indigo-400 focus:outline-none"
            placeholder="VD: Em hiểu rõ hơn về thời gian đứng làm việc thực tế và chi phí đồ nghề ban đầu..."
            value={data.understoodMore}
            onChange={(e) => setData({ ...data, understoodMore: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Câu hỏi em cần mang sang buổi tham vấn 1-1 với Mentor (Bước 4):
          </label>
          <textarea
            rows={2}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2.5 text-white text-xs focus:border-indigo-400 focus:outline-none"
            placeholder="VD: Thầy/Cô cho em hỏi sau khi ra trường có thể vừa làm vừa học nâng cao tay nghề ở đâu..."
            value={data.mentorQuestionsText}
            onChange={(e) => setData({ ...data, mentorQuestionsText: e.target.value })}
          />
        </div>
      </div>

      {/* Khối Cảnh Báo Lỗi / Rủi Ro */}
      {warnings.length > 0 && (
        <div className="bg-red-950/90 border border-red-500 p-4 rounded-xl space-y-2 text-xs text-red-200 animate-fadeIn shadow-lg">
          <p className="font-bold text-red-400 text-sm flex items-center space-x-1.5">
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <span>CÁC ĐIỂM CẦN LƯU Ý KHI ĐỐI CHIẾU DỮ LIỆU:</span>
          </p>
          {warnings.map((w, idx) => (
            <p key={idx} className="leading-relaxed pl-2 border-l-2 border-red-500/60">{w}</p>
          ))}
        </div>
      )}

      {/* Thông báo thành công */}
      {isSuccess && (
        <div className="bg-emerald-950/90 border border-emerald-500 p-4 rounded-xl text-xs text-emerald-200 flex items-center space-x-2 shadow-lg">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>
            ✅ ĐÃ ĐỐI CHIẾU THÀNH CÔNG: Dữ liệu 4 phần đã được ghi nhận đầy đủ! Đang chuyển tiếp sang Bước 4 (Tham vấn 1-1)...
          </span>
        </div>
      )}

      {/* Nút hoàn thành */}
      <button
        type="button"
        disabled={isSubmitting}
        onClick={handleVerify}
        className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl transition-all shadow-lg uppercase tracking-wider mt-2 cursor-pointer active:scale-[0.99] flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span>{isSubmitting ? 'ĐANG LƯU DỮ LIỆU & ĐIỀU HƯỚNG...' : 'HOÀN TẤT ĐỐI CHIẾU ➔ CHUYỂN SANG BƯỚC 4: THAM VẤN 1-1'}</span>
        <ArrowRight className="w-4 h-4 text-slate-950" />
      </button>
    </div>
  );
}
