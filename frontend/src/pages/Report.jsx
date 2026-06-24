import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';

// ============================================
// CONSTANTS & ENDPOINTS
// ============================================
const API_URL = 'http://localhost:2310/api/report/performance';

const COLORS = {
    green: '#10b981',
    amber: '#f59e0b',
    red: '#ef4444',
    blue: '#3b82f6',
    purple: '#8b5cf6'
};

const STATUS_LABELS = {
    TOP_PERFORMER: 'Top Performer',
    EXCELLENT: 'Excellent',
    GOOD: 'Good',
    NO_DATA: '-'
};

// ============================================
// HELPER FUNCTIONS
// ============================================
const formatCapitalName = (str) => {
    if (!str || str === '-') return '-';
    return str
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};

const getStatusLabel = (rank, hasData) => {
    if (!hasData) return STATUS_LABELS.NO_DATA;
    if (rank === 1) return STATUS_LABELS.TOP_PERFORMER;
    if (rank <= 3) return STATUS_LABELS.EXCELLENT;
    return STATUS_LABELS.GOOD;
};

const getStatusColor = (rank, hasData) => {
    if (!hasData) return 'bg-slate-50 text-slate-400 border border-slate-100';
    if (rank === 1) return 'bg-amber-50 text-amber-700 border border-amber-200 shadow-sm';
    if (rank <= 3) return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    return 'bg-slate-50 text-slate-600 border border-slate-200';
};

const getRankEmoji = (rank, hasData) => {
    if (!hasData) return null;
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
};

const getDefaultDates = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const formatDate = (date) => {
        const offset = date.getTimezoneOffset();
        const localDate = new Date(date.getTime() - (offset * 60 * 1000));
        return localDate.toISOString().slice(0, 10);
    };

    return {
        start: formatDate(firstDay),
        end: formatDate(lastDay)
    };
};

// ============================================
// SUB-COMPONENTS
// ============================================
const LoadingSpinner = ({ message = 'Loading...' }) => (
    <div className="flex justify-center items-center h-[500px]">
        <div className="text-center">
            <div className="animate-spin rounded-full h-14 w-14 border-b-4 border-blue-600 mx-auto" />
            <p className="mt-4 text-slate-500 font-medium">{message}</p>
        </div>
    </div>
);

const SummaryCard = ({ title, value, gradient, textColor = 'text-white' }) => (
    <div className={`bg-gradient-to-r ${gradient} rounded-3xl p-6 shadow-md hover:shadow-lg transition-all ${textColor}`}>
        <p className="text-xs font-bold uppercase tracking-wider opacity-85">{title}</p>
        <h2 className="text-4xl font-black mt-3 truncate">{value}</h2>
    </div>
);

const BreakdownCard = ({ title, data = {}, colorClass }) => {
    const safeData = data || { Low: 0, Mid: 0, High: 0 };
    const total = Object.values(safeData).reduce((sum, val) => sum + Number(val || 0), 0);

    return (
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
            <div className={`text-center rounded-xl py-2 text-xs font-black uppercase tracking-widest mb-4 ${colorClass}`}>
                {title}
            </div>
            <div className="text-center mb-5">
                <h2 className="text-4xl font-black text-slate-800">{total}</h2>
                <p className="text-xs font-medium text-slate-400 mt-0.5">Total Tasks</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
                {['Low', 'Mid', 'High'].map((level) => (
                    <div key={level} className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-center">
                        <div className="text-[10px] font-bold text-slate-400 tracking-wider">{level.toUpperCase()}</div>
                        <div className={`text-xl font-black mt-1 ${
                            level === 'Low' ? 'text-emerald-600' :
                            level === 'Mid' ? 'text-amber-500' :
                            'text-rose-500'
                        }`}>
                            {safeData[level] || 0}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PieChartCard = ({ title, data = {}, colors = [COLORS.green, COLORS.amber, COLORS.red] }) => {
    const safeData = data || { Low: 0, Mid: 0, High: 0 };
    const chartData = ['Low', 'Mid', 'High'].map((key) => ({
        name: key,
        value: Number(safeData[key] || 0)
    }));

    return (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all">
            <h2 className="font-black text-slate-700 px-2 mb-4">{title}</h2>
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={chartData} dataKey="value" outerRadius={90} label>
                            {chartData.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

const RankingCard = ({ rank, name, score, isBest = false, hasData = true }) => {
    const emoji = getRankEmoji(rank, hasData);
    const cardClass = isBest
        ? 'bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 text-white rounded-3xl p-8 text-center shadow-xl scale-105 border border-amber-300'
        : 'bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm hover:shadow-md transition-all';

    return (
        <div className={cardClass}>
            <div className={`text-6xl mb-4 ${isBest ? 'text-7xl drop-shadow-md' : ''}`}>{hasData ? (emoji || '🏅') : '💤'}</div>
            <h3 className={`font-black tracking-tight ${isBest ? 'text-2xl' : 'text-lg'} ${isBest ? 'text-white' : 'text-slate-800'}`}>
                {hasData ? formatCapitalName(name) : '-'}
            </h3>
            {!isBest && <p className="text-slate-400 text-xs font-semibold mt-2 uppercase tracking-wider">Score :</p>}
            {isBest && <p className="mt-1.5 font-bold opacity-90 text-sm bg-white/20 inline-block px-3 py-0.5 rounded-full">🏆 Best Programmer</p>}
            <p className={`font-black ${isBest ? 'text-5xl mt-3' : 'text-3xl mt-1'} ${isBest ? 'text-white drop-shadow-sm' : 'text-blue-600'}`}>
                {score || 0}
            </p>
        </div>
    );
};

// ============================================
// MAIN COMPONENT
// ============================================
const Report = () => {
    const [loading, setLoading] = useState(false);
    const defaultDates = getDefaultDates();
    
    const [filter, setFilter] = useState({
        start_date: defaultDates.start,
        end_date: defaultDates.end
    });

    const [data, setData] = useState({
        summary: { total_programmer: 0, top_score: 0, avg_productivity: 0, best_programmer: '-' },
        breakdown: {
            complexity: { Low: 0, Mid: 0, High: 0 },
            difficulty: { Low: 0, Mid: 0, High: 0 },
            priority: { Low: 0, Mid: 0, High: 0 }
        },
        smart_kpi: [],
        saw_result: []
    });

    const handleActionReport = async (actionType) => {
        try {
            setLoading(true);

            const sendParams = {
                start_date: filter.start_date,
                end_date: filter.end_date,
                customer: '',
                pic: '',
                action: actionType
            };

            const response = await axios.get(API_URL, { params: sendParams });
            
            // JIKA BACKEND MENGIRIM DATA KOSONG / NULL / TIDAK ADA PEMPROSESAN
            if (response.data && (response.data.data === null || !response.data.data || !response.data.data.saw_result || response.data.data.saw_result.length === 0)) {
                setData({
                    summary: { total_programmer: 0, top_score: 0, avg_productivity: 0, best_programmer: '-' },
                    breakdown: {
                        complexity: { Low: 0, Mid: 0, High: 0 },
                        difficulty: { Low: 0, Mid: 0, High: 0 },
                        priority: { Low: 0, Mid: 0, High: 0 }
                    },
                    smart_kpi: [],
                    saw_result: []
                });
            } else if (response.data && response.data.data) {
                const rawData = response.data.data;
                // Pengaman parsial struktur objek internal
                if (!rawData.breakdown) {
                    rawData.breakdown = {
                        complexity: { Low: 0, Mid: 0, High: 0 },
                        difficulty: { Low: 0, Mid: 0, High: 0 },
                        priority: { Low: 0, Mid: 0, High: 0 }
                    };
                }
                setData(rawData);
                if (actionType === 'generate') {
                    alert("Sukses! Laporan berhasil di-generate.");
                }
            }
        } catch (err) {
            console.error('Error loading report:', err);
            // Tetap set ke data 0 agar tidak ngeblank jika request error/gagal
            setData({
                summary: { total_programmer: 0, top_score: 0, avg_productivity: 0, best_programmer: '-' },
                breakdown: {
                    complexity: { Low: 0, Mid: 0, High: 0 },
                    difficulty: { Low: 0, Mid: 0, High: 0 },
                    priority: { Low: 0, Mid: 0, High: 0 }
                },
                smart_kpi: [],
                saw_result: []
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        handleActionReport('view');
    }, []);

    if (loading) {
        return <LoadingSpinner message="Mengalkulasi Metode SAW & SMART KPI..." />;
    }

    const hasSawData = data.saw_result && data.saw_result.length > 0;

    return (
        <div className="space-y-8 p-2">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-black text-slate-800 tracking-tight">Performance Report</h1>
                <p className="text-sm font-medium text-slate-500 mt-1">SMART KPI & SAW Evaluation System</p>
            </div>

            {/* BAR FILTER */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                <div className="grid md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label className="text-xs font-bold text-slate-400 tracking-wider block mb-1">START DATE</label>
                        <input
                            type="date"
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 transition-all"
                            value={filter.start_date}
                            onChange={(e) => setFilter({ ...filter, start_date: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-400 tracking-wider block mb-1">END DATE</label>
                        <input
                            type="date"
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 transition-all"
                            value={filter.end_date}
                            onChange={(e) => setFilter({ ...filter, end_date: e.target.value })}
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleActionReport('view')}
                            className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl py-2.5 text-sm font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                            View
                        </button>
                        <button
                            onClick={() => handleActionReport('generate')}
                            className="w-1/2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                        >
                            Generate
                        </button>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                <SummaryCard
                    title="Total Programmer"
                    value={data.summary?.total_programmer || 0}
                    gradient="from-blue-600 to-indigo-600"
                />
                <SummaryCard
                    title="Top Score"
                    value={data.summary?.top_score || 0}
                    gradient="from-emerald-500 to-teal-600"
                />
                <SummaryCard
                    title="Avg Productivity"
                    value={(data.summary?.avg_productivity || 0) + "%"}
                    gradient="from-amber-500 to-orange-500"
                />
                <SummaryCard
                    title="Best Programmer"
                    value={formatCapitalName(data.summary?.best_programmer)}
                    gradient="from-rose-500 to-pink-600"
                />
            </div>

            {/* Top Programmer Podium */}
            {/* <div>
                <h2 className="font-black text-slate-700 text-lg mb-4 flex items-center gap-2">
                   <span>🏆</span> Top Performers Podium
                </h2>
                <div className="grid md:grid-cols-3 gap-6 items-end">
                    {hasSawData && data.saw_result.length > 1 ? (
                        <>
                            {data.saw_result[1] && (
                                <div className="order-2 md:order-1">
                                    <RankingCard rank={2} name={data.saw_result[1].name} score={data.saw_result[1].score} hasData={true} />
                                </div>
                            )}
                            {data.saw_result[0] && (
                                <div className="order-1 md:order-2">
                                    <RankingCard rank={1} name={data.saw_result[0].name} score={data.saw_result[0].score} isBest={true} hasData={true} />
                                </div>
                            )}
                            {data.saw_result[2] && (
                                <div className="order-3">
                                    <RankingCard rank={3} name={data.saw_result[2].name} score={data.saw_result[2].score} hasData={true} />
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <div className="order-2 md:order-1"><RankingCard rank={2} name="-" score={0} hasData={false} /></div>
                            <div className="order-1 md:order-2"><RankingCard rank={1} name="-" score={0} isBest={true} hasData={false} /></div>
                            <div className="order-3"><RankingCard rank={3} name="-" score={0} hasData={false} /></div>
                        </>
                    )}
                </div>
            </div> */}

            {/* SAW Ranking Table */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                <div className="mb-6">
                    <h2 className="font-black text-slate-800 text-xl tracking-tight">SAW Ranking Table</h2>
                    <p className="text-xs font-medium text-slate-400 mt-0.5">Urutan kompetensi performa programmer secara transparan</p>
                </div>

                <div className="overflow-hidden border border-slate-100 rounded-2xl shadow-inner bg-slate-50/50">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600">
                                <th className="p-4 text-center text-xs font-black uppercase tracking-wider w-24">Rank</th>
                                <th className="p-4 text-left text-xs font-black uppercase tracking-wider">Programmer</th>
                                <th className="p-4 text-center text-xs font-black uppercase tracking-wider w-40">Score V_i</th>
                                <th className="p-4 text-center text-xs font-black uppercase tracking-wider w-48">Status Klasifikasi</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-100">
                            {hasSawData ? (
                                data.saw_result.map((row) => {
                                    const rankEmoji = getRankEmoji(row.rank, true);
                                    const statusLabel = getStatusLabel(row.rank, true);
                                    const statusColor = getStatusColor(row.rank, true);

                                    return (
                                        <tr key={row.rank} className={`hover:bg-blue-50/40 transition-colors ${row.rank === 1 ? 'bg-amber-50/10' : ''}`}>
                                            <td className="text-center p-4">
                                                {rankEmoji ? <span className="text-2xl filter drop-shadow-sm">{rankEmoji}</span> : <span className="font-extrabold text-slate-400 text-sm">#{row.rank}</span>}
                                            </td>
                                            <td className="p-4"><div className="font-bold text-slate-800 text-base">{formatCapitalName(row.name)}</div></td>
                                            <td className="text-center p-4"><span className="text-xl font-black text-blue-600">{row.score}</span></td>
                                            <td className="text-center p-4"><span className={`px-3.5 py-1.5 rounded-full text-xs font-black tracking-wide inline-block ${statusColor}`}>{statusLabel}</span></td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="4" className="text-center p-8 text-sm font-bold text-slate-400 uppercase tracking-widest bg-white">
                                        Tidak ada entri data peringkat
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Breakdown Section */}
            <div>
                <h2 className="text-lg font-black text-slate-700 mb-4">Team Breakdown Metrics</h2>
                <div className="grid md:grid-cols-3 gap-5">
                    <BreakdownCard title="Complexity" data={data.breakdown?.complexity} colorClass="bg-purple-50 text-purple-600 border border-purple-100" />
                    <BreakdownCard title="Difficulty" data={data.breakdown?.difficulty} colorClass="bg-blue-50 text-blue-600 border border-blue-100" />
                    <BreakdownCard title="Priority" data={data.breakdown?.priority} colorClass="bg-red-50 text-red-600 border border-red-100" />
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid md:grid-cols-3 gap-5">
                <PieChartCard title="Complexity Distribution" data={data.breakdown?.complexity} />
                <PieChartCard title="Difficulty Distribution" data={data.breakdown?.difficulty} />
                <PieChartCard title="Priority Distribution" data={data.breakdown?.priority} />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                    <h2 className="font-black text-slate-800 text-xl mb-5 tracking-tight">Performance Score Visual</h2>
                    <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={hasSawData ? data.saw_result.map(item => ({...item, name: formatCapitalName(item.name)})) : [{name: '-', score: 0}]}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="name" tick={{fill: '#64748b', fontWeight: 'bold'}} />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="score" radius={[10, 10, 0, 0]} fill={COLORS.blue} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                    <h2 className="font-black text-slate-800 text-xl mb-5 tracking-tight">Rank Distribution Ratio</h2>
                    <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'Top 3 Podiums', value: hasSawData ? data.saw_result.filter(x => x.rank <= 3).length : 0 },
                                        { name: 'Other Programmers', value: hasSawData ? data.saw_result.filter(x => x.rank > 3).length : 0 }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={130}
                                    dataKey="value"
                                    label
                                >
                                    <Cell fill={COLORS.green} />
                                    <Cell fill="#cbd5e1" />
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Report;