'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import { getManagerLecturers, getDaftarPengajuan, validasiBkd, getManagerDaftarBkd } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { 
  BookOpenCheck,
  FlaskConical,
  HeartHandshake,
  Star,
  FileText,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
} from 'lucide-react'

const TABS = [
    { id: 'Pendidikan', label: 'Pendidikan & Pengajaran', icon: BookOpenCheck },
    { id: 'Penelitian', label: 'Penelitian', icon: FlaskConical },
    { id: 'Pengabdian', label: 'Pengabdian Masyarakat', icon: HeartHandshake },
    { id: 'Penunjang', label: 'Penunjang', icon: Star },
]

export default function ReviewBkdPage() {
  const router = useRouter()
  const params = useParams()
  const lecturerId = parseInt(params.id)

  const [lecturer, setLecturer] = useState(null)
  const [bkdData, setBkdData] = useState(null)
  const [pengajuan, setPengajuan] = useState(null) // Data pengajuan kenaikan jabatan
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('Pendidikan')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // State untuk modal konfirmasi tolak
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [catatanManager, setCatatanManager] = useState('')

  useEffect(() => {
    if (lecturerId) {
      fetchData()
    }
  }, [lecturerId])

  const fetchData = async () => {
    setLoading(true)
    try {
      setError(null)

      const [lecturersRes, pengajuanRes, bkdRes] = await Promise.allSettled([
        getManagerLecturers(),
        getDaftarPengajuan(),
        getManagerDaftarBkd(lecturerId),
      ])

      // Set data dosen
      if (lecturersRes.status === 'fulfilled' && lecturersRes.value.status === 'success') {
        const match = (lecturersRes.value.data || []).find(l => l.id_user_si === lecturerId)
        if (match) {
          setLecturer(match)
        } else {
          throw new Error('Data dosen tidak ditemukan.')
        }
      } else if (lecturersRes.status === 'rejected') {
        throw new Error(lecturersRes.reason?.message || 'Gagal memuat data dosen.')
      }

      // Cari pengajuan yang terkait dosen ini
      if (pengajuanRes.status === 'fulfilled' && pengajuanRes.value.status === 'success') {
        const found = (pengajuanRes.value.data || []).find(p => p.id_user_si === lecturerId)
        setPengajuan(found ?? null)
      }

      // Data BKD kegiatan
      if (bkdRes.status === 'fulfilled' && bkdRes.value?.status === 'success' && bkdRes.value.data?.length > 0) {
        setBkdData(bkdRes.value.data[0])
      } else {
        setBkdData(null)
      }
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err.message || 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Setujui BKD: status BebanKerjaDosen → 'disetujui'
   */
  const handleSetujui = async () => {
    if (!bkdData?.id) {
      alert('Tidak ada data BKD untuk disetujui.')
      return
    }
    setIsSubmitting(true)
    try {
      await validasiBkd(bkdData.id, { aksi: 'setuju' })
      router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)
    } catch (err) {
      const msg = err?.message || 'Terjadi kesalahan saat menyetujui BKD.'
      alert(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  /**
   * Tolak BKD: buka modal dulu untuk isi catatan
   */
  const handleTolakSubmit = async () => {
    if (!bkdData?.id) {
      alert('Tidak ada data BKD untuk ditolak.')
      return
    }
    if (!catatanManager.trim()) {
      alert('Catatan penolakan wajib diisi agar dosen mengetahui alasannya.')
      return
    }
    setIsSubmitting(true)
    try {
      await validasiBkd(bkdData.id, {
        aksi: 'tolak',
        catatan: catatanManager.trim(),
      })
      setShowRejectModal(false)
      router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)
    } catch (err) {
      const msg = err?.message || 'Terjadi kesalahan saat menolak BKD.'
      alert(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Review BKD" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />
        <main className="flex-1 flex justify-center items-center">
            <p className="text-[#015023] font-medium">Memuat data...</p>
        </main>
      </div>
    )
  }

  if (error || !lecturer) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Review BKD" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
            <ErrorMessageBoxWithButton message={error || 'Data tidak ditemukan'} action={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} buttonText="Kembali" />
        </main>
      </div>
    )
  }

  const kegiatans = bkdData?.kegiatans || []
  const activeKegiatans = kegiatans.filter(k => k.kategori === activeTab)
  const subtotal = activeKegiatans.reduce((sum, item) => sum + parseFloat(item.sks_beban || 0), 0)
  const totalAK = bkdData
    ? parseFloat(bkdData.total_sks_pendidikan || 0)
      + parseFloat(bkdData.total_sks_penelitian || 0)
      + parseFloat(bkdData.total_sks_pengabdian || 0)
      + parseFloat(bkdData.total_sks_penunjang || 0)
    : 0

  // BKD yang bisa divalidasi = yang statusnya 'diajukan'
  const hasBkdDiajukan = bkdData?.status === 'diajukan'

  return (
    <div className="min-h-screen bg-[#E8EEE9] flex flex-col relative pb-32">
      <AdminNavbar title="Review BKD" onBack={() => router.push(`/adminpage/dosen/${lecturerId}/aktivitas`)} backText="Kembali Ke Aktivitas Dosen" />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-5xl mx-auto w-full flex flex-col">
          
        {/* Header Title */}
        <div className="mb-6">
            <h1 className="text-3xl md:text-4xl font-bold text-[#015023] mb-2" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              Review BKD
            </h1>
            <p className="text-gray-600 font-medium">
              {lecturer.name} • {bkdData?.academicPeriod?.name || '-'}
            </p>
        </div>

        {/* Banner status BKD */}
        {!hasBkdDiajukan && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 md:p-5 mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-amber-800 text-sm font-medium">
              {bkdData
                ? `BKD dosen ini berstatus "${bkdData.status}" dan tidak dapat divalidasi ulang.`
                : 'Dosen belum mengajukan BKD untuk periode ini. Tombol validasi tidak tersedia.'}
            </p>
          </div>
        )}

        {/* Warning Banner */}
        <div className="bg-[#9dbfae] bg-opacity-40 border border-[#9dbfae] rounded-xl p-4 md:p-5 mb-8">
            <p className="text-[#015023] text-sm md:text-base leading-relaxed">
                Halaman ini untuk verifikasi data BKD. Klik <span className="font-bold">&quot;Lihat Bukti&quot;</span> pada setiap kegiatan untuk membuka dokumen bukti langsung di browser. Setelah selesai memeriksa, gunakan tombol aksi di bagian bawah layar.
            </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-6 md:gap-12 mb-8">
            {TABS.map(tab => {
                const isActive = activeTab === tab.id
                const Icon = tab.icon
                return (
                    <div 
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex flex-col items-center cursor-pointer group transition-all w-[100px] md:w-[120px]`}
                    >
                        <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center mb-3 transition-colors ${isActive ? 'bg-[#015023] shadow-md' : 'bg-gray-400 group-hover:bg-gray-500'}`}>
                            <Icon className="w-8 h-8 md:w-10 md:h-10 text-white" />
                        </div>
                        <span className={`text-center text-xs md:text-sm font-medium transition-colors ${isActive ? 'text-[#015023]' : 'text-gray-500 group-hover:text-gray-700'}`}>
                            {tab.label}
                        </span>
                    </div>
                )
            })}
        </div>

        {/* Content Box */}
        <div className="bg-white rounded-3xl shadow-lg p-6 md:p-8 flex-1 border border-gray-100">
            {/* Box Header */}
            <div className="flex items-center mb-8 pb-4 border-b border-gray-100">
                <div className="bg-[#9dbfae] p-2 rounded-lg mr-4 text-[#015023]">
                    {TABS.find(t => t.id === activeTab) && (() => {
                        const Icon = TABS.find(t => t.id === activeTab).icon
                        return <Icon className="w-6 h-6" />
                    })()}
                </div>
                <h2 className="text-2xl font-bold text-[#015023]" style={{ fontFamily: 'Urbanist, sans-serif' }}>
                    {TABS.find(t => t.id === activeTab)?.label}
                </h2>
            </div>

            {/* List of Activities */}
            <div className="space-y-8">
                {activeKegiatans.length === 0 ? (
                    <div className="bg-gray-50 rounded-2xl p-8 text-center text-gray-500 border border-gray-200 border-dashed">
                        Tidak ada data kegiatan yang diajukan untuk kategori ini.
                    </div>
                ) : (
                    activeKegiatans.map((item, idx) => (
                        <div key={idx} className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                            <h3 className="font-bold text-gray-500 mb-6 text-sm tracking-wider">KEGIATAN #{idx + 1}</h3>

                            <div className="space-y-5">
                                {/* Jenis Kegiatan */}
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1.5 ml-1">Jenis Kegiatan</label>
                                    <div className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-700 shadow-sm">
                                        {item.nama_kegiatan || '-'}
                                    </div>
                                </div>

                                {/* Total AK Kegiatan */}
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1.5 ml-1">Total AK Kegiatan Ini</label>
                                    <div className="w-full bg-[#467360] rounded-xl px-4 py-3 text-white flex justify-between items-center shadow-md">
                                        <span className="text-sm opacity-80">Angka Kredit</span>
                                        <span className="font-bold text-lg">{parseFloat(item.sks_beban || 0).toFixed(1)} AK</span>
                                    </div>
                                </div>

                                {/* Bukti Dokumen */}
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1.5 ml-1">Bukti Dokumen</label>
                                    <div className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 flex justify-between items-center shadow-sm">
                                        <div className="flex items-center text-gray-600 w-full">
                                            <FileText className="w-5 h-5 mr-3 text-gray-400 shrink-0" />
                                            <span className="truncate flex-1 text-sm">
                                                {item.bukti_path ? item.bukti_path.split('/').pop() : 'Tidak ada dokumen'}
                                            </span>
                                        </div>
                                        {item.bukti_path && (
                                            <a
                                                href={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}/${item.bukti_path}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-[#467360] hover:bg-[#34594A] transition-colors text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center shrink-0 ml-2"
                                            >
                                                <Eye className="w-3.5 h-3.5 mr-1.5" />
                                                Lihat Bukti
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Subtotal Box */}
            <div className="mt-8 bg-[#9dbfae] bg-opacity-60 rounded-xl p-4 flex justify-between items-center">
                <span className="text-[#015023] font-medium">Subtotal AK {TABS.find(t => t.id === activeTab)?.label}</span>
                <span className="text-[#015023] font-bold text-lg">{subtotal.toFixed(1)} AK</span>
            </div>
        </div>

      </main>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#E8EEE9] border-t border-[#9dbfae] shadow-[0_-4px_10px_rgba(0,0,0,0.05)] p-4 md:px-8 z-50">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                  <p className="text-xs text-gray-500 mb-0.5">Total AK keseluruhan</p>
                  <p className="text-2xl font-bold text-[#015023]">{totalAK.toFixed(1)} AK</p>
                  {bkdData && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Status BKD: <span className="font-semibold capitalize">{bkdData.status}</span>
                    </p>
                  )}
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setShowRejectModal(true)}
                    disabled={isSubmitting || !hasBkdDiajukan}
                    className="flex-1 md:flex-none justify-center px-8 py-3 bg-[#A00000] hover:bg-[#7a0000] text-white font-semibold rounded-xl shadow-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                      Tolak
                  </button>
                  <button 
                    onClick={handleSetujui}
                    disabled={isSubmitting || !hasBkdDiajukan}
                    className="flex-1 md:flex-none justify-center px-8 py-3 bg-[#015023] hover:bg-[#013518] text-white font-semibold rounded-xl shadow-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Memproses...' : 'Setujui'}
                  </button>
              </div>
          </div>
      </div>

      {/* Modal Tolak — Wajib isi catatan */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">

            {/* Header */}
            <div className="px-7 pt-7 pb-5">
              <h2 className="text-2xl font-bold mb-1" style={{ color: '#015023', fontFamily: 'Urbanist, sans-serif' }}>
                Tolak BKD
              </h2>
              <p className="text-sm text-gray-500">
                Tuliskan catatan yang jelas agar dosen dapat memperbaiki
              </p>
            </div>

            <hr className="border-gray-200" />

            {/* Body */}
            <div className="px-7 py-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Catatan Revisi <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={catatanManager}
                  onChange={(e) => setCatatanManager(e.target.value)}
                  placeholder="Contoh: Bukti dokumen penelitian tidak lengkap. Harap upload SK penelitian yang ditandatangani Dekan beserta salinan sertifikat presentasi..."
                  rows={5}
                  className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#015023] focus:ring-1 focus:ring-[#015023]/20 resize-none transition"
                />
                <p className="text-xs text-right mt-1.5 text-gray-400">
                  {catatanManager.length} karakter
                </p>
              </div>

              {/* Info box */}
              <div className="flex items-start gap-3 rounded-2xl px-4 py-3.5" style={{ backgroundColor: '#FEFCE8' }}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: '#A16207' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M12 17v-6M12 8V7m0 13a9 9 0 1 1 0-18 9 9 0 0 1 0 18Z" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                  </svg>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: '#854D0E' }}>
                  Catatan ini akan muncul di <strong>Riwayat BKD</strong> Dosen sebagai panduan perbaikan. Mohon tulis sejelas mungkin.
                </p>
              </div>
            </div>

            <hr className="border-gray-200" />

            {/* Footer buttons */}
            <div className="px-7 py-5 flex gap-4">
              <button
                onClick={() => { setShowRejectModal(false); setCatatanManager('') }}
                className="flex-1 py-3 rounded-2xl border-2 text-sm font-bold transition hover:bg-gray-50"
                style={{ borderColor: '#015023', color: '#015023' }}
              >
                Batal
              </button>
              <button
                onClick={handleTolakSubmit}
                disabled={isSubmitting || !catatanManager.trim()}
                className="flex-1 py-3 rounded-2xl text-sm font-bold text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#015023' }}
              >
                {isSubmitting ? 'Memproses...' : 'Kirim Catatan'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
