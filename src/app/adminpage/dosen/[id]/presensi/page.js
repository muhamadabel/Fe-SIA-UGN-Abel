'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import Footer from '@/components/ui/footer'
import { getManagerLecturers, getDosen, getManagerLecturerAttendanceDetail, getManagerRekapPresensi, koreksiPresensiDosen } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { 
  GraduationCap, 
  ClipboardList, 
  ChevronLeft, 
  ChevronRight,
  CalendarDays,
  PenLine,
  X,
  Info
} from 'lucide-react'

// ─────────────────────────────────────────
// Utils
// ─────────────────────────────────────────
const MONTHS_SHORT  = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
const MONTHS_LONG   = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']

function formatRp(amount) {
  if (amount == null || isNaN(amount)) return 'Rp 0'
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

export default function PresensiDosenDetail() {
  const router = useRouter()
  const params = useParams()
  const idValue = params.id
  const lecturerId = parseInt(idValue)

  const [lecturer, setLecturer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [matkulDetails, setMatkulDetails] = useState([])
  const [rekapInfo, setRekapInfo] = useState(null)

  // MOCK STATE FOR UI
  const curMonth = 3 // April (index 3)
  const curYear = 2026
  
  const [selMonth, setSelMonth] = useState(curMonth)
  const [winStart, setWinStart] = useState(2) // Start at March

  const [showMatkulModal, setShowMatkulModal] = useState(false)
  const [selectedMatkul, setSelectedMatkul] = useState(null)

  const [showKoreksiModal, setShowKoreksiModal] = useState(false)
  const [selectedPertemuan, setSelectedPertemuan] = useState(null)
  const [koreksiStatus, setKoreksiStatus] = useState('izin_resmi')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (lecturerId) {
      fetchData()
    }
  }, [lecturerId])

  const fetchData = async () => {
    setLoading(true)
    try {
      setError(null)
      const [managerLecturersRes, allDosenRes] = await Promise.all([
        getManagerLecturers(),
        getDosen(),
      ]);

      if (managerLecturersRes.status === 'success' && allDosenRes.status === 'success') {
        const baseLecturers = managerLecturersRes.data || [];
        const dosenExtras = allDosenRes.data || [];

        const baseMatch = baseLecturers.find(l => l.id_user_si === lecturerId);
        const extraMatch = dosenExtras.find(d => d.id_user_si === lecturerId) || {};

        if (baseMatch) {
          setLecturer({
            ...baseMatch,
            program_name: extraMatch.program_name || '-',
          })
        } else {
            throw new Error('Data dosen tidak ditemukan.')
        }
      }

      // Fetch Detail Matkul and Rekap from DB
      try {
          const detailRes = await getManagerLecturerAttendanceDetail(lecturerId, selMonth + 1, curYear);
          if (detailRes.status === 'success') {
              setMatkulDetails(detailRes.data || []);
          }
          const rekapRes = await getManagerRekapPresensi(lecturerId, selMonth + 1, curYear);
          if (rekapRes.status === 'success') {
              setRekapInfo(rekapRes.data || null);
          }
      } catch (attErr) {
          console.warn('Failed to fetch attendance data', attErr);
          // Set as empty/null if fails so UI still shows but empty
          setMatkulDetails([]);
          setRekapInfo(null);
      }

    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err.message || 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }

  // Refetch when month changes
  useEffect(() => {
      if (!loading && lecturerId) {
          const fetchMonthlyData = async () => {
              try {
                  const detailRes = await getManagerLecturerAttendanceDetail(lecturerId, selMonth + 1, curYear);
                  if (detailRes.status === 'success') setMatkulDetails(detailRes.data || []);
                  const rekapRes = await getManagerRekapPresensi(lecturerId, selMonth + 1, curYear);
                  if (rekapRes.status === 'success') setRekapInfo(rekapRes.data || null);
              } catch (e) {
                  console.warn(e);
              }
          };
          fetchMonthlyData();
      }
  }, [selMonth, curYear]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText={`Kembali Ke Aktivitas Dosen`} />
        <main className="flex-1 flex justify-center items-center">
            <p className="text-[#015023] font-medium">Memuat data...</p>
        </main>
      </div>
    )
  }

  if (error || !lecturer) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
            <ErrorMessageBoxWithButton message={error || 'Data tidak ditemukan'} action={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} buttonText="Kembali" />
        </main>
      </div>
    )
  }

  // Month navigation logic
  const WIN = 4;
  const canLeft  = winStart > 0;
  const canRight = winStart + WIN < MONTHS_SHORT.length;
  const visMonths = MONTHS_SHORT.slice(winStart, winStart + WIN);

  const openMatkulModal = (matkul) => {
      setSelectedMatkul(matkul);
      setShowMatkulModal(true);
  }

  const openKoreksiModal = (pertemuan) => {
      setSelectedPertemuan(pertemuan);
      setKoreksiStatus('izin_resmi');
      setShowKoreksiModal(true);
  }

  const handleSimpanKoreksi = async () => {
      if (!selectedPertemuan) return;
      setIsSubmitting(true);
      try {
          await koreksiPresensiDosen(lecturerId, selectedPertemuan.id, selectedMatkul.id, koreksiStatus, selectedPertemuan.tanggal_asli);
          
          // Re-fetch detail
          const detailRes = await getManagerLecturerAttendanceDetail(lecturerId, selMonth + 1, curYear);
          if (detailRes.status === 'success') {
              setMatkulDetails(detailRes.data || []);
              
              // Update specific matkul selection to re-render the list seamlessly
              const updatedMatkul = detailRes.data.find(m => m.id === selectedMatkul.id);
              if (updatedMatkul) setSelectedMatkul(updatedMatkul);
          }
          setShowKoreksiModal(false);
          setShowMatkulModal(true);
      } catch (err) {
          alert('Gagal menyimpan koreksi: ' + err.message);
      } finally {
          setIsSubmitting(false);
      }
  }

  // Derive stats from rekapInfo / matkulDetails
  const hadir = rekapInfo?.total_hadir ?? matkulDetails.reduce((acc, m) => acc + (m.hadir || 0), 0);
  const total = rekapInfo?.total_hari_kerja ?? matkulDetails.reduce((acc, m) => acc + (m.total || 0), 0);
  const belum_berlangsung = matkulDetails.reduce((acc, m) => acc + (m.belum_berlangsung || 0), 0);
  const alphaCount = rekapInfo?.total_alpha ?? 0;
  
  const baseForPct = total > 0 ? total : 0;
  const estimasi_pct = baseForPct > 0 ? Math.round((hadir / baseForPct) * 100) : 0;
  const ptc_status = estimasi_pct >= 90 ? 'Sangat Baik' : estimasi_pct >= 75 ? 'Baik' : estimasi_pct >= 60 ? 'Cukup' : 'Perlu Perhatian';
  const progressBg = ptc_status === 'Sangat Baik' ? '#015023' : ptc_status === 'Baik' ? '#DABC4E' : ptc_status === 'Cukup' ? '#E8A000' : '#C00000';

  const gajiPokok = 9500000;
  const faktorPct = ptc_status === 'Sangat Baik' || ptc_status === 'Baik' ? 100 : ptc_status === 'Cukup' ? 75 : 50;
  const potonganKehadiran = rekapInfo?.total_potongan ?? (gajiPokok * ((100 - faktorPct) / 100));
  const estimasiGaji = gajiPokok - potonganKehadiran;

  return (
    <div className="min-h-screen flex flex-col pb-12" style={{ backgroundColor: '#E8EEE9', fontFamily: 'Urbanist, sans-serif' }}>
      <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-6">
        
        {/* Profile Card */}
        <div className="bg-white rounded-xl shadow-md p-6 flex flex-col md:flex-row items-center md:items-start gap-4">
          <div className="bg-[#015023] w-16 h-16 rounded-xl flex items-center justify-center shrink-0">
            {lecturer.profile_image ? (
                <img src={lecturer.profile_image} alt="Profile" className="w-full h-full object-cover rounded-xl" />
            ) : (
                <GraduationCap className="w-8 h-8 text-white" />
            )}
          </div>
          <div className="flex flex-col justify-center text-center md:text-left h-full">
            <h1 className="text-xl md:text-2xl font-bold text-[#015023] mb-1" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              {lecturer.name}
            </h1>
            <p className="text-[#353535] font-medium text-sm">
              Kepala Program Studi
            </p>
            <p className="text-gray-500 text-sm">
              {lecturer.program_name}
            </p>
          </div>
        </div>

        {/* Presensi Estimasi Card */}
        <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-start justify-between mb-2">
                <div className="flex items-center">
                    <div className="bg-[#015023] p-2.5 rounded-xl mr-4 flex-shrink-0 mt-1">
                        <ClipboardList className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>Presensi</h2>
                        <p className="text-gray-500 text-sm mt-0.5">
                            <span className="text-[#353535] font-medium">{hadir}/{total}</span> pertemuan hadir bulan ini &nbsp;·&nbsp; <span>{belum_berlangsung} belum berlangsung</span>
                            {alphaCount > 0 && <span> &nbsp;·&nbsp; <span className="text-red-500">{alphaCount} Alpha</span></span>}
                        </p>
                    </div>
                </div>
                <button
                  className="text-xs font-semibold px-4 py-1.5 rounded-full border transition shrink-0"
                  style={{
                    borderColor: '#DABC4E',
                    color: '#8a7220',
                    backgroundColor: 'rgba(218,188,78,0.2)',
                  }}
                >
                  Lihat Estimasi
                </button>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center gap-2 mb-4 mt-4">
                <button
                    onClick={() => canLeft && setWinStart(w => w - 1)}
                    disabled={!canLeft}
                    className="w-8 h-8 flex items-center justify-center rounded-xl border transition"
                    style={{ borderColor: '#e5e7eb', opacity: canLeft ? 1 : 0.3 }}
                >
                    <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>

                {visMonths.map((m, i) => {
                    const abs = winStart + i;
                    const isSel = abs === selMonth;
                    return (
                        <button
                            key={abs}
                            onClick={() => setSelMonth(abs)}
                            className="flex-1 py-1.5 rounded-full text-sm font-semibold transition-all"
                            style={{
                                backgroundColor: isSel ? '#015023' : '#f3f4f6',
                                color: isSel ? '#fff' : '#6b7280',
                            }}
                        >
                        {m}
                        </button>
                    );
                })}

                <button
                    onClick={() => canRight && setWinStart(w => w + 1)}
                    disabled={!canRight}
                    className="w-8 h-8 flex items-center justify-center rounded-xl border transition"
                    style={{ borderColor: '#e5e7eb', opacity: canRight ? 1 : 0.3 }}
                >
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                </button>
            </div>

            {/* Progress bar */}
            <div className="mb-2 mt-4 mt-6">
                <div className="flex w-full h-2 rounded-full overflow-hidden bg-gray-200">
                    <div className="h-full transition-all duration-1000" style={{ width: `${estimasi_pct}%`, backgroundColor: progressBg }}></div>
                </div>
            </div>
            <p className="text-[#DABC4E] text-sm font-semibold mb-5 items-center" style={{ color: progressBg }}>
                {estimasi_pct}% — {ptc_status}
            </p>

            {/* Warning Banner */}
            <div
                className="rounded-xl px-4 py-3 mb-5 text-sm text-center"
                style={{ backgroundColor: '#F9ECD9', border: 'none', color: '#8a7220' }}
            >
                Bulan <strong>{MONTHS_LONG[selMonth]} {curYear}</strong> masih berjalan. Angka gaji bersifat estimasi dan akan difinalisasi saat bulan berakhir.
            </div>

            {/* Salary Cards */}
            <div className="grid grid-cols-3 gap-3 mb-5">
                <div className="rounded-xl border border-gray-100 p-3 bg-[#E8EEE9]">
                    <p className="text-xs text-gray-500 mb-1">Gaji Pokok</p>
                    <p className="text-sm font-bold text-[#353535]">{formatRp(gajiPokok)}</p>
                </div>
                <div className="rounded-xl border border-gray-100 p-3 bg-[#E8EEE9]">
                    <p className="text-xs text-gray-500 mb-1">Faktor Est.</p>
                    <p className="text-sm font-bold text-[#353535]">× {faktorPct}%</p>
                </div>
                <div className="rounded-xl p-3 bg-[#AEA34E] text-white">
                    <p className="text-xs mb-1 text-white/80">Estimasi Gaji</p>
                    <p className="text-sm font-bold">{formatRp(estimasiGaji)}</p>
                </div>
            </div>

            {/* Grades */}
            <div className="grid grid-cols-4 gap-2 mb-4">
                <GradeBox label="Perlu Perhatian" val="≥0%" active={ptc_status === 'Perlu Perhatian'} />
                <GradeBox label="Cukup" val="≥60%" active={ptc_status === 'Cukup'} />
                <GradeBox label="Baik" val="≥75%" active={ptc_status === 'Baik'} />
                <GradeBox label="Sangat Baik" val="≥90%" active={ptc_status === 'Sangat Baik'} />
            </div>

            <p className="text-[#DABC4E] text-center text-sm">
                Potongan kehadiran: {formatRp(potonganKehadiran)}
            </p>
        </div>

        {/* Detail Kehadiran per Mata Kuliah */}
        <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                    <div className="bg-[#015023] p-2.5 rounded-xl mr-3 flex-shrink-0">
                        <CalendarDays className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>Detail Kehadiran per Mata Kuliah</h2>
                </div>
                <div className="bg-[#8CBCA3] text-[#015023] text-xs font-bold px-3 py-1 rounded-full">
                    {matkulDetails.length} matkul
                </div>
            </div>

            <p className="text-sm text-gray-500 mb-4">
                Klik baris <span className="text-red-500">Tidak Hadir</span> atau <span className="text-[#558266]">Matkul</span> untuk detail
            </p>

            <div className="space-y-3">
                {matkulDetails.length === 0 && (
                    <div className="text-center p-6 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-sm">
                        Belum ada data mata kuliah dan presensi untuk bulan ini.
                    </div>
                )}
                {matkulDetails.map((matkul, idx) => (
                    <div 
                        key={idx} 
                        className="border border-gray-300 rounded-xl p-4 flex justify-between items-center cursor-pointer hover:border-[#015023] transition"
                        onClick={() => openMatkulModal(matkul)}
                    >
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h3 className="font-semibold text-[#353535] text-sm">{matkul.nama}</h3>
                                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#E8EEE9] text-[#558266]">
                                    {matkul.belum_berlangsung} belum
                                </span>
                            </div>
                            <p className="text-xs text-gray-500">{matkul.kode} &nbsp;·&nbsp; {matkul.kelas}</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-right">
                                <p className="font-bold text-[#353535] text-sm leading-tight">{matkul.hadir}/{matkul.total} <span className="text-gray-400 font-normal text-xs"> /{matkul.kumulatif} </span></p>
                                <p className="font-semibold text-xs leading-tight" style={{ color: matkul.est_pct >= 75 ? '#015023' : '#DABC4E' }}>{matkul.est_pct}% est.</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-300" />
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </main>

      {/* MODAL 1: DAFTAR KEHADIRAN (Gambar 3) */}
      {showMatkulModal && selectedMatkul && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 font-sans" onClick={() => setShowMatkulModal(false)}>
              <div className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                  {/* Header */}
                  <div className="bg-[#DABC4E] px-6 py-4 flex grid grid-cols-4">
                      <div className="font-bold text-[#353535] text-sm text-center col-span-1">Ke-</div>
                      <div className="font-bold text-[#353535] text-sm text-center col-span-1">Tanggal</div>
                      <div className="font-bold text-[#353535] text-sm text-center col-span-1">Status</div>
                      <div className="font-bold text-[#353535] text-sm text-center col-span-1">Aksi</div>
                  </div>
                  {/* Actual Header with 5 columns as in Image 3 */}
                  <div className="bg-[#DABC4E] px-8 py-4 flex justify-between absolute top-0 w-full z-10 text-sm font-bold text-[#353535]">
                      <div className="w-12 text-center">Ke-</div>
                      <div className="flex-1 text-center pr-10">Tanggal</div>
                      <div className="w-32 text-center">Jam</div>
                      <div className="w-40 text-center">Status</div>
                      <div className="w-16 text-center">Aksi</div>
                  </div>

                  {/* List Body */}
                  <div className="p-8 pt-20 overflow-y-auto w-full bg-white flex-1 space-y-2">
                       {selectedMatkul?.pertemuan?.map((p, idx) => (
                           <div key={idx} className="flex justify-between items-center py-3 border-b border-gray-50 text-sm">
                               <div className="w-12 text-center text-gray-600">{p.ke}</div>
                               <div className="flex-1 text-center text-gray-600 pr-10">{p.tanggal}</div>
                               <div className="w-32 text-center text-gray-500">{p.jam}</div>
                               <div className="w-40 text-center">
                               {p.status === 'Hadir' && (
                                   <div className="bg-[#A4DEB8] text-[#015023] py-1.5 px-3 rounded text-sm font-medium mx-auto w-3/4">
                                       Hadir
                                   </div>
                               )}
                               {p.status === 'Tidak Hadir' && (
                                    <div className="bg-[#EEB2B6] text-[#A61C24] py-1.5 px-3 rounded text-sm font-medium mx-auto w-3/4">
                                        Tidak Hadir
                                    </div>
                               )}
                               {p.status !== 'Hadir' && p.status !== 'Tidak Hadir' && (
                                    <div className="bg-[#E4F3E9] text-[#71A886] py-1.5 px-3 rounded text-sm font-medium mx-auto w-11/12 capitalize">
                                        {p.status.split('_').join(' ')}
                                    </div>
                               )}
                               </div>
                               <div className="w-16 flex justify-center text-center">
                                   {p.editable ? (
                                       <button 
                                        className="bg-[#EEB2B6] text-[#A61C24] p-1.5 rounded-full hover:bg-red-300 transition"
                                        onClick={() => {
                                            setShowMatkulModal(false);
                                            openKoreksiModal(p);
                                        }}
                                       >
                                           <PenLine className="w-4 h-4" />
                                       </button>
                                   ) : (
                                       <div className="w-5 h-1 bg-gray-500 rounded-full mt-2"></div>
                                   )}
                               </div>
                           </div>
                       ))}
                  </div>
              </div>
          </div>
      )}

      {/* MODAL 2: KOREKSI STATUS KEHADIRAN (Gambar 4) */}
      {showKoreksiModal && selectedPertemuan && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 font-sans" onClick={() => setShowKoreksiModal(false)}>
              <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                    <div className="p-6 border-b border-gray-200">
                        <h2 className="text-xl font-bold text-[#015023] mb-2" style={{ fontFamily: 'Urbanist, sans-serif' }}>Koreksi Status Kehadiran</h2>
                        <p className="text-gray-500 text-sm">
                            Pertemuan ke-{selectedPertemuan.ke} &nbsp;·&nbsp; {selectedPertemuan.tanggal.replace('Senin', 'Sen,')}
                        </p>
                    </div>
                    
                    <div className="p-6 space-y-6">
                        {/* Matkul Info */}
                        <div className="bg-[#E8EEE9] rounded-xl p-4 flex items-center gap-4">
                            <div className="bg-transparent border-2 border-[#015023] rounded p-1">
                                <CalendarDays className="w-6 h-6 text-[#015023]" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-[#015023] text-sm">Pemrograman Web Lanjut</h3>
                                <p className="text-xs text-gray-500">ABC &nbsp;·&nbsp; 10:00-12:00</p>
                            </div>
                        </div>

                        {/* Info Banner */}
                        <div className="bg-[#F8EED9] p-4 rounded-xl flex items-start gap-4">
                            <div className="bg-[#A48F5B] rounded-full p-1 mt-0.5 w-5 h-5 flex items-center justify-center flex-shrink-0">
                                <span className="text-white font-bold text-xs">i</span>
                            </div>
                            <p className="text-sm text-[#A48F5B]">
                                Status <strong>Izin, Sakit, atau Tugas Luar</strong> akan dihitung sebagai <strong>hadir</strong> dalam perhitungan gaji.
                            </p>
                        </div>

                        {/* Options */}
                        <div>
                            <p className="text-gray-500 text-sm mb-3">Pilih kategori ketidakhadiran:</p>
                            <div className="space-y-3">
                                <RadioOption title="Izin Resmi" desc="Ketidakhadiran disetujui secara resmi dengan surat keterangan" active={koreksiStatus === 'izin_resmi'} onClick={() => setKoreksiStatus('izin_resmi')} />
                                <RadioOption title="Sakit" desc="Ketidakhadiran karena alasan kesehatan dengan surat dokter" active={koreksiStatus === 'sakit'} onClick={() => setKoreksiStatus('sakit')} />
                                <RadioOption title="Tugas Luar" desc="Dosen sedang ditugaskan oleh kampus untuk penugasan luar" active={koreksiStatus === 'tugas_luar'} onClick={() => setKoreksiStatus('tugas_luar')} />
                            </div>
                        </div>
                    </div>

                    <div className="p-6 border-t border-gray-100 flex items-center justify-between gap-4 mt-2">
                        <button 
                            className="flex-1 py-3 border border-gray-400 rounded-xl font-bold text-[#015023] hover:bg-gray-50 transition"
                            onClick={() => {
                                setShowKoreksiModal(false)
                                setShowMatkulModal(true)
                            }}
                            disabled={isSubmitting}
                        >
                            Batal
                        </button>
                        <button 
                            onClick={handleSimpanKoreksi}
                            disabled={isSubmitting}
                            className="flex-1 py-3 bg-[#015023] text-white rounded-xl font-bold hover:bg-[#01411D] transition disabled:opacity-50"
                        >
                            {isSubmitting ? 'Menyimpan...' : 'Simpan Koreksi'}
                        </button>
                    </div>
              </div>
          </div>
      )}
    </div>
  )
}

function GradeBox({ label, val, active }) {
    if (active) {
        return (
            <div className="rounded-xl p-2 border-2 border-[#DABC4E] bg-[#FDFBF2] text-center shadow-[0_0_10px_rgba(218,188,78,0.3)] min-h-[60px] flex flex-col justify-center transition-all">
                <p className="text-xs font-bold text-[#8a7220] leading-tight mb-0.5">{label}</p>
                <p className="text-[10px] text-[#8a7220]">{val}</p>
            </div>
        )
    }
    return (
        <div className="rounded-xl p-2 border border-gray-300 text-center min-h-[60px] flex flex-col justify-center transition-all">
            <p className="text-xs font-semibold text-gray-600 leading-tight mb-0.5">{label}</p>
            <p className="text-[10px] text-gray-400">{val}</p>
        </div>
    )
}

function RadioOption({ title, desc, active, onClick }) {
    return (
        <label 
            className={`flex items-center gap-4 p-4 border rounded-2xl cursor-pointer hover:bg-gray-50 transition ${active ? 'border-[#A48F5B] bg-[#FFFBF2]' : 'border-gray-200'}`}
            onClick={onClick}
        >
            <div className="w-6 h-6 border-2 border-[#A48F5B] rounded flex items-center justify-center flex-shrink-0 bg-white">
                {active && <div className="w-3 h-3 bg-[#A48F5B] rounded-sm"></div>}
            </div>
            <div>
                <p className={`font-bold text-sm ${active ? 'text-[#A48F5B]' : 'text-gray-700'}`}>{title}</p>
                <p className="text-xs text-gray-500 mt-1">{desc}</p>
            </div>
        </label>
    )
}
