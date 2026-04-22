'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import Footer from '@/components/ui/footer'
import { getManagerLecturers, getDosen, getManagerSlipGaji } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { GraduationCap, X, Printer, ChevronLeft, ChevronRight, ClipboardList, AlertTriangle } from 'lucide-react'

// ─────────────────────────────────────────
// Constants & Helpers
// ─────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const MONTH_LABELS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

function formatRupiah(amount) {
  if (amount == null || isNaN(amount)) return 'Rp 0'
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

function getGradeInfo(percentage) {
  if (percentage >= 90) return { label: 'Sangat Baik', color: '#015023', level: 3 }
  if (percentage >= 75) return { label: 'Baik', color: '#DABC4E', level: 2 }
  if (percentage >= 60) return { label: 'Cukup', color: '#E8A000', level: 1 }
  return { label: 'Perlu Perhatian', color: '#C00000', level: 0 }
}

function getProgressColor(percentage) {
  if (percentage >= 90) return '#015023'
  if (percentage >= 75) return '#DABC4E'
  if (percentage >= 60) return '#E8A000'
  return '#C00000'
}

// ─────────────────────────────────────────
// Main Page Component
// ─────────────────────────────────────────

export default function SlipGajiPage() {
  const router = useRouter()
  const params = useParams()
  const lecturerId = parseInt(params.id)

  const now = new Date()
  const currentMonth = now.getMonth() // 0-indexed
  const currentYear = now.getFullYear()

  // State
  const [lecturer, setLecturer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Month navigation: we show a window of months
  const [selectedMonth, setSelectedMonth] = useState(currentMonth) // 0-indexed
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [windowStart, setWindowStart] = useState(Math.max(0, currentMonth - 1)) // show 4 months

  // Salary data per month (keyed by "YYYY-MM")
  const [salaryDataMap, setSalaryDataMap] = useState({})
  const [loadingSalary, setLoadingSalary] = useState(false)

  // Modal states
  const [showEstimasiModal, setShowEstimasiModal] = useState(false)
  const [showSlipModal, setShowSlipModal] = useState(false)

  // ── Fetch lecturer profile ──
  useEffect(() => {
    if (lecturerId) fetchLecturer()
  }, [lecturerId])

  const fetchLecturer = async () => {
    setLoading(true)
    try {
      const [managerRes, dosenRes] = await Promise.all([
        getManagerLecturers(),
        getDosen(),
      ])
      const base = (managerRes.data || []).find(l => l.id_user_si === lecturerId)
      const extra = (dosenRes.data || []).find(d => d.id_user_si === lecturerId) || {}
      if (base) {
        setLecturer({ ...base, program_name: extra.program_name || '-' })
      } else {
        throw new Error('Data dosen tidak ditemukan.')
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat data dosen.')
    } finally {
      setLoading(false)
    }
  }

  // ── Fetch salary data for selected month ──
  const fetchSalaryForMonth = useCallback(async (month, year) => {
    const key = `${year}-${String(month + 1).padStart(2, '0')}`
    if (salaryDataMap[key] !== undefined) return // already cached

    setLoadingSalary(true)
    try {
      const res = await getManagerSlipGaji(lecturerId, month + 1, year)
      setSalaryDataMap(prev => ({
        ...prev,
        [key]: res.data ?? null,
      }))
    } catch {
      setSalaryDataMap(prev => ({ ...prev, [key]: null }))
    } finally {
      setLoadingSalary(false)
    }
  }, [lecturerId, salaryDataMap])

  useEffect(() => {
    if (lecturerId) fetchSalaryForMonth(selectedMonth, selectedYear)
  }, [selectedMonth, selectedYear, lecturerId])

  // ── Derived data ──
  const salaryKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
  const salaryData = salaryDataMap[salaryKey]
  const isCurrentMonth = selectedMonth === currentMonth && selectedYear === currentYear

  // Fallback mock-like structure when API returns null (for UI demo)
  const data = salaryData ? salaryData : null

  const hadirCount = data?.jumlah_hadir ?? 0
  const totalPertemuan = data?.total_pertemuan ?? 0
  const sudahBerlangsung = data?.sudah_berlangsung ?? totalPertemuan
  const percentage = totalPertemuan > 0 ? Math.round((hadirCount / totalPertemuan) * 100) : 0
  const gradeInfo = getGradeInfo(percentage)
  const gajiPokok = data?.gaji_pokok ?? 0
  const potongan = data?.potongan ?? 0
  const gajiDiterima = data?.gaji_diterima ?? gajiPokok
  const estimasiGaji = data?.estimasi_gaji ?? (gajiPokok - potongan)

  // ── Month navigation ──
  const WINDOW_SIZE = 4
  const visibleMonths = MONTHS.slice(windowStart, windowStart + WINDOW_SIZE)

  const canScrollLeft = windowStart > 0
  const canScrollRight = windowStart + WINDOW_SIZE < MONTHS.length

  const handleScrollLeft = () => {
    if (canScrollLeft) setWindowStart(w => w - 1)
  }
  const handleScrollRight = () => {
    if (canScrollRight) setWindowStart(w => w + 1)
  }

  const handleSelectMonth = (offsetIdx) => {
    const absIdx = windowStart + offsetIdx
    setSelectedMonth(absIdx)
  }

  // ─────────────────────────────────────────
  // Loading / Error states
  // ─────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Slip Gaji" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />
        <main className="flex-1 flex justify-center items-center">
          <p className="text-[#015023] font-medium">Memuat data...</p>
        </main>
      </div>
    )
  }

  if (error || !lecturer) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Slip Gaji" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
          <ErrorMessageBoxWithButton message={error || 'Data tidak ditemukan'} action={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} buttonText="Kembali" />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
      <AdminNavbar
        title="Slip Gaji Dosen"
        onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)}
        backText="Kembali Ke Aktivitas Dosen"
      />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-6">

        {/* ── Profile Card ── */}
        <div className="bg-white rounded-xl shadow-md p-6 flex flex-col md:flex-row items-center md:items-start gap-4">
          <div className="bg-[#015023] w-16 h-16 rounded-xl flex items-center justify-center shrink-0">
            {lecturer.profile_image
              ? <img src={lecturer.profile_image} alt="Profil" className="w-full h-full object-cover rounded-xl" />
              : <GraduationCap className="w-8 h-8 text-white" />
            }
          </div>
          <div className="flex flex-col justify-center text-center md:text-left">
            <h1 className="text-xl md:text-2xl font-bold text-[#015023] mb-1" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              {lecturer.name}
            </h1>
            <p className="text-green-600 font-medium text-sm">
              {lecturer.jabatan_fungsional || (lecturer.employee_id_number ? 'Dosen' : 'Staff')}
            </p>
            <p className="text-gray-500 text-sm">{lecturer.program_name}</p>
          </div>
        </div>

        {/* ── Slip Gaji Card ── */}
        <div className="bg-white rounded-xl shadow-md p-6">

          {/* Card Header */}
          <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="bg-[#015023] p-2.5 rounded-xl shrink-0">
                <ClipboardList className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>
                  {isCurrentMonth ? 'Slip Gaji Bulanan' : 'Presensi'}
                </h2>
                {data ? (
                  <p className="text-sm text-gray-500 mt-0.5">
                    {hadirCount}/{totalPertemuan} pertemuan hadir bulan ini
                    {!isCurrentMonth ? null : (
                      <> &nbsp;·&nbsp; <span className="text-gray-400">{totalPertemuan - sudahBerlangsung} belum berlangsung</span></>
                    )}
                  </p>
                ) : (
                  <p className="text-sm text-gray-400 mt-0.5">Data tidak tersedia</p>
                )}
              </div>
            </div>

            {/* Action button */}
            {data && (
              isCurrentMonth ? (
                <button
                  onClick={() => setShowEstimasiModal(true)}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full border border-[#DABC4E] text-[#8a7220] bg-[#DABC4E]/10 hover:bg-[#DABC4E]/20 transition-colors shrink-0"
                >
                  Lihat Estimasi
                </button>
              ) : (
                <button
                  onClick={() => setShowSlipModal(true)}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full border border-[#DABC4E] text-[#8a7220] bg-[#DABC4E]/10 hover:bg-[#DABC4E]/20 transition-colors shrink-0"
                >
                  Lihat Slip Gaji
                </button>
              )
            )}
          </div>

          {/* Month Navigator */}
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={handleScrollLeft}
              disabled={!canScrollLeft}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>

            {visibleMonths.map((m, i) => {
              const absIdx = windowStart + i
              const isSelected = absIdx === selectedMonth
              return (
                <button
                  key={absIdx}
                  onClick={() => handleSelectMonth(i)}
                  className={`flex-1 py-2 rounded-full text-sm font-semibold transition-all ${
                    isSelected
                      ? 'bg-[#015023] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {m}
                </button>
              )
            })}

            <button
              onClick={handleScrollRight}
              disabled={!canScrollRight}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Loading state for salary */}
          {loadingSalary && (
            <div className="h-32 flex items-center justify-center">
              <p className="text-[#015023] text-sm font-medium">Memuat data gaji...</p>
            </div>
          )}

          {/* No Data State */}
          {!loadingSalary && !data && (
            <div className="bg-gray-50 rounded-xl p-6 text-center border border-gray-200 border-dashed">
              <AlertTriangle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-400 text-sm font-medium">Data slip gaji belum tersedia untuk bulan ini</p>
            </div>
          )}

          {/* Data Available */}
          {!loadingSalary && data && (
            <>
              {/* Progress Bar */}
              <div className="mb-2">
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-3 rounded-full transition-all duration-700"
                    style={{ width: `${percentage}%`, backgroundColor: getProgressColor(percentage) }}
                  />
                </div>
              </div>
              <p
                className="text-sm font-semibold mb-4"
                style={{ color: getProgressColor(percentage) }}
              >
                {percentage}% — {gradeInfo.label}
              </p>

              {/* Info banner for current month */}
              {isCurrentMonth && (
                <div className="bg-[#DABC4E]/10 border border-[#DABC4E]/40 rounded-xl px-4 py-3 mb-4 text-sm text-[#7a6618]">
                  Bulan <strong>{MONTH_LABELS[selectedMonth]} {selectedYear}</strong> masih berjalan.
                  Angka gaji bersifat estimasi dan akan difinalisasi saat bulan berakhir.
                </div>
              )}

              {/* Salary Boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div className="bg-gray-100 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1">Gaji Pokok</p>
                  <p className="text-xl font-bold text-[#353535]">{formatRupiah(gajiPokok)}</p>
                </div>
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: isCurrentMonth ? '#DABC4E' : '#015023' }}
                >
                  <p className="text-xs mb-1" style={{ color: isCurrentMonth ? '#7a6618' : 'rgba(255,255,255,0.7)' }}>
                    {isCurrentMonth ? 'Estimasi Gaji' : 'Gaji Diterima'}
                  </p>
                  <p className="text-xl font-bold text-white">
                    {formatRupiah(isCurrentMonth ? estimasiGaji : gajiDiterima)}
                  </p>
                </div>
              </div>

              {/* Grade tiers */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Perlu Perhatian', min: '≥0%', level: 0 },
                  { label: 'Cukup', min: '≥60%', level: 1 },
                  { label: 'Baik', min: '≥75%', level: 2 },
                  { label: 'Sangat Baik', min: '≥90%', level: 3 },
                ].map(tier => {
                  const isActive = gradeInfo.level === tier.level
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-xl px-2 py-3 text-center border transition-all ${
                        isActive
                          ? 'border-[#DABC4E] bg-[#DABC4E]/15'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <p className={`text-xs font-semibold leading-tight mb-0.5 ${isActive ? 'text-[#8a7220]' : 'text-gray-500'}`}>
                        {tier.label}
                      </p>
                      <p className={`text-xs ${isActive ? 'text-[#8a7220]' : 'text-gray-400'}`}>
                        {tier.min}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Potongan note */}
              {potongan > 0 && (
                <p className="text-center text-sm mt-4" style={{ color: '#DABC4E' }}>
                  Potongan kehadiran {formatRupiah(potongan)}
                </p>
              )}
            </>
          )}
        </div>

      </main>

      <Footer />

      {/* ═══ MODAL: Estimasi Slip Gaji ═══ */}
      {showEstimasiModal && data && (
        <EstimasiSlipModal
          lecturer={lecturer}
          data={data}
          month={selectedMonth}
          year={selectedYear}
          onClose={() => setShowEstimasiModal(false)}
        />
      )}

      {/* ═══ MODAL: Slip Gaji Resmi ═══ */}
      {showSlipModal && data && (
        <SlipGajiModal
          lecturer={lecturer}
          data={data}
          month={selectedMonth}
          year={selectedYear}
          onClose={() => setShowSlipModal(false)}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────
// Modal: Estimasi Slip Gaji (Gambar 3)
// ─────────────────────────────────────────

function EstimasiSlipModal({ lecturer, data, month, year, onClose }) {
  const printRef = useRef(null)

  const hadirCount = data?.jumlah_hadir ?? 0
  const totalPertemuan = data?.total_pertemuan ?? 0
  const sudahBerlangsung = data?.sudah_berlangsung ?? totalPertemuan
  const percentage = totalPertemuan > 0 ? Math.round((hadirCount / totalPertemuan) * 100) : 0
  const gradeInfo = getGradeInfo(percentage)
  const gajiPokok = data?.gaji_pokok ?? 0
  const potongan = data?.potongan ?? 0
  const estimasiGaji = data?.estimasi_gaji ?? (gajiPokok - potongan)
  const today = new Date()
  const printDate = today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

  const handlePrint = () => {
    const content = printRef.current?.innerHTML
    if (!content) return
    const win = window.open('', '_blank')
    win.document.write(`
      <html><head>
        <title>Estimasi Slip Gaji - ${lecturer.name} - ${MONTH_LABELS[month]} ${year}</title>
        <style>
          * { box-sizing: border-box; margin:0; padding:0; }
          body { font-family: Arial, sans-serif; background:#fff; color:#222; }
          .slip-container { max-width:520px; margin:0 auto; padding:32px 24px; }
          .slip-header { text-align:center; margin-bottom:24px; }
          .logo-circle { width:80px; height:80px; background:#015023; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 12px; }
          .badge { background:#015023; color:#fff; border-radius:8px; display:inline-flex; align-items:center; gap:8px; padding:8px 20px; font-size:14px; font-weight:bold; margin-bottom:4px; }
          .draft-tag { background:#DABC4E; color:#fff; font-size:11px; font-weight:bold; padding:3px 8px; border-radius:4px; }
          .periode { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #ddd; margin-bottom:12px; font-size:13px; }
          .section-title { font-size:11px; font-weight:700; color:#888; letter-spacing:1px; margin-bottom:8px; }
          .data-box { background:#e8eee9; border-radius:8px; padding:12px 16px; margin-bottom:16px; }
          .data-row { display:flex; gap:8px; font-size:13px; padding:4px 0; }
          .data-label { color:#555; min-width:120px; }
          .data-value { color:#222; font-weight:500; }
          .rekap-table { width:100%; border-collapse:collapse; margin-bottom:16px; }
          .rekap-table td { padding:8px 0; font-size:13px; border-bottom:1px solid #f0f0f0; }
          .rekap-table tr.highlight td { color:#DABC4E; font-weight:600; }
          .gaji-box { border-radius:8px; padding:12px 16px; margin-bottom:6px; display:flex; justify-content:space-between; font-size:14px; }
          .gaji-pokok { background:#f5f5f5; }
          .gaji-potongan { background:#fde8e8; color:#c00; }
          .gaji-total { background:#e8eee9; font-weight:700; font-size:15px; color:#015023; }
          .footer-note { text-align:center; font-size:11px; color:#888; margin-top:24px; padding-top:20px; border-top:1px solid #eee; }
          .ttd-section { text-align:center; margin:24px 0 8px; }
          hr.divider { border:none; border-top:1px dashed #ccc; margin:20px 0; }
        </style>
      </head><body>
        <div class="slip-container">${content}</div>
      </body></html>
    `)
    win.document.close()
    win.focus()
    win.print()
    win.close()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-4 overflow-hidden">

        {/* Modal toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-[#015023] text-base" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              Estimasi Slip Gaji Dosen
            </h2>
            <p className="text-xs text-gray-400">{sudahBerlangsung}/{totalPertemuan} pertemuan telah berlangsung</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full border border-[#DABC4E] bg-[#DABC4E]/10 text-[#8a7220] hover:bg-[#DABC4E]/20 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak/Unduh
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          <div ref={printRef}>

            {/* Logo & Badge */}
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-[#015023] rounded-full flex items-center justify-center mx-auto mb-3 overflow-hidden">
                <img src="/favicon2.ico" alt="UGN" className="w-14 h-14 object-contain" onError={e => { e.target.style.display='none' }} />
                <GraduationCap className="w-10 h-10 text-white hidden" />
              </div>
              <div className="inline-flex items-center gap-2 bg-[#015023] text-white rounded-lg px-5 py-2 text-sm font-bold">
                Estimasi Slip Gaji
                <span className="bg-[#DABC4E] text-white text-xs font-bold px-2 py-0.5 rounded">DRAFT</span>
              </div>
            </div>

            <hr className="border-dashed border-gray-300 mb-4" />

            {/* Periode */}
            <div className="flex justify-between text-sm pb-3 border-b border-gray-100 mb-4">
              <span className="text-gray-500">Periode:</span>
              <span className="font-semibold text-[#015023]">{MONTH_LABELS[month]} {year}</span>
            </div>

            {/* Data Dosen */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-2">DATA DOSEN</p>
            <div className="bg-[#e8eee9] rounded-xl px-4 py-3 mb-5 space-y-1.5 text-sm">
              <DataRow label="Nama" value={lecturer.name} />
              <DataRow label="NIP" value={lecturer.employee_id_number || '-'} />
              <DataRow label="Jabatan" value={lecturer.jabatan_fungsional || 'Dosen'} />
              <DataRow label="Program Studi" value={lecturer.program_name || '-'} />
              <DataRow label="Email" value={lecturer.email || '-'} />
            </div>

            {/* Rekap Kehadiran */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-3">REKAP KEHADIRAN</p>
            <table className="w-full text-sm mb-5">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-500">Total Pertemuan ({MONTH_LABELS[month]} {year})</td>
                  <td className="py-2 text-right font-semibold text-[#015023]">{totalPertemuan} pertemuan</td>
                </tr>
                <tr className="border-b border-gray-100" style={{ color: '#DABC4E' }}>
                  <td className="py-2 font-medium">Sudah Berlangsung</td>
                  <td className="py-2 text-right font-semibold">{sudahBerlangsung} pertemuan</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-500">Jumlah Hadir (termasuk koreksi)</td>
                  <td className="py-2 text-right font-semibold">{hadirCount} pertemuan</td>
                </tr>
                <tr>
                  <td className="py-2 text-gray-500">Persentase Kehadiran <span className="text-xs text-[#DABC4E] font-medium">(estimasi)</span></td>
                  <td className="py-2 text-right font-semibold">{percentage}% - {gradeInfo.label}</td>
                </tr>
              </tbody>
            </table>

            {/* Komponen Gaji */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-3">
              KOMPONEN GAJI <span className="text-[#DABC4E]">(PROYEKSI)</span>
            </p>
            <div className="space-y-2 mb-5">
              <div className="rounded-xl bg-gray-100 px-4 py-3 flex justify-between items-center">
                <span className="text-sm text-gray-500">Gaji Pokok</span>
                <span className="font-semibold text-[#353535]">{formatRupiah(gajiPokok)}</span>
              </div>
              {potongan > 0 && (
                <div className="rounded-xl px-4 py-3 flex justify-between items-center" style={{ backgroundColor: '#fde8e8' }}>
                  <span className="text-sm text-red-500">Potongan</span>
                  <span className="font-semibold text-red-500">- {formatRupiah(potongan)}</span>
                </div>
              )}
              <div className="rounded-xl px-4 py-3 flex justify-between items-center" style={{ backgroundColor: '#e8eee9' }}>
                <span className="text-sm font-bold text-[#015023]">Total Gaji Diterima</span>
                <span className="font-bold text-[#015023] text-base">{formatRupiah(estimasiGaji)}</span>
              </div>
            </div>

            {/* TTD */}
            <div className="text-center my-6">
              <p className="text-xs text-gray-500">Mengetahui,</p>
              <p className="text-sm font-bold text-[#353535] mt-1">Manager UGN</p>
            </div>

            <hr className="border-dashed border-gray-300 my-4" />

            {/* Footer */}
            <div className="text-center space-y-1">
              <p className="text-xs text-[#DABC4E]">
                Estimasi berdasarkan <strong>{hadirCount} dari {sudahBerlangsung} pertemuan</strong> yang telah berlangsung. Nilai dapat berubah.
              </p>
              <p className="text-xs text-gray-400">
                Dicetak pada {printDate} · Dokumen dibuat otomatis oleh Sistem Informasi Akademik UGN ·
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────
// Modal: Slip Gaji Resmi (Gambar 4)
// ─────────────────────────────────────────

function SlipGajiModal({ lecturer, data, month, year, onClose }) {
  const printRef = useRef(null)

  const hadirCount = data?.jumlah_hadir ?? 0
  const totalPertemuan = data?.total_pertemuan ?? 0
  const percentage = totalPertemuan > 0 ? Math.round((hadirCount / totalPertemuan) * 100) : 0
  const gradeInfo = getGradeInfo(percentage)
  const gajiPokok = data?.gaji_pokok ?? 0
  const potongan = data?.potongan ?? 0
  const gajiDiterima = data?.gaji_diterima ?? (gajiPokok - potongan)
  const today = new Date()
  const printDate = today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

  const handlePrint = () => {
    const content = printRef.current?.innerHTML
    if (!content) return
    const win = window.open('', '_blank')
    win.document.write(`
      <html><head>
        <title>Slip Gaji - ${lecturer.name} - ${MONTH_LABELS[month]} ${year}</title>
        <style>
          * { box-sizing: border-box; margin:0; padding:0; }
          body { font-family: Arial, sans-serif; background:#fff; color:#222; }
          .slip-container { max-width:520px; margin:0 auto; padding:32px 24px; }
          .slip-header { text-align:center; margin-bottom:24px; }
          .logo-circle { width:80px; height:80px; background:#015023; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 12px; }
          .badge { background:#015023; color:#fff; border-radius:8px; display:inline-flex; align-items:center; gap:8px; padding:8px 20px; font-size:14px; font-weight:bold; margin-bottom:4px; }
          .periode { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #ddd; margin-bottom:12px; font-size:13px; }
          .section-title { font-size:11px; font-weight:700; color:#888; letter-spacing:1px; margin-bottom:8px; }
          .data-box { background:#e8eee9; border-radius:8px; padding:12px 16px; margin-bottom:16px; }
          .data-row { display:flex; gap:8px; font-size:13px; padding:4px 0; }
          .rekap-table { width:100%; border-collapse:collapse; margin-bottom:16px; }
          .rekap-table td { padding:8px 0; font-size:13px; border-bottom:1px solid #f0f0f0; }
          .gaji-box { border-radius:8px; padding:12px 16px; margin-bottom:6px; display:flex; justify-content:space-between; font-size:14px; }
          .gaji-pokok { background:#f5f5f5; }
          .gaji-total { background:#e8eee9; font-weight:700; font-size:15px; color:#015023; }
          .footer-note { text-align:center; font-size:11px; color:#888; margin-top:24px; padding-top:20px; border-top:1px solid #eee; }
          hr.divider { border:none; border-top:1px dashed #ccc; margin:20px 0; }
        </style>
      </head><body>
        <div class="slip-container">${content}</div>
      </body></html>
    `)
    win.document.close()
    win.focus()
    win.print()
    win.close()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-4 overflow-hidden">

        {/* Modal toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-[#015023] text-base" style={{ fontFamily: 'Urbanist, sans-serif' }}>
            Slip Gaji Dosen
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full border border-[#DABC4E] bg-[#DABC4E]/10 text-[#8a7220] hover:bg-[#DABC4E]/20 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak/Unduh
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          <div ref={printRef}>

            {/* Logo & Badge */}
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-[#015023] rounded-full flex items-center justify-center mx-auto mb-3 overflow-hidden">
                <img src="/favicon2.ico" alt="UGN" className="w-14 h-14 object-contain" onError={e => { e.target.style.display='none' }} />
              </div>
              <div className="inline-block bg-[#015023] text-white rounded-lg px-6 py-2 text-sm font-bold">
                Slip Gaji Dosen
              </div>
            </div>

            <hr className="border-dashed border-gray-300 mb-4" />

            {/* Periode */}
            <div className="flex justify-between text-sm pb-3 border-b border-gray-100 mb-4">
              <span className="text-gray-500">Periode:</span>
              <span className="font-semibold text-[#015023]">{MONTH_LABELS[month]} {year}</span>
            </div>

            {/* Data Dosen */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-2">DATA DOSEN</p>
            <div className="bg-[#e8eee9] rounded-xl px-4 py-3 mb-5 space-y-1.5 text-sm">
              <DataRow label="Nama" value={lecturer.name} />
              <DataRow label="NIP" value={lecturer.employee_id_number || '-'} />
              <DataRow label="Jabatan" value={lecturer.jabatan_fungsional || 'Dosen'} />
              <DataRow label="Program Studi" value={lecturer.program_name || '-'} />
              <DataRow label="Email" value={lecturer.email || '-'} />
            </div>

            {/* Rekap Kehadiran */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-3">REKAP KEHADIRAN</p>
            <table className="w-full text-sm mb-5">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-500">Total Pertemuan ({MONTH_LABELS[month]} {year})</td>
                  <td className="py-2 text-right font-semibold text-[#015023]">{totalPertemuan} pertemuan</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 text-gray-500">Jumlah Hadir (termasuk koreksi)</td>
                  <td className="py-2 text-right font-semibold">{hadirCount} pertemuan</td>
                </tr>
                <tr>
                  <td className="py-2 text-gray-500">Persentase Kehadiran</td>
                  <td className="py-2 text-right font-semibold">{percentage}% - {gradeInfo.label}</td>
                </tr>
              </tbody>
            </table>

            {/* Komponen Gaji */}
            <p className="text-xs font-bold text-gray-400 tracking-widest mb-3">KOMPONEN GAJI</p>
            <div className="space-y-2 mb-5">
              <div className="rounded-xl bg-gray-100 px-4 py-3 flex justify-between items-center">
                <span className="text-sm text-gray-500">Gaji Pokok</span>
                <span className="font-semibold text-[#353535]">{formatRupiah(gajiPokok)}</span>
              </div>
              <div className="rounded-xl px-4 py-3 flex justify-between items-center" style={{ backgroundColor: '#e8eee9' }}>
                <span className="text-sm font-bold text-[#015023]">Total Gaji Diterima</span>
                <span className="font-bold text-[#015023] text-base">{formatRupiah(gajiDiterima)}</span>
              </div>
            </div>

            {/* TTD */}
            <div className="text-center my-6">
              <p className="text-xs text-gray-500">Mengetahui,</p>
              <p className="text-sm font-bold text-[#353535] mt-1">Manager UGN</p>
            </div>

            <hr className="border-dashed border-gray-300 my-4" />

            {/* Footer */}
            <p className="text-xs text-gray-400 text-center">
              Dicetak pada {printDate} · Dokumen dibuat otomatis oleh Sistem Informasi Akademik UGN ·
            </p>

          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────
// Small helper component
// ─────────────────────────────────────────

function DataRow({ label, value }) {
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 min-w-[110px]">{label}</span>
      <span className="text-gray-700 font-medium">: {value}</span>
    </div>
  )
}
