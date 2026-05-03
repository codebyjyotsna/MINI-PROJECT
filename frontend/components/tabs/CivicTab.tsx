"use client";
import React, { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { BrainCircuit, Activity, Thermometer, AlertTriangle, X, Play, Clock, Zap } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function GaugeFill({ prob, color }: { prob: number, color: string }) {
  return (
    <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden mt-1 shadow-inner">
      <div className="h-full transition-all duration-1000 ease-out" style={{ width: `${prob * 100}%`, backgroundColor: color }} />
    </div>
  );
}

export default function CivicTab({ citySlug }: { citySlug: string }) {
  const inferenceResults = useAppStore(state => state.inferenceResults);
  const setInferenceResult = useAppStore(state => state.setInferenceResult);
  
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [scenario, setScenario] = useState({ rainfall_mm: 50, traffic_multiplier: 1.5, temp_anomaly: 2, time_of_day: 14 });
  const [simResults, setSimResults] = useState<any>(null);
  
  const [wards, setWards] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/api/anomalies/${citySlug}?limit=20`)
      .then(res => res.json())
      .then(data => setAnomalies(data))
      .catch(console.error);
      
    // Mock 10x10 city stress heatmap representing granular wards
    const m_wards = [];
    for(let i=0; i<100; i++) {
      m_wards.push({
        id: i,
        name: `Ward ${i+1}`,
        score: Math.random() * 100,
        aqi: Math.random() * 50,
        traffic: Math.random() * 30,
      });
    }
    setWards(m_wards);
  }, [citySlug]);

  // Handle live Anomaly auto-dismissal (2 minutes logic)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now() / 1000;
      setAnomalies(prev => prev.filter(a => (now - a.timestamp) < 120));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const runInference = async (type: string) => {
    try {
      const res = await fetch(`${API_URL}/api/ml/civic/${type}/${citySlug}`);
      const data = await res.json();
      setInferenceResult(type, data);
    } catch(err) { console.error(err); }
  };

  const simulateScenario = async () => {
    try {
      const res = await fetch(`${API_URL}/api/ml/simulate/scenario/${citySlug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scenario)
      });
      const data = await res.json();
      setSimResults(data);
    } catch(err) { console.error(err); }
  };

  const getRiskColor = (level: string) => {
    if(level === 'Critical') return '#ef4444';
    if(level === 'High') return '#f97316';
    if(level === 'Moderate') return '#eab308';
    return '#22c55e';
  };

  const highestRisk = Object.values(inferenceResults).find(r => r.level === 'Critical' || r.level === 'High');

  return (
    <div className="absolute inset-0 flex z-20 pt-20 pointer-events-none">
      
      {/* 5. AI Alert Banner (Fixed Top Center) */}
      {highestRisk && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 w-[550px] bg-red-950/90 border-2 border-red-500 rounded-xl shadow-[0_0_40px_rgba(239,68,68,0.5)] p-3.5 flex items-center justify-between pointer-events-auto backdrop-blur-xl animate-pulse z-50">
          <div className="flex items-center gap-4">
            <AlertTriangle className="text-red-400" size={28} />
            <div>
              <div className="text-white font-bold text-sm tracking-widest uppercase flex items-center gap-2">
                {citySlug} {highestRisk.risk_type} ALERT <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded animate-bounce">LIVE</span>
              </div>
              <div className="text-red-200 text-xs mt-0.5 font-medium">Risk classified as <span className="font-bold text-white uppercase">{highestRisk.level}</span>. Automated multi-agency dispatch recommended.</div>
            </div>
          </div>
          <button onClick={() => setInferenceResult(highestRisk.risk_type, null)} className="bg-red-900 p-1.5 rounded-lg hover:bg-red-800 transition-colors"><X size={16} className="text-red-200 hover:text-white"/></button>
        </div>
      )}

      {/* Main Left Panel (ML Command Center) */}
      <div className="w-[520px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-5 flex flex-col gap-5 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl relative">
        
        <div className="flex items-center gap-2.5 mb-1 bg-gradient-to-r from-blue-900/40 to-transparent p-3 rounded-xl border border-blue-900/30">
          <BrainCircuit className="text-blue-400" size={24} />
          <h1 className="text-white font-bold text-lg tracking-widest uppercase shadow-blue-500/50 drop-shadow-md">Civic Intelligence</h1>
        </div>

        {/* 1. Risk Inference Panel */}
        <div className="space-y-3">
          <h2 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Predictive Risk Models</h2>
          {['flood', 'traffic', 'aqi'].map(type => {
            const data = inferenceResults[type];
            return (
              <div key={type} className="bg-[#111] border border-gray-800 rounded-xl p-3.5 shadow-sm relative overflow-hidden group hover:border-gray-700 transition-colors">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-gray-300 text-xs font-bold uppercase tracking-widest">{type} Model</h3>
                  <button onClick={() => runInference(type)} className="text-[10px] uppercase font-bold tracking-wider bg-blue-900/40 border border-blue-800/50 text-blue-400 hover:bg-blue-600 hover:text-white px-2.5 py-1.5 rounded-md transition-colors flex items-center gap-1.5">
                    <Play size={12}/> Execute
                  </button>
                </div>
                
                {data ? (
                  <div className="grid grid-cols-2 gap-5">
                    <div>
                      <div className="text-2xl font-black uppercase tracking-wider" style={{ color: getRiskColor(data.level), textShadow: `0 0 20px ${getRiskColor(data.level)}40` }}>{data.level}</div>
                      <GaugeFill prob={data.probability} color={getRiskColor(data.level)} />
                      <div className="text-[10px] text-gray-400 font-mono font-bold mt-1.5 text-right">{(data.probability*100).toFixed(1)}% Prob</div>
                    </div>
                    <div className="text-[10px] space-y-2 border-l border-gray-800/80 pl-4 py-0.5">
                      <div className="text-gray-500 uppercase font-bold tracking-wider flex justify-between">Confidence <span className="text-white font-mono text-xs">{(data.confidence*100).toFixed(1)}%</span></div>
                      <div className="text-gray-500 uppercase font-bold tracking-wider flex justify-between items-center mt-1">SHAP Vector <span className="text-blue-400 font-mono bg-blue-900/30 px-1.5 py-0.5 rounded border border-blue-900/50">{data.top_feature}</span></div>
                      <div className="text-gray-600 font-mono flex items-center gap-1.5 pt-1.5 border-t border-gray-800/50"><Clock size={10}/> {new Date(data.timestamp*1000).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-600 font-mono py-4 text-center border border-dashed border-gray-800 rounded-lg">Awaiting Inference Execution</div>
                )}
              </div>
            );
          })}
        </div>

        {/* 2. Scenario Simulator */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm mt-2">
          <h2 className="text-gray-300 text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2"><Zap size={14} className="text-purple-400"/> Multi-Variant Simulator</h2>
          
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 mb-5">
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex justify-between mb-1.5">Rainfall <span className="text-white font-mono">{scenario.rainfall_mm} mm</span></label>
              <input type="range" min="0" max="150" value={scenario.rainfall_mm} onChange={e=>setScenario({...scenario, rainfall_mm: Number(e.target.value)})} className="w-full accent-blue-500 h-1.5 bg-gray-800 rounded-full cursor-pointer" />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex justify-between mb-1.5">Traffic Vol <span className="text-white font-mono">{scenario.traffic_multiplier}x</span></label>
              <input type="range" min="0.5" max="3" step="0.1" value={scenario.traffic_multiplier} onChange={e=>setScenario({...scenario, traffic_multiplier: Number(e.target.value)})} className="w-full accent-yellow-500 h-1.5 bg-gray-800 rounded-full cursor-pointer" />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex justify-between mb-1.5">Temp Anomaly <span className="text-white font-mono">{scenario.temp_anomaly > 0 ? '+' : ''}{scenario.temp_anomaly}°C</span></label>
              <input type="range" min="-5" max="10" step="0.5" value={scenario.temp_anomaly} onChange={e=>setScenario({...scenario, temp_anomaly: Number(e.target.value)})} className="w-full accent-red-500 h-1.5 bg-gray-800 rounded-full cursor-pointer" />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex justify-between mb-1.5">Time of Day <span className="text-white font-mono">{scenario.time_of_day}:00</span></label>
              <input type="range" min="0" max="23" value={scenario.time_of_day} onChange={e=>setScenario({...scenario, time_of_day: Number(e.target.value)})} className="w-full accent-green-500 h-1.5 bg-gray-800 rounded-full cursor-pointer" />
            </div>
          </div>
          
          <button onClick={simulateScenario} className="w-full bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-bold uppercase tracking-widest py-2.5 rounded-lg transition-colors shadow-[0_0_15px_rgba(126,34,206,0.5)] flex justify-center items-center gap-2">
            <Activity size={14} /> Run Neural Projection
          </button>

          {simResults && (
            <div className="mt-5 pt-4 border-t border-gray-800/80">
              <div className="text-[9px] text-gray-500 uppercase tracking-widest font-bold text-center mb-3">Before / After Projection Matrix</div>
              <div className="flex justify-between gap-3">
                {['flood', 'traffic', 'aqi'].map(type => (
                  <div key={type} className="flex-1 bg-black/60 rounded-lg border border-gray-800 p-2 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">{type}</div>
                    <div className="flex justify-center items-center gap-2">
                      <div className="w-4 h-4 rounded shadow-sm" style={{backgroundColor: getRiskColor(simResults.before[type].level)}} />
                      <div className="text-gray-600 font-mono text-[10px]">→</div>
                      <div className="w-4 h-4 rounded shadow-[0_0_8px_rgba(255,255,255,0.3)] ring-1 ring-white/20" style={{backgroundColor: getRiskColor(simResults.after[type].level)}} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Right Panel - Heatmap & Anomalies */}
      <div className="w-[420px] h-full absolute right-0 bg-black/80 backdrop-blur-xl border-l border-gray-800/80 p-5 flex flex-col gap-5 overflow-y-auto pointer-events-auto shadow-2xl">
        
        {/* 4. City Stress Heatmap */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm relative">
          <h2 className="text-gray-300 text-[11px] font-bold uppercase tracking-widest mb-4 flex items-center gap-2"><Thermometer size={14} className="text-red-500"/> Composite Stress Heatmap</h2>
          <div className="grid grid-cols-10 gap-1 aspect-square bg-black p-1.5 rounded-xl border border-gray-800 shadow-inner">
            {wards.map(w => (
              <div 
                key={w.id} 
                className="w-full h-full rounded-[2px] hover:ring-2 hover:ring-white cursor-crosshair transition-all duration-300 group relative"
                style={{ backgroundColor: `rgba(239, 68, 68, ${Math.max(0.1, w.score / 100)})` }}
              >
                <div className="absolute hidden group-hover:flex z-50 bg-black/95 border border-gray-700 p-3 rounded-lg -left-40 top-8 w-40 flex-col pointer-events-none shadow-[0_0_30px_rgba(0,0,0,0.8)]">
                  <div className="text-xs text-white font-bold mb-1.5">{w.name}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex justify-between items-center mb-2">
                    Stress <span className="text-red-400 font-mono text-xs">{w.score.toFixed(1)}</span>
                  </div>
                  <div className="text-[9px] font-mono text-gray-500 space-y-1 pt-2 border-t border-gray-800">
                    <div className="flex justify-between"><span>AQI Load:</span> <span className="text-white">{w.aqi.toFixed(1)}</span></div>
                    <div className="flex justify-between"><span>Traffic Block:</span> <span className="text-white">{w.traffic.toFixed(1)}</span></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center mt-3 px-1">
             <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">Normal</span>
             <div className="h-1 flex-1 mx-4 bg-gradient-to-r from-red-500/10 to-red-500 rounded-full" />
             <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">Critical</span>
          </div>
        </div>

        {/* 3. Anomaly Feed */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 shadow-sm flex-1 flex flex-col overflow-hidden">
          <div className="flex justify-between items-center mb-4">
             <h2 className="text-gray-300 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2"><Activity size={14} className="text-green-500"/> Live Anomaly Stream</h2>
             <span className="relative flex h-2 w-2">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
             </span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2.5">
            {anomalies.map(a => (
              <div key={a.id} className="bg-black/40 border border-gray-800 p-3 rounded-lg flex flex-col gap-1.5 hover:border-gray-600 hover:bg-gray-900/50 transition-all shadow-sm">
                <div className="flex justify-between items-center">
                  <span className={`text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded border ${
                    a.severity === 'high' ? 'bg-red-900/30 text-red-400 border-red-900/50 shadow-[0_0_10px_rgba(239,68,68,0.2)]' : 
                    a.severity === 'medium' ? 'bg-yellow-900/30 text-yellow-400 border-yellow-900/50' : 
                    'bg-blue-900/30 text-blue-400 border-blue-900/50'
                  }`}>
                    {a.severity}
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono font-bold">
                    -{Math.floor((Date.now() / 1000 - a.timestamp))}s
                  </span>
                </div>
                <div className="text-xs text-gray-300 font-medium tracking-wide mt-0.5">{a.type}</div>
              </div>
            ))}
            {anomalies.length === 0 && <div className="text-[10px] text-gray-600 font-mono font-bold text-center pt-10 uppercase tracking-widest">No Active Anomalies Detected</div>}
          </div>
        </div>

      </div>
    </div>
  );
}
