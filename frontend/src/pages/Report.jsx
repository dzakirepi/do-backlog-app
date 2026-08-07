import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useReactToPrint } from 'react-to-print';
import { 
  Trophy, 
  Users, 
  TrendingUp, 
  Award, 
  Filter, 
  FileCheck, 
  RefreshCw,
  BarChart3,
  Printer 
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function Report() {
  const [loading, setLoading] = useState(false);
  const reportRef = useRef();

  const [filter, setFilter] = useState({
    startDate: '',
    endDate: '',
    customer: '',
    pic: ''
  });

  const [reportData, setReportData] = useState({
    summary: {
      totalProgrammer: 0,
      bestProgrammer: '-',
      topScore: 0,
      avgProductivity: 0
    },
    sawResult: [],
    breakdown: {
      complexity: { Low: 0, Mid: 0, High: 0 },
      difficulty: { Low: 0, Mid: 0, High: 0 },
      priority: { Low: 0, Mid: 0, High: 0 }
    }
  });

  const fetchReport = async (actionType = 'view') => {
    setLoading(true);
    try {
      const currentUser = JSON.parse(localStorage.getItem('user')) || { username: 'Admin', role: 'admin' };

      const params = {
        start_date: filter.startDate,
        end_date: filter.endDate,
        customer: filter.customer,
        pic: filter.pic,
        action: actionType,
        username: currentUser.username,
        role: currentUser.role
      };

      const response = await axios.get('http://localhost:2310/api/report', { params });

      if (response.data?.status === 'success') {
        const data = response.data.data;
        setReportData({
          summary: data.summary || { totalProgrammer: 0, bestProgrammer: '-', topScore: 0, avgProductivity: 0 },
          sawResult: data.sawResult || [],
          breakdown: data.breakdown || { complexity: {}, difficulty: {}, priority: {} }
        });

        if (actionType === 'generate') {
          alert('Berhasil men-generate dan menyimpan Riwayat Laporan SAW!');
        }
      }
    } catch (err) {
      console.error('Gagal mengambil report data:', err);
      alert('Terjadi kesalahan saat memuat data laporan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport('view');
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFilter(prev => ({ ...prev, [name]: value }));
  };

  const handlePrintPDF = useReactToPrint({
    contentRef: reportRef,
    documentTitle: 'Laporan_Kinerja_Programmer',
    pageStyle: `
      @page { size: landscape; margin: 10mm; }
      @media print {
        body { 
          -webkit-print-color-adjust: exact; 
          print-color-adjust: exact;
        }
        /* Skala disesuaikan menjadi 0.9 agar semua elemen tidak ada yang terpotong di tepi */
        html, body {
          zoom: 0.9; 
        }
      }
    `,
  });

  const chartSawData = (reportData.sawResult || []).map(item => ({
    name: item.name || '-',
    score: item.score || 0
  }));

  const complexityChartData = Object.keys(reportData.breakdown?.complexity || {}).map(key => ({
    level: key,
    count: reportData.breakdown.complexity[key]
  }));

  return (
    <div className="p-6 bg-slate-50 min-h-screen text-slate-800 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" />
            Laporan Kinerja Programmer (Metode SAW)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Evaluasi produktivitas dan perangkingan keputusan berdasarkan kriteria terbobot.
          </p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 font-semibold text-slate-700 mb-4">
          <Filter className="w-4 h-4 text-blue-600" />
          <span>Filter Laporan</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Mulai</label>
            <input 
              type="date" 
              name="startDate"
              value={filter.startDate} 
              onChange={handleInputChange}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Selesai</label>
            <input 
              type="date" 
              name="endDate"
              value={filter.endDate} 
              onChange={handleInputChange}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Customer / Klien</label>
            <input 
              type="text" 
              name="customer"
              placeholder="Contoh: PT ABC"
              value={filter.customer} 
              onChange={handleInputChange}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Nama PIC (Optional)</label>
            <input 
              type="text" 
              name="pic"
              placeholder="Cari spesifik nama..."
              value={filter.pic} 
              onChange={handleInputChange}
              className="w-full text-sm border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-slate-100">
          <button 
            onClick={() => fetchReport('view')}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Tampilkan Preview
          </button>

          <button 
            onClick={() => fetchReport('generate')}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition"
          >
            <FileCheck className="w-4 h-4" />
            Generate & Simpan History
          </button>

          <button 
            onClick={handlePrintPDF}
            className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-lg shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            Print PDF
          </button>
        </div>
      </div>

      <div ref={reportRef} className="space-y-6 pt-2 print:p-2 print:bg-slate-50 print:w-full">
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-4 print:gap-4 print:break-inside-avoid">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Top Performer</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{reportData.summary?.bestProgrammer || '-'}</h3>
            </div>
            <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
              <Trophy className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Skor Tertinggi</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{reportData.summary?.topScore || 0}</h3>
            </div>
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Rata-Rata Produktivitas</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{reportData.summary?.avgProductivity || 0}%</h3>
            </div>
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Evaluasi</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{reportData.summary?.totalProgrammer || 0} Orang</h3>
            </div>
            <div className="p-3 bg-purple-100 text-purple-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 print:grid-cols-3 gap-6 print:gap-4 print:break-inside-avoid">
          
          <div className="lg:col-span-2 print:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 md:p-5 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-800">Hasil Pemeringkatan SAW</h2>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-xs">
                    <th className="py-3 px-4 font-semibold text-center w-16">Rank</th>
                    <th className="py-3 px-4 font-semibold">Nama Programmer</th>
                    <th className="py-3 px-4 font-semibold text-center">Nilai Akhir (V)</th>
                    <th className="py-3 px-4 font-semibold text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(!reportData.sawResult || reportData.sawResult.length === 0) ? (
                    <tr>
                      <td colSpan="4" className="text-center py-8 text-slate-400">Tidak ada data untuk ditampilkan.</td>
                    </tr>
                  ) : (
                    reportData.sawResult.map((res) => (
                      <tr key={res.name} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 text-center">
                          {res.rank === 1 && <span className="inline-flex items-center justify-center w-7 h-7 bg-amber-100 text-amber-700 font-bold rounded-full text-xs">🥇 1</span>}
                          {res.rank === 2 && <span className="inline-flex items-center justify-center w-7 h-7 bg-slate-200 text-slate-700 font-bold rounded-full text-xs">🥈 2</span>}
                          {res.rank === 3 && <span className="inline-flex items-center justify-center w-7 h-7 bg-orange-100 text-orange-700 font-bold rounded-full text-xs">🥉 3</span>}
                          {res.rank > 3 && <span className="font-semibold text-slate-500">{res.rank}</span>}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">{res.name}</td>
                        <td className="py-3 px-4 text-center font-bold text-blue-600">{res.score}</td>
                        <td className="py-3 px-4 text-center">
                          {res.rank === 1 ? (
                            <span className="px-2.5 py-1 text-xs bg-emerald-100 text-emerald-700 rounded-full font-medium">Sangat Baik</span>
                          ) : res.rank <= 3 ? (
                            <span className="px-2.5 py-1 text-xs bg-blue-100 text-blue-700 rounded-full font-medium">Baik</span>
                          ) : (
                            <span className="px-2.5 py-1 text-xs bg-slate-100 text-slate-600 rounded-full font-medium">Cukup</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <h2 className="text-base font-semibold text-slate-800 mb-4">Grafik Skor Kinerja</h2>
            
            <div className="h-56 md:h-64 w-full">
              {/* Margin right diperbesar menjadi 25 agar batang kanan (repi, ressa) tidak mentok/terpotong */}
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSawData} margin={{ top: 10, right: 25, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
                  <Tooltip 
                    formatter={(value) => [`Skor: ${value}`, 'Nilai SAW']}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                    {chartSawData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 shadow-sm print:break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Distribusi Kompleksitas Backlog</h2>
          <div className="h-40 md:h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complexityChartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="level" type="category" />
                <Tooltip />
                <Bar dataKey="count" fill="#3B82F6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div> 
    </div>
  );
}