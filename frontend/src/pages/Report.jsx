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

const Report = () => {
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

    const loadReport = async () => {
        try {
            setLoading(true);

            const response = await axios.get(
                'http://localhost:2310/api/report',
                {
                    params: filter
                }
            );

            setData(response.data.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReport();
    }, []);

    const breakdownCard = (title, item, color) => {
        const total =
            Number(item.low) +
            Number(item.mid) +
            Number(item.high);

        return (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all">

                <div
                    className={`text-center rounded-xl py-2 text-xs font-black uppercase tracking-widest mb-4 ${color}`}
                >
                    {title}
                </div>

                <div className="text-center mb-5">
                    <h2 className="text-4xl font-black text-slate-800">
                        {total}
                    </h2>

                    <p className="text-xs text-slate-400">
                        Total Tasks
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-3">

                    <div className="border rounded-xl p-3 text-center">
                        <div className="text-[10px] font-bold text-slate-400">
                            LOW
                        </div>

                        <div className="text-xl font-black text-emerald-600">
                            {item.low}
                        </div>
                    </div>

                    <div className="border rounded-xl p-3 text-center">
                        <div className="text-[10px] font-bold text-slate-400">
                            MID
                        </div>

                        <div className="text-xl font-black text-amber-500">
                            {item.mid}
                        </div>
                    </div>

                    <div className="border rounded-xl p-3 text-center">
                        <div className="text-[10px] font-bold text-slate-400">
                            HIGH
                        </div>

                        <div className="text-xl font-black text-rose-500">
                            {item.high}
                        </div>
                    </div>

                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[500px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-14 w-14 border-b-4 border-blue-600 mx-auto"></div>

                    <p className="mt-4 text-slate-500">
                        Loading Report...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">

            {/* HEADER */}
            <div>
                <h1 className="text-3xl font-black text-slate-800">
                    Performance Report
                </h1>

                <p className="text-sm text-slate-500 mt-1">
                    SMART KPI & SAW Evaluation
                </p>
            </div>

            {/* FILTER */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">

                <div className="grid md:grid-cols-4 gap-4">

                    <div>
                        <label className="text-xs font-bold text-slate-500">
                            START DATE
                        </label>

                        <input
                            type="date"
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.start_date}
                            onChange={(e) =>
                                setFilter({
                                    ...filter,
                                    start_date: e.target.value
                                })
                            }
                        />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500">
                            END DATE
                        </label>

                        <input
                            type="date"
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.end_date}
                            onChange={(e) =>
                                setFilter({
                                    ...filter,
                                    end_date: e.target.value
                                })
                            }
                        />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500">
                            TEAM
                        </label>

                        <select
                            className="w-full mt-1 border rounded-xl px-3 py-2"
                            value={filter.team_id}
                            onChange={(e) =>
                                setFilter({
                                    ...filter,
                                    team_id: e.target.value
                                })
                            }
                        >
                            <option value="">
                                All Team
                            </option>
                        </select>
                    </div>

                    <div className="flex items-end">
                        <button
                            onClick={loadReport}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 font-bold"
                        >
                            Generate Report
                        </button>
                    </div>

                </div>
            </div>

            {/* SUMMARY */}
            <div className="grid md:grid-cols-4 gap-5">

                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 text-white shadow-lg">
                    <p className="text-xs uppercase opacity-80">
                        Total Programmer
                    </p>

                    <h2 className="text-4xl font-black mt-3">
                        {data.summary.total_programmer}
                    </h2>
                </div>

                <div className="bg-gradient-to-r from-emerald-500 to-green-600 rounded-3xl p-6 text-white shadow-lg">
                    <p className="text-xs uppercase opacity-80">
                        Top Score
                    </p>

                    <h2 className="text-4xl font-black mt-3">
                        {data.summary.top_score}
                    </h2>
                </div>

                <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-3xl p-6 text-white shadow-lg">
                    <p className="text-xs uppercase opacity-80">
                        Avg Productivity
                    </p>

                    <h2 className="text-4xl font-black mt-3">
                        {data.summary.avg_productivity}
                    </h2>
                </div>

                <div className="bg-gradient-to-r from-rose-500 to-pink-600 rounded-3xl p-6 text-white shadow-lg">
                    <p className="text-xs uppercase opacity-80">
                        Best Programmer
                    </p>

                    <h2 className="text-xl font-black mt-3">
                        {data.summary.best_programmer}
                    </h2>
                </div>

            </div>
                        {/* BREAKDOWN */}
                        <div>
                <h2 className="text-lg font-black text-slate-700 mb-4">
                    Team Breakdown
                </h2>

                <div className="grid md:grid-cols-3 gap-5">

                    {breakdownCard(
                        'Complexity',
                        data.breakdown.complexity,
                        'bg-purple-50 text-purple-600'
                    )}

                    {breakdownCard(
                        'Difficulty',
                        data.breakdown.difficulty,
                        'bg-blue-50 text-blue-600'
                    )}

                    {breakdownCard(
                        'Priority',
                        data.breakdown.priority,
                        'bg-red-50 text-red-600'
                    )}

                </div>
            </div>

            {/* PIE CHART */}
            <div className="grid md:grid-cols-3 gap-5">

                {/* COMPLEXITY */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">

                    <h2 className="font-black text-slate-700 mb-4">
                        Complexity Distribution
                    </h2>

                    <div className="h-72">

                        <ResponsiveContainer width="100%" height="100%">

                            <PieChart>

                                <Pie
                                    data={[
                                        {
                                            name: 'Low',
                                            value: Number(data.breakdown.complexity.low)
                                        },
                                        {
                                            name: 'Mid',
                                            value: Number(data.breakdown.complexity.mid)
                                        },
                                        {
                                            name: 'High',
                                            value: Number(data.breakdown.complexity.high)
                                        }
                                    ]}
                                    dataKey="value"
                                    outerRadius={90}
                                    label
                                >
                                    <Cell fill="#10b981" />
                                    <Cell fill="#f59e0b" />
                                    <Cell fill="#ef4444" />
                                </Pie>

                                <Tooltip />
                                <Legend />

                            </PieChart>

                        </ResponsiveContainer>

                    </div>

                </div>

                {/* DIFFICULTY */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">

                    <h2 className="font-black text-slate-700 mb-4">
                        Difficulty Distribution
                    </h2>

                    <div className="h-72">

                        <ResponsiveContainer width="100%" height="100%">

                            <PieChart>

                                <Pie
                                    data={[
                                        {
                                            name: 'Low',
                                            value: Number(data.breakdown.difficulty.low)
                                        },
                                        {
                                            name: 'Mid',
                                            value: Number(data.breakdown.difficulty.mid)
                                        },
                                        {
                                            name: 'High',
                                            value: Number(data.breakdown.difficulty.high)
                                        }
                                    ]}
                                    dataKey="value"
                                    outerRadius={90}
                                    label
                                >
                                    <Cell fill="#10b981" />
                                    <Cell fill="#f59e0b" />
                                    <Cell fill="#ef4444" />
                                </Pie>

                                <Tooltip />
                                <Legend />

                            </PieChart>

                        </ResponsiveContainer>

                    </div>

                </div>

                {/* PRIORITY */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">

                    <h2 className="font-black text-slate-700 mb-4">
                        Priority Distribution
                    </h2>

                    <div className="h-72">

                        <ResponsiveContainer width="100%" height="100%">

                            <PieChart>

                                <Pie
                                    data={[
                                        {
                                            name: 'Low',
                                            value: Number(data.breakdown.priority.low)
                                        },
                                        {
                                            name: 'Mid',
                                            value: Number(data.breakdown.priority.mid)
                                        },
                                        {
                                            name: 'High',
                                            value: Number(data.breakdown.priority.high)
                                        }
                                    ]}
                                    dataKey="value"
                                    outerRadius={90}
                                    label
                                >
                                    <Cell fill="#10b981" />
                                    <Cell fill="#f59e0b" />
                                    <Cell fill="#ef4444" />
                                </Pie>

                                <Tooltip />
                                <Legend />

                            </PieChart>

                        </ResponsiveContainer>

                    </div>

                </div>

            </div>

            {/* TOP PROGRAMMER */}
            <div>

                <h2 className="font-black text-slate-700 mb-4">
                    🏆 Top Programmer
                </h2>

                <div className="grid md:grid-cols-3 gap-5">

                    {/* RANK 2 */}
                    <div className="bg-slate-100 rounded-3xl p-6 text-center shadow-sm hover:shadow-lg transition-all">

                        <div className="text-6xl mb-4">
                            🥈
                        </div>

                        <h3 className="font-black text-lg">
                            {data.saw_result?.[1]?.name || "-"}
                        </h3>

                        <p className="text-slate-500 mt-2">
                            Score :
                        </p>

                        <p className="font-black text-2xl text-slate-700">
                            {data.saw_result?.[1]?.score || 0}
                        </p>

                    </div>

                    {/* RANK 1 */}
                    <div className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white rounded-3xl p-8 text-center shadow-xl scale-105">

                        <div className="text-7xl mb-4">
                            👑
                        </div>

                        <h3 className="font-black text-2xl">
                            {data.saw_result?.[0]?.name || "-"}
                        </h3>

                        <p className="mt-2 opacity-90">
                            Best Programmer
                        </p>

                        <p className="font-black text-4xl mt-3">
                            {data.saw_result?.[0]?.score || 0}
                        </p>

                    </div>

                    {/* RANK 3 */}
                    <div className="bg-orange-100 rounded-3xl p-6 text-center shadow-sm hover:shadow-lg transition-all">

                        <div className="text-6xl mb-4">
                            🥉
                        </div>

                        <h3 className="font-black text-lg">
                            {data.saw_result?.[2]?.name || "-"}
                        </h3>

                        <p className="text-slate-500 mt-2">
                            Score :
                        </p>

                        <p className="font-black text-2xl text-slate-700">
                            {data.saw_result?.[2]?.score || 0}
                        </p>

                    </div>

                </div>

            </div>
                        {/* SAW RANKING */}
                        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">

<div className="flex justify-between items-center mb-5">
    <div>
        <h2 className="font-black text-slate-800 text-xl">
            SAW Ranking
        </h2>

        <p className="text-sm text-slate-500">
            Final ranking berdasarkan metode SAW
        </p>
    </div>

    <button
        className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700"
    >
        Export Excel
    </button>
</div>

<div className="overflow-x-auto">

    <table className="w-full">

        <thead>
            <tr className="bg-slate-50 border-b">
                <th className="p-4">Rank</th>
                <th className="p-4 text-left">Programmer</th>
                <th className="p-4">Score</th>
                <th className="p-4">Status</th>
            </tr>
        </thead>

        <tbody>

            {data.saw_result.map((row, index) => (

                <tr
                    key={index}
                    className="border-b hover:bg-slate-50 transition"
                >
                    <td className="text-center p-4">

                        {row.rank === 1 && (
                            <span className="text-2xl">
                                🥇
                            </span>
                        )}

                        {row.rank === 2 && (
                            <span className="text-2xl">
                                🥈
                            </span>
                        )}

                        {row.rank === 3 && (
                            <span className="text-2xl">
                                🥉
                            </span>
                        )}

                        {row.rank > 3 && (
                            <span className="font-bold">
                                #{row.rank}
                            </span>
                        )}

                    </td>

                    <td className="font-bold p-4">
                        {row.name}
                    </td>

                    <td className="text-center">
                        <span className="text-xl font-black text-blue-600">
                            {row.score}
                        </span>
                    </td>

                    <td className="text-center">

                        {row.rank === 1 && (
                            <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 font-bold">
                                Top Performer
                            </span>
                        )}

                        {row.rank > 1 && row.rank <= 3 && (
                            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                                Excellent
                            </span>
                        )}

                        {row.rank > 3 && (
                            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold">
                                Good
                            </span>
                        )}

                    </td>

                </tr>

            ))}

        </tbody>

    </table>

</div>

</div>

{/* PERFORMANCE CHART */}
<div className="grid lg:grid-cols-2 gap-6">

<div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">

    <h2 className="font-black text-slate-800 text-xl mb-5">
        Performance Score
    </h2>

    <div className="h-[400px]">

        <ResponsiveContainer width="100%" height="100%">

            <BarChart data={data.saw_result}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="name" />

                <YAxis />

                <Tooltip />

                <Bar
                    dataKey="score"
                    radius={[10, 10, 0, 0]}
                />

            </BarChart>

        </ResponsiveContainer>

    </div>

</div>

<div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">

    <h2 className="font-black text-slate-800 text-xl mb-5">
        Rank Distribution
    </h2>

    <div className="h-[400px]">

        <ResponsiveContainer width="100%" height="100%">

            <PieChart>

                <Pie
                    data={[
                        {
                            name: 'Top 3',
                            value:
                                data.saw_result.filter(
                                    x => x.rank <= 3
                                ).length
                        },
                        {
                            name: 'Others',
                            value:
                                data.saw_result.filter(
                                    x => x.rank > 3
                                ).length
                        }
                    ]}
                    cx="50%"
                    cy="50%"
                    outerRadius={130}
                    dataKey="value"
                    label
                >

                    <Cell fill="#10b981" />
                    <Cell fill="#94a3b8" />

                </Pie>

                <Tooltip />

                <Legend />

            </PieChart>

        </ResponsiveContainer>

    </div>

</div>

</div>

{/* EMPTY STATE */}
{!loading &&
data.smart_kpi.length === 0 && (
    <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">

        <div className="text-6xl mb-4">
            📊
        </div>

        <h2 className="text-xl font-black text-slate-700">
            No Report Data
        </h2>

        <p className="text-slate-500 mt-2">
            Pilih periode lalu klik Generate Report
        </p>

    </div>
)
}

{/* LOADING */}
{loading && (
<div className="bg-white rounded-3xl p-12 text-center shadow-sm">

    <div className="animate-spin rounded-full h-14 w-14 border-4 border-blue-600 border-t-transparent mx-auto"></div>

    <p className="mt-5 font-bold text-slate-600">
        Generating Report...
    </p>

</div>
)}

</div>
);
};

export default Report;