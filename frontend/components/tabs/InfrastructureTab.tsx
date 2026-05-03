"use client";
import React, { useState } from 'react';
import CountUp from 'react-countup';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Zap, Droplet, Activity } from 'lucide-react';
import { useInfrastructure } from '@/hooks/useCityData';
import { useAppStore } from '@/lib/store';

const RENEWABLE_COLORS = ['#fbbf24', '#38bdf8', '#525252'];

export default function InfrastructureTab({ citySlug }: { citySlug: string }) {
  const { data } = useInfrastructure(citySlug);
  const mapRef = useAppStore(state => state.mapRef);
  const [activeLayers, setActiveLayers] = useState({ roadQuality: true, pressure: false });

  // Effect to sync layer visibility with mapRef
  React.useEffect(() => {
    if (!mapRef) return;
    try {
      if (mapRef.getLayer('city-roads')) {
        mapRef.setLayoutProperty('city-roads', 'visibility', activeLayers.roadQuality ? 'visible' : 'none');
      }
      if (mapRef.getLayer('city-wards')) {
        mapRef.setLayoutProperty('city-wards', 'visibility', activeLayers.pressure ? 'visible' : 'none');
      }
    } catch(e) {}
  }, [mapRef, activeLayers]);

  if (!data) return null;

  return (
    <div className="absolute inset-0 flex pointer-events-none z-10 pt-20">
      <div className="w-[420px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-4 flex flex-col gap-4 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl">
        
        {/* Key Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#111] border border-gray-800 rounded-lg p-3 text-center shadow-sm">
            <Zap size={16} className="text-yellow-400 mx-auto mb-1"/>
            <div className="text-lg font-bold text-white"><CountUp end={data.metrics.outage_households} separator=","/></div>
            <div className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Outage HH</div>
          </div>
          <div className="bg-[#111] border border-gray-800 rounded-lg p-3 text-center shadow-sm">
            <Droplet size={16} className="text-blue-400 mx-auto mb-1"/>
            <div className="text-lg font-bold text-white"><CountUp end={data.metrics.water_hours} suffix="h"/></div>
            <div className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Supply/Day</div>
          </div>
          <div className="bg-[#111] border border-gray-800 rounded-lg p-3 text-center shadow-sm">
            <Activity size={16} className="text-green-400 mx-auto mb-1"/>
            <div className="text-lg font-bold text-white"><CountUp end={data.metrics.road_coverage_km} suffix="km"/></div>
            <div className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Road Coverage</div>
          </div>
        </div>

        {/* Power Grid */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-3 flex items-center gap-2"><Zap size={14} className="text-yellow-400"/> Power Grid Status</h2>
          
          <div className="h-32 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.power.zones} layout="vertical" margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis dataKey="zone" type="category" tick={{ fill: '#888', fontSize: 10, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px' }} />
                <Bar dataKey="load_pct" radius={[0, 4, 4, 0]} barSize={12}>
                  {data.power.zones.map((e: any, i: number) => (
                    <Cell key={`cell-${i}`} fill={e.load_pct > 90 ? '#ef4444' : e.load_pct > 75 ? '#f59e0b' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-4 border-t border-gray-800/50 pt-3">
            <div className="w-16 h-16">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.power.renewable_mix} innerRadius={18} outerRadius={32} dataKey="value" stroke="none">
                    {data.power.renewable_mix.map((e: any, i: number) => <Cell key={i} fill={RENEWABLE_COLORS[i % RENEWABLE_COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1">
              <div className="text-[10px] text-gray-500 uppercase font-bold mb-1">Generation Mix</div>
              {data.power.renewable_mix.map((e: any, i: number) => (
                <div key={e.source} className="flex justify-between items-center text-[10px]">
                  <span className="flex items-center gap-1.5 font-bold text-gray-300">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: RENEWABLE_COLORS[i] }}/> {e.source}
                  </span>
                  <span className="text-white font-mono">{e.value}%</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-4 bg-red-900/10 border border-red-900/30 rounded-lg p-3">
            <div className="text-[10px] text-red-400 font-bold mb-2 tracking-wider">SCHEDULED OUTAGES</div>
            {data.power.outages.map((o: any, i: number) => (
              <div key={i} className="flex justify-between text-[11px] text-gray-300 mb-1">
                <span>{o.area}</span>
                <span className="font-mono text-gray-500">{o.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Water Supply */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-4 flex items-center gap-2"><Droplet size={14} className="text-blue-400"/> Water Management</h2>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {data.water.reservoirs.map((r: any, i: number) => (
              <div key={i} className="bg-black/50 p-3 rounded-lg border border-gray-800/50 flex flex-col items-center">
                <div className="text-[10px] text-gray-400 font-bold mb-2 uppercase text-center h-8">{r.name}</div>
                <div className="relative w-full h-3 bg-gray-800 rounded-full overflow-hidden shadow-inner">
                  <div className="absolute left-0 top-0 h-full bg-blue-500 transition-all duration-1000" style={{ width: `${r.level}%` }} />
                </div>
                <div className="text-sm font-bold text-white mt-2 font-mono">{r.level}%</div>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center bg-black/50 p-3 rounded-lg border border-gray-800/50">
            <div className="text-xs text-gray-400 font-bold">STP Capacity vs Inflow</div>
            <div className="text-sm font-mono font-bold"><span className="text-blue-400">{data.water.inflow}</span> / <span className="text-gray-500">{data.water.stp.capacity} MLD</span></div>
          </div>
        </div>

      </div>

      <div className="absolute right-6 top-24 pointer-events-auto flex flex-col gap-4">
        <div className="bg-black/80 backdrop-blur-xl border border-gray-800 rounded-xl p-2 flex flex-col gap-2 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
          <button 
            onClick={() => setActiveLayers(s => ({...s, roadQuality: !s.roadQuality}))}
            className={`p-3 rounded-xl transition-all ${activeLayers.roadQuality ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Road Quality Index"
          >
            <Activity size={18} />
          </button>
          <button 
            onClick={() => setActiveLayers(s => ({...s, pressure: !s.pressure}))}
            className={`p-3 rounded-xl transition-all ${activeLayers.pressure ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Water Pressure Map"
          >
            <Droplet size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
