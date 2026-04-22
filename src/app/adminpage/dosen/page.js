'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import AdminNavbar from '@/components/ui/admin-navbar'
import Footer from '@/components/ui/footer'
import { getManagerLecturers, getDosen } from '@/lib/adminApi'
import { ErrorMessageBoxWithButton } from '@/components/ui/message-box'
import { Eye, Search, GraduationCap } from 'lucide-react'

export default function DaftarDosenPage() {
  const router = useRouter()
  const [lecturers, setLecturers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchLecturers()
  }, [])

  const fetchLecturers = async () => {
    setLoading(true)
    try {
      setError(null)
      // Call both APIs to get comprehensive data
      const [managerLecturersRes, allDosenRes] = await Promise.all([
        getManagerLecturers(),
        getDosen()
      ]);

      let combinedLecturers = [];

      if (managerLecturersRes.status === 'success' && allDosenRes.status === 'success') {
        const baseLecturers = managerLecturersRes.data || [];
        const dosenExtras = allDosenRes.data || [];

        // Combine data
        combinedLecturers = baseLecturers.map(lecturer => {
          const extraInfo = dosenExtras.find(d => d.id_user_si === lecturer.id_user_si) || {};
          return {
            ...lecturer,
            program_name: extraInfo.program_name || 'Tidak ada program studi',
            jabatan: 'Dosen' // Default if not found in position, wait actually employee_id_number is there
          }
        });
      } else {
        throw new Error('Failed to fetch some lecturer data');
      }

      setLecturers(combinedLecturers)
    } catch (err) {
      console.error('Error fetching lecturers:', err)
      setError(err.message || 'Terjadi kesalahan saat mengambil data')
    } finally {
      setLoading(false)
    }
  }

  const handleRowClick = (id) => {
    router.push(`/adminpage/dosen/${id}`)
  }

  // Filter based on search query
  const filteredLecturers = lecturers.filter(lecturer => 
    lecturer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (lecturer.employee_id_number && lecturer.employee_id_number.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="min-h-screen flex flex-col bg-[#E8EEE9]">
      <AdminNavbar title="Daftar Dosen" onBack={() => router.push('/adminpage')} backText="Kembali Ke Dashboard" />

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-[#015023] mb-6" style={{ fontFamily: 'Urbanist, sans-serif' }}>
            Daftar Dosen
          </h1>

          {error && <ErrorMessageBoxWithButton message={error} action={fetchLecturers} />}

          {/* Total Dosen Card */}
          <div className="bg-[#015023] rounded-xl p-6 mb-6 flex justify-between items-center shadow-lg relative overflow-hidden">
            <div className="z-10 text-white">
              <h2 className="text-sm md:text-base font-medium opacity-90 mb-1" style={{ fontFamily: 'Urbanist, sans-serif' }}>
                Total Dosen
              </h2>
              <p className="text-3xl md:text-5xl font-bold" style={{ fontFamily: 'Urbanist, sans-serif' }}>
                {loading ? '...' : lecturers.length}
              </p>
            </div>
            <div className="z-10 bg-[#DABC4E] p-3 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-6 h-6 md:w-8 md:h-8 text-[#015023]" />
            </div>
            {/* Background design accents can go here if needed */}
          </div>

          {/* Search Bar */}
          <div className="relative mb-6">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-[#015023]" />
            </div>
            <input
              type="text"
              placeholder="Cari Dosen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-11 pr-4 py-3 bg-[#DABC4E] bg-opacity-70 border-none rounded-lg text-[#015023] placeholder-[#015023]/70 focus:outline-none focus:ring-2 focus:ring-[#015023]/50"
              style={{ fontFamily: 'Urbanist, sans-serif' }}
            />
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl shadow-md overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#DABC4E] text-[#015023]">
                  <th className="py-4 px-6 font-semibold" style={{ fontFamily: 'Urbanist, sans-serif' }}>No</th>
                  <th className="py-4 px-6 font-semibold" style={{ fontFamily: 'Urbanist, sans-serif' }}>Nama</th>
                  <th className="py-4 px-6 font-semibold text-center" style={{ fontFamily: 'Urbanist, sans-serif' }}>NIP</th>
                  <th className="py-4 px-6 font-semibold text-center" style={{ fontFamily: 'Urbanist, sans-serif' }}>Program Studi</th>
                  <th className="py-4 px-6 font-semibold text-center" style={{ fontFamily: 'Urbanist, sans-serif' }}>Jabatan</th>
                  <th className="py-4 px-6 font-semibold text-center rounded-tr-xl" style={{ fontFamily: 'Urbanist, sans-serif' }}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">Memuat data dosen...</td>
                  </tr>
                ) : filteredLecturers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">Tidak ada dosen ditemukan.</td>
                  </tr>
                ) : (
                  filteredLecturers.map((lecturer, index) => (
                    <tr key={lecturer.id_user_si} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6 text-gray-700">{index + 1}</td>
                      <td className="py-4 px-6 font-medium text-gray-900">{lecturer.name}</td>
                      <td className="py-4 px-6 text-center text-gray-700">{lecturer.employee_id_number || '-'}</td>
                      <td className="py-4 px-6 text-center text-gray-700">{lecturer.program_name}</td>
                      <td className="py-4 px-6 text-center text-gray-700">{lecturer.jabatan}</td>
                      <td className="py-4 px-6 text-center">
                        <button 
                          onClick={() => handleRowClick(lecturer.id_user_si)}
                          className="bg-[#2D8E69] hover:bg-[#20694e] text-white p-2 rounded-lg transition-colors flex justify-center items-center mx-auto"
                          aria-label="Lihat Detail"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
