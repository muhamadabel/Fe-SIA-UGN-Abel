'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/ui/navigation-menu';
import Footer from '@/components/ui/footer';
import { useAuth } from '@/lib/auth-context';
import { 
  getSlipGajiDosenList, 
  getRekapPresensiDosen, 
  getPayrollDeduction 
} from '@/lib/gajiApi';
import {
  GraduationCap,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
  AlertTriangle,
} from 'lucide-react';

// ─────────────────────────────────────────
// Constants & Helpers
// ─────────────────────────────────────────

const MONTHS_SHORT  = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const MONTHS_LONG   = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function formatRp(amount) {
  if (amount == null || isNaN(amount)) return 'Rp 0';
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

function getGradeInfo(pct) {
  if (pct >= 90) return { label: 'Sangat Baik', color: '#015023', level: 3 };
  if (pct >= 75) return { label: 'Baik',        color: '#DABC4E', level: 2 };
  if (pct >= 60) return { label: 'Cukup',       color: '#E8A000', level: 1 };
  return           { label: 'Perlu Perhatian',   color: '#C00000', level: 0 };
}

function progressColor(pct) {
  if (pct >= 90) return '#015023';
  if (pct >= 75) return '#DABC4E';
  if (pct >= 60) return '#E8A000';
  return '#C00000';
}

// ─────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────

export default function GajiPage() {
  const router  = useRouter();
  const { user } = useAuth();

  const now          = new Date();
  const curMonth     = now.getMonth();      // 0-indexed
  const curYear      = now.getFullYear();

  const [selMonth, setSelMonth]       = useState(curMonth);
  const [selYear,  setSelYear]        = useState(curYear);
  const [winStart, setWinStart]       = useState(Math.max(0, curMonth - 1));

  const [payrollList,  setPayrollList] = useState([]);
  const [currentRecap, setCurrentRecap] = useState(null);
  const [deductionInfo, setDeductionInfo] = useState(null);
  const [isLoading,    setIsLoading]    = useState(false);
  const [showEstimasi, setShowEstimasi] = useState(false);
  const [showSlip,     setShowSlip]     = useState(false);

  // Fetch data on month/year change
  const fetchData = useCallback(async (month, year) => {
    setIsLoading(true);
    setCurrentRecap(null);
    setDeductionInfo(null);
    try {
      // 1. Fetch Payroll list for the year (cached/stored)
      const payrollRes = await getSlipGajiDosenList(year);
      if (payrollRes.status === 'success') {
        setPayrollList(payrollRes.data || []);
      }

      // 2. Fetch Rekap for the specific month (for attendance stats)
      const rekapRes = await getRekapPresensiDosen(month + 1, year);
      if (rekapRes.status === 'success') {
        // Rekap index returns a list, find the matching one or take the first if it's single
        const match = rekapRes.data.find(r => r.bulan === (month + 1) && r.tahun === year);
        setCurrentRecap(match || null);
      }

      // 3. If it's a current month or no finalized slip, fetch deduction for estimation
      if (month === curMonth && year === curYear) {
        const dedRes = await getPayrollDeduction(month + 1, year);
        if (dedRes.status === 'success') {
          setDeductionInfo(dedRes.data);
        }
      }
    } catch (err) {
      console.error('Error fetching salary data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [curMonth, curYear]);

  useEffect(() => {
    fetchData(selMonth, selYear);
  }, [selMonth, selYear, selYear, fetchData]);

  // Find finalized slip for selected month
  const finalizedSlip = payrollList.find(s => s.bulan === (selMonth + 1) && s.tahun === selYear);
  const isCurMonth    = selMonth === curMonth && selYear === curYear;

  // Derive display data
  // Preference: Recap (since it has attendance details) -> Deduction
  const hadir        = currentRecap?.total_hadir    ?? 0;
  const izin         = currentRecap?.total_izin     ?? 0;
  const sakit        = currentRecap?.total_sakit    ?? 0;
  const alpha        = currentRecap?.total_alpha    ?? deductionInfo?.total_alpha ?? 0;
  const totalPert    = currentRecap?.total_hari_kerja ?? 0;
  
  const sudahBerlangsung = hadir + izin + sakit + alpha;
  const belumBerlangsung = Math.max(0, totalPert - sudahBerlangsung);
  
  // PCT using `sudahBerlangsung` OR `totalPert` depending on if month is finished
  // If month is still running, presentase based on meetings that have occurred?
  // Let's use totalPert for the final grade, or maybe sudahBerlangsung? Let's stick to totalPert.
  const baseForPct   = totalPert > 0 ? totalPert : 0;
  const pct          = baseForPct > 0 ? Math.round((hadir / baseForPct) * 100) : 0;
  const grade        = getGradeInfo(pct);

  // Gaji Logic
  // Provide a default that matches mock if no data, or fallback to Service values
  const defaultGajiPokok = 9500000; 
  const gajiPokok    = finalizedSlip?.total_pendapatan ?? defaultGajiPokok; 
  const potongan     = finalizedSlip?.total_potongan   ?? deductionInfo?.total_potongan ?? currentRecap?.total_potongan ?? 0;
  const gajiNet      = finalizedSlip?.gaji_bersih      ?? (gajiPokok - potongan);

  // Month window nav (4 visible)
  const WIN = 4;
  const canLeft  = winStart > 0;
  const canRight = winStart + WIN < MONTHS_SHORT.length;

  const visMonths = MONTHS_SHORT.slice(winStart, winStart + WIN);

  // ─────────────────────────────────────────

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#E6EEE9', fontFamily: 'Urbanist, sans-serif' }}
    >
      <Navbar />

      {/* Back link */}
      <div className="container mx-auto px-4 sm:px-6 pt-4 max-w-3xl">
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1.5 text-sm font-semibold mb-4 hover:opacity-70 transition"
          style={{ color: '#015023' }}
        >
          <ChevronLeft size={16} />
          Kembali Ke Dashboard
        </button>
      </div>

      <main className="flex-1 container mx-auto px-4 sm:px-6 pb-10 max-w-3xl space-y-5">

        {/* ── Profile Card ── */}
        <div className="bg-white rounded-2xl shadow-sm p-5 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: '#015023' }}
          >
            {user?.image
              ? <img src={user.image} alt="Profil" className="w-full h-full object-cover rounded-2xl" />
              : <GraduationCap className="w-8 h-8 text-white" />
            }
          </div>
          <div>
            <h1
              className="text-xl font-bold mb-0.5"
              style={{ color: '#015023' }}
            >
              {user?.name ?? 'Dosen'}
            </h1>
            <p className="text-sm font-medium" style={{ color: '#4ade80' }}>
              {user?.jabatan_fungsional ?? 'Dosen'}
            </p>
            <p className="text-sm text-gray-500">{user?.program_name ?? ''}</p>
          </div>
        </div>

        {/* ── Slip Gaji Card ── */}
        <div className="bg-white rounded-2xl shadow-sm p-5">

          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div
                className="p-2.5 rounded-xl shrink-0"
                style={{ backgroundColor: '#015023' }}
              >
                <ClipboardList className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold" style={{ color: '#353535' }}>
                  {finalizedSlip ? 'Slip Gaji Resmi' : 'Estimasi Gaji'}
                </h2>
                {(currentRecap || finalizedSlip) ? (
                  <p className="text-sm text-gray-500">
                    {hadir}/{totalPert} pertemuan hadir bulan ini
                    {!finalizedSlip && belumBerlangsung > 0 && (
                      <> &nbsp;·&nbsp; <span>{belumBerlangsung} belum berlangsung</span></>
                    )}
                    {alpha > 0 && (
                      <> &nbsp;·&nbsp; <span className="text-red-500">{alpha} Alpha</span></>
                    )}
                  </p>
                ) : (
                  <p className="text-sm text-gray-400">Data presensi belum ada</p>
                )}
              </div>
            </div>

            {/* Tombol aksi */}
            {(finalizedSlip || currentRecap || deductionInfo) && (
              finalizedSlip ? (
                <button
                  id="btn-lihat-slip"
                  onClick={() => setShowSlip(true)}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full border transition shrink-0"
                  style={{
                    borderColor: '#DABC4E',
                    color: '#8a7220',
                    backgroundColor: 'rgba(218,188,78,0.1)',
                  }}
                >
                  Lihat Slip Gaji
                </button>
              ) : (
                <button
                  id="btn-lihat-estimasi"
                  onClick={() => setShowEstimasi(true)}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full border transition shrink-0"
                  style={{
                    borderColor: '#DABC4E',
                    color: '#8a7220',
                    backgroundColor: 'rgba(218,188,78,0.1)',
                  }}
                >
                  Lihat Estimasi
                </button>
              )
            )}
          </div>

          {/* Month Navigator */}
          <div className="flex items-center gap-2 mb-4">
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
                  className="flex-1 py-2 rounded-full text-sm font-semibold transition-all"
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

          {/* Loading */}
          {isLoading && (
            <div className="h-32 flex items-center justify-center">
              <p className="text-sm font-medium" style={{ color: '#015023' }}>Memuat data gaji...</p>
            </div>
          )}

          {/* No data */}
          {!isLoading && !finalizedSlip && !currentRecap && !deductionInfo && (
            <div
              className="rounded-xl p-6 text-center border border-dashed"
              style={{ backgroundColor: '#f9fafb', borderColor: '#e5e7eb' }}
            >
              <AlertTriangle className="w-7 h-7 mx-auto mb-2" style={{ color: '#d1d5db' }} />
              <p className="text-sm font-medium text-gray-400">
                Data belum tersedia. Pastikan rekap presensi sudah digenerate.
              </p>
              <button 
                onClick={() => fetchData(selMonth, selYear)}
                className="mt-3 text-xs font-bold underline"
                style={{ color: '#015023' }}
              >
                Coba Memuat Ulang
              </button>
            </div>
          )}

          {/* Data Ada */}
          {!isLoading && (finalizedSlip || currentRecap || deductionInfo) && (
            <>
              {/* Progress bar */}
              <div className="mb-1">
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-3 rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: progressColor(pct) }}
                  />
                </div>
              </div>
              <p className="text-sm font-semibold mb-4" style={{ color: progressColor(pct) }}>
                {pct}% — {grade.label}
              </p>

              {/* Info banner bulan berjalan */}
              {!finalizedSlip && (
                <div
                  className="rounded-xl px-4 py-3 mb-4 text-sm"
                  style={{ backgroundColor: 'rgba(218,188,78,0.12)', border: '1px solid rgba(218,188,78,0.35)', color: '#7a6618' }}
                >
                  Bulan <strong>{MONTHS_LONG[selMonth]} {selYear}</strong> masih berjalan. Angka gaji bersifat estimasi dan akan difinalisasi saat bulan berakhir.
                </div>
              )}

              {/* Salary boxes */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl p-4" style={{ backgroundColor: '#e8eee9' }}>
                  <p className="text-xs text-gray-500 mb-1">Gaji Pokok</p>
                  <p className="text-xl font-bold" style={{ color: '#015023' }}>{formatRp(gajiPokok)}</p>
                </div>
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: !finalizedSlip ? '#aea34e' : '#DABC4E' }}
                >
                  <p
                    className="text-xs mb-1"
                    style={{ color: !finalizedSlip ? '#5a5538' : '#8a7220' }}
                  >
                    {!finalizedSlip ? 'Estimasi Gaji' : 'Gaji Diterima'}
                  </p>
                  <p className="text-xl font-bold text-white">
                    {formatRp(gajiNet)}
                  </p>
                </div>
              </div>

              {/* Grade tiers */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Perlu Perhatian', min: '≥0%',  level: 0 },
                  { label: 'Cukup',           min: '≥60%', level: 1 },
                  { label: 'Baik',            min: '≥75%', level: 2 },
                  { label: 'Sangat Baik',     min: '≥90%', level: 3 },
                ].map(tier => {
                  const active = grade.level === tier.level;
                  return (
                    <div
                      key={tier.level}
                      className="rounded-xl px-2 py-3 text-center border transition-all"
                      style={{
                        borderColor: active ? '#DABC4E' : '#333333',
                        backgroundColor: active ? 'rgba(218,188,78,0.12)' : 'transparent',
                        boxShadow: active ? '0 0 10px rgba(218,188,78,0.3)' : 'none'
                      }}
                    >
                      <p className="text-xs font-semibold leading-tight mb-0.5" style={{ color: active ? '#8a7220' : '#4a4a4a' }}>
                        {tier.label}
                      </p>
                      <p className="text-xs" style={{ color: active ? '#8a7220' : '#8a8a8a' }}>
                        {tier.min}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Potongan note */}
              <p className="text-center text-sm mt-4" style={{ color: '#DABC4E' }}>
                Potongan kehadiran: {formatRp(potongan)}
              </p>
            </>
          )}
        </div>

      </main>

      <Footer />

      {/* ─── Modal Estimasi ─── */}
      {showEstimasi && (currentRecap || deductionInfo) && (
        <EstimasiModal
          user={user}
          recap={currentRecap}
          deduction={deductionInfo}
          month={selMonth}
          year={selYear}
          onClose={() => setShowEstimasi(false)}
        />
      )}

      {/* ─── Modal Slip Resmi ─── */}
      {showSlip && finalizedSlip && (
        <SlipResmiModal
          user={user}
          slip={finalizedSlip}
          month={selMonth}
          year={selYear}
          onClose={() => setShowSlip(false)}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────
// Modal Estimasi Slip Gaji
// ─────────────────────────────────────────

function EstimasiModal({ user, recap, deduction, month, year, onClose }) {
  const printRef = useRef(null);

  const hadir            = recap?.total_hadir       ?? 0;
  const totalPert        = recap?.total_hari_kerja  ?? 0;
  const alpha            = deduction?.total_alpha   ?? recap?.total_alpha ?? 0;
  const baseForPct       = totalPert > 0 ? totalPert : 0;
  const pct              = baseForPct > 0 ? Math.round((hadir / baseForPct) * 100) : 0;
  const grade            = getGradeInfo(pct);
  
  const gajiPokok        = 9500000;
  const totalPotongan    = deduction?.total_potongan ?? recap?.total_potongan ?? 0;
  const estimasiGaji     = gajiPokok - totalPotongan;

  
  const todayStr         = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Estimasi Slip Gaji</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse}td{padding:5px;border-bottom:1px solid #eee}.bt{font-weight:bold;background:#eee}</style></head><body>${content}</body></html>`);
    w.document.close(); w.print(); w.close();
  };

  return (
    <ModalShell title="Estimasi Slip Gaji Dosen" onClose={onClose} onPrint={handlePrint}>
      <div ref={printRef}>
        <LogoHeader badge="Estimasi Penghasilan" isDraft />
        <SectionTitle>PERIODE: {MONTHS_LONG[month].toUpperCase()} {year}</SectionTitle>
        
        <SectionTitle>DATA DOSEN</SectionTitle>
        <div className="rounded-xl px-4 py-3 mb-5 space-y-1.5 text-sm" style={{ backgroundColor: '#e8eee9' }}>
          <DataRow label="Nama"          value={user?.name ?? '-'} />
          <DataRow label="Jabatan"       value={user?.jabatan_fungsional ?? 'Dosen'} />
          <DataRow label="Homebase"      value={user?.program_name ?? '-'} />
        </div>

        <SectionTitle>ESTIMASI PRESENSI</SectionTitle>
        <table className="w-full text-sm mb-5">
          <tbody>
            <tr><td className="py-2">Total Pertemuan</td><td className="text-right">{totalPert}</td></tr>
            <tr><td className="py-2">Kehadiran Valid</td><td className="text-right">{hadir}</td></tr>
            <tr><td className="py-2">Alpha / Tanpa Ket</td><td className="text-right text-red-500">{alpha}</td></tr>
            <tr className="font-bold border-t"><td className="py-2">Indeks Kerja</td><td className="text-right">{pct}% ({grade.label})</td></tr>
          </tbody>
        </table>

        <SectionTitle>PROYEKSI PENGHASILAN</SectionTitle>
        <div className="space-y-2 mb-5 text-sm">
          <SalaryRow bg="#f3f4f6" label="Gaji Pokok" value={formatRp(gajiPokok)} />
          <SalaryRow bg="#f3f4f6" label="Tunjangan Jabatan" value={formatRp(tunjangan)} />
          <SalaryRow bg="#fde8e8" label="Potongan Alpha" value={`- ${formatRp(totalPotongan)}`} red />
          <SalaryRow bg="#e8eee9" label="Total Estimasi Gaji" value={formatRp(estimasiGaji)} bold />
        </div>
        
        <p className="text-[10px] text-gray-400 italic text-center mt-6">
          *Data ini bersifat sementara (estimasi) berdasarkan absensi yang tercatat hingga saat ini. 
          Finalisasi dilakukan oleh bagian keuangan di akhir periode penggajian.
        </p>
      </div>
    </ModalShell>
  );
}

// ─────────────────────────────────────────
// Modal Slip Gaji Resmi
// ─────────────────────────────────────────

function SlipResmiModal({ user, slip, month, year, onClose }) {
  const printRef = useRef(null);
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Slip Gaji Resmi</title></head><body>${content}</body></html>`);
    w.document.close(); w.print(); w.close();
  };

  return (
    <ModalShell title="Slip Gaji Resmi" onClose={onClose} onPrint={handlePrint}>
      <div ref={printRef}>
        <LogoHeader badge="Slip Gaji Dosen" />
        <p className="text-center text-sm font-bold mb-6">BUKTI PEMBAYARAN GAJI - {MONTHS_LONG[month]} {year}</p>

        <SectionTitle>DATA DOSEN</SectionTitle>
        <div className="rounded-xl px-4 py-3 mb-5 space-y-1.5 text-sm" style={{ backgroundColor: '#f3f4f6' }}>
          <DataRow label="Nama"   value={user?.name} />
          <DataRow label="NIP"    value={user?.employee_id_number || '-'} />
          <DataRow label="Prodi"  value={user?.program_name} />
        </div>

        <SectionTitle>RINCIAN KOMPONEN</SectionTitle>
        <div className="space-y-1 mb-6">
          {slip.komponens?.map((komp, idx) => (
            <div key={idx} className="flex justify-between text-sm py-1 border-b border-gray-50">
              <span className={komp.tipe === 'potongan' ? 'text-red-500' : ''}>
                {komp.nama_komponen}
              </span>
              <span className={komp.tipe === 'potongan' ? 'text-red-500' : 'font-medium'}>
                {komp.tipe === 'potongan' ? '- ' : ''}{formatRp(komp.nominal)}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-xl px-4 py-4 flex justify-between items-center" style={{ backgroundColor: '#015023', color: 'white' }}>
          <span className="font-bold">TOTAL GAJI BERSIH</span>
          <span className="text-lg font-bold">{formatRp(slip.gaji_bersih)}</span>
        </div>

        <div className="mt-10 flex justify-between text-xs px-4">
          <div className="text-center w-24">
            <p>Penerima,</p>
            <div className="h-16"></div>
            <p className="font-bold border-t pt-1">{user?.name?.split(' ')[0]}</p>
          </div>
          <div className="text-center w-24">
            <p>Bendahara,</p>
            <div className="h-16"></div>
            <p className="font-bold border-t pt-1">SIAKAD UGN</p>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ─────────────────────────────────────────
// Shared sub-components
// ─────────────────────────────────────────

function ModalShell({ title, subtitle, onClose, onPrint, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 overflow-y-auto" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-4 overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-base" style={{ color: '#015023', fontFamily: 'Urbanist, sans-serif' }}>{title}</h2>
            {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onPrint}
              className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full border transition"
              style={{ borderColor: '#DABC4E', color: '#8a7220', backgroundColor: 'rgba(218,188,78,0.1)' }}
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak/Unduh
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        {/* Content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function LogoHeader({ badge, isDraft }) {
  return (
    <div className="text-center mb-6">
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-3 overflow-hidden"
        style={{ backgroundColor: '#015023' }}
      >
        <img src="/Logo.png" alt="UGN" className="w-14 h-14 object-contain rounded-full" onError={e => { e.target.style.display = 'none' }} />
      </div>
      <div
        className="inline-flex items-center gap-2 text-white rounded-lg px-5 py-2 text-sm font-bold"
        style={{ backgroundColor: '#015023' }}
      >
        {badge}
        {isDraft && (
          <span className="text-white text-xs font-bold px-2 py-0.5 rounded" style={{ backgroundColor: '#DABC4E' }}>
            DRAFT
          </span>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <p className="text-xs font-bold tracking-widest mb-2" style={{ color: '#9ca3af' }}>
      {children}
    </p>
  );
}

function DataRow({ label, value }) {
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 min-w-[110px]">{label}</span>
      <span className="text-gray-700 font-medium">: {value}</span>
    </div>
  );
}

function SalaryRow({ bg, label, value, red, bold }) {
  return (
    <div
      className="rounded-xl px-4 py-3 flex justify-between items-center"
      style={{ backgroundColor: bg }}
    >
      <span className="text-sm" style={{ color: red ? '#ef4444' : bold ? '#015023' : '#6b7280', fontWeight: bold ? 700 : 400 }}>
        {label}
      </span>
      <span className="font-semibold" style={{ color: red ? '#ef4444' : bold ? '#015023' : '#353535', fontWeight: bold ? 700 : 600 }}>
        {value}
      </span>
    </div>
  );
}
