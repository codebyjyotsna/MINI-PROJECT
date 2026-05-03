"use client";
import React, { useState, useMemo } from 'react';
import { Users, Building2, BookOpen, Layers } from 'lucide-react';
import { useDemographics } from '@/hooks/useCityData';

export default function DemographicsTab({ citySlug }: { citySlug: string }) {
  const { wards } = useDemographics(citySlug);
  const [activeLayers, setActiveLayers] = useState({ population: true, slums: false, literacy: false, employment: false });
  const [sortField, setSortField] = useState<string>('population');

  const sortedWards = useMemo(() => {
    return [...wards].sort((a, b) => b[sortField] - a[sortField]);
  }, [wards, sortField]);

  return (
    <div className="absolute inset-0 flex pointer-events-none z-10 pt-20">
      <div className="w-[460px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-4 flex flex-col gap-4 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl">
        
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm flex flex-col h-full">
          <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-4 flex items-center gap-2"><Users size={14} className="text-indigo-400"/> Ward Demographics Comparison</h2>
          
          <div className="flex gap-2 mb-4 bg-black/40 p-1.5 rounded-lg border border-gray-800/50">
            <button onClick={() => setSortField('population')} className={`flex-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 rounded-md transition-colors ${sortField==='population' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:bg-gray-800'}`}>Population</button>
            <button onClick={() => setSortField('density')} className={`flex-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 rounded-md transition-colors ${sortField==='density' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:bg-gray-800'}`}>Density</button>
            <button onClick={() => setSortField('literacy_rate')} className={`flex-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 rounded-md transition-colors ${sortField==='literacy_rate' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:bg-gray-800'}`}>Literacy</button>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar pr-2">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#111] z-10 shadow-sm">
                <tr className="border-b border-gray-800 text-[10px] uppercase text-gray-500 font-bold tracking-wider">
                  <th className="py-3 px-1">Ward Area</th>
                  <th className="py-3 px-1 text-right">Pop</th>
                  <th className="py-3 px-1 text-right">Density</th>
                  <th className="py-3 px-1 text-right">Lit %</th>
                  <th className="py-3 px-1 text-right">Hosp. Dist</th>
                </tr>
              </thead>
              <tbody>
                {sortedWards.map(w => (
                  <tr key={w.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 text-[11px] text-gray-300 transition-colors">
                    <td className="py-3 px-1 font-medium truncate max-w-[120px] text-gray-200">{w.name}</td>
                    <td className="py-3 px-1 font-mono text-right text-indigo-300 font-bold">{(w.population/1000).toFixed(1)}k</td>
                    <td className="py-3 px-1 font-mono text-right">{Math.round(w.density)}</td>
                    <td className="py-3 px-1 font-mono text-right">{w.literacy_rate}%</td>
                    <td className="py-3 px-1 font-mono text-right text-gray-500">{w.nearest_hospital_m ? `${Math.round(w.nearest_hospital_m)}m` : 'N/A'}</td>
                  </tr>
                ))}
                {sortedWards.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-6 text-xs text-gray-600 font-mono">NO WARD DATA AVAILABLE</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Toggles mapped exclusively back to Map component context via activeLayers state propagation (conceptual) */}
      <div className="absolute right-6 top-24 pointer-events-auto flex flex-col gap-4">
        <div className="bg-black/80 backdrop-blur-xl border border-gray-800 rounded-xl p-2 flex flex-col gap-2 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
          <button 
            onClick={() => setActiveLayers({ population: true, slums: false, literacy: false, employment: false })}
            className={`p-3 rounded-xl transition-all ${activeLayers.population ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Population Density Heatmap"
          ><Users size={18} /></button>
          <button 
            onClick={() => setActiveLayers({ population: false, slums: true, literacy: false, employment: false })}
            className={`p-3 rounded-xl transition-all ${activeLayers.slums ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Slum Boundaries Overlay"
          ><Building2 size={18} /></button>
          <button 
            onClick={() => setActiveLayers({ population: false, slums: false, literacy: true, employment: false })}
            className={`p-3 rounded-xl transition-all ${activeLayers.literacy ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Literacy Rate Choropleth"
          ><BookOpen size={18} /></button>
          <button 
            onClick={() => setActiveLayers({ population: false, slums: false, literacy: false, employment: true })}
            className={`p-3 rounded-xl transition-all ${activeLayers.employment ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-[#111] text-gray-400 border border-gray-800 hover:border-gray-600 hover:text-white'}`} title="Dominant Employment Zones"
          ><Layers size={18} /></button>
        </div>
      </div>
    </div>
  );
}
