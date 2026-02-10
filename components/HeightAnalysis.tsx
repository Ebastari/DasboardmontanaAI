
import React, { useMemo } from 'react';
import { TreeData, getSpeciesColor } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, ScatterChart, Scatter, ZAxis, Legend, LineChart, Line
} from 'recharts';

interface HeightAnalysisProps {
  isOpen: boolean;
  onClose: () => void;
  data: TreeData[];
}

const HeightAnalysis: React.FC<HeightAnalysisProps> = ({ isOpen, onClose, data }) => {
  if (!isOpen) return null;

  const analysis = useMemo(() => {
    const valid = data.filter(d => Number(d.Tinggi) > 0);
    if (valid.length === 0) return null;

    // 1. Species Average Height
    const speciesMap: Record<string, { total: number, count: number, min: number, max: number }> = {};
    valid.forEach(d => {
      const h = Number(d.Tinggi);
      if (!speciesMap[d.Tanaman]) {
        speciesMap[d.Tanaman] = { total: 0, count: 0, min: h, max: h };
      }
      speciesMap[d.Tanaman].total += h;
      speciesMap[d.Tanaman].count += 1;
      speciesMap[d.Tanaman].min = Math.min(speciesMap[d.Tanaman].min, h);
      speciesMap[d.Tanaman].max = Math.max(speciesMap[d.Tanaman].max, h);
    });

    const speciesChartData = Object.entries(speciesMap).map(([name, stats]) => ({
      name,
      avg: Math.round(stats.total / stats.count),
      min: stats.min,
      max: stats.max,
      count: stats.count,
      color: getSpeciesColor(name)
    })).sort((a, b) => b.avg - a.avg);

    // 2. Height Ranges (Histogram)
    const ranges = [
      { label: '0-50cm', min: 0, max: 50 },
      { label: '51-100cm', min: 51, max: 100 },
      { label: '101-200cm', min: 101, max: 200 },
      { label: '201-350cm', min: 201, max: 350 },
      { label: '>350cm', min: 351, max: 99999 }
    ];

    const rangeData = ranges.map(r => ({
      name: r.label,
      count: valid.filter(d => Number(d.Tinggi) >= r.min && Number(d.Tinggi) <= r.max).length
    }));

    // 3. Top 10 Tallest
    const tallest = [...valid].sort((a, b) => Number(b.Tinggi) - Number(a.Tinggi)).slice(0, 10);

    return { speciesChartData, rangeData, tallest, total: valid.length };
  }, [data]);

  if (!analysis) return null;

  return (
    <div className="fixed inset-0 z-[5500] bg-slate-950/95 backdrop-blur-2xl flex flex-col p-6 md:p-10 animate-in fade-in slide-in-from-right-10 duration-500 overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center mb-10 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-5">
          <div className="bg-blue-600 p-4 rounded-3xl shadow-2xl shadow-blue-600/20">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
          </div>
          <div>
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Height Stratification</h2>
            <p className="text-blue-400 text-[10px] font-black tracking-[0.4em] uppercase">Vertical Forest Structure Analysis</p>
          </div>
        </div>
        <button onClick={onClose} className="bg-white/10 hover:bg-white/20 text-white p-4 rounded-3xl border border-white/20 transition-all active:scale-90">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar max-w-7xl mx-auto w-full pr-4 space-y-8">
        {/* Main Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/5">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Populasi Teranalisis</h4>
            <div className="text-5xl font-black text-white">{analysis.total} <span className="text-sm text-blue-500">Unit</span></div>
          </div>
          <div className="bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/5">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Rata-rata Tinggi Global</h4>
            <div className="text-5xl font-black text-white">
              {Math.round(analysis.speciesChartData.reduce((acc, curr) => acc + (curr.avg * curr.count), 0) / analysis.total)} 
              <span className="text-sm text-emerald-500 uppercase ml-2">cm</span>
            </div>
          </div>
          <div className="bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/5">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Variansi Spesies</h4>
            <div className="text-5xl font-black text-white">{analysis.speciesChartData.length} <span className="text-sm text-orange-500">Takson</span></div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Average per Species */}
          <div className="bg-slate-900/50 p-8 rounded-[3rem] border border-white/5">
            <h4 className="text-xs font-black text-white uppercase tracking-widest mb-8 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" /> Rerata Tinggi per Spesies (cm)
            </h4>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.speciesChartData} layout="vertical">
                  <CartesianGrid stroke="rgba(255,255,255,0.03)" horizontal={false} />
                  <XAxis type="number" stroke="#475569" fontSize={10} fontWeight="bold" />
                  <YAxis dataKey="name" type="category" stroke="#475569" fontSize={10} fontWeight="bold" width={80} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '16px', fontSize: '10px' }}
                  />
                  <Bar dataKey="avg" radius={[0, 10, 10, 0]}>
                    {analysis.speciesChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Histogram */}
          <div className="bg-slate-900/50 p-8 rounded-[3rem] border border-white/5">
            <h4 className="text-xs font-black text-white uppercase tracking-widest mb-8 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" /> Distribusi Kelas Tinggi
            </h4>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.rangeData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="name" stroke="#475569" fontSize={10} fontWeight="bold" />
                  <YAxis stroke="#475569" fontSize={10} fontWeight="bold" />
                  <Tooltip 
                    contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '16px', fontSize: '10px' }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Tallest Ranking */}
        <div className="bg-slate-900/50 p-8 rounded-[3rem] border border-white/5 overflow-hidden">
          <h4 className="text-xs font-black text-white uppercase tracking-widest mb-8">Peringkat 10 Pohon Tertinggi</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {analysis.tallest.map((tree, idx) => (
              <div key={idx} className="bg-slate-800/50 p-5 rounded-3xl border border-white/5 hover:border-blue-500/30 transition-all group">
                <div className="flex justify-between items-start mb-3">
                  <div className="w-8 h-8 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center font-black text-[10px]">#{idx+1}</div>
                  <div className="text-[10px] font-black text-white bg-blue-600 px-2 py-0.5 rounded-lg">ID: {tree["No Pohon"]}</div>
                </div>
                <div className="text-2xl font-black text-white mb-1">{tree.Tinggi} <span className="text-[10px] text-slate-500">CM</span></div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tight truncate">{tree.Tanaman}</div>
                <div className="mt-4 pt-3 border-t border-white/5 text-[8px] font-black text-blue-500 uppercase">{tree.Pengawas}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 text-center text-slate-600 text-[8px] font-black uppercase tracking-[0.5em] opacity-40">
        AI Structural Analysis Engine • Montana Ecosystem Monitoring
      </div>
    </div>
  );
};

export default HeightAnalysis;
