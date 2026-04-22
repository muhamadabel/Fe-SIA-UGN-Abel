'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
	ArrowLeft, Clock, Download, ChevronDown, Printer, FileText
} from 'lucide-react';
import Navbar from '@/components/ui/navigation-menu';
import Footer from '@/components/ui/footer';
import LoadingEffect from '@/components/ui/loading-effect';
import { useAuth } from '@/lib/auth-context';
import { checkEligibility, cetakPak } from '@/lib/bkdApi';
import { getStaffProfile } from '@/lib/profileApi';

export default function PakPage() {
	const router = useRouter();
	const { user } = useAuth();
	const [isLoading, setIsLoading] = useState(true);
	const [eligibility, setEligibility] = useState(null);
	const [profile, setProfile] = useState(null);

	useEffect(() => {
		const fetchData = async () => {
			setIsLoading(true);
			try {
				const [profileRes, eligibilityRes] = await Promise.allSettled([
					getStaffProfile(),
					checkEligibility(user?.id_user_si),
				]);
				if (profileRes.status === 'fulfilled') setProfile(profileRes.value.data);
				if (eligibilityRes.status === 'fulfilled') setEligibility(eligibilityRes.value);
			} catch (err) {
				console.error('Failed to fetch data:', err);
			} finally {
				setIsLoading(false);
			}
		};
		fetchData();
	}, [user]);

	if (isLoading) return <LoadingEffect message="Memuat Status PAK..." />;

	const pengajuan = eligibility?.data_pengajuan;
	const isVerified = pengajuan?.status === 'divalidasi_manager' || pengajuan?.status === 'disetujui';
    const hasActivePengajuan = pengajuan && pengajuan.status !== 'eligible';

	// Helper data
// ...
// skips until return block
	return (
		<div className="min-h-screen flex flex-col" style={{ backgroundColor: '#E6EEE9', fontFamily: 'Urbanist, sans-serif' }}>
			<Navbar />

			<main className="flex-grow max-w-5xl w-full mx-auto px-4 py-8">
				<button
					onClick={() => router.push('/administrasi/angka-kredit')}
					className="flex items-center gap-2 text-sm font-semibold mb-6 transition opacity-70 hover:opacity-100"
					style={{ color: '#044B33' }}
				>
					<ArrowLeft size={16} /> Kembali ke Dashboard Angka Kredit
				</button>

				{!isVerified ? (
					// PENDING VIEW OR EMPTY
					<div className="max-w-2xl mx-auto">
						<div className="bg-white rounded-[24px] p-10 text-center shadow-sm border border-gray-100 mb-6">
                            {hasActivePengajuan ? (
                                <>
                                    <div className="w-20 h-20 rounded-full mx-auto bg-amber-50 flex items-center justify-center mb-6">
                                        <Clock size={40} className="text-amber-500" strokeWidth={2} />
                                    </div>
                                    <h1 className="text-2xl font-extrabold mb-3" style={{ color: '#1F2937' }}>Pengajuan Sedang Diverifikasi</h1>
                                    <p className="text-sm mb-8 leading-relaxed max-w-md mx-auto" style={{ color: '#6B7280' }}>
                                        Dokumen PAK resmi akan diterbitkan setelah pengajuan kenaikan jabatan Anda disetujui oleh pihak Manager.
                                    </p>

                                    <div className="bg-gray-50 rounded-2xl p-4 flex items-center justify-between mb-8 max-w-sm mx-auto border border-gray-100">
                                        <span className="text-xs font-semibold" style={{ color: '#6B7280' }}>Estimasi Waktu</span>
                                        <span className="text-sm font-bold text-amber-600 px-3 py-1 bg-amber-100/50 rounded-lg">3-5 Hari Kerja</span>
                                    </div>

                                    <button disabled className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm bg-gray-100 text-gray-400 cursor-not-allowed">
                                        Menunggu Validasi Manager
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className="w-20 h-20 rounded-full mx-auto bg-gray-50 flex items-center justify-center mb-6">
                                        <FileText size={40} className="text-gray-400" strokeWidth={2} />
                                    </div>
                                    <h1 className="text-2xl font-extrabold mb-3" style={{ color: '#1F2937' }}>Belum Ada Pengajuan PAK Baru</h1>
                                    <p className="text-sm mb-8 leading-relaxed max-w-md mx-auto" style={{ color: '#6B7280' }}>
                                        Anda belum memiliki pengajuan kenaikan jabatan yang sedang diproses. Jika sudah memenuhi syarat, silakan ajukan kenaikan jabatan melalui dashboard utama.
                                    </p>
                                    <button onClick={() => router.push('/administrasi/angka-kredit')} className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm bg-green-50 text-green-700 hover:bg-green-100 transition">
                                        Pindah ke Dashboard
                                    </button>
                                </>
                            )}
						</div>

						{/* Arsip Accordion */}
						<div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-8">
							<div className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition">
								<div className="flex items-center gap-3">
									<div className="p-2 bg-gray-100 rounded-lg">
										<FileText size={18} className="text-gray-500" />
									</div>
									<div>
										<h4 className="text-sm font-bold text-gray-800">Arsip PAK Sebelumnya</h4>
										<p className="text-xs text-gray-500">Lihat riwayat penetapan angka kredit</p>
									</div>
								</div>
								<ChevronDown size={20} className="text-gray-400" />
							</div>
						</div>
					</div>
				) : (
					// VERIFIED VIEW (PAK DOCUMENT)
					<div className="max-w-4xl mx-auto">
						<div className="flex items-center justify-between mb-6">
                            <div>
							    <h1 className="text-2xl font-extrabold" style={{ color: '#044B33' }}>Dokumen PAK</h1>
                                <p className="text-sm" style={{ color: '#6B7280' }}>Penetapan Angka Kredit Jabatan Fungsional Dosen</p>
                            </div>
							<button
								onClick={handleDownloadPak}
								className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition hover:opacity-90 shadow-sm"
								style={{ backgroundColor: '#FDF0D5', color: '#D4AF37' }}
							>
								<Printer size={16} strokeWidth={2.5} /> Cetak/Unduh
							</button>
						</div>

						{/* Kertas PAK */}
						<div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-6 relative">
							{/* Header Kertas Hijau */}
							<div className="px-8 py-6 flex items-center justify-between rounded-t-xl" style={{ backgroundColor: '#044B33' }}>
								<div className="flex items-center gap-4">
									<div className="w-12 h-12 flex items-center justify-center">
										<img src="/logo_ugn.png" alt="Logo UGN" className="w-full h-full object-contain" onError={(e) => e.target.style.display='none'}/>
									</div>
									<div className="text-white">
										<h2 className="text-lg font-bold" style={{ color: '#FDE68A' }}>Universitas Global Nusantara</h2>
										<p className="text-xs opacity-80 mt-0.5">Penetapan Angka Kredit - No. 001/PAK/UGN/III/2026</p>
									</div>
								</div>
								<div className="text-right text-white">
                                    <p className="text-[10px] opacity-80 uppercase mb-0.5">Tanggal</p>
									<p className="text-sm font-bold">{currDate}</p>
								</div>
							</div>

							<div className="p-10">
                                {/* Info Box */}
                                <div className="border rounded-2xl p-6 mb-8 flex flex-wrap gap-y-6" style={{ borderColor: '#E5E7EB' }}>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">Nama Lengkap</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>{dosenName}</p>
                                    </div>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">NIP</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>{dosenNIP}</p>
                                    </div>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">Jabatan Fungsional</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>{jabatanSekarang}</p>
                                    </div>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">Pangkat / Golongan</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>{pangkatGolongan}</p>
                                    </div>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">Program Studi</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>{prodi}</p>
                                    </div>
                                    <div className="w-full md:w-1/2">
                                        <p className="text-xs font-semibold text-gray-400 mb-1">Periode Penilaian</p>
                                        <p className="text-sm font-semibold" style={{ color: '#1F2937' }}>2024 – 2026</p>
                                    </div>
                                </div>

                                {/* Table Rincian */}
                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Rincian Angka Kredit</h3>
                                
                                <div className="border border-green-900 rounded-xl overflow-hidden mb-4">
                                    <table className="w-full text-left text-sm">
                                        <thead style={{ backgroundColor: '#044B33' }} className="text-white">
                                            <tr>
                                                <th className="px-6 py-4 font-semibold text-xs">Unsur Penilaian</th>
                                                <th className="px-6 py-4 font-semibold text-xs text-center">AK Lama</th>
                                                <th className="px-6 py-4 font-semibold text-xs text-center">AK Baru</th>
                                                <th className="px-6 py-4 font-semibold text-xs text-center">Selisih</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {[
                                                { label: 'A Pendidikan & Pengajaran', lama: rincian.pendidikan * 0.5, baru: rincian.pendidikan, selisih: rincian.pendidikan * 0.5 },
                                                { label: 'B Penelitian & Karya Ilmiah', lama: rincian.penelitian * 0.5, baru: rincian.penelitian, selisih: rincian.penelitian * 0.5 },
                                                { label: 'C Pengabdian kepada Masyarakat', lama: rincian.pengabdian * 0.5, baru: rincian.pengabdian, selisih: rincian.pengabdian * 0.5 },
                                                { label: 'D Penunjang Tri Dharma', lama: rincian.penunjang * 0.5, baru: rincian.penunjang, selisih: rincian.penunjang * 0.5 }
                                            ].map((row, idx) => (
                                                <tr key={idx} className="bg-white">
                                                    <td className="px-6 py-4 font-medium text-gray-800 text-xs">
                                                        <span className="font-bold mr-3">{row.label.charAt(0)}</span>
                                                        {row.label.substring(2)}
                                                    </td>
                                                    <td className="px-6 py-4 text-center text-gray-400">{Math.round(row.lama)}</td>
                                                    <td className="px-6 py-4 text-center font-bold" style={{ color: '#F59E0B' }}>{Math.round(row.baru)}</td>
                                                    <td className="px-6 py-4 text-center font-bold" style={{ color: '#10B981' }}>+{Math.round(row.selisih)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot style={{ backgroundColor: '#064E3B' }} className="text-white font-bold">
                                            <tr>
                                                <td className="px-6 py-4 tracking-widest text-xs">TOTAL</td>
                                                <td className="px-6 py-4 text-center opacity-70 border-l border-green-800">{Math.round((sumTambahan)*0.5)}</td>
                                                <td className="px-6 py-4 text-center text-yellow-400 border-l border-green-800">{Math.round(totalNewAK)}</td>
                                                <td className="px-6 py-4 text-center text-emerald-400 border-l border-green-800">+{Math.round(sumTambahan * 0.5)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                                <div className="flex justify-between text-[11px] text-gray-400 mb-10 px-2">
                                    <p>AK Lama: Akumulasi PAK periode sebelumnya</p>
                                    <p>AK Baru: Total kumulatif setelah periode ini</p>
                                </div>

                                {/* Box Disetujui */}
                                <div className="rounded-xl border border-green-100 mb-10" style={{ backgroundColor: '#F0FDF4' }}>
                                    <div className="px-6 py-3 border-b border-green-200" style={{ backgroundColor: '#D1FAE5' }}>
                                        <p className="text-xs font-bold text-green-800">DISETUJUI – KENAIKAN JABATAN FUNGSIONAL</p>
                                    </div>
                                    <div className="p-6 text-center">
                                        <p className="text-sm text-gray-700 mb-6 font-medium">Berdasarkan total AK kumulatif sebesar <strong className="text-gray-900">{Math.round(totalNewAK)} AK</strong>, ditetapkan kenaikan jabatan fungsional:</p>
                                        
                                        <div className="flex justify-center items-center gap-6 mb-6">
                                            <div className="flex flex-col items-center justify-center py-4 px-8 bg-white border border-gray-100 rounded-xl shadow-sm w-48">
                                                <span className="text-[10px] uppercase text-gray-400 font-bold mb-2">Jabatan Lama</span>
                                                <span className="text-sm font-extrabold text-gray-900">{jabatanSekarang} / {pangkatGolongan}</span>
                                            </div>
                                            <ArrowLeft size={20} className="text-gray-300 rotate-180" strokeWidth={2}/>
                                            <div className="flex flex-col items-center justify-center py-4 px-8 border border-green-100 rounded-xl shadow-sm w-48" style={{ backgroundColor: '#ECFDF5' }}>
                                                <span className="text-[10px] uppercase text-emerald-600 font-bold mb-2">Jabatan Baru</span>
                                                <span className="text-sm font-extrabold text-emerald-900">{jabatanTujuan} / {pangkatTujuan}</span>
                                            </div>
                                        </div>

                                        <p className="text-xs italic text-gray-500">"Dapat dipertimbangkan untuk dinaikkan dalam jabatan {jabatanTujuan} / Golongan {pangkatTujuan}. TMT 1 Maret 2026."</p>
                                    </div>
                                </div>

                                {/* Signature Block */}
                                <div className="flex justify-between items-end mb-6">
                                    <div>
                                        <p className="text-sm text-gray-600 mb-20">Nusantara, {currDate}<br/>Rektor,</p>
                                        <p className="text-sm font-bold text-gray-800">Prof. Dr. M. Budi Santoso, M.Si.</p>
                                        <p className="text-xs text-gray-500">NIP. 196201011990031002</p>
                                    </div>
                                    <div className="text-center">
                                        <div className="w-24 h-24 mb-2 p-1 border-2 border-gray-800 inline-block bg-white">
                                            <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=PAK001UGN2026" alt="QR Code" className="w-full h-full opacity-80" />
                                        </div>
                                        <p className="text-[10px] text-gray-400">Scan verifikasi</p>
                                        <p className="text-xs font-extrabold text-gray-800">PAK/001/UGN/2026</p>
                                    </div>
                                </div>
							</div>

                            {/* Footer Kertas */}
                            <div className="py-4 text-center text-[11px] text-white" style={{ backgroundColor: '#D1D5DB' }}>
                                Dicetak pada {currDate} - Dokumen dibuat otomatis oleh Sistem Informasi Akademik UGN
                            </div>
						</div>

                        {/* Bottom Arsip List */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-10 overflow-hidden">
                            <div className="p-4 flex items-center gap-3 border-b border-gray-50">
                                <FileText size={16} className="text-green-800" />
                                <h3 className="text-sm font-bold text-gray-800">Arsip PAK Sebelumnya</h3>
                            </div>
                            <div className="p-4 flex flex-col gap-3">
                                <div className="border border-gray-200 rounded-xl p-4 flex justify-between items-center bg-white shadow-sm">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 mb-1">PAK {jabatanSekarang} - 2022</p>
                                        <p className="text-[10px] text-gray-400">No. 011/PAK/UGN/I/2022 • Total 253 AK</p>
                                    </div>
                                    <button className="flex items-center gap-2 border border-gray-300 text-gray-600 px-4 py-1.5 rounded-full text-xs font-bold hover:bg-gray-50 transition">
                                        <Download size={14}/> Unduh
                                    </button>
                                </div>
                                <div className="border border-gray-200 rounded-xl p-4 flex justify-between items-center bg-white shadow-sm">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 mb-1">PAK Asisten Ahli - 2019</p>
                                        <p className="text-[10px] text-gray-400">No. 082/PAK/UGN/I/2019 • Total 150 AK</p>
                                    </div>
                                    <button className="flex items-center gap-2 border border-gray-300 text-gray-600 px-4 py-1.5 rounded-full text-xs font-bold hover:bg-gray-50 transition">
                                        <Download size={14}/> Unduh
                                    </button>
                                </div>
                            </div>
                        </div>
					</div>
				)}
			</main>
			<Footer />
		</div>
	);
}
