import api from './axios';

/**
 * Admin API Services
 * Semua endpoint khusus untuk Admin Dashboard
 */

/**
 * Get dashboard statistics (Total Mata Kuliah, Mahasiswa, Dosen, Kelas)
 * @returns {Promise} Response dengan data statistik
 */
export const getDashboardStatistics = async () => {
  try {
    const response = await api.get('/manager/statistics');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get detailed statistics (untuk data lebih lengkap - optional)
 * @returns {Promise} Response dengan data statistik detail
 */
export const getDetailedStatistics = async () => {
  try {
    const response = await api.get('/manager/statistics/detailed');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all programs
 * @returns {Promise} Response dengan data programs
 */
export const getPrograms = async () => {
  try {
    const response = await api.get('/manager/programs');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all subjects
 * @returns {Promise} Response dengan data subjects
 */
export const getSubjects = async () => {
  try {
    const response = await api.get('/manager/subjects');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};
/**
 * Store new subject
 * @param {Object} subjectData - Data mata kuliah baru
 * @returns {Promise} Response hasil create
 */
export const storeSubject = async (subjectData) => {
  try {
    const response = await api.post('/manager/subjects', subjectData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Ambil detail matkul dari id untuk load data ke form edit
 * @param {number} subjectId - id matkul
 * @returns {Promise} Response dengan data subject
 */
export const getSubjectById = async (subjectId) => {
  try {
    const response = await api.get(`/manager/subjects/${subjectId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Update matkul yang ada
 * @param {number} subjectId - id matkul yang akan diupdate
 * @param {Object} subjectData - Data matkul yang diupdate
 * @returns {Promise} Response hasil update
 */
export const updateSubject = async (subjectId, subjectData) => {
  try {
    const response = await api.put(`/manager/subjects/${subjectId}`, subjectData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};
/**
 * Delete matkul yang ada
 * @param {number} subjectId - id matkul yang akan dihapus
 * @returns {Promise} Response hasil delete
 */
export const deleteSubject = async (subjectId) => {
  try {
    const response = await api.delete(`/manager/subjects/${subjectId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all classes
 * @returns {Promise} Response dengan data kelas
 */
export const getClasses = async () => {
  try {
    const response = await api.get('/manager/classes');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Store new class
 * @param {Object} classData - Data kelas baru
 * @returns {Promise} Response hasil create
 */
export const storeClass = async (classData) => {
  try {
    const response = await api.post('/manager/classes', classData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get detail class by ID
 * @param {number} classId - ID kelas
 * @returns {Promise} Response dengan data kelas
 */
export const getClassById = async (classId) => {
  try {
    const response = await api.get(`/manager/classes/${classId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Update class by ID
 * @param {number} classId - ID kelas
 * @param {Object} classData - Data kelas yang diupdate
 * @returns {Promise} Response hasil update
 */
export const updateClass = async (classId, classData) => {
  try {
    const response = await api.put(`/manager/classes/${classId}`, classData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Assign lecturers to class
 * @param {number} classId - ID kelas
 * @param {Array} lecturerIds - Array of lecturer IDs to assign
 * @returns {Promise} Response hasil assign
 */
export const assignLecturersToClass = async (classId, lecturerIds) => {
  try {
    const response = await api.post(`/manager/classes/${classId}/lecturers`, lecturerIds);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Assign students to class
 * @param {number} classId - ID kelas
 * @param {Array} studentIds - Array of student IDs to assign
 * @returns {Promise} Response hasil assign
 */
export const assignStudentsToClass = async (classId, studentIds) => {
  try {
    const response = await api.post(`/manager/classes/${classId}/students`, studentIds);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Remove lecturer from class
 * @param {number} classId - ID kelas
 * @param {number} lecturerId - ID dosen yang akan dihapus dari kelas
 * @returns {Promise} Response hasil remove
 */
export const removeLecturerFromClass = async (classId, lecturerId) => {
  try {
    const response = await api.delete(`/manager/classes/${classId}/lecturers/${lecturerId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Remove student from class
 * @param {number} classId - ID kelas
 * @param {number} studentId - ID mahasiswa yang akan dihapus dari kelas
 * @returns {Promise} Response hasil remove
 */
export const removeStudentFromClass = async (classId, studentId) => {
  try {
    const response = await api.delete(`/manager/classes/${classId}/students/${studentId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Generate schedule for a class
 * @param {number} classId - ID kelas
 * @param {Object} scheduleData - Data jadwal yang akan dibuat
 * @returns {Promise} Response hasil generate
 */
export const generateSchedule = async (classId, scheduleData) => {
  try {
    const response = await api.post(`/manager/classes/${classId}/generate-schedule`, scheduleData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all managers
 * @returns {Promise} Response dengan data managers
 */
export const getManagers = async () => {
  try {
    const response = await api.get('/admin/managers');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Create new manager
 * @param {Object} managerData - Data manager baru
 * @returns {Promise} Response hasil create
 */
export const storeManager = async (managerData) => {
  try {
    const response = await api.post('/admin/managers', managerData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Delete manager
 * @param {number} managerId - ID manager yang akan dihapus
 * @returns {Promise} Response hasil delete
 */
export const deleteManager = async (managerId) => {
  try {
    const response = await api.delete(`/admin/managers/${managerId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};
/**
 * Get all dosen
 * @returns {Promise} Response dengan data dosen
 */
export const getDosen = async () => {
  try {
    const response = await api.get('/manager/users-by-role', {
      params: { role: 'dosen' }
    });
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all lecturers with staff profiles
 * @returns {Promise} Response dengan data dosen
 */
export const getManagerLecturers = async () => {
  try {
    const response = await api.get('/manager/lecturers');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get BKD details for a specific lecturer (Manager View)
 * @param {number} id_user_si - ID User SI dari Dosen
 * @returns {Promise} Response dengan data BKD dosen
 */
export const getManagerDaftarBkd = async (id_user_si) => {
  try {
    const response = await api.get('/manager/bkd', {
      params: { id_user_si }
    });
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};
/**
 * Get daftar pengajuan kenaikan jabatan dosen (status: diajukan)
 * Manager only. GET /manager/bkd/pengajuan
 * @returns {Promise} Response dengan list pengajuan
 */
export const getDaftarPengajuan = async () => {
  try {
    const response = await api.get('/manager/bkd/pengajuan');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Validasi pengajuan kenaikan jabatan dosen
 * Manager only. PUT /manager/bkd/pengajuan/{id_pengajuan}/validasi
 * @param {number} idPengajuan - ID pengajuan
 * @param {Object} payload - { status: 'divalidasi_manager'|'ditolak', catatan_manager?: string }
 * @returns {Promise} Response hasil validasi
 */
export const validasiPengajuan = async (idPengajuan, payload) => {
  try {
    const response = await api.put(`/manager/bkd/pengajuan/${idPengajuan}/validasi`, payload);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Validasi BKD dosen (Setuju / Tolak) oleh Manager
 * PUT /manager/bkd/{id_bkd}/validasi-bkd
 * @param {number} idBkd - ID BebanKerjaDosen
 * @param {Object} payload - { aksi: 'setuju'|'tolak', catatan?: string }
 * @returns {Promise} Response hasil validasi BKD
 */
export const validasiBkd = async (idBkd, payload) => {
  try {
    const response = await api.put(`/manager/bkd/${idBkd}/validasi-bkd`, payload);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Tambah dosen baru
 * @param {Object} dosenData - Data dosen baru
 * @returns {Promise} Response hasil create
 */
export const storeDosen = async (dosenData) => {
  try {
    const response = await api.post('/manager/lecturers', dosenData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all mahasiswa
 * @returns {Promise} Response dengan data mahasiswa
 */
export const getMahasiswa = async () => {
  try {
    const response = await api.get('/manager/users-by-role', {
      params: { role: 'mahasiswa' }
    });
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};
/**
 * Store mahasiswa baru
 * @param {Object} mahasiswaData - Data mahasiswa baru
 * @returns {Promise} Response hasil create
 */
export const storeMahasiswa = async (mahasiswaData) => {
  try {
    const response = await api.post('/manager/students', mahasiswaData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Ubah status aktif/non-aktif user (Mahasiswa/Dosen)
 * Dapat diakses oleh Admin dan Manager
 * @param {number} userId - ID user yang akan diubah statusnya
 * @returns {Promise} Response hasil update
 */
export const toggleUserStatus = async (userId) => {
  try {
    const response = await api.patch(`/manager/users/${userId}/toggle-status`);
    return response.data;
  } catch (error) {
    console.error("Error toggling user status:", error);
    throw (error.response?.data ?? error);
  }
};

/**
 * Ubah status aktif/non-aktif manager
 * Hanya dapat diakses oleh Admin
 * @param {number} managerId - ID manager yang akan diubah statusnya
 * @returns {Promise} Response hasil update
 */
export const toggleManagerStatus = async (managerId) => {
  try {
    const response = await api.patch(`/admin/managers/${managerId}/toggle-status`);
    return response.data;
  } catch (error) {
    console.error("Error toggling manager status:", error);
    throw (error.response?.data ?? error);
  }
};

/**
 * Get all academic periods
 * @returns {Promise} Response dengan data academic periods
 */
export const getAcademicPeriods = async () => {
  try {
    const response = await api.get('/academic-periods');
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Create new academic period
 * @param {Object} periodData - Data academic period baru
 * @returns {Promise} Response hasil create
 */
export const storeAcademicPeriod = async (periodData) => {
  try {
    const response = await api.post('/academic-periods', periodData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Delete academic period by ID
 * @param {number} periodId - ID academic period yang akan dihapus
 * @returns {Promise} Response hasil delete
 */
export const deleteAcademicPeriod = async (periodId) => {
  try {
    const response = await api.delete(`/academic-periods/${periodId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get academic period by ID
 * @param {number} periodId - ID academic period
 * @returns {Promise} Response dengan data academic period
 */
export const getAcademicPeriodById = async (periodId) => {
  try {
    const response = await api.get(`/academic-periods/${periodId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Update academic period by ID
 * @param {number} periodId - ID academic period
 * @param {Object} periodData - Data academic period yang diupdate
 */
export const updateAcademicPeriod = async (periodId, periodData) => {
  try {
    const response = await api.put(`/academic-periods/${periodId}`, periodData);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Toggle status aktif/non-aktif academic period
 * @param {number} periodId - ID academic period yang akan diubah statusnya
 * @param {object} data - Data yang diaktifkan
 * @returns {Promise} Response hasil update
 */
export const toggleAcademicPeriodStatus = async (periodId, data) => {
  try {
    const response = await api.put(`/academic-periods/${periodId}/toggle-status`, data);
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get slip gaji dosen untuk bulan & tahun tertentu (Manager View)
 * @param {number} id_user_si - ID User SI dari Dosen
 * @param {number} month - Bulan (1-12)
 * @param {number} year - Tahun (misal 2026)
 * @returns {Promise} Response dengan data slip gaji
 */
export const getManagerSlipGaji = async (id_user_si, month, year) => {
  try {
    const response = await api.get('/manager/slip-gaji', {
      params: { id_user_si, month, year }
    });
    return response.data;
  } catch (error) {
    throw (error.response?.data ?? error);
  }
};

/**
 * Get Detail Presensi Matkul (Manager View)
 * @param {number} id_user_si 
 * @param {number} bulan 
 * @param {number} tahun 
 */
export const getManagerLecturerAttendanceDetail = async (id_user_si, bulan, tahun) => {
    try {
        const response = await api.get(`/manager/lecturers/${id_user_si}/attendance-detail`, {
            params: { bulan, tahun }
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Get Rekap Presensi Dosen (Manager View)
 * @param {number} id_user_si 
 * @param {number} bulan 
 * @param {number} tahun 
 */
export const getManagerRekapPresensi = async (id_user_si, bulan, tahun) => {
    try {
        const response = await api.get(`/manager/lecturers/${id_user_si}/attendance-recap`, {
            params: { bulan, tahun }
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

/**
 * Koreksi Status Presensi Dosen (Manager)
 * @param {number} id_user_si 
 * @param {number} id_schedule 
 * @param {number} id_matkul 
 * @param {string} status
 * @param {string} tanggal_asli 
 */
export const koreksiPresensiDosen = async (id_user_si, id_schedule, id_matkul, status, tanggal_asli) => {
    try {
        const response = await api.put(`/manager/lecturers/attendance-koreksi`, {
            id_user_si, id_schedule, id_matkul, status, tanggal_asli
        });
        return response.data;
    } catch (error) {
        throw (error.response?.data ?? error);
    }
};

export default {
  getDashboardStatistics,
  getDaftarPengajuan,
  validasiPengajuan,
  getDetailedStatistics,
  getPrograms,
  getManagers,
  storeManager,
  deleteManager,
  getSubjects,
  storeSubject,
  getSubjectById,
  updateSubject,
  deleteSubject,
  getClasses,
  getDosen,
  getManagerLecturers,
  getManagerDaftarBkd,
  storeDosen,
  getMahasiswa,
  storeMahasiswa,
  toggleUserStatus,
  toggleManagerStatus,
  storeClass,
  getClassById,
  updateClass,
  assignLecturersToClass,
  assignStudentsToClass,
  removeLecturerFromClass,
  removeStudentFromClass,
  generateSchedule,
  getAcademicPeriods,
  storeAcademicPeriod,
  deleteAcademicPeriod,
  getAcademicPeriodById,
  updateAcademicPeriod,
  toggleAcademicPeriodStatus,
  getManagerSlipGaji,
  getManagerLecturerAttendanceDetail,
  getManagerRekapPresensi,
  koreksiPresensiDosen,
};
