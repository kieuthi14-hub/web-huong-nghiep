import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  ExternalLink, 
  Calendar, 
  Search, 
  HelpCircle, 
  BookOpen,
  DollarSign,
  GraduationCap,
  Briefcase,
  FileText,
  Clock,
  ArrowRight
} from 'lucide-react';

/**
 * MODULE BƯỚC 3: MÔI TRƯỜNG ĐỐI CHỨNG DỮ LIỆU ĐỀ ÁN & THỊ TRƯỜNG LAO ĐỘNG
 * Chuẩn tái cấu trúc 4 Phần:
 * 1. Điều kiện xét tuyển
 * 2. Yêu cầu học tập và công việc
 * 3. Chi phí học tập
 * 4. Cơ hội việc làm
 * Yêu cầu chung: Mỗi phần có ô ghi nguồn và ngày tra cứu, cho phép chọn "Chưa tìm được thông tin".
 * Cuối bước: Học sinh ghi điều đã hiểu thêm và câu hỏi cần mang sang buổi tham vấn.
 * 
 * Phân ngành: Khoa học Xã hội và Hành vi (CBAS) - Dự án KHKT / ViSEF 2026
 * Cơ chế: Guided Empirical Grounding + Algorithmic Cognitive Triage
 */

// Helper làm sạch và chuẩn hóa số liệu người dùng nhập
const parseNumericInput = (val) => {
  if (val == null) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim();
  if (!str) return 0;
  const cleaned = str.replace(/,/g, '.').replace(/[^\d.-]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Number(parsed.toFixed(2));
};

// Danh mục Phương thức xét tuyển chuẩn tuyển sinh Đại học
const ADMISSION_METHODS = [
  { id: 'THPT_EXAM', label: 'Xét điểm thi tốt nghiệp THPT' },
  { id: 'TRANSCRIPT', label: 'Xét kết quả học bạ THPT' },
  { id: 'COMPETENCY_EVAL', label: 'Xét điểm Đánh giá năng lực / Đánh giá tư duy (ĐHQG, ĐHBK...)' },
  { id: 'DIRECT_PRIORITY', label: 'Tuyển thẳng & Ưu tiên xét tuyển theo quy chế Bộ GD&ĐT' },
  { id: 'COMBINED', label: 'Xét tuyển kết hợp (Chứng chỉ quốc tế IELTS/SAT + Học bạ / Điểm thi)' },
  { id: 'OTHER', label: 'Phương thức khác' }
];

// Danh mục 4 mức khả năng đáp ứng chi phí
const FINANCIAL_FEASIBILITY_OPTIONS = [
  { 
    id: 'CAN_AFFORD', 
    label: 'Có thể đáp ứng', 
    desc: 'Gia đình có đủ khả năng tài chính chi trả ổn định suốt thời gian học.', 
    color: 'border-emerald-500 bg-emerald-50/70 text-emerald-900', 
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' 
  },
  { 
    id: 'NEED_SUPPORT', 
    label: 'Cần hỗ trợ', 
    desc: 'Cần vay vốn tín dụng sinh viên, săn học bổng hoặc làm thêm để trang trải.', 
    color: 'border-amber-500 bg-amber-50/70 text-amber-900', 
    badge: 'bg-amber-100 text-amber-800 border-amber-300' 
  },
  { 
    id: 'DISCUSS_FAMILY', 
    label: 'Cần trao đổi với gia đình', 
    desc: 'Mức học phí/sinh hoạt cần trao đổi, thống nhất kỹ lại với cha mẹ trước khi quyết định.', 
    color: 'border-orange-500 bg-orange-50/70 text-orange-900', 
    badge: 'bg-orange-100 text-orange-800 border-orange-300' 
  },
  { 
    id: 'UNCLEAR', 
    label: 'Chưa rõ', 
    desc: 'Chưa nắm rõ điều kiện tài chính gia đình hoặc chính sách học phí của trường.', 
    color: 'border-slate-400 bg-slate-50/80 text-slate-800', 
    badge: 'bg-slate-200 text-slate-800 border-slate-300' 
  }
];

export default function Step3DataVerification({ 
  userProfile: propUserProfile = {}, 
  step2Summary: propStep2Summary = { turningPoint: false }, 
  onComplete 
}) {
  const navigate = useNavigate();
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Đọc fallback từ localStorage nếu props chưa truyền hoặc thiếu trường
  const userProfile = useMemo(() => {
    let storedProfile = {};
    let storedAnchor = {};
    try {
      const p = localStorage.getItem('cbas_user_profile');
      if (p) storedProfile = JSON.parse(p);
      const a = localStorage.getItem('cbas_anchor_data') || localStorage.getItem('userAnchorData');
      if (a) storedAnchor = JSON.parse(a);
    } catch (e) {}

    const rawMajor = propUserProfile?.targetMajor || storedProfile?.targetMajor || storedAnchor?.target_career || storedAnchor?.targetMajor || '';
    const rawSchool = propUserProfile?.targetSchool || storedProfile?.targetSchool || storedAnchor?.target_university || storedAnchor?.targetSchool || '';
    const cleanMajor = (rawMajor && rawMajor !== 'Chưa xác định') ? rawMajor : '';
    const cleanSchool = (rawSchool && rawSchool !== 'Chưa xác định') ? rawSchool : '';

    return {
      reason: propUserProfile?.reason || storedProfile?.reason || storedAnchor?.source_of_influence || storedAnchor?.reason || '',
      expectedIncome: propUserProfile?.expectedIncome || storedProfile?.expectedIncome || storedAnchor?.expected_income || 'Chưa xác định',
      ...propUserProfile,
      targetMajor: cleanMajor,
      targetSchool: cleanSchool,
    };
  }, [propUserProfile]);

  const step2Summary = useMemo(() => {
    if (propStep2Summary && propStep2Summary.turningPoint) {
      return propStep2Summary;
    }
    try {
      const telem = localStorage.getItem('cbas_step2_telemetry');
      if (telem) {
        const parsed = JSON.parse(telem);
        const tp = Boolean(parsed.turning_point_detected && parsed.turning_point_detected.toString().startsWith('True'));
        return { turningPoint: tp, ...parsed };
      }
    } catch (e) {}
    return propStep2Summary || { turningPoint: false };
  }, [propStep2Summary]);

  // Đọc đồng bộ dữ liệu đã lưu từ cbas_step3_triage nếu học sinh quay lại hoặc tải lại trang
  const initialSavedData = useMemo(() => {
    try {
      const stored = localStorage.getItem('cbas_step3_triage');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return null;
  }, []);

  // =========================================================================
  // 1. STATE KHỐI 1: ĐIỀU KIỆN XÉT TUYỂN
  // =========================================================================
  const [admissionSchool, setAdmissionSchool] = useState(() => initialSavedData?.targetSchool || userProfile.targetSchool || '');
  const [admissionMajor, setAdmissionMajor] = useState(() => initialSavedData?.targetMajor || userProfile.targetMajor || '');
  const [admissionMethod, setAdmissionMethod] = useState(() => initialSavedData?.admissionMethod || 'THPT_EXAM');
  const [customAdmissionMethod, setCustomAdmissionMethod] = useState(() => initialSavedData?.customAdmissionMethod || '');

  const [targetCombination, setTargetCombination] = useState(() => initialSavedData?.targetCombination || 'A00');
  const [customCombination, setCustomCombination] = useState(() => initialSavedData?.customCombination || '');
  const [customSubject1, setCustomSubject1] = useState(() => initialSavedData?.customSubject1 || '');
  const [customSubject2, setCustomSubject2] = useState(() => initialSavedData?.customSubject2 || '');
  const [customSubject3, setCustomSubject3] = useState(() => initialSavedData?.customSubject3 || '');
  const [additionalConditions, setAdditionalConditions] = useState(() => initialSavedData?.additionalConditions || '');

  // Tự động nhận diện ĐH Nha Trang hoặc thang 40
  const isTargetNhaTrang = useMemo(() => {
    const s = (admissionSchool || userProfile.targetSchool || '').toLowerCase();
    return s.includes('nha trang') || s.includes('ntu');
  }, [admissionSchool, userProfile.targetSchool]);

  const [weightMode, setWeightMode] = useState(() => {
    if (initialSavedData?.weightMode && initialSavedData.weightMode !== 'standard') {
      return initialSavedData.weightMode;
    }
    const s = ((userProfile?.targetSchool) || '').toLowerCase();
    if (s.includes('nha trang') || s.includes('ntu')) {
      return 'scale40';
    }
    return initialSavedData?.weightMode || 'standard';
  });
  const [mainSubjectIndex, setMainSubjectIndex] = useState(() => initialSavedData?.mainSubjectIndex || 1);

  useEffect(() => {
    if (isTargetNhaTrang && weightMode === 'standard') {
      setWeightMode('scale40');
    }
  }, [isTargetNhaTrang]);

  const [scoreSubject1, setScoreSubject1] = useState(() => initialSavedData?.scoreSubject1 != null ? String(initialSavedData.scoreSubject1) : '');
  const [scoreSubject2, setScoreSubject2] = useState(() => initialSavedData?.scoreSubject2 != null ? String(initialSavedData.scoreSubject2) : '');
  const [scoreSubject3, setScoreSubject3] = useState(() => initialSavedData?.scoreSubject3 != null ? String(initialSavedData.scoreSubject3) : '');

  const [cutoff2025, setCutoff2025] = useState(() => {
    if (initialSavedData?.cutoff2025 != null) return String(initialSavedData.cutoff2025);
    if (initialSavedData?.cutoff2024 != null) return String(initialSavedData.cutoff2024);
    return '';
  });
  const [cutoff2026, setCutoff2026] = useState(() => initialSavedData?.cutoff2026 != null ? String(initialSavedData.cutoff2026) : '');

  // Câu hỏi đối chiếu Phần 1
  const [admissionReflection, setAdmissionReflection] = useState(() => initialSavedData?.admissionReflection || '');

  // Nguồn, ngày, chưa tìm thấy Phần 1
  const [admissionSource, setAdmissionSource] = useState(() => initialSavedData?.admissionSource || 'Đề án tuyển sinh chính thức của trường');
  const [admissionDate, setAdmissionDate] = useState(() => initialSavedData?.admissionDate || todayStr);
  const [admissionNotFound, setAdmissionNotFound] = useState(() => Boolean(initialSavedData?.admissionNotFound));

  // =========================================================================
  // 2. STATE KHỐI 2: YÊU CẦU HỌC TẬP VÀ CÔNG VIỆC
  // =========================================================================
  const [academicRequirement1, setAcademicRequirement1] = useState(() => initialSavedData?.academicRequirement1 || '');
  const [academicRequirement2, setAcademicRequirement2] = useState(() => initialSavedData?.academicRequirement2 || '');
  const [academicDifficulty, setAcademicDifficulty] = useState(() => initialSavedData?.academicDifficulty || '');

  // Câu hỏi đối chiếu Phần 2
  const [skillsReflection, setSkillsReflection] = useState(() => initialSavedData?.skillsReflection || '');

  // Nguồn, ngày, chưa tìm thấy Phần 2
  const [skillsSource, setSkillsSource] = useState(() => initialSavedData?.skillsSource || 'Khung chương trình đào tạo & Phỏng vấn người trong nghề');
  const [skillsDate, setSkillsDate] = useState(() => initialSavedData?.skillsDate || todayStr);
  const [skillsNotFound, setSkillsNotFound] = useState(() => Boolean(initialSavedData?.skillsNotFound));

  // =========================================================================
  // 3. STATE KHỐI 3: CHI PHÍ HỌC TẬP
  // =========================================================================
  const [trainingDuration, setTrainingDuration] = useState(() => initialSavedData?.trainingDuration ? String(initialSavedData.trainingDuration) : '4');
  const [tuitionFee, setTuitionFee] = useState(() => initialSavedData?.tuitionFee != null ? String(initialSavedData.tuitionFee) : '');
  const [monthlyLivingCost, setMonthlyLivingCost] = useState(() => initialSavedData?.monthlyLivingCost != null ? String(initialSavedData.monthlyLivingCost) : '');
  const [financialFeasibility, setFinancialFeasibility] = useState(() => initialSavedData?.financialFeasibility || 'CAN_AFFORD');

  // Câu hỏi đối chiếu Phần 3
  const [financialReflection, setFinancialReflection] = useState(() => initialSavedData?.financialReflection || '');

  // Nguồn, ngày, chưa tìm thấy Phần 3
  const [costSource, setCostSource] = useState(() => initialSavedData?.costSource || 'Thông báo học phí 3 công khai & Khảo sát sinh hoạt thực tế');
  const [costDate, setCostDate] = useState(() => initialSavedData?.costDate || todayStr);
  const [costNotFound, setCostNotFound] = useState(() => Boolean(initialSavedData?.costNotFound));

  // =========================================================================
  // 4. STATE KHỐI 4: CƠ HỘI VIỆC LÀM
  // =========================================================================
  const [targetJobRole, setTargetJobRole] = useState(() => initialSavedData?.targetJobRole || '');
  const [jobRequirement1, setJobRequirement1] = useState(() => initialSavedData?.jobRequirement1 || '');
  const [jobRequirement2, setJobRequirement2] = useState(() => initialSavedData?.jobRequirement2 || '');
  const [employmentOpportunityInfo, setEmploymentOpportunityInfo] = useState(() => initialSavedData?.employmentOpportunityInfo || '');
  const [employmentRate, setEmploymentRate] = useState(() => initialSavedData?.employmentRate != null ? String(initialSavedData.employmentRate) : '');

  // Câu hỏi đối chiếu Phần 4
  const [jobReflection, setJobReflection] = useState(() => initialSavedData?.jobReflection || '');

  // Nguồn, ngày, chưa tìm thấy Phần 4
  const [jobSource, setJobSource] = useState(() => initialSavedData?.jobSource || 'Báo cáo việc làm sinh viên tốt nghiệp & Tin tuyển dụng TopCV/VietnamWorks');
  const [jobDate, setJobDate] = useState(() => initialSavedData?.jobDate || todayStr);
  const [jobNotFound, setJobNotFound] = useState(() => Boolean(initialSavedData?.jobNotFound));

  // =========================================================================
  // 5. CUỐI BƯỚC: TỔNG KẾT & CÂU HỎI MANG SANG BUỔI THAM VẤN (MENTOR)
  // =========================================================================
  const [whatLearnedText, setWhatLearnedText] = useState(() => initialSavedData?.whatLearnedText || initialSavedData?.reflectionText || '');
  const [mentorQuestionsText, setMentorQuestionsText] = useState(() => initialSavedData?.mentorQuestionsText || '');

  // =========================================================================
  // 6. STATE ĐIỀU KHIỂN GIAO DIỆN & KẾT QUẢ PHÂN LUỒNG
  // =========================================================================
  const [triageResult, setTriageResult] = useState(() => initialSavedData?.triageDecision ? initialSavedData : null);
  const [submitted, setSubmitted] = useState(() => Boolean(initialSavedData?.triageDecision));

  // DANH MỤC TỔ HỢP PHỔ BIẾN THEO CHƯƠNG TRÌNH GDPT 2018
  const combinationOptions = [
    { code: 'A00', name: 'A00 (Toán, Vật lý, Hóa học)', subjects: ['Toán', 'Vật lý', 'Hóa học'] },
    { code: 'A01', name: 'A01 (Toán, Vật lý, Tiếng Anh)', subjects: ['Toán', 'Vật lý', 'Tiếng Anh'] },
    { code: 'B00', name: 'B00 (Toán, Hóa học, Sinh học)', subjects: ['Toán', 'Hóa học', 'Sinh học'] },
    { code: 'C00', name: 'C00 (Ngữ văn, Lịch sử, Địa lý)', subjects: ['Ngữ văn', 'Lịch sử', 'Địa lý'] },
    { code: 'C14', name: 'C14 (Toán, Ngữ văn, GDKT&PL)', subjects: ['Toán', 'Ngữ văn', 'GDKT&PL'] },
    { code: 'C19', name: 'C19 (Ngữ văn, Lịch sử, GDKT&PL)', subjects: ['Ngữ văn', 'Lịch sử', 'GDKT&PL'] },
    { code: 'C20', name: 'C20 (Ngữ văn, Địa lý, GDKT&PL)', subjects: ['Ngữ văn', 'Địa lý', 'GDKT&PL'] },
    { code: 'D01', name: 'D01 (Toán, Ngữ văn, Tiếng Anh)', subjects: ['Toán', 'Ngữ văn', 'Tiếng Anh'] },
    { code: 'D07', name: 'D07 (Toán, Hóa học, Tiếng Anh)', subjects: ['Toán', 'Hóa học', 'Tiếng Anh'] },
    { code: 'D14', name: 'D14 (Ngữ văn, Lịch sử, Tiếng Anh)', subjects: ['Ngữ văn', 'Lịch sử', 'Tiếng Anh'] },
    { code: 'D15', name: 'D15 (Ngữ văn, Địa lý, Tiếng Anh)', subjects: ['Ngữ văn', 'Địa lý', 'Tiếng Anh'] },
    { code: 'D84', name: 'D84 (Toán, GDKT&PL, Tiếng Anh)', subjects: ['Toán', 'GDKT&PL', 'Tiếng Anh'] },
    { code: 'A10', name: 'A10 (Toán, Vật lý, GDKT&PL)', subjects: ['Toán', 'Vật lý', 'GDKT&PL'] },
    { code: 'TIN', name: 'Tổ hợp Tin học (Toán, Tin học, Tiếng Anh)', subjects: ['Toán', 'Tin học', 'Tiếng Anh'] },
    { code: 'OTHER', name: 'Tổ hợp tự chọn khác (Tự nhập mã & môn)', subjects: ['Môn 1', 'Môn 2', 'Môn 3'] },
  ];

  const currentComboObj = useMemo(() => {
    return combinationOptions.find(opt => opt.code === targetCombination) || {
      code: targetCombination,
      name: targetCombination,
      subjects: ['Môn 1', 'Môn 2', 'Môn 3']
    };
  }, [targetCombination]);

  const subjectNames = useMemo(() => {
    if (targetCombination === 'OTHER') {
      return [
        customSubject1.trim() || 'Môn 1',
        customSubject2.trim() || 'Môn 2',
        customSubject3.trim() || 'Môn 3'
      ];
    }
    return currentComboObj.subjects || ['Môn 1', 'Môn 2', 'Môn 3'];
  }, [targetCombination, currentComboObj, customSubject1, customSubject2, customSubject3]);

  // Thang điểm tối đa (40 hoặc 30)
  const maxScale = weightMode === 'scale40' ? 40 : 30;

  // Tính toán động tổng điểm tổ hợp và công thức
  const { totalStudentScore, calculationDetails, mainSubjectName } = useMemo(() => {
    const s1 = parseNumericInput(scoreSubject1);
    const s2 = parseNumericInput(scoreSubject2);
    const s3 = parseNumericInput(scoreSubject3);

    const m1 = subjectNames[0] || 'Môn 1';
    const m2 = subjectNames[1] || 'Môn 2';
    const m3 = subjectNames[2] || 'Môn 3';

    if (weightMode === 'scale40') {
      let score = 0;
      let formula = '';
      let chosenSubject = m1;
      if (mainSubjectIndex === 1) {
        score = s1 * 2 + s2 + s3;
        formula = `(${m1} × 2) + ${m2} + ${m3} = (${s1} × 2) + ${s2} + ${s3} = ${Number(score.toFixed(2))}đ`;
        chosenSubject = m1;
      } else if (mainSubjectIndex === 2) {
        score = s2 * 2 + s1 + s3;
        formula = `${m1} + (${m2} × 2) + ${m3} = ${s1} + (${s2} × 2) + ${s3} = ${Number(score.toFixed(2))}đ`;
        chosenSubject = m2;
      } else {
        score = s3 * 2 + s1 + s2;
        formula = `${m1} + ${m2} + (${m3} × 2) = ${s1} + ${s2} + (${s3} × 2) = ${Number(score.toFixed(2))}đ`;
        chosenSubject = m3;
      }
      return {
        totalStudentScore: Number(score.toFixed(2)),
        calculationDetails: formula,
        mainSubjectName: chosenSubject
      };
    } else if (weightMode === 'scale30_converted') {
      let weightedSum = 0;
      let formula = '';
      let chosenSubject = m1;
      if (mainSubjectIndex === 1) {
        weightedSum = s1 * 2 + s2 + s3;
        const res = (weightedSum * 3) / 4;
        formula = `[(${m1} × 2) + ${m2} + ${m3}] × 3 / 4 = [(${s1} × 2) + ${s2} + ${s3}] × 3 / 4 = ${Number(res.toFixed(2))}đ`;
        chosenSubject = m1;
        return { totalStudentScore: Number(res.toFixed(2)), calculationDetails: formula, mainSubjectName: chosenSubject };
      } else if (mainSubjectIndex === 2) {
        weightedSum = s2 * 2 + s1 + s3;
        const res = (weightedSum * 3) / 4;
        formula = `[${m1} + (${m2} × 2) + ${m3}] × 3 / 4 = [${s1} + (${s2} × 2) + ${s3}] × 3 / 4 = ${Number(res.toFixed(2))}đ`;
        chosenSubject = m2;
        return { totalStudentScore: Number(res.toFixed(2)), calculationDetails: formula, mainSubjectName: chosenSubject };
      } else {
        weightedSum = s3 * 2 + s1 + s2;
        const res = (weightedSum * 3) / 4;
        formula = `[${m1} + ${m2} + (${m3} × 2)] × 3 / 4 = [${s1} + ${s2} + (${s3} × 2)] × 3 / 4 = ${Number(res.toFixed(2))}đ`;
        chosenSubject = m3;
        return { totalStudentScore: Number(res.toFixed(2)), calculationDetails: formula, mainSubjectName: chosenSubject };
      }
    } else {
      const sum = s1 + s2 + s3;
      return {
        totalStudentScore: Number(sum.toFixed(2)),
        calculationDetails: `${m1} + ${m2} + ${m3} = ${s1} + ${s2} + ${s3} = ${Number(sum.toFixed(2))}đ`,
        mainSubjectName: null
      };
    }
  }, [scoreSubject1, scoreSubject2, scoreSubject3, weightMode, mainSubjectIndex, subjectNames]);

  const avgCutoff = useMemo(() => {
    const c25 = parseNumericInput(cutoff2025);
    const c26 = parseNumericInput(cutoff2026);
    if (c25 > 0 && c26 > 0) return Number(((c25 + c26) / 2).toFixed(2));
    if (c25 > 0) return c25;
    if (c26 > 0) return c26;
    return 0;
  }, [cutoff2025, cutoff2026]);

  // Khoảng cách điểm: Âm nghĩa là điểm học sinh còn thiếu so với điểm chuẩn
  const scoreGap = useMemo(() => {
    if (avgCutoff === 0 || totalStudentScore === 0) return null;
    return Number((totalStudentScore - avgCutoff).toFixed(2));
  }, [totalStudentScore, avgCutoff]);

  // Tổng học phí toàn khóa ước tính
  const totalEstimatedTuition = useMemo(() => {
    const years = parseNumericInput(trainingDuration) || 4;
    const feePerYear = parseNumericInput(tuitionFee);
    if (feePerYear <= 0) return 0;
    return Number((years * feePerYear).toFixed(1));
  }, [trainingDuration, tuitionFee]);

  // THUẬT TOÁN PHÂN LUỒNG NHẬN THỨC THEO CƠ CHẾ SÀNG LỌC TAM DIỆN (3 TRỤ CỘT)
  const handleProcessTriage = (e) => {
    e.preventDefault();

    const c25 = parseNumericInput(cutoff2025);
    const c26 = parseNumericInput(cutoff2026);
    const s1 = parseNumericInput(scoreSubject1);
    const s2 = parseNumericInput(scoreSubject2);
    const s3 = parseNumericInput(scoreSubject3);
    const cleanedTuition = parseNumericInput(tuitionFee);
    const cleanedMonthlyLiving = parseNumericInput(monthlyLivingCost);
    const cleanedEmployment = parseNumericInput(employmentRate);

    // Kiểm tra validation tối thiểu nếu không chọn "Chưa tìm được thông tin"
    if (!admissionNotFound && (!c25 && !c26)) {
      alert("Ở Phần 1: Vui lòng nhập điểm chuẩn của ít nhất một năm gần nhất, hoặc đánh dấu tick 'Chưa tìm được thông tin' nếu chưa có số liệu.");
      return;
    }

    if (!whatLearnedText.trim() && !mentorQuestionsText.trim()) {
      alert("Ở phần Cuối bước: Vui lòng ghi lại điều em đã hiểu thêm và ít nhất một câu hỏi em muốn mang sang buổi tham vấn cùng Mentor.");
      return;
    }

    // 1. Trích xuất biến số sàng lọc
    const turningPoint = step2Summary.turningPoint || false;
    const actualGap = scoreGap !== null ? scoreGap : 0;
    const reasonText = (userProfile.reason || '').toLowerCase();
    
    // Nhận diện yếu tố ngoại sinh/ép buộc từ gia đình hoặc trào lưu mạng
    const hasExternalConflict = 
      reasonText.includes('mẹ') || 
      reasonText.includes('bố') || 
      reasonText.includes('gia đình') || 
      reasonText.includes('theo bạn') || 
      reasonText.includes('trend') || 
      reasonText.includes('mạng');

    // Điều kiện phân luồng:
    // - Hụt điểm lớn (thang 40 là -2.0đ, thang 30 là -1.5đ)
    // - Khả năng tài chính có rủi ro (Cần hỗ trợ / Cần trao đổi với gia đình / Chưa rõ)
    // - Chưa tìm được các thông tin trọng yếu (Điểm chuẩn, Học phí)
    // - Có bước ngoặt nhận thức hoặc áp lực ngoại sinh
    const gapThreshold = maxScale === 40 ? -2.0 : -1.5;
    const isFinancialAtRisk = financialFeasibility === 'NEED_SUPPORT' || financialFeasibility === 'DISCUSS_FAMILY' || financialFeasibility === 'UNCLEAR';
    const hasCrucialInfoMissing = admissionNotFound || costNotFound;

    const requiresInDepth = (actualGap < gapThreshold) || turningPoint || hasExternalConflict || isFinancialAtRisk || hasCrucialInfoMissing;

    // Tổng hợp nội dung phản tư chuẩn bị cho các bước sau
    const combinedReflection = [
      whatLearnedText ? `[Điều đã hiểu thêm]: ${whatLearnedText.trim()}` : '',
      admissionReflection ? `[Đối chiếu điều kiện xét tuyển]: ${admissionReflection.trim()}` : '',
      skillsReflection ? `[Đối chiếu yêu cầu nghề nghiệp]: ${skillsReflection.trim()}` : '',
      financialReflection ? `[Phương án chi phí]: ${financialReflection.trim()}` : '',
      jobReflection ? `[Chuẩn bị việc làm]: ${jobReflection.trim()}` : '',
      mentorQuestionsText ? `[Câu hỏi mang sang Mentor]: ${mentorQuestionsText.trim()}` : ''
    ].filter(Boolean).join('\n\n');

    const resultData = {
      // 1. Điều kiện xét tuyển
      targetSchool: (admissionSchool || userProfile.targetSchool || '').trim(),
      targetMajor: (admissionMajor || userProfile.targetMajor || '').trim(),
      admissionMethod,
      customAdmissionMethod: admissionMethod === 'OTHER' ? customAdmissionMethod : '',
      admissionMethodLabel: ADMISSION_METHODS.find(m => m.id === admissionMethod)?.label || admissionMethod,
      targetCombination: targetCombination === 'OTHER' ? customCombination : targetCombination,
      additionalConditions: additionalConditions.trim(),
      weightMode,
      mainSubjectIndex,
      mainSubjectName,
      maxScale,
      weightFormulaDesc: calculationDetails,
      scoreSubject1: s1,
      scoreSubject2: s2,
      scoreSubject3: s3,
      customSubject1: targetCombination === 'OTHER' ? customSubject1 : '',
      customSubject2: targetCombination === 'OTHER' ? customSubject2 : '',
      customSubject3: targetCombination === 'OTHER' ? customSubject3 : '',
      totalStudentScore,
      cutoff2025: c25,
      cutoff2026: c26,
      cutoff2024: c25,
      avgCutoff,
      scoreGap: actualGap,
      admissionReflection: admissionReflection.trim(),
      admissionSource: admissionSource.trim(),
      admissionDate,
      admissionNotFound,

      // 2. Yêu cầu học tập và công việc
      academicRequirement1: academicRequirement1.trim(),
      academicRequirement2: academicRequirement2.trim(),
      academicDifficulty: academicDifficulty.trim(),
      skillsReflection: skillsReflection.trim(),
      skillsSource: skillsSource.trim(),
      skillsDate,
      skillsNotFound,

      // 3. Chi phí học tập
      trainingDuration: Number(trainingDuration) || 4,
      tuitionFee: cleanedTuition,
      monthlyLivingCost: cleanedMonthlyLiving,
      totalEstimatedTuition,
      financialFeasibility,
      financialFeasibilityLabel: FINANCIAL_FEASIBILITY_OPTIONS.find(f => f.id === financialFeasibility)?.label || financialFeasibility,
      financialReflection: financialReflection.trim(),
      costSource: costSource.trim(),
      costDate,
      costNotFound,

      // 4. Cơ hội việc làm
      targetJobRole: targetJobRole.trim(),
      jobRequirement1: jobRequirement1.trim(),
      jobRequirement2: jobRequirement2.trim(),
      employmentOpportunityInfo: employmentOpportunityInfo.trim(),
      employmentRate: cleanedEmployment,
      jobReflection: jobReflection.trim(),
      jobSource: jobSource.trim(),
      jobDate,
      jobNotFound,

      // Cuối bước: Tổng kết
      whatLearnedText: whatLearnedText.trim(),
      mentorQuestionsText: mentorQuestionsText.trim(),
      reflectionText: combinedReflection,

      triageDecision: requiresInDepth ? 'In-depth' : 'Fast-Track',
      pathway: 'academic',
      timestamp: new Date().toISOString()
    };

    // Tự động lưu cache cho bước 4 / bước 5 và tương thích ngược
    try {
      localStorage.setItem('cbas_step3_triage', JSON.stringify(resultData));
      localStorage.removeItem('cbas_step3_vocational');
      localStorage.setItem('cbas_step3_reflection', combinedReflection);
      
      const scaleLabel = `/${maxScale}đ`;
      const weightDesc = weightMode === 'scale40' ? ' (Thang 40)' : (weightMode === 'scale30_converted' ? ' (Quy đổi thang 30)' : '');
      const step3Evidence = {
        cutoff_score: `${resultData.targetCombination}${weightDesc}: ${resultData.totalStudentScore}${scaleLabel} vs Chuẩn TB ${resultData.avgCutoff}${scaleLabel} (Lệch: ${resultData.scoreGap > 0 ? `+${resultData.scoreGap}` : resultData.scoreGap}đ)`,
        tuition: `${resultData.tuitionFee} triệu/năm (${resultData.trainingDuration} năm)`,
        employment_rate: `${resultData.employmentRate > 0 ? `${resultData.employmentRate}%` : 'Đang khảo sát'} (Vị trí: ${resultData.targetJobRole || 'Cử nhân/Kỹ sư'})`,
        triage: resultData,
        timestamp: new Date().toLocaleString(),
        verified_at: new Date().toISOString()
      };
      localStorage.setItem('cbas_step3_evidence', JSON.stringify(step3Evidence));
      localStorage.setItem('career_evidence_task', JSON.stringify({
        cutoffScores: step3Evidence.cutoff_score,
        tuitionFees: step3Evidence.tuition,
        admissionQuota: step3Evidence.employment_rate,
        completedAt: step3Evidence.timestamp
      }));
    } catch (saveErr) {
      console.warn('Lỗi lưu Step 3 evidence vào localStorage:', saveErr);
    }

    setTriageResult(resultData);
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetStep3 = () => {
    if (window.confirm('Em có chắc chắn muốn xóa toàn bộ thông tin đối chứng của Bước 3 để làm lại từ đầu không?')) {
      try {
        localStorage.removeItem('cbas_step3_triage');
        localStorage.removeItem('cbas_step3_evidence');
        localStorage.removeItem('cbas_step3_reflection');
        localStorage.removeItem('career_evidence_task');
      } catch (e) {}

      // Reset Phần 1
      setAdmissionSchool(userProfile.targetSchool || '');
      setAdmissionMajor(userProfile.targetMajor || '');
      setAdmissionMethod('THPT_EXAM');
      setCustomAdmissionMethod('');
      setTargetCombination('A00');
      setCustomCombination('');
      setCustomSubject1('');
      setCustomSubject2('');
      setCustomSubject3('');
      setAdditionalConditions('');
      setScoreSubject1('');
      setScoreSubject2('');
      setScoreSubject3('');
      setCutoff2025('');
      setCutoff2026('');
      setAdmissionReflection('');
      setAdmissionSource('Đề án tuyển sinh chính thức của trường');
      setAdmissionDate(todayStr);
      setAdmissionNotFound(false);

      // Reset Phần 2
      setAcademicRequirement1('');
      setAcademicRequirement2('');
      setAcademicDifficulty('');
      setSkillsReflection('');
      setSkillsSource('Khung chương trình đào tạo & Phỏng vấn người trong nghề');
      setSkillsDate(todayStr);
      setSkillsNotFound(false);

      // Reset Phần 3
      setTrainingDuration('4');
      setTuitionFee('');
      setMonthlyLivingCost('');
      setFinancialFeasibility('CAN_AFFORD');
      setFinancialReflection('');
      setCostSource('Thông báo học phí 3 công khai & Khảo sát sinh hoạt thực tế');
      setCostDate(todayStr);
      setCostNotFound(false);

      // Reset Phần 4
      setTargetJobRole('');
      setJobRequirement1('');
      setJobRequirement2('');
      setEmploymentOpportunityInfo('');
      setEmploymentRate('');
      setJobReflection('');
      setJobSource('Báo cáo việc làm sinh viên tốt nghiệp & Tin tuyển dụng TopCV/VietnamWorks');
      setJobDate(todayStr);
      setJobNotFound(false);

      // Reset Cuối bước
      setWhatLearnedText('');
      setMentorQuestionsText('');

      setTriageResult(null);
      setSubmitted(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCompleteAction = (targetStep) => {
    if (typeof onComplete === 'function') {
      onComplete(triageResult, targetStep);
    } else {
      if (targetStep === 'STEP_5') {
        try {
          localStorage.setItem('cbas_step4_fast_track', 'true');
          localStorage.setItem('cbas_step4_completed', 'true');
        } catch (e) {}
        navigate('/student/reflection');
      } else {
        try {
          localStorage.setItem('cbas_step4_active_stage', '4A');
          localStorage.setItem('cbas_step4_active_triage', 'PHAN_LUONG_1');
        } catch (e) {}
        navigate('/student/booking');
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 bg-slate-50 min-h-screen text-slate-800 font-sans">
      {/* HEADER SECTION */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-6">
        <div className="flex items-center space-x-3 mb-2">
          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full uppercase tracking-wider">
            Bước 3 / Quy trình Can thiệp 5 Bước SocraCareer
          </span>
          <span className="text-xs text-slate-500">Mô hình Đối chứng Dữ liệu Khách quan</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 mb-2">
          Đối Chứng Dữ Liệu Đề Án Tuyển Sinh & Thực Tế Nghề Nghiệp
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">
          Thay vì suy đoán chủ quan, em hãy tra cứu các nguồn tài liệu chính thức (Đề án tuyển sinh 3 công khai, thông báo học phí, báo cáo việc làm) 
          và hoàn thành bảng đối chứng 4 phần bên dưới để nhận diện rõ cơ hội và rào cản thực tế.
        </p>

        {/* CÔNG CỤ HỖ TRỢ TRA CỨU NHANH */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Search className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              Mục tiêu hiện tại: <strong className="text-slate-900">{admissionMajor || userProfile.targetMajor || 'Chưa xác định'}</strong> tại <strong className="text-slate-900">{admissionSchool || userProfile.targetSchool || 'Đại học mục tiêu'}</strong>
            </span>
          </div>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(`"Đề án tuyển sinh" "học phí" "${admissionSchool || userProfile.targetSchool || 'đại học'}" "${admissionMajor || userProfile.targetMajor || 'ngành'}"`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shrink-0 shadow-xs"
          >
            <span>Tra cứu trên Google</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* FORM INPUTS SECTION */}
      {!submitted ? (
        <form onSubmit={handleProcessTriage} className="space-y-6">
          
          {/* ========================================================================= */}
          {/* PHẦN 1: ĐIỀU KIỆN XÉT TUYỂN */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">1</span>
                  Điều Kiện Xét Tuyển
                </h2>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 hover:text-indigo-600">
                  <input
                    type="checkbox"
                    checked={admissionNotFound}
                    onChange={(e) => setAdmissionNotFound(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span>Chưa tìm được thông tin</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Trường, ngành, phương thức tuyển sinh, tổ hợp môn và điểm chuẩn 2 năm gần nhất.
              </p>
            </div>

            {admissionNotFound && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Đang đánh dấu: Chưa tìm được thông tin chính thức.</strong> Em vẫn có thể điền các số liệu dự kiến nếu có, hoặc để trống để đối chất trực tiếp với Mentor tại Bước 4.
                </span>
              </div>
            )}

            {/* 1.1 Trường, ngành & phương thức xét tuyển */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Trường đại học / cơ sở đào tạo:</label>
                <input
                  type="text"
                  value={admissionSchool}
                  onChange={(e) => setAdmissionSchool(e.target.value)}
                  placeholder="VD: Trường ĐH Nha Trang"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ngành xét tuyển:</label>
                <input
                  type="text"
                  value={admissionMajor}
                  onChange={(e) => setAdmissionMajor(e.target.value)}
                  placeholder="VD: Công nghệ Thông tin"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phương thức xét tuyển:</label>
                <select
                  value={admissionMethod}
                  onChange={(e) => setAdmissionMethod(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {ADMISSION_METHODS.map(m => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {admissionMethod === 'OTHER' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả phương thức xét tuyển khác:</label>
                <input
                  type="text"
                  value={customAdmissionMethod}
                  onChange={(e) => setCustomAdmissionMethod(e.target.value)}
                  placeholder="VD: Thi tuyển năng khiếu kết hợp điểm thi..."
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            )}

            {/* 1.2 Tổ hợp, điều kiện phụ & Điểm chuẩn 2 năm */}
            <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tổ hợp môn xét tuyển:</label>
                  <select
                    value={targetCombination}
                    onChange={(e) => setTargetCombination(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    {combinationOptions.map(opt => (
                      <option key={opt.code} value={opt.code}>{opt.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Điều kiện phụ xét tuyển (nếu có):</label>
                  <input
                    type="text"
                    value={additionalConditions}
                    onChange={(e) => setAdditionalConditions(e.target.value)}
                    placeholder="VD: Môn Ngoại ngữ ≥ 6.5, sơ tuyển năng khiếu, học lực cả năm đạt loại Tốt..."
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {targetCombination === 'OTHER' && (
                <div className="grid grid-cols-3 gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="font-bold text-slate-600 block mb-1">Môn 1:</span>
                    <input
                      type="text"
                      placeholder="VD: Toán"
                      value={customSubject1}
                      onChange={(e) => setCustomSubject1(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block mb-1">Môn 2:</span>
                    <input
                      type="text"
                      placeholder="VD: Vật lý"
                      value={customSubject2}
                      onChange={(e) => setCustomSubject2(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <span className="font-bold text-slate-600 block mb-1">Môn 3:</span>
                    <input
                      type="text"
                      placeholder="VD: Tiếng Anh"
                      value={customSubject3}
                      onChange={(e) => setCustomSubject3(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Tùy chọn Thang điểm & Môn trọng số */}
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200/80 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-indigo-900">Quy tắc tính điểm của trường/ngành mục tiêu:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setWeightMode('standard')}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition text-[11px] ${
                        weightMode === 'standard' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-700 border border-slate-300'
                      }`}
                    >
                      Thang 30 chuẩn
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeightMode('scale40')}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition text-[11px] ${
                        weightMode === 'scale40' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-700 border border-slate-300'
                      }`}
                    >
                      Thang 40 (Môn chính × 2)
                    </button>
                  </div>
                </div>

                {weightMode === 'scale40' && (
                  <div className="flex items-center gap-2 pt-1 border-t border-indigo-100">
                    <span className="text-slate-700">Chọn môn nhân hệ số 2:</span>
                    <select
                      value={mainSubjectIndex}
                      onChange={(e) => setMainSubjectIndex(Number(e.target.value))}
                      className="p-1 bg-white border border-indigo-300 rounded text-xs font-bold text-indigo-800"
                    >
                      <option value={1}>{subjectNames[0] || 'Môn 1'}</option>
                      <option value={2}>{subjectNames[1] || 'Môn 2'}</option>
                      <option value={3}>{subjectNames[2] || 'Môn 3'}</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Điểm 3 môn học sinh & Điểm chuẩn 2 năm */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Cột trái: Điểm học sinh */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-700 text-xs block">
                    Điểm học bạ hoặc dự kiến thi của em (3 môn):
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500 block truncate">{subjectNames[0] || 'Môn 1'}:</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="10"
                        value={scoreSubject1}
                        onChange={(e) => setScoreSubject1(e.target.value)}
                        placeholder="VD: 8.0"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-center font-bold text-indigo-700 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block truncate">{subjectNames[1] || 'Môn 2'}:</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="10"
                        value={scoreSubject2}
                        onChange={(e) => setScoreSubject2(e.target.value)}
                        placeholder="VD: 7.5"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-center font-bold text-indigo-700 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block truncate">{subjectNames[2] || 'Môn 3'}:</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="10"
                        value={scoreSubject3}
                        onChange={(e) => setScoreSubject3(e.target.value)}
                        placeholder="VD: 7.0"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-center font-bold text-indigo-700 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1 text-xs">
                    <span className="text-slate-600 font-semibold">Tổng điểm ước tính:</span>
                    <span className="font-black text-indigo-800 text-sm bg-white px-2.5 py-0.5 rounded border border-indigo-200">
                      {totalStudentScore} / {maxScale}đ
                    </span>
                  </div>
                </div>

                {/* Cột phải: Điểm chuẩn 2 năm gần nhất */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-700 text-xs block">
                    Điểm chuẩn hai năm gần nhất (Thang {maxScale}):
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Năm 2025:</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max={maxScale}
                        value={cutoff2025}
                        onChange={(e) => setCutoff2025(e.target.value)}
                        placeholder={maxScale === 40 ? "VD: 28.0" : "VD: 24.5"}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-center font-bold text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">Năm 2026 (hoặc 2024):</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max={maxScale}
                        value={cutoff2026}
                        onChange={(e) => setCutoff2026(e.target.value)}
                        placeholder={maxScale === 40 ? "VD: 28.5" : "VD: 25.0"}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-center font-bold text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1 text-xs">
                    <span className="text-slate-600 font-semibold">Điểm chuẩn TB 2 năm:</span>
                    <span className="font-black text-slate-900 text-sm bg-white px-2.5 py-0.5 rounded border border-slate-300">
                      {avgCutoff > 0 ? `${avgCutoff} / ${maxScale}đ` : '--'}
                    </span>
                  </div>
                </div>
              </div>

              {/* NGUYÊN TẮC QUAN TRỌNG: CHỈ SO SÁNH ĐIỂM KHI CÙNG PHƯƠNG THỨC & THANG ĐIỂM */}
              <div className="p-3 bg-amber-50/90 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <strong className="block">Nguyên tắc chuẩn hóa số liệu đối chiếu:</strong>
                  <span>
                    Chỉ so sánh chênh lệch điểm (Δ Điểm) khi điểm của học sinh (học bạ hoặc thi thử) được tính theo <strong>cùng phương thức xét tuyển và cùng thang điểm ({maxScale} điểm)</strong> với điểm chuẩn của trường.
                  </span>
                </div>
              </div>

              {/* CHỈ BÁO REAL-TIME CHÊNH LỆCH ĐIỂM */}
              {scoreGap !== null && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                  scoreGap >= 0 ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-rose-50 border-rose-300 text-rose-950'
                }`}>
                  <div>
                    <span className="font-black block text-sm">
                      {scoreGap >= 0 ? '✓ Điểm số tương thích an toàn' : '⚠️ Cảnh báo khoảng cách điểm sàn'}
                    </span>
                    <span className="text-[11.5px] opacity-90">
                      {scoreGap >= 0 
                        ? `Điểm của em đang cao hơn mức điểm chuẩn trung bình +${scoreGap} điểm (Thang ${maxScale}).` 
                        : `Điểm của em hiện tại đang thấp hơn điểm chuẩn trung bình ${Math.abs(scoreGap)} điểm (Thang ${maxScale}).`}
                    </span>
                  </div>
                  <div className={`font-black text-base px-3 py-1 rounded-lg border bg-white ${
                    scoreGap >= 0 ? 'text-emerald-700 border-emerald-200' : 'text-rose-700 border-rose-200'
                  }`}>
                    {scoreGap > 0 ? `+${scoreGap}` : scoreGap}đ
                  </div>
                </div>
              )}
            </div>

            {/* CÂU HỎI ĐỐI CHIẾU PHẦN 1 */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                <span>Câu hỏi đối chiếu: Em đã đáp ứng điều kiện nào, còn cần cải thiện điều gì?</span>
              </label>
              <textarea
                rows={2}
                value={admissionReflection}
                onChange={(e) => setAdmissionReflection(e.target.value)}
                placeholder="VD: Em đã đáp ứng điều kiện học bạ môn Toán và Lý trên 8.0, nhưng môn Tiếng Anh còn ở mức 6.0 cần cải thiện thêm 1-1.5 điểm nữa để an toàn..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
              />
            </div>

            {/* NGUỒN & NGÀY TRA CỨU PHẦN 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Nguồn tra cứu:</label>
                <input
                  type="text"
                  value={admissionSource}
                  onChange={(e) => setAdmissionSource(e.target.value)}
                  placeholder="VD: Đề án tuyển sinh chính thức trường năm 2025-2026"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Ngày tra cứu:</label>
                <input
                  type="date"
                  value={admissionDate}
                  onChange={(e) => setAdmissionDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PHẦN 2: YÊU CẦU HỌC TẬP VÀ CÔNG VIỆC */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs">2</span>
                  Yêu Cầu Học Tập Và Công Việc
                </h2>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 hover:text-teal-600">
                  <input
                    type="checkbox"
                    checked={skillsNotFound}
                    onChange={(e) => setSkillsNotFound(e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>Chưa tìm được thông tin</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Hai yêu cầu quan trọng khi học/làm nghề và một khó khăn thực tế của công việc.
              </p>
            </div>

            {skillsNotFound && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Đang đánh dấu: Chưa tìm được thông tin.</strong> Em có thể chuẩn bị câu hỏi để nhờ Mentor giải đáp tại buổi tham vấn Bước 4.
                </span>
              </div>
            )}

            {/* 2.1 Hai yêu cầu quan trọng */}
            <div className="space-y-3 text-xs">
              <span className="font-bold text-slate-800 block">
                Hai yêu cầu quan trọng khi học và làm nghề này:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Yêu cầu 1 (VD: Ngoại ngữ, Kỹ năng giao tiếp, Khả năng tính toán...):
                  </label>
                  <input
                    type="text"
                    value={academicRequirement1}
                    onChange={(e) => setAcademicRequirement1(e.target.value)}
                    placeholder="VD: Tiếng Anh giao tiếp & đọc tài liệu kỹ thuật thành thạo"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Yêu cầu 2 (VD: Kỹ năng logic, tư duy trừu tượng, làm việc nhóm...):
                  </label>
                  <input
                    type="text"
                    value={academicRequirement2}
                    onChange={(e) => setAcademicRequirement2(e.target.value)}
                    placeholder="VD: Tư duy giải quyết vấn đề và tính kiên trì bền bỉ"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 2.2 Một khó khăn thực tế */}
            <div className="text-xs">
              <label className="block font-bold text-slate-800 mb-1">
                Một khó khăn thực tế của việc học hoặc công việc:
              </label>
              <input
                type="text"
                value={academicDifficulty}
                onChange={(e) => setAcademicDifficulty(e.target.value)}
                placeholder="VD: Khối lượng bài vở thực hành nặng, thường xuyên phải tự cập nhật công nghệ mới, áp lực trực ca..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            {/* CÂU HỎI ĐỐI CHIẾU PHẦN 2 */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
                <span>Câu hỏi đối chiếu: Em có điểm mạnh hoặc trải nghiệm nào phù hợp với các yêu cầu trên? Em cần rèn luyện thêm điều gì?</span>
              </label>
              <textarea
                rows={2}
                value={skillsReflection}
                onChange={(e) => setSkillsReflection(e.target.value)}
                placeholder="VD: Em có khả năng tự mày mò khá tốt và thích làm việc với máy tính. Tuy nhiên khả năng tập trung lâu và vốn từ tiếng Anh chuyên ngành còn hạn chế, em cần rèn luyện thêm..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none leading-relaxed"
              />
            </div>

            {/* NGUỒN & NGÀY TRA CỨU PHẦN 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Nguồn tra cứu:</label>
                <input
                  type="text"
                  value={skillsSource}
                  onChange={(e) => setSkillsSource(e.target.value)}
                  placeholder="VD: Khung chương trình đào tạo & Phỏng vấn người trong nghề"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Ngày tra cứu:</label>
                <input
                  type="date"
                  value={skillsDate}
                  onChange={(e) => setSkillsDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PHẦN 3: CHI PHÍ HỌC TẬP */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">3</span>
                  Chi Phí Học Tập
                </h2>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 hover:text-emerald-600">
                  <input
                    type="checkbox"
                    checked={costNotFound}
                    onChange={(e) => setCostNotFound(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>Chưa tìm được thông tin</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Thời gian đào tạo, học phí dự kiến, chi phí sinh hoạt mỗi tháng và khả năng đáp ứng của gia đình.
              </p>
            </div>

            {costNotFound && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Đang đánh dấu: Chưa tìm được thông tin học phí.</strong> Mentor tại Bước 4 sẽ hỗ trợ em tra cứu mức học phí thực tế theo quy chế tự chủ của trường.
                </span>
              </div>
            )}

            {/* 3.1 Thời gian đào tạo & học phí dự kiến */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Thời gian đào tạo chuẩn:</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="7"
                    value={trainingDuration}
                    onChange={(e) => setTrainingDuration(e.target.value)}
                    placeholder="VD: 4"
                    className="w-full p-2.5 pr-14 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold pointer-events-none">
                    năm
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Học phí dự kiến (triệu VNĐ/năm):</label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={tuitionFee}
                    onChange={(e) => setTuitionFee(e.target.value)}
                    placeholder="VD: 25.5"
                    className="w-full p-2.5 pr-20 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold pointer-events-none">
                    triệu/năm
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tổng học phí toàn khóa ước tính:</label>
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl font-black text-emerald-900 text-sm flex items-center justify-between">
                  <span>{totalEstimatedTuition > 0 ? `${totalEstimatedTuition} triệu VNĐ` : '--'}</span>
                  <span className="text-[10px] text-emerald-700 font-normal">({trainingDuration} năm)</span>
                </div>
              </div>
            </div>

            {/* 3.2 Chi phí sinh hoạt dự kiến mỗi tháng */}
            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">
                Chi phí sinh hoạt dự kiến mỗi tháng (tiền phòng trọ, ăn uống, đi lại):
              </label>
              <div className="relative max-w-sm">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={monthlyLivingCost}
                  onChange={(e) => setMonthlyLivingCost(e.target.value)}
                  placeholder="VD: 4.5"
                  className="w-full p-2.5 pr-24 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold pointer-events-none">
                  triệu/tháng
                </span>
              </div>
            </div>

            {/* 3.3 Khả năng đáp ứng (Chọn 1 trong 4 mức) */}
            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-800 block">
                Khả năng đáp ứng chi phí của gia đình (Chọn 1 mức phù hợp nhất):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {FINANCIAL_FEASIBILITY_OPTIONS.map(opt => (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      financialFeasibility === opt.id ? opt.color + ' ring-2 ring-emerald-500/30' : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="financialFeasibility"
                      value={opt.id}
                      checked={financialFeasibility === opt.id}
                      onChange={(e) => setFinancialFeasibility(e.target.value)}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="space-y-0.5">
                      <span className="font-extrabold text-xs block">{opt.label}</span>
                      <p className="text-[11px] leading-relaxed opacity-90">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* CÂU HỎI ĐỐI CHIẾU PHẦN 3 */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Câu hỏi đối chiếu: Em dự kiến làm gì nếu chi phí vượt khả năng của gia đình?</span>
              </label>
              <textarea
                rows={2}
                value={financialReflection}
                onChange={(e) => setFinancialReflection(e.target.value)}
                placeholder="VD: Em sẽ tìm hiểu chính sách vay vốn sinh viên Ngân hàng CSXH, săn học bổng khuyến khích học tập, hoặc chọn phân hiệu đại học gần nhà để giảm tiền trọ..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none leading-relaxed"
              />
            </div>

            {/* NGUỒN & NGÀY TRA CỨU PHẦN 3 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Nguồn tra cứu:</label>
                <input
                  type="text"
                  value={costSource}
                  onChange={(e) => setCostSource(e.target.value)}
                  placeholder="VD: Thông báo học phí 3 công khai & Khảo sát sinh hoạt thực tế"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Ngày tra cứu:</label>
                <input
                  type="date"
                  value={costDate}
                  onChange={(e) => setCostDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PHẦN 4: CƠ HỘI VIỆC LÀM */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center text-xs">4</span>
                  Cơ Hội Việc Làm
                </h2>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 hover:text-sky-600">
                  <input
                    type="checkbox"
                    checked={jobNotFound}
                    onChange={(e) => setJobNotFound(e.target.checked)}
                    className="rounded text-sky-600 focus:ring-sky-500 w-4 h-4"
                  />
                  <span>Chưa tìm được thông tin</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Vị trí công việc muốn làm sau tốt nghiệp, hai yêu cầu tuyển dụng người mới ra trường và thông tin cơ hội việc làm.
              </p>
            </div>

            {jobNotFound && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Đang đánh dấu: Chưa tìm được thông tin việc làm.</strong> Em có thể chuẩn bị câu hỏi để hỏi cụ thể Mentor trong phiên tham vấn Bước 4.
                </span>
              </div>
            )}

            {/* 4.1 Một vị trí công việc muốn làm sau tốt nghiệp */}
            <div className="text-xs">
              <label className="block font-bold text-slate-800 mb-1">
                Một vị trí công việc em muốn làm sau khi tốt nghiệp:
              </label>
              <input
                type="text"
                value={targetJobRole}
                onChange={(e) => setTargetJobRole(e.target.value)}
                placeholder="VD: Kỹ sư lập trình Web, Chuyên viên phân tích tài chính doanh nghiệp, Dược sĩ bệnh viện..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none font-semibold text-slate-800"
              />
            </div>

            {/* 4.2 Hai yêu cầu tuyển dụng đối với người mới ra trường */}
            <div className="space-y-3 text-xs">
              <span className="font-bold text-slate-800 block">
                Hai yêu cầu tuyển dụng đối với người mới ra trường:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Yêu cầu tuyển dụng 1 (Bằng cấp, chứng chỉ, ngoại ngữ...):
                  </label>
                  <input
                    type="text"
                    value={jobRequirement1}
                    onChange={(e) => setJobRequirement1(e.target.value)}
                    placeholder="VD: Bằng cử nhân đúng chuyên ngành, chứng chỉ TOEIC 650+ hoặc IELTS 6.0"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Yêu cầu tuyển dụng 2 (Kinh nghiệm thực tập, dự án, kỹ năng mềm...):
                  </label>
                  <input
                    type="text"
                    value={jobRequirement2}
                    onChange={(e) => setJobRequirement2(e.target.value)}
                    placeholder="VD: Có sản phẩm hoặc dự án thực tế, thành thạo công cụ chuyên ngành"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 4.3 Thông tin cơ hội việc làm đã tìm được */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Thông tin về cơ hội việc làm đã tìm được (nếu có):
                </label>
                <input
                  type="text"
                  value={employmentOpportunityInfo}
                  onChange={(e) => setEmploymentOpportunityInfo(e.target.value)}
                  placeholder="VD: Báo cáo việc làm của trường ghi nhận 90% có việc làm, thị trường đang cần tuyển nhiều..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tỷ lệ việc làm sau 1 năm (%):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={employmentRate}
                    onChange={(e) => setEmploymentRate(e.target.value)}
                    placeholder="VD: 88"
                    className="w-full p-2.5 pr-8 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none text-center"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">%</span>
                </div>
              </div>
            </div>

            {/* CÂU HỎI ĐỐI CHIẾU PHẦN 4 */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
                <span>Câu hỏi đối chiếu: Em cần chuẩn bị gì để đáp ứng yêu cầu công việc này? Điều gì em muốn hỏi thêm mentor?</span>
              </label>
              <textarea
                rows={2}
                value={jobReflection}
                onChange={(e) => setJobReflection(e.target.value)}
                placeholder="VD: Em cần tích lũy portfolio dự án từ năm 2 và trau dồi ngoại ngữ. Em muốn hỏi Mentor về mức lương khởi điểm thực tế và cách tìm nơi thực tập uy tín..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
              />
            </div>

            {/* NGUỒN & NGÀY TRA CỨU PHẦN 4 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Nguồn tra cứu:</label>
                <input
                  type="text"
                  value={jobSource}
                  onChange={(e) => setJobSource(e.target.value)}
                  placeholder="VD: Báo cáo việc làm sinh viên tốt nghiệp & Tin tuyển dụng TopCV/VietnamWorks"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Ngày tra cứu:</label>
                <input
                  type="date"
                  value={jobDate}
                  onChange={(e) => setJobDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* CUỐI BƯỚC: TỔNG KẾT & CÂU HỎI MANG SANG BUỔI THAM VẤN (MENTOR) */}
          {/* ========================================================================= */}
          <div className="bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 rounded-2xl p-6 shadow-sm border-2 border-indigo-200 space-y-4">
            <div className="border-b border-indigo-100 pb-3">
              <span className="px-3 py-1 bg-indigo-600 text-white text-[11px] font-black rounded-full uppercase tracking-wider">
                Tổng Kết Bước 3 & Chuẩn Bị Cho Bước 4
              </span>
              <h2 className="text-base font-black text-slate-900 mt-2">
                Đúc Kết Nhận Thức & Chuẩn Bị Phiên Đối Thoại Cùng Mentor
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Ghi lại điều em đã hiểu thêm và câu hỏi đối chất thực tế để mang sang phiên tham vấn cùng Mentor ở Bước 4.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-700" />
                  <span>Điều em đã hiểu thêm sau khi đối chiếu thực tế cả 4 phần trên:</span>
                </label>
                <textarea
                  rows={3}
                  value={whatLearnedText}
                  onChange={(e) => setWhatLearnedText(e.target.value)}
                  placeholder="VD: Sau khi tra cứu, em nhận thấy ngành này đòi hỏi ngoại ngữ và tự học cao hơn em nghĩ. Điểm chuẩn cũng cạnh tranh nên em cần phải có phương án nguyện vọng dự phòng vừa sức..."
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-teal-700" />
                  <span>Câu hỏi cần mang sang buổi tham vấn (Bước 4 - Mentor):</span>
                </label>
                <textarea
                  rows={3}
                  value={mentorQuestionsText}
                  onChange={(e) => setMentorQuestionsText(e.target.value)}
                  placeholder="VD: 1. Thầy/Cô cho em hỏi cơ hội thực tập tại doanh nghiệp từ năm mấy?&#10;2. Nếu tài chính gia đình khó khăn thì trường có chính sách học bổng hay hỗ trợ việc làm thêm không ạ?&#10;3. Ngành này có nguy cơ bị AI cạnh tranh nhiều không ạ?..."
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none leading-relaxed font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* NÚT SUBMIT ĐỐI CHỨNG VÀ KÍCH HOẠT THUẬT TOÁN TRIAGE */}
          <div className="text-center pt-2">
            <button
              type="submit"
              className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition transform active:scale-95 text-sm flex items-center justify-center gap-2 mx-auto cursor-pointer"
            >
              <span>HOÀN TẤT ĐỐI CHỨNG & PHÂN TÍCH NHẬN THỨC BƯỚC 3</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      ) : (
        /* KẾT QUẢ PHÂN LUỒNG NHẬN THỨC THUẬT TOÁN (COGNITIVE TRIAGE SCREEN) */
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200 animate-fade-in text-slate-800">
          {triageResult.triageDecision === 'Fast-Track' ? (
            /* NHÁNH A: FAST-TRACK */
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-black">
                ✓
              </div>
              <span className="px-3.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full uppercase tracking-wide">
                Phân Luồng 2: Xác Nhận Thực Chứng Tinh Gọn (Fast-track Validation - 10 Phút)
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-2">
                Hồ Sơ Của Em Đạt Độ Tương Thích & Nhận Thức Thực Tế Tốt!
              </h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Dữ liệu đối chứng cho thấy điểm ước tính của em (<strong className="text-slate-900">{triageResult.totalStudentScore}/{triageResult.maxScale || 30}đ</strong>) 
                tương thích tốt với điểm chuẩn an toàn (<strong className="text-slate-900">{triageResult.avgCutoff}/{triageResult.maxScale || 30}đ</strong>), 
                phương án tài chính ổn định và mức độ tự chủ nhận thức cao. Hệ thống chuyển tiếp em sang <strong>Phiên xác nhận tinh gọn 10 phút cùng Mentor</strong> tại Bước 4.
              </p>

              {/* BẢNG TỔNG HỢP 4 PHẦN CHUYỂN TIẾP SANG BƯỚC 4 */}
              <div className="max-w-2xl mx-auto bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left text-xs space-y-3 mt-4">
                <span className="font-black text-slate-900 uppercase text-xs tracking-wider block border-b border-slate-200 pb-2">
                  📋 Hồ Sơ 4 Phần Đã Thẩm Định Chuyển Giao Sang Mentor:
                </span>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-indigo-700 block">1. Điều kiện xét tuyển:</span>
                    <div>• Ngành: <strong>{triageResult.targetMajor}</strong></div>
                    <div>• Trường: <strong>{triageResult.targetSchool}</strong></div>
                    <div>• Tổ hợp: <strong>{triageResult.targetCombination}</strong> ({triageResult.totalStudentScore}/{triageResult.maxScale || 30}đ)</div>
                    <div>• Chuẩn TB: <strong>{triageResult.avgCutoff}/{triageResult.maxScale || 30}đ</strong> (Δ: {triageResult.scoreGap >= 0 ? `+${triageResult.scoreGap}` : triageResult.scoreGap}đ)</div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-teal-700 block">2. Yêu cầu học & làm nghề:</span>
                    <div>• Yêu cầu: {triageResult.academicRequirement1 || 'Ngoại ngữ & Kỹ năng số'}</div>
                    <div>• Khó khăn: {triageResult.academicDifficulty || 'Áp lực học tập'}</div>
                    <div className="text-slate-500 italic mt-0.5">• Trải nghiệm: {triageResult.skillsReflection ? `"${triageResult.skillsReflection.slice(0, 70)}..."` : 'Đã đối chiếu'}</div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-emerald-700 block">3. Chi phí học tập:</span>
                    <div>• Học phí: <strong>{triageResult.tuitionFee} triệu/năm</strong> ({triageResult.trainingDuration} năm)</div>
                    <div>• Sinh hoạt: <strong>{triageResult.monthlyLivingCost || '--'} triệu/tháng</strong></div>
                    <div>• Đáp ứng: <span className="font-bold text-emerald-700">{triageResult.financialFeasibilityLabel}</span></div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-sky-700 block">4. Cơ hội việc làm:</span>
                    <div>• Vị trí mục tiêu: <strong>{triageResult.targetJobRole || 'Cử nhân/Kỹ sư'}</strong></div>
                    <div>• Tỷ lệ việc làm: <strong>{triageResult.employmentRate > 0 ? `${triageResult.employmentRate}%` : 'Đang khảo sát'}</strong></div>
                    <div>• Yêu cầu tuyển dụng: {triageResult.jobRequirement1 || 'Chứng chỉ ngoại ngữ & đồ án thực tế'}</div>
                  </div>
                </div>

                {triageResult.mentorQuestionsText && (
                  <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 mt-2 text-indigo-900">
                    <span className="font-extrabold block mb-0.5">💬 Câu hỏi của em gửi Mentor Bước 4:</span>
                    <p className="italic leading-relaxed">{triageResult.mentorQuestionsText}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => handleCompleteAction('STEP_4')}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition shadow-md hover:shadow-lg text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>TIẾP TỤC BƯỚC 4: ĐẶT LỊCH HẸN VỚI MENTOR (10P) ➔</span>
                </button>
              </div>

              <div className="pt-2 flex items-center justify-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer underline"
                >
                  ✎ Điều chỉnh số liệu đối chứng
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={handleResetStep3}
                  className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại Bước 3 (Nhập lại từ đầu)</span>
                </button>
              </div>
            </div>
          ) : (
            /* NHÁNH B: IN-DEPTH MENTORSHIP */
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto text-2xl font-black">
                ⚠️
              </div>
              <span className="px-3.5 py-1 bg-amber-100 text-amber-800 text-xs font-black rounded-full uppercase tracking-wide">
                Phân Luồng 1: Tham Vấn Trực Tiếp Chuyên Sâu (In-depth 1-on-1 - 20 Phút)
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-2">
                Phát Hiện Khoảng Cách Nhận Thức Hoặc Rào Cản Cần Tháo Gỡ!
              </h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Số liệu đối chứng ghi nhận có khoảng cách về điểm số ({triageResult.scoreGap !== null ? `${triageResult.scoreGap > 0 ? `+${triageResult.scoreGap}` : triageResult.scoreGap}đ` : 'chưa xác định'}), 
                hoặc rào cản về học phí/tài chính ({triageResult.financialFeasibilityLabel}), hoặc có thông tin trọng yếu cần xác minh. 
                Hệ thống tự động kích hoạt <strong>Phiên tham vấn 1-1 chuyên sâu 20 phút cùng Mentor</strong> tại Bước 4 để cùng em bóc tách khó khăn và xây dựng phương án dự phòng.
              </p>

              {/* BẢNG TỔNG HỢP 4 PHẦN CHUYỂN TIẾP SANG BƯỚC 4 */}
              <div className="max-w-2xl mx-auto bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left text-xs space-y-3 mt-4">
                <span className="font-black text-slate-900 uppercase text-xs tracking-wider block border-b border-slate-200 pb-2">
                  📋 Hồ Sơ 4 Phần Đã Thẩm Định Chuyển Giao Sang Mentor:
                </span>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-indigo-700 block">1. Điều kiện xét tuyển:</span>
                    <div>• Ngành: <strong>{triageResult.targetMajor}</strong></div>
                    <div>• Trường: <strong>{triageResult.targetSchool}</strong></div>
                    <div>• Tổ hợp: <strong>{triageResult.targetCombination}</strong> ({triageResult.totalStudentScore}/{triageResult.maxScale || 30}đ)</div>
                    <div>• Chuẩn TB: <strong>{triageResult.avgCutoff > 0 ? `${triageResult.avgCutoff}/${triageResult.maxScale || 30}đ` : 'Chưa có'}</strong> {triageResult.scoreGap !== null && `(Lệch: ${triageResult.scoreGap}đ)`}</div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-teal-700 block">2. Yêu cầu học & làm nghề:</span>
                    <div>• Yêu cầu: {triageResult.academicRequirement1 || 'Ngoại ngữ & Kỹ năng số'}</div>
                    <div>• Khó khăn: {triageResult.academicDifficulty || 'Áp lực học tập'}</div>
                    <div className="text-slate-500 italic mt-0.5">• Trải nghiệm: {triageResult.skillsReflection ? `"${triageResult.skillsReflection.slice(0, 70)}..."` : 'Đã đối chiếu'}</div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-emerald-700 block">3. Chi phí học tập:</span>
                    <div>• Học phí: <strong>{triageResult.tuitionFee ? `${triageResult.tuitionFee} triệu/năm` : 'Chưa rõ'}</strong></div>
                    <div>• Sinh hoạt: <strong>{triageResult.monthlyLivingCost ? `${triageResult.monthlyLivingCost} triệu/tháng` : '--'}</strong></div>
                    <div>• Tình trạng: <span className="font-bold text-amber-700">{triageResult.financialFeasibilityLabel}</span></div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="font-extrabold text-sky-700 block">4. Cơ hội việc làm:</span>
                    <div>• Vị trí mục tiêu: <strong>{triageResult.targetJobRole || 'Cử nhân/Kỹ sư'}</strong></div>
                    <div>• Tỷ lệ việc làm: <strong>{triageResult.employmentRate > 0 ? `${triageResult.employmentRate}%` : 'Chưa có số liệu'}</strong></div>
                    <div>• Yêu cầu: {triageResult.jobRequirement1 || 'Chứng chỉ ngoại ngữ & kỹ năng'}</div>
                  </div>
                </div>

                {triageResult.mentorQuestionsText && (
                  <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 mt-2 text-amber-950">
                    <span className="font-extrabold block mb-0.5">💬 Câu hỏi của em gửi Mentor Bước 4:</span>
                    <p className="italic leading-relaxed">{triageResult.mentorQuestionsText}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => handleCompleteAction('STEP_4')}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl transition shadow-md hover:shadow-lg text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>TIẾP TỤC BƯỚC 4: ĐẶT LỊCH THAM VẤN 1-1 (20P) ➔</span>
                </button>
              </div>

              <div className="pt-2 flex items-center justify-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer underline"
                >
                  ✎ Điều chỉnh số liệu đối chứng
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={handleResetStep3}
                  className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại Bước 3 (Nhập lại từ đầu)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
