"use client";

import React, { useState } from 'react';
import CountUp from 'react-countup';
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceArea, AreaChart, Area 
} from 'recharts';
import { Wind, Droplets, Thermometer, Layers, Clock, Activity, Building2 } from 'lucide-react';
import { useAQILive, useAQIHistory, useWeatherLive } from '@/hooks/useAQI';
import { useAppStore } from '@/lib/store';

// Fixed constant map for India CPCB Standard AQI Breakpoints
const AQI_COLORS = [
  { min: 0, max: 50, color: '#00e400', label: 'Good' },
  { min: 51, max: 100, color: '#ffff00', label: 'Satisfactory' },
  { min: 101, max: 200, color: '#ff7e00', label: 'Moderate' },
  { min: 201, max: 300, color: '#ff0000', label: 'Poor' },
  { min: 301, max: 400, color: '#8f3f97', label: 'Very Poor' },
  { min: 401, max: 500, color: '#7e0023', label: 'Severe' }
];

export function getAqiData(aqi: number) {
  for (const range of AQI_COLORS) {
    if (aqi <= range.max) return range;
  }
  return AQI_COLORS[AQI_COLORS.length - 1]; // Fallback to Severe if > 500
}

export default function EnvironmentTab({ citySlug }: { citySlug: string }) {
  const { currentAqi, stations } = useAQILive(citySlug);
  const { history } = useAQIHistory(citySlug, 168); // 7 days (168 hours)
  const { weather } = useWeatherLive(citySlug);
  const mapRef = useAppStore(state => state.mapRef);
  
  const [activeLayers, setActiveLayers] = useState({ wards: true, sensors: true, pois: false });
  
  // Effect to sync layer visibility with mapRef
  React.useEffect(() => {
    if (!mapRef) return;
    try {
      if (mapRef.getLayer('city-wards')) {
        mapRef.setLayoutProperty('city-wards', 'visibility', activeLayers.wards ? 'visible' : 'none');
      }
      if (mapRef.getLayer('city-sensors')) {
        mapRef.setLayoutProperty('city-sensors', 'visibility', activeLayers.sensors ? 'visible' : 'none');
      }
      if (mapRef.getLayer('city-pois')) {
        mapRef.setLayoutProperty('city-pois', 'visibility', activeLayers.pois ? 'visible' : 'none');
      }
    } catch(e) {}
  }, [mapRef, activeLayers]);
  
  const [timeScrubber, setTimeScrubber] = useState(0); // 0 is now, -24 is 24h ago
  
  const aqiInfo = getAqiData(currentAqi);
  
  // Real-time Pollutant Base Line Simulations
  const pollutants = [
    { key: 'PM2.5', value: 45, unit: 'µg/m³', data: [30, 35, 45, 50, 40, 45, 42] },
    { key: 'PM10', value: 90, unit: 'µg/m³', data: [70, 80, 90, 85, 95, 80, 90] },
    { key: 'NO2', value: 25, unit: 'µg/m³', data: [20, 22, 25, 28, 20, 25, 22] },
    { key: 'SO2', value: 12, unit: 'µg/m³', data: [10, 11, 12, 14, 12, 10, 12] },
    { key: 'CO', value: 0.8, unit: 'mg/m³', data: [0.5, 0.6, 0.8, 0.9, 0.8, 0.7, 0.8] },
    { key: 'O3', value: 40, unit: 'µg/m³', data: [30, 35, 40, 45, 50, 45, 40] }
  ];

  return (
    <div className="absolute inset-0 flex pointer-events-none z-10 pt-20">
      
      {/* 1. Left Panel Interface */}
      <div className="w-[420px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-4 flex flex-col gap-4 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl">
        
        {/* AQI Overview Card */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5 relative overflow-hidden shadow-lg">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-20 blur-2xl transition-colors duration-1000" style={{ backgroundColor: aqiInfo.color }} />
          
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-2">City Average AQI</h2>
          <div className="flex items-center gap-6">
            
            {/* Animated Ring Gauge */}
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="40" stroke="#333" strokeWidth="8" fill="none" />
                <circle cx="48" cy="48" r="40" stroke={aqiInfo.color} strokeWidth="8" fill="none" 
                  strokeDasharray={`${(currentAqi / 500) * 251} 251`} 
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="text-3xl font-mono font-bold text-white tracking-tighter">
                <CountUp end={currentAqi} duration={2} />
              </div>
            </div>
            
            <div>
              <div className="text-2xl font-black mb-1 drop-shadow-sm transition-colors duration-1000" style={{ color: aqiInfo.color }}>
                {aqiInfo.label}
              </div>
              <div className="flex items-center gap-2 text-[10px] uppercase font-bold bg-gray-800/50 border border-gray-700 px-2 py-1 rounded text-gray-300 w-fit">
                <Activity size={12} className="text-red-400" /> DOMINANT: PM2.5
              </div>
            </div>
          </div>
          
          {/* Weather Mini-strip integrated directly via ws hook */}
          {weather && (
            <div className="flex justify-between mt-5 pt-4 border-t border-gray-800/50">
              <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium font-mono"><Thermometer size={14} className="text-orange-400"/> {weather.temp}°C</div>
              <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium font-mono"><Droplets size={14} className="text-blue-400"/> {weather.humidity}%</div>
              <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium font-mono"><Wind size={14} className="text-gray-300"/> {weather.wind_speed} m/s</div>
            </div>
          )}
        </div>

        {/* 2. Pollutant Sparkline Grid */}
        <div className="grid grid-cols-2 gap-3">
          {pollutants.map(p => (
            <div key={p.key} className="bg-[#111] border border-gray-800 rounded-xl p-3 shadow-sm hover:border-gray-700 transition-colors">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] font-bold text-gray-500 tracking-wider">{p.key}</span>
                <span className="text-sm font-mono text-white font-bold">
                  <CountUp end={p.value} decimals={p.value % 1 !== 0 ? 1 : 0} duration={1.5}/> 
                  <span className="text-[9px] text-gray-500 ml-1 font-sans">{p.unit}</span>
                </span>
              </div>
              <div className="h-10 w-full mt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={p.data.map((v, i) => ({ val: v, i }))}>
                    <Area type="monotone" dataKey="val" stroke="#4ade80" fill="#4ade80" fillOpacity={0.15} strokeWidth={2} isAnimationActive={true} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>

        {/* 3. 7-Day AQI Trend Chart */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex-1 min-h-[220px] flex flex-col shadow-sm">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-4">7-Day AQI Trend</h2>
          <div className="flex-1 w-full min-h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="time" hide />
                <YAxis hide domain={[0, 500]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px', backdropFilter: 'blur(4px)' }}
                  itemStyle={{ color: '#fff', fontFamily: 'monospace', fontWeight: 'bold' }}
                  labelStyle={{ color: '#888', fontSize: '12px' }}
                />
                <ReferenceArea y1={0} y2={50} fill="#00e400" fillOpacity={0.03} />
                <ReferenceArea y1={51} y2={100} fill="#ffff00" fillOpacity={0.03} />
                <ReferenceArea y1={101} y2={200} fill="#ff7e00" fillOpacity={0.03} />
                <ReferenceArea y1={201} y2={300} fill="#ff0000" fillOpacity={0.03} />
                <ReferenceArea y1={301} y2={500} fill="#8f3f97" fillOpacity={0.03} />
                <Line type="monotone" dataKey="aqi" stroke="#ffffff" strokeWidth={3} dot={{ r: 3, fill: '#111', strokeWidth: 2 }} activeDot={{ r: 6 }} animationDuration={1500} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Monitoring Stations Local List */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex-1 flex flex-col min-h-[200px] shadow-sm mb-4">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-3">Monitoring Stations</h2>
          <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
            {stations.map((st, i) => {
              const sColor = getAqiData(st.aqi).color;
              return (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 hover:bg-gray-800/80 transition-all border border-transparent hover:border-gray-700 cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: sColor, boxShadow: `0 0 6px ${sColor}80` }} />
                    <span className="text-xs font-medium text-gray-300 group-hover:text-white transition-colors truncate w-44">{st.name}</span>
                  </div>
                  <span className="text-sm font-mono font-bold" style={{ color: sColor }}>{st.aqi}</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Map Controls (Floating Top Right overlaying map) */}
      <div className="absolute right-6 top-24 pointer-events-auto flex flex-col gap-4">
        
        {/* Layer Toggles */}
        <div className="bg-black/80 backdrop-blur-xl border border-gray-800 rounded-xl p-2 flex flex-col gap-2 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
          <button 
            onClick={() => setActiveLayers(s => ({...s, wards: !s.wards}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.wards ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800 hover:border-gray-600'}`}
            title="City Wards Boundary"
          >
            <Layers size={18} />
          </button>
          <button 
            onClick={() => setActiveLayers(s => ({...s, sensors: !s.sensors}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.sensors ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800 hover:border-gray-600'}`}
            title="Live Agents / Sensors"
          >
            <Activity size={18} />
          </button>
          <button 
            onClick={() => setActiveLayers(s => ({...s, pois: !s.pois}))}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeLayers.pois ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800 hover:border-gray-600'}`}
            title="Major Places (POIs)"
          >
            <Building2 size={18} />
          </button>
        </div>
      </div>

      {/* Scrubber Controls (Floating Bottom overlaying map) */}
      <div className="absolute right-6 bottom-8 pointer-events-auto">
        <div className="bg-black/80 backdrop-blur-xl border border-gray-800 rounded-xl p-4 w-[300px] shadow-[0_0_30px_rgba(0,0,0,0.6)]">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 flex items-center gap-1.5"><Clock size={12}/> Timeline Scrubber</span>
            <span className="text-xs font-mono font-bold text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded border border-blue-500/20">
              {timeScrubber === 0 ? 'LIVE STREAM' : `${timeScrubber}H HISTORY`}
            </span>
          </div>
          <input 
            type="range" 
            min="-24" 
            max="0" 
            value={timeScrubber} 
            onChange={(e) => setTimeScrubber(parseInt(e.target.value))}
            className="w-full accent-blue-500 bg-gray-800 h-1.5 rounded-full appearance-none cursor-pointer hover:accent-blue-400 transition-all"
          />
        </div>
      </div>

    </div>
  );
}
