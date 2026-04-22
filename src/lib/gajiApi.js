import api from './axios';

// ========================================
// SLIP GAJI DOSEN API (C.4)
// ========================================

/**
 * Get daftar slip gaji milik dosen login
 * GET /api/lecturer/payroll?tahun=2026
 * @param {number} year - Opsional filter tahun
 */
export const getSlipGajiDosenList = async (year = null) => {
    try {
        const params = year ? { tahun: year } : {};
        const response = await api.get('/lecturer/payroll', { params });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Generate/Hitung slip gaji bulan tertentu
 * POST /api/lecturer/payroll/generate
 * @param {number} month - 1-12
 * @param {number} year  - yyyy
 */
export const generateSlipGaji = async (month, year) => {
    try {
        const response = await api.post('/lecturer/payroll/generate', {
            bulan: month,
            tahun: year
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Download PDF slip gaji
 * GET /api/lecturer/payroll/{id}/pdf
 */
export const downloadSlipGajiPdf = async (id) => {
    try {
        const response = await api.get(`/lecturer/payroll/${id}/pdf`, {
            responseType: 'blob'
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

// ========================================
// REKAP PRESESI & POTONGAN (Jembatan C.1)
// ========================================

/**
 * Get rekap presensi dosen (untuk estimasi / stats hadir)
 * GET /api/lecturer/attendance/recap?bulan=4&tahun=2026
 */
export const getRekapPresensiDosen = async (month, year) => {
    try {
        const response = await api.get('/lecturer/attendance/recap', {
            params: { bulan: month, tahun: year }
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Generate rekap presensi (biasanya dilakukan sebelum cek gaji)
 * POST /api/lecturer/attendance/recap/generate
 */
export const generateRekapPresensi = async (month, year) => {
    try {
        const response = await api.post('/lecturer/attendance/recap/generate', {
            bulan: month,
            tahun: year
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Get estimasi potongan gaji
 * GET /api/lecturer/attendance/payroll-deduction
 */
export const getPayrollDeduction = async (month, year) => {
    try {
        const response = await api.get('/lecturer/attendance/payroll-deduction', {
            params: { bulan: month, tahun: year }
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};
