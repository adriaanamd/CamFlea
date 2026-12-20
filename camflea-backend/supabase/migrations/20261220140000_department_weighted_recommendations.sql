BEGIN;

-- Maps stored student_profiles.program values to canonical CamFlea department codes.
-- Mirrors camflea-backend/supabase/functions/_shared/department.ts.
CREATE OR REPLACE FUNCTION public.marketplace_department_code(_program TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
SET search_path = pg_catalog, public
AS $function$
  SELECT CASE
    WHEN nullif(btrim(_program), '') IS NULL THEN NULL
    WHEN upper(btrim(_program)) ~ '^(CCS|CBA|CEAS|CAHS|CHTM)($|[^A-Z0-9])' THEN
      lower(substring(upper(btrim(_program)) FROM '^(CCS|CBA|CEAS|CAHS|CHTM)'))
    WHEN upper(btrim(_program)) ~ '(COMPUTER SCIENCE|INFORMATION TECHNOLOGY|INFORMATION SYSTEMS|ENTERTAINMENT AND MULTIMEDIA COMPUTING|\m(BSCS|BSIT|BSIS|BSEMC)\M)' THEN
      'ccs'
    WHEN upper(btrim(_program)) ~ '(ACCOUNTANCY|BUSINESS ADMINISTRATION|CUSTOMS ADMINISTRATION|ACCOUNTING INFORMATION SYSTEM|\m(BSA|BSBA|BSCA|BSAIS)\M)' THEN
      'cba'
    WHEN upper(btrim(_program)) ~ '\m(NURSING|MIDWIFERY|BSN|BSM)\M' THEN
      'cahs'
    WHEN upper(btrim(_program)) ~ '(HOSPITALITY MANAGEMENT|TOURISM MANAGEMENT|\m(BSHM|BSTM)\M)' THEN
      'chtm'
    WHEN upper(btrim(_program)) ~ '(COMMUNICATION|EDUCATION|PHYSICAL EDUCATION|TEACHER CERTIFICATE|\m(BEED|BSED|BPED|BACOMM|ABCOMM|TCP)\M)' THEN
      'ceas'
    ELSE NULL
  END;
$function$;
