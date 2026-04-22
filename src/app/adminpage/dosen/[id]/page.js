'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import Footer from '@/components/ui/footer'
import { getManagerLecturers, getDosen } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { 
  GraduationCap, 
  Hash, 
  CalendarDays, 
  MapPin, 
  Phone, 
  Mail, 
  Briefcase,
  BookOpen
} from 'lucide-react'

export default function DetailDosenPage() {
  const router = useRouter()
  const params = useParams()
  const idValue = params.id
  const lecturerId = parseInt(idValue)

  const [lecturer, setLecturer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (lecturerId) {
      fetchLecturerDetail()
    }
  }, [lecturerId])

  const fetchLecturerDetail = async () => {
    setLoading(true)
    try {
      setError(null)
      
      const [managerLecturersRes, allDosenRes] = await Promise.all([
        getManagerLecturers(),
        getDosen()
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
            jabatan: baseMatch.employee_id_number ? 'Dosen' : '-', // In lieu of actual position data from generic endpoint
            tempat_tgl_lahir: '-', // Data from DB missing in current endpoints
            alamat: '-', // Data from DB missing 
            no_telp: '-', // Data from DB missing
            jabatan_fungsional: 'Asisten Ahli / Lektor', // Placeholder
          })
        } else {
            setError('Data dosen tidak ditemukan.')
        }
      } else {
        throw new Error('Gagal mengambil data dosen dari server.')
      }
    } catch (err) {
      console.error('Error fetching lecturer detail:', err)
      setError(err.message || 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Daftar Dosen" onBack={() => router.push('/adminpage/dosen')} backText="Kembali Ke Daftar Dosen" />
        <main className="flex-1 flex justify-center items-center">
            <p className="text-[#015023] font-medium">Memuat data...</p>
        </main>
      </div>
    )
  }

  if (error || !lecturer) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
        <AdminNavbar title="Daftar Dosen" onBack={() => router.push('/adminpage/dosen')} backText="Kembali Ke Daftar Dosen" />
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
            <ErrorMessageBoxWithButton message={error || 'Data tidak ditemukan'} action={() => router.push('/adminpage/dosen')} buttonText="Kembali" />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
      <AdminNavbar title="Daftar Dosen" onBack={() => router.push('/adminpage/dosen')} backText="Kembali Ke Daftar Dosen" />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full">
        
        {/* Header Profile Card */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6 flex items-center md:items-start flex-col md:flex-row gap-6">
          <div className="bg-[#015023] w-24 h-24 rounded-2xl flex items-center justify-center shrink-0">
            {lecturer.profile_image ? (
                <img src={lecturer.profile_image} alt="Profile" className="w-full h-full object-cover rounded-2xl" />
            ) : (
                <GraduationCap className="w-12 h-12 text-white" />
            )}
          </div>
          <div className="flex flex-col justify-center text-center md:text-left h-full py-2">
            <h1 className="text-2xl md:text-3xl font-bold text-[#015023] mb-1" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              {lecturer.name}
            </h1>
            <p className="text-green-600 font-medium text-sm md:text-base">
              {lecturer.employee_id_number ? 'Dosen' : 'Staff'}
            </p>
            <p className="text-gray-500 text-sm mt-1">
              {lecturer.program_name}
            </p>
          </div>
        </div>

        {/* Data Pribadi Card */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
          <div className="border-b border-gray-100 p-6 bg-white">
            <h2 className="text-xl font-bold text-[#353535]" style={{ fontFamily: 'Urbanist, sans-serif' }}>
              Data Pribadi
            </h2>
          </div>
          <div className="flex flex-col">
            
            <ProfileRow 
              icon={<GraduationCap className="w-5 h-5 text-gray-500" />}
              label="Nama Lengkap"
              value={lecturer.name}
              isFirst
            />
            <ProfileRow 
              icon={<Hash className="w-5 h-5 text-gray-500" />}
              label="NIP"
              value={lecturer.employee_id_number || '-'}
            />
            <ProfileRow 
              icon={<CalendarDays className="w-5 h-5 text-gray-500" />}
              label="Tempat, Tgl Lahir"
              value={lecturer.tempat_tgl_lahir || '-'}
            />
            <ProfileRow 
              icon={<MapPin className="w-5 h-5 text-gray-500" />}
              label="Alamat"
              value={lecturer.alamat || '-'}
            />
            <ProfileRow 
              icon={<Phone className="w-5 h-5 text-gray-500" />}
              label="No. Telepon"
              value={lecturer.no_telp || '-'}
            />
            <ProfileRow 
              icon={<Mail className="w-5 h-5 text-gray-500" />}
              label="Email"
              value={lecturer.email}
            />
            <ProfileRow 
              icon={<BookOpen className="w-5 h-5 text-gray-500" />}
              label="Program Studi"
              value={lecturer.program_name}
            />
            <ProfileRow 
              icon={<Briefcase className="w-5 h-5 text-gray-500" />}
              label="Jabatan Fungsional"
              value={lecturer.jabatan_fungsional || '-'}
              isLast
            />

          </div>
        </div>

        {/* Info Selengkapnya Action Card */}
        <div 
            className="bg-[#1C3E2F] hover:bg-[#153225] transition-colors rounded-xl p-6 cursor-pointer flex flex-col justify-center text-white shadow-lg"
            onClick={() => router.push(`/adminpage/dosen/${lecturer.id_user_si}/aktivitas`)}
        >
            <h3 className="text-lg font-bold mb-1" style={{ fontFamily: 'Urbanist, sans-serif' }}>Info Selengkapnya</h3>
            <p className="text-green-100/70 text-sm font-light">Lihat aktivitas dosen: presensi, penelitian, publikasi & lainnya</p>
        </div>

      </main>

      <Footer />
    </div>
  )
}

function ProfileRow({ icon, label, value, isFirst = false, isLast = false }) {
  return (
    <div className={`flex items-start md:items-center p-6 bg-white ${isLast ? '' : 'border-b border-gray-100'}`}>
      <div className="bg-gray-100 p-2.5 rounded-xl mr-4 shrink-0">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-xs text-gray-400 mb-1">{label}</span>
        <span className="font-medium text-[#353535] text-sm md:text-base">{value || '-'}</span>
      </div>
    </div>
  )
}
