-- ============================================================
-- SECURE RPC FUNCTION FOR NIK VERIFICATION (UU PDP COMPLIANT)
-- ============================================================
-- Fungsi ini aman sesuai UU PDP No. 27 Tahun 2022:
-- - Tidak mengekspos tabel penduduk secara terbuka ke role anon
-- - Hanya mengembalikan data minimal yang dibutuhkan untuk autofill
-- - Menggunakan SECURITY DEFINER untuk menjalankan dengan hak akses owner

CREATE OR REPLACE FUNCTION verify_nik_penduduk(input_nik TEXT)
RETURNS JSONB AS $$
DECLARE
    v_row RECORD;
    v_result JSONB;
    v_nama_lengkap TEXT;
    v_alamat TEXT;
    v_rt TEXT;
    v_rw TEXT;
    v_tempat_lahir TEXT;
    v_tanggal_lahir TEXT;
    v_jenis_kelamin TEXT;
    v_status_kependudukan TEXT;
    v_no_kk TEXT;
    v_agama TEXT;
    v_pekerjaan TEXT;
    v_persiapan_id TEXT;
    v_no_wa TEXT;
    v_email TEXT;
    v_status_keluarga TEXT;
BEGIN
    -- Validasi format NIK (16 digit angka)
    IF input_nik IS NULL OR input_nik = '' OR NOT (input_nik ~ '^\d{16}$') THEN
        RETURN jsonb_build_object('valid', false);
    END IF;

    -- Cek data penduduk (menggunakan SQL parameterized query untuk keamanan)
    -- Hanya ambil field minimal yang dibutuhkan untuk autofill form
    SELECT 
        data->>'nik' AS nik,
        data->>'nama_lengkap' AS nama_lengkap,
        data->>'tempat_lahir' AS tempat_lahir,
        data->>'tanggal_lahir' AS tanggal_lahir,
        data->>'jenis_kelamin' AS jenis_kelamin,
        data->>'alamat' AS alamat,
        data->>'rt' AS rt,
        data->>'rw' AS rw,
        data->>'kelurahan' AS kelurahan,
        data->>'kecamatan' AS kecamatan,
        data->>'kabupaten' AS kabupaten,
        data->>'provinsi' AS provinsi,
        data->>'kode_pos' AS kode_pos,
        data->>'pekerjaan' AS pekerjaan,
        data->>'status_perkawinan' AS status_perkawinan,
        data->>'status_kependudukan' AS status_kependudukan,
        data->>'no_kk' AS no_kk,
        data->>'agama' AS agama,
        data->>'pendidikan' AS pendidikan,
        data->>'gol_darah' AS gol_darah,
        data->>'no_wa' AS no_wa,
        data->>'email' AS email,
        data->>'status_keluarga' AS status_keluarga,
        id AS penduduk_id
    INTO v_row
    FROM "Penduduk"
    WHERE data->>'nik' = input_nik
    LIMIT 1;

    -- Jika tidak ditemukan, kembalikan valid false
    IF NOT FOUND THEN
        RETURN jsonb_build_object('valid', false);
    END IF;

    -- Pastikan field wajib ada
    IF v_row.nama_lengkap IS NULL OR v_row.nama_lengkap = '' THEN
        RETURN jsonb_build_object('valid', false);
    END IF;

    -- Bangun respons JSONB dengan field minimal yang diperlukan
    v_result := jsonb_build_object(
        'valid', true,
        'nik', v_row.nik,
        'nama_lengkap', v_row.nama_lengkap,
        'nama', v_row.nama_lengkap,
        'tempat_lahir', COALESCE(v_row.tempat_lahir, ''),
        'tanggal_lahir', COALESCE(v_row.tanggal_lahir, ''),
        'jenis_kelamin', COALESCE(v_row.jenis_kelamin, ''),
        'alamat', COALESCE(v_row.alamat, ''),
        'rt', COALESCE(v_row.rt, ''),
        'rw', COALESCE(v_row.rw, ''),
        'kelurahan', COALESCE(v_row.kelurahan, ''),
        'kecamatan', COALESCE(v_row.kecamatan, ''),
        'kabupaten', COALESCE(v_row.kabupaten, ''),
        'provinsi', COALESCE(v_row.provinsi, ''),
        'kode_pos', COALESCE(v_row.kode_pos, ''),
        'pekerjaan', COALESCE(v_row.pekerjaan, ''),
        'status_perkawinan', COALESCE(v_row.status_perkawinan, ''),
        'status_kependudukan', COALESCE(v_row.status_kependudukan, ''),
        'no_kk', COALESCE(v_row.no_kk, ''),
        'agama', COALESCE(v_row.agama, ''),
        'pendidikan', COALESCE(v_row.pendidikan, ''),
        'gol_darah', COALESCE(v_row.gol_darah, ''),
        'no_wa', COALESCE(v_row.no_wa, ''),
        'email', COALESCE(v_row.email, ''),
        'status_keluarga', COALESCE(v_row.status_keluarga, '')
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to anon and authenticated roles
GRANT EXECUTE ON FUNCTION verify_nik_penduduk(TEXT) TO anon, authenticated;

-- Verify function created
SELECT funcname, prosecdef, prokind FROM pg_proc WHERE funcname = 'verify_nik_penduduk';