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
// CONSTANTS
// ============================================
const API_URL = 'http://localhost:2310/api/report';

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
    GOOD: 'Good'
};

// ============================================
// HELPER FUNCTIONS
// ============================================
const getStatusLabel = (rank) => {
    if (rank === 1) return STATUS_LABELS.TOP_PERFORMER;
    if (rank <= 3) return STATUS_LABELS.EXCELLENT;
    return STATUS_LABELS.GOOD;
};

const getStatusColor = (rank) => {
    if (rank === 1) return 'bg-yellow-100 text-yellow-700';
    if (rank <= 3) return 'bg-emerald-100 text-emerald-700';
    return 'bg-slate-100 text-slate-700';
};

const getRankEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
};

// ============================================
// SUB-COMPONENTS
// ============================================
const LoadingSpinner = ({ message = 'Loading...' }) => (
    <div className="flex justify-center items-center h-[500px]">
        <div className="text-center">
            <div className="animate-spin rounded-full h-14 w-14 border-b-4 border-blue-600 mx-auto" />
            <p className="mt-4 text-slate-500">{message}</p>
        </div>
    </div>
);

const EmptyState = () => (
    <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
        <div className="text-6xl mb-4">📊</div>
        <h2 className="text-xl font-black text-slate-700">No Report Data</h2>
        <p className="text-slate-500 mt-2">Pilih periode lalu klik Generate Report</p>
    </div>
);

const SummaryCard = ({ title, value, gradient, textColor = 'text-white' }) => (
    <div className={`bg-gradient-to-r ${gradient} rounded-3xl p-6 shadow-lg ${textColor}`}>
        <p className="text-xs uppercase opacity-80">{title}</p>
        <h2 className="text-4xl font-black mt-3">{value}</h2>
    </div>
);

const BreakdownCard = ({ title, data, colorClass }) => {
    const total = Object.values(data).reduce((sum, val) => sum + Number(val), 0);

    return (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all">
            <div className={`text-center rounded-xl py-2 text-xs font-black uppercase tracking-widest mb-4 ${colorClass}`}>
                {title}
            </div>
            <div className="text-center mb-5">
                <h2 className="text-4xl font-black text-slate-800">{total}</h2>
                <p className="text-xs text-slate-400">Total Tasks</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
                {['low', 'mid', 'high'].map((level) => (
                    <div key={level} className="border rounded-xl p-3 text-center">
                        <div className="text-[10px] font-bold text-slate-400">{level.toUpperCase()}</div>
                        <div className={`text-xl font-black ${
                            level === 'low' ? 'text-emerald-600' :
                            level === 'mid' ? 'text-amber-500' :
                            'text-rose-500'
                        }`}>
                            {data[level] || 0}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PieChartCard = ({ title, data, colors = [COLORS.green, COLORS.amber, COLORS.red] }) => {
    const chartData = ['low', 'mid', 'high'].map((key) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value: Number(data[key] || 0)
    }));

    return (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
            <h2 className="font-black text-slate-700 mb-4">{title}</h2>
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

const RankingCard = ({ rank, name, score, isBest = false }) => {
    const emoji = getRankEmoji(rank);
    const cardClass = isBest
        ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white rounded-3xl p-8 text-center shadow-xl scale-105'
        : rank === 2
        ? 'bg-slate-100 rounded-3xl p-6 text-center shadow-sm hover:shadow-lg transition-all'
        : 'bg-orange-100 rounded-3xl p-6 text-center shadow-sm hover:shadow-lg transition-all';

    return (
        <div className={cardClass}>
            <div className={`text-6xl mb-4 ${isBest ? 'text-7xl' : ''}`}>{emoji}</div>
            <h3 className={`font-black ${isBest ? 'text-2xl' : 'text-lg'} ${isBest ? 'text-white' : 'text-slate-700'}`}>
                {name || '-'}
            </h3>
            {!isBest && <p className="text-slate-500 mt-2">Score :</p>}
            {isBest && <p className="mt-2 opacity-90">Best Programmer</p>}
            <p className={`font-black ${isBest ? 'text-4xl mt-3' : 'text-2xl'} ${isBest ? 'text-white' : 'text-slate-700'}`}>
                {score || 0}
            </p>
        </div>
    );
};

const Report = () => {
    // State
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState({
        start_date: '',
        end_date: '',
        team_id: ''
    });
    const [data, setData] = useState({
        summary: {
            total_programmer: 0,
            top_score: 0,
            avg_productivity: 0,
            best_programmer: '-'
        },
        breakdown: {
            complexity: { low: 0, mid: 0, high: 0 },
            difficulty: { low: 0, mid: 0, high: 0 },
            priority: { low: 0, mid: 0, high: 0 }
        },
        smart_kpi: [],
        saw_result: []
    });

    // Functions
    const loadReport = async () => {
        try {
            setLoading(true);
            const response = await axios.get(API_URL, { params: filter });
            setData(response.data.data);
        } catch (err) {
            console.error('Error loading report:', err);
        } finally {
            setLoading(false);
        }
    };

    // Effects
    useEffect(() => {
        loadReport();
    }, []);

    // Early return
    if (loading) {
        return <LoadingSpinner message="Loading Report..." />;
    }

    // Render
    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-black text-slate-800">Performance Report</h1>
                <p className="text-sm text-slate-500 mt-1">SMART KPI & SAW Evaluation</p>
            </div>

            {/* Filter Section */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <div className="grid md:grid-cols-4 gap-4">
                    <div>
                        <label className="text-xs font-bold text-slate-500">START DATE</label>
                        <input
                            type="date"
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.start_date}
                            onChange={(e) => setFilter({ ...filter, start_date: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500">END DATE</label>
                        <input
                            type="date"
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.end_date}
                            onChange={(e) => setFilter({ ...filter, end_date: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500">TEAM</label>
                        <select
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.team_id}
                            onChange={(e) => setFilter({ ...filter, team_id: e.target.value })}
                        >
                            <option value="">All Team</option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <button
                            onClick={loadReport}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 font-bold transition-colors"
                        >
                            Generate Report
                        </button>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid md:grid-cols-4 gap-5">
                <SummaryCard
                    title="Total Programmer"
                    value={data.summary.total_programmer}
                    gradient="from-blue-600 to-indigo-600"
                />
                <SummaryCard
                    title="Top Score"
                    value={data.summary.top_score}
                    gradient="from-emerald-500 to-green-600"
                />
                <SummaryCard
                    title="Avg Productivity"
                    value={data.summary.avg_productivity}
                    gradient="from-amber-500 to-orange-500"
                />
                <SummaryCard
                    title="Best Programmer"
                    value={data.summary.best_programmer}
                    gradient="from-rose-500 to-pink-600"
                />
            </div>

            {/* Breakdown Section */}
            <div>
                <h2 className="text-lg font-black text-slate-700 mb-4">Team Breakdown</h2>
                <div className="grid md:grid-cols-3 gap-5">
                    <BreakdownCard
                        title="Complexity"
                        data={data.breakdown.complexity}
                        colorClass="bg-purple-50 text-purple-600"
                    />
                    <BreakdownCard
                        title="Difficulty"
                        data={data.breakdown.difficulty}
                        colorClass="bg-blue-50 text-blue-600"
                    />
                    <BreakdownCard
                        title="Priority"
                        data={data.breakdown.priority}
                        colorClass="bg-red-50 text-red-600"
                    />
                </div>
            </div>

            {/* Pie Charts */}
            <div className="grid md:grid-cols-3 gap-5">
                <PieChartCard title="Complexity Distribution" data={data.breakdown.complexity} />
                <PieChartCard title="Difficulty Distribution" data={data.breakdown.difficulty} />
                <PieChartCard title="Priority Distribution" data={data.breakdown.priority} />
            </div>

            {/* Top Programmer Section */}
            <div>
                <h2 className="font-black text-slate-700 mb-4">🏆 Top Programmer</h2>
                <div className="grid md:grid-cols-3 gap-5">
                    {data.saw_result?.slice(0, 3).map((item, index) => (
                        <RankingCard
                            key={index}
                            rank={item.rank}
                            name={item.name}
                            score={item.score}
                            isBest={index === 0}
                        />
                    ))}
                </div>
            </div>

            {/* SAW Ranking Table */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-5">
                    <div>
                        <h2 className="font-black text-slate-800 text-xl">SAW Ranking</h2>
                        <p className="text-sm text-slate-500">Final ranking berdasarkan metode SAW</p>
                    </div>
                    <button className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors">
                        Export Excel
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50 border-b">
                                <th className="p-4 text-center">Rank</th>
                                <th className="p-4 text-left">Programmer</th>
                                <th className="p-4 text-center">Score</th>
                                <th className="p-4 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.saw_result.map((row) => {
                                const rankEmoji = getRankEmoji(row.rank);
                                const statusLabel = getStatusLabel(row.rank);
                                const statusColor = getStatusColor(row.rank);

                                return (
                                    <tr key={row.rank} className="border-b hover:bg-slate-50 transition">
                                        <td className="text-center p-4">
                                            {rankEmoji ? (
                                                <span className="text-2xl">{rankEmoji}</span>
                                            ) : (
                                                <span className="font-bold">#{row.rank}</span>
                                            )}
                                        </td>
                                        <td className="font-bold p-4">{row.name}</td>
                                        <td className="text-center">
                                            <span className="text-xl font-black text-blue-600">{row.score}</span>
                                        </td>
                                        <td className="text-center">
                                            <span className={`px-3 py-1 rounded-full font-bold ${statusColor}`}>
                                                {statusLabel}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Performance Charts */}
            <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <h2 className="font-black text-slate-800 text-xl mb-5">Performance Score</h2>
                    <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data.saw_result}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="score" radius={[10, 10, 0, 0]} fill={COLORS.blue} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <h2 className="font-black text-slate-800 text-xl mb-5">Rank Distribution</h2>
                    <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'Top 3', value: data.saw_result.filter(x => x.rank <= 3).length },
                                        { name: 'Others', value: data.saw_result.filter(x => x.rank > 3).length }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={130}
                                    dataKey="value"
                                    label
                                >
                                    <Cell fill={COLORS.green} />
                                    <Cell fill="#94a3b8" />
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Empty State */}
            {!loading && data.smart_kpi.length === 0 && <EmptyState />}
        </div>
    );
};

export default Report;