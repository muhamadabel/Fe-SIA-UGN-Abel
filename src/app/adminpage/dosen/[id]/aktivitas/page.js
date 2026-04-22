'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import Footer from '@/components/ui/footer'
import { getManagerLecturers, getDosen, getManagerDaftarBkd } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { 
  GraduationCap, 
  CalendarCheck, 
  BookOpenCheck,
  FlaskConical,
  BookText,
  HeartHandshake,
  Receipt
} from 'lucide-react'

export default function AktivitasDosenPage() {
  const router = useRouter()
  const params = useParams()
  const idValue = params.id
  const lecturerId = parseInt(idValue)

  const [lecturer, setLecturer] = useState(null)
  const [bkdData, setBkdData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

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

      // Fetch BKD Data separately so it doesn't block Profile if BKD fails
      try {
          const bkdRes = await getManagerDaftarBkd(lecturerId);
          if (bkdRes && bkdRes.status === 'success' && bkdRes.data && bkdRes.data.length > 0) {
              setBkdData(bkdRes.data[0]); // Take the most recent period BKD
          } else {
              setBkdData(null) // No BKD data
          }
      } catch(bkdErr) {
          console.warn("Could not fetch BKD:", bkdErr)
          setBkdData(null)
      }

    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err.message || 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}`)} backText={`Kembali Ke Detail Dosen`} />
        <main className="flex-1 flex justify-center items-center">
            <p className="text-[#015023] font-medium">Memuat data...</p>
        </main>
      </div>
    )
  }

  if (error || !lecturer) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}`)} backText="Kembali Ke Detail Dosen" />
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
            <ErrorMessageBoxWithButton message={error || 'Data tidak ditemukan'} action={() => router.push(`/adminpage/dosen/${lecturerId}`)} buttonText="Kembali" />
        </main>
      </div>
    )
  }

  // Calculate totals or use fallbacks
  const totalAK = bkdData ? (
      parseFloat(bkdData.total_sks_pendidikan || 0) + 
      parseFloat(bkdData.total_sks_penelitian || 0) + 
      parseFloat(bkdData.total_sks_pengabdian || 0) + 
      parseFloat(bkdData.total_sks_penunjang || 0)
  ) : 0;
  
  const targetAK = 400; // Static target based on UI
  const progressAK = Math.min(Math.round((totalAK / targetAK) * 100), 100) || '-';

  // Filter activities
  const kegiatans = bkdData?.kegiatans || [];
  const penelitianList = kegiatans.filter(k => k.kategori === 'Penelitian');
  const publikasiList = []; // Backend currently doesn't separate Publikasi from Penelitian. We'll leave it empty/fallback
  const pengabdianList = kegiatans.filter(k => k.kategori === 'Pengabdian');

  return (
    <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
      <AdminNavbar title="Aktivitas Dosen" onBack={() => router.push(`/adminpage/dosen/${lecturerId}`)} backText="Kembali Ke Detail Dosen" />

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
            <p className="text-green-600 font-medium text-sm">
              {lecturer.employee_id_number ? 'Dosen' : 'Staff'}
            </p>
            <p className="text-gray-500 text-sm">
              {lecturer.program_name}
            </p>
          </div>
        </div>

        {/* Presensi Card (Clickable) */}
        <div 
            className="bg-white rounded-xl shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-[#DABC4E]"
            onClick={() => router.push(`/adminpage/dosen/${lecturerId}/presensi`)}
        >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-4">
                <div className="flex items-center">
                    <div className="bg-[#015023] p-2.5 rounded-xl mr-4 flex-shrink-0">
                        <CalendarCheck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>Presensi</h2>
                        <p className="text-[#353535] text-lg font-medium mt-1">
                            8/16 <span className="text-gray-500 text-sm font-normal">Pertemuan hadir</span>
                        </p>
                    </div>
                </div>
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#DABC4E]/15 text-[#8a7220] border border-[#DABC4E]/40">
                    Detail →
                </span>
            </div>
            <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-[#DABC4E] h-1.5 rounded-full" style={{ width: '75%' }}></div>
                </div>
                <p className="text-[#DABC4E] text-sm mt-2 font-medium">75% - Baik</p>
            </div>
        </div>

        {/* Angka Kredit Card (Clickable) */}
        <div 
            className="bg-white rounded-xl shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-[#DABC4E]"
            onClick={() => router.push(`/adminpage/dosen/${lecturerId}/bkd`)}
        >
            <div className="flex items-center mb-4">
                <div className="bg-[#015023] p-2.5 rounded-xl mr-4 flex-shrink-0">
                    <BookOpenCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>Angka Kredit</h2>
                    <p className="text-[#353535] text-lg font-medium mt-1">
                        {totalAK > 0 ? totalAK : '-'} / {targetAK} poin <span className="text-gray-500 text-sm font-normal">(target kumulatif periode ini)</span>
                    </p>
                </div>
            </div>
            <div className="mt-4 mb-6">
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-[#DABC4E] h-1.5 rounded-full transition-all duration-1000" style={{ width: totalAK > 0 ? `${progressAK}%` : '0%' }}></div>
                </div>
                <p className="text-[#DABC4E] text-sm mt-2 font-medium">{progressAK}% dari target</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatusBox label="Pendidikan & Pengajaran" value={bkdData?.total_sks_pendidikan} />
                <StatusBox label="Penelitian" value={bkdData?.total_sks_penelitian} />
                <StatusBox label="Pengabdian Masyarakat" value={bkdData?.total_sks_pengabdian} />
                <StatusBox label="Penunjang" value={bkdData?.total_sks_penunjang} />
            </div>
        </div>

        {/* Slip Gaji Card (Clickable) */}
        <div 
            className="bg-white rounded-xl shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-[#DABC4E]"
            onClick={() => router.push(`/adminpage/dosen/${lecturerId}/slip-gaji`)}
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center">
                    <div className="bg-[#015023] p-2.5 rounded-xl mr-4 flex-shrink-0">
                        <Receipt className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>Slip Gaji</h2>
                        <p className="text-gray-500 text-sm mt-0.5">Lihat riwayat dan estimasi slip gaji dosen</p>
                    </div>
                </div>
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#DABC4E]/15 text-[#8a7220] border border-[#DABC4E]/40">
                    Lihat →
                </span>
            </div>
        </div>

        {/* Penelitian Card */}
        <ActivityCard 
            icon={<FlaskConical className="w-6 h-6 text-white" />}
            title="Penelitian"
            count={penelitianList.length}
            list={penelitianList.map(p => ({
                title: p.nama_kegiatan,
                year: '2025', // Fallback, DB doesn't store per-item year currently
                role: p.sks_beban ? `SKS: ${p.sks_beban}` : '-',
                status: 'Selesai' // Fallback
            }))}
        />

        {/* Publikasi Ilmiah Card */}
        <ActivityCard 
            icon={<BookText className="w-6 h-6 text-white" />}
            title="Publikasi Ilmiah"
            count={publikasiList.length}
            list={publikasiList}
        />

        {/* Pengabdian Masyarakat Card */}
        <ActivityCard 
            icon={<HeartHandshake className="w-6 h-6 text-white" />}
            title="Pengabdian Masyarakat"
            count={pengabdianList.length}
            list={pengabdianList.map(p => ({
                title: p.nama_kegiatan,
                year: '2025',
                role: p.sks_beban ? `SKS: ${p.sks_beban}` : '-',
                status: 'Selesai'
            }))}
        />

      </main>
      <Footer />
    </div>
  )
}

function StatusBox({ label, value }) {
    return (
        <div className="bg-[#E8EEE9] rounded-lg p-3 text-center border border-gray-100">
            <p className="text-xs text-gray-600 mb-1 leading-tight">{label}</p>
            <p className="font-bold text-[#015023]">{value > 0 ? value : '-'} poin</p>
        </div>
    )
}

function ActivityCard({ icon, title, count, list }) {
    return (
        <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <div className="bg-[#015023] p-2.5 rounded-xl mr-4 flex-shrink-0">
                        {icon}
                    </div>
                    <h2 className="text-lg font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>{title}</h2>
                </div>
                <div className="bg-[#9dbfae] text-[#015023] text-xs font-bold px-3 py-1 rounded-full">
                    {count} {title === 'Publikasi Ilmiah' ? 'karya' : title === 'Penelitian' ? 'proyek' : 'kegiatan'}
                </div>
            </div>
            
            <div className="space-y-4">
                {list.length === 0 ? (
                    <p className="text-sm text-gray-500 py-2 border border-gray-200 rounded-xl px-4">- Belum ada data -</p>
                ) : (
                    list.map((item, idx) => (
                        <div key={idx} className="border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <h3 className="font-medium text-[#353535] text-sm md:text-base mb-1">{item.title}</h3>
                                <div className="flex items-center text-xs text-gray-500 space-x-2">
                                    <span>{item.year || '-'}</span>
                                    <span>•</span>
                                    <span>{item.role || '-'}</span>
                                </div>
                            </div>
                            <div className="flex-shrink-0">
                                <span className={`text-xs px-3 py-1 rounded-full ${item.status === 'Selesai' ? 'bg-[#9dbfae] text-[#015023]' : 'bg-[#DABC4E]/30 text-[#015023]'}`}>{item.status || '-'}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
