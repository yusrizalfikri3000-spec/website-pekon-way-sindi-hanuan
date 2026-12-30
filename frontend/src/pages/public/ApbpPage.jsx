import { useEffect, useState } from 'react';
import { Wallet, TrendingUp, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { apiRequest, formatRupiah } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function ApbpPage() {
  const { settings } = useSite();
  const [apbp, setApbp] = useState({ years: [], fiscal_year: 2026, items: [], summary: {} });
  const [selectedYear, setSelectedYear] = useState('');

  useEffect(() => {
    const q = selectedYear ? `?year=${selectedYear}` : '';
    apiRequest(`/api/public/apbp${q}`).then(setApbp).catch(() => {});
  }, [selectedYear]);

  const pendapatanItems = apbp.items.filter((i) => i.type === 'pendapatan');
  const belanjaItems = apbp.items.filter((i) => i.type === 'belanja');

  const renderSection = (title, items, colorClass, barColor) => (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="p-5 border-b border-slate-200 flex items-center justify-between">
        <h2 className="font-extrabold text-slate-900 text-lg">{title}</h2>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${colorClass}`}>
          Tahun Anggaran {apbp.fiscal_year}
        </span>
      </div>
      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const pct = item.budget_amount ? Math.min(100, Math.round((item.realized_amount / item.budget_amount) * 100)) : 0;
          return (
            <div key={item.id} className="p-5 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-slate-400 mr-2">{item.code}</span>
                  <span className="font-bold text-slate-900 text-sm sm:text-base">{item.name}</span>
                  {item.notes && <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>}
                </div>
                <div className="sm:text-right shrink-0">
                  <div className="text-xs text-slate-500">Anggaran: <span className="font-bold text-slate-900">{formatRupiah(item.budget_amount)}</span></div>
                  <div className="text-xs text-emerald-700 font-semibold">Realisasi: {formatRupiah(item.realized_amount)} ({pct}%)</div>
                </div>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: barColor }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-teal-900 rounded-3xl p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Keterbukaan Anggaran Pekon</span>
          <h1 className="text-3xl font-extrabold mt-1">Transparansi APBP {settings.pekon_name}</h1>
          <p className="text-sm text-slate-300 mt-1">Laporan Pendapatan dan Pembelanjaan Anggaran Pendapatan & Belanja Pekon</p>
        </div>

        <div className="flex items-center gap-2 bg-white/10 p-2 rounded-xl border border-white/15">
          <span className="text-xs font-semibold px-2">Pilih Tahun:</span>
          <select
            value={selectedYear || apbp.fiscal_year}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-slate-900 text-white text-sm font-bold px-3 py-1.5 rounded-lg border border-white/20"
          >
            {apbp.years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPI */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <div className="flex items-center justify-between text-teal-700">
            <span className="text-xs font-bold uppercase">Total Pendapatan</span>
            <ArrowDownCircle className="w-5 h-5" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{formatRupiah(apbp.summary?.pendapatan?.budget)}</div>
          <div className="text-xs text-slate-500">Realisasi: {formatRupiah(apbp.summary?.pendapatan?.realized)}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-xs font-bold uppercase">Total Belanja</span>
            <ArrowUpCircle className="w-5 h-5" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{formatRupiah(apbp.summary?.belanja?.budget)}</div>
          <div className="text-xs text-slate-500">Realisasi: {formatRupiah(apbp.summary?.belanja?.realized)}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <div className="flex items-center justify-between text-sky-700">
            <span className="text-xs font-bold uppercase">Selisih / Sisa Realisasi</span>
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {formatRupiah((apbp.summary?.pendapatan?.realized || 0) - (apbp.summary?.belanja?.realized || 0))}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1"><Wallet className="w-3.5 h-3.5" /> Tahun Anggaran {apbp.fiscal_year}</div>
        </div>
      </div>

      {renderSection('Rincian Pendapatan Pekon', pendapatanItems, 'bg-teal-50 text-teal-700', '#0f766e')}
      {renderSection('Rincian Pembelanjaan Pekon', belanjaItems, 'bg-amber-50 text-amber-700', '#d97706')}
    </div>
  );
}
