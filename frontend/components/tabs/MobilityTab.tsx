"use client";

import React, { useState } from 'react';
import CountUp from 'react-countup';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell
} from 'recharts';
import { Car, Bus, Train, Navigation, AlertTriangle, Activity } from 'lucide-react';
import { useMobilityData } from '@/hooks/useMobility';
import { useAppStore } from '@/lib/store';

export default function MobilityTab({ citySlug }: { citySlug: string }) {
  const { congestionHistory, incidents, liveVehicles } = useMobilityData(citySlug);
  const mapRef = useAppStore(state => state.mapRef);
  
  const [activeLayers, setActiveLayers] = useState({ roads: true, sensors: true, pois: false });
  
  // Effect to sync layer visibility with mapRef
  React.useEffect(() => {
    if (!mapRef) return;
    try {
      if (mapRef.getLayer('city-roads')) {
        mapRef.setLayoutProperty('city-roads', 'visibility', activeLayers.roads ? 'visible' : 'none');
      }
      if (mapRef.getLayer('city-sensors')) {
        mapRef.setLayoutProperty('city-sensors', 'visibility', activeLayers.sensors ? 'visible' : 'none');
      }
      if (mapRef.getLayer('city-pois')) {
        mapRef.setLayoutProperty('city-pois', 'visibility', activeLayers.pois ? 'visible' : 'none');
      }
    } catch(e) {}
  }, [mapRef, activeLayers]);
  
  // Mocks representing real-time traffic heuristics
  const currentCongestion = 68;
  const peakCongestion = 85;
  
  const getCongestionColor = (val: number) => {
    if (val < 40) return '#4ade80';
    if (val < 70) return '#facc15';
    return '#ef4444';
  };
  
  const cColor = getCongestionColor(currentCongestion);

  const modeShare = [
    { name: 'Private Car', value: 35, color: '#ef4444' },
    { name: 'Bus', value: 30, color: '#3b82f6' },
    { name: 'Metro', value: 15, color: '#8b5cf6' },
    { name: 'Auto', value: 10, color: '#f59e0b' },
    { name: 'Walk/Cycle', value: 10, color: '#10b981' }
  ];

  const metroStatus = [
    { line: 'Blue Line', status: 'Operational', freq: '3 mins', ridership: '95%' },
    { line: 'Yellow Line', status: 'Delayed', freq: '8 mins', ridership: '110%' },
    { line: 'Green Line', status: 'Operational', freq: '5 mins', ridership: '80%' }
  ];

  return (
    <div className="absolute inset-0 flex pointer-events-none z-10 pt-20">
      
      {/* Left Panel */}
      <div className="w-[420px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-4 flex flex-col gap-4 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl">
        
        {/* 1. Congestion Index Donut */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5 relative overflow-hidden shadow-lg">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-20 blur-2xl transition-colors duration-1000" style={{ backgroundColor: cColor }} />
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-4">Traffic Congestion Index</h2>
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="40" stroke="#333" strokeWidth="8" fill="none" />
                <circle cx="48" cy="48" r="40" stroke={cColor} strokeWidth="8" fill="none" 
                  strokeDasharray={`${(currentCongestion / 100) * 251} 251`} 
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="text-3xl font-mono font-bold text-white tracking-tighter">
                <CountUp end={currentCongestion} duration={2} />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black mb-1 drop-shadow-sm transition-colors duration-1000" style={{ color: cColor }}>
                {currentCongestion < 40 ? 'Light' : currentCongestion < 70 ? 'Moderate' : 'Heavy'}
              </div>
              <div className="text-xs text-gray-400 bg-gray-800/50 border border-gray-700 px-2 py-1 rounded w-fit">
                Peak Today: <span className="text-red-400 font-bold">{peakCongestion}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. RouteTimeline Chart */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex flex-col min-h-[180px] shadow-sm">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-4">Corridor Travel Time (24h)</h2>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={congestionHistory.slice().reverse()} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="hour" hide />
                <YAxis hide domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px', backdropFilter: 'blur(4px)' }}
                  itemStyle={{ color: '#fff', fontFamily: 'monospace', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="congestion_index" stroke="#facc15" fill="#facc15" fillOpacity={0.15} strokeWidth={2} isAnimationActive={true} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Mode Share Pie Chart */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex items-center shadow-sm h-[140px]">
          <div className="w-1/2 h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={modeShare} innerRadius={30} outerRadius={50} dataKey="value" stroke="none">
                  {modeShare.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px', backdropFilter: 'blur(4px)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-1/2 flex flex-col gap-1.5 pl-2 border-l border-gray-800/50">
            {modeShare.map(m => (
              <div key={m.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.color, boxShadow: `0 0 6px ${m.color}80` }} />
                <span className="text-[10px] text-gray-300 font-bold uppercase">{m.name}</span>
                <span className="text-[10px] font-mono text-white ml-auto">{m.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Metro Status Line-by-Line */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex-col shadow-sm">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-3 flex items-center gap-2"><Train size={14} className="text-purple-400"/> Metro Operations</h2>
          <div className="space-y-1.5">
            {metroStatus.map(m => (
              <div key={m.line} className="flex justify-between items-center bg-black/40 hover:bg-gray-800/50 transition-colors p-2.5 rounded-lg border border-transparent hover:border-gray-700">
                <div>
                  <div className="text-xs font-bold text-gray-200">{m.line}</div>
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">{m.freq} freq • {m.ridership} cap</div>
                </div>
                <div className={`text-[9px] uppercase tracking-wider font-bold px-2 py-1 rounded ${m.status === 'Operational' ? 'bg-green-900/30 text-green-400 border border-green-800' : 'bg-red-900/30 text-red-400 border border-red-800'}`}>
                  {m.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Accident Hotspots */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex-col shadow-sm mb-4">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-3 flex items-center gap-2"><AlertTriangle size={14} className="text-yellow-500"/> Incident Logs (30 Days)</h2>
          <div className="space-y-1.5">
            {incidents.slice(0, 5).map((inc, i) => (
              <div key={inc.id || i} className="flex items-start gap-3 p-2.5 bg-black/40 rounded-lg border border-gray-800">
                <div className="mt-1 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.8)]" />
                <div>
                  <div className="text-xs font-medium text-gray-300 leading-tight">{inc.description || 'Traffic incident reported'}</div>
                  <div className="text-[9px] text-gray-500 mt-1 font-mono">{new Date(inc.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
            {incidents.length === 0 && <div className="text-xs text-gray-500 font-mono text-center py-4">NO INCIDENTS DETECTED</div>}
          </div>
        </div>

      </div>

      {/* Map Controls (Floating Top Right) */}
      <div className="absolute right-6 top-24 pointer-events-auto flex flex-col gap-4">
        <div className="bg-black/80 backdrop-blur-xl border border-gray-800 rounded-xl p-2 flex flex-col gap-2 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
          <button 
            onClick={() => setActiveLayers(s => ({...s, roads: !s.roads}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.roads ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800'}`}
            title="Traffic Flow (Roads)"
          >
            <Activity size={18} />
          </button>
          <button 
            onClick={() => setActiveLayers(s => ({...s, sensors: !s.sensors}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.sensors ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800'}`}
            title="Live Vehicle Agents"
          >
            <Bus size={18} />
          </button>
          <button 
            onClick={() => setActiveLayers(s => ({...s, pois: !s.pois}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.pois ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800'}`}
            title="Accident Hotspots (POIs)"
          >
            <AlertTriangle size={18} />
          </button>
        </div>
      </div>
      
    </div>
  );
}
