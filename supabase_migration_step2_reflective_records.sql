-- ============================================================================
-- MIGRATION: BẢNG LƯU TRỮ BIÊN BẢN ĐỐI THOẠI PHẢN TƯ BƯỚC 2 (public.step2_reflective_records)
-- Hệ Thống Hỗ Trợ Ra Quyết Định Nghề Nghiệp Có Căn Cứ (SocraCareer)
-- ============================================================================

-- 1. TẠO BẢNG LƯU TRỮ BIÊN BẢN ĐỐI THOẠI PHẢN TƯ BƯỚC 2
CREATE TABLE IF NOT EXISTS public.step2_reflective_records (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    record_id TEXT NOT NULL UNIQUE,
    student_code TEXT NOT NULL,
    workflow_version TEXT,
    step1_snapshot JSONB DEFAULT '{}'::jsonb,
    confirmed_summary JSONB DEFAULT '{}'::jsonb,
    messages JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. TẠO INDEX TỐI ƯU TRUY VẤN THEO MÃ HỌC SINH & THỜI GIAN
CREATE INDEX IF NOT EXISTS idx_step2_reflective_records_student_created
    ON public.step2_reflective_records (student_code, created_at DESC);

-- 3. CẤU HÌNH ROW LEVEL SECURITY (RLS) ĐỂ WEB GHI & ĐỌC DỮ LIỆU TRỰC TIẾP
ALTER TABLE public.step2_reflective_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read and insert step2_reflective_records" ON public.step2_reflective_records;
CREATE POLICY "Allow read and insert step2_reflective_records"
  ON public.step2_reflective_records
  FOR ALL
  USING (true)
  WITH CHECK (true);
