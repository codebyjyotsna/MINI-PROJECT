"use client";
import React, { useEffect, useState } from 'react';
import { Activity, Droplet, AlertTriangle, X } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface WardRiskMapProps {
  citySlug: string;
  mapInstance: any; // Raw MapLibre instance reference
  onClose: () => void;
}

export default function WardRiskMap({ citySlug, mapInstance, onClose }: WardRiskMapProps) {
  const [hoverInfo, setHoverInfo] = useState<any>(null);
  
  // Simulation overrides
  const [rainfallOverride, setRainfallOverride] = useState<number>(0);
  const [reservoirOverride, setReservoirOverride] = useState<number>(60);
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    fetchRiskData();
    
    // Clean up map layers exactly when the component unmounts
    return () => {
      if (mapInstance && mapInstance.getSource('flood-risk')) {
        mapInstance.removeLayer('flood-risk-fill');
        mapInstance.removeLayer('flood-risk-line');
        mapInstance.removeSource('flood-risk');
      }
    };
  }, [citySlug, mapInstance]);

  const fetchRiskData = async (scenario?: any) => {
    try {
      let data;
      if (scenario && (scenario.rainfall_24h > 0 || scenario.reservoir_level_pct > 0)) {
        setIsSimulating(true);
        const res = await fetch(`${API_URL}/api/ml/flood-risk/simulate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            city_slug: citySlug,
            rainfall_24h: scenario.rainfall_24h || null,
            reservoir_level_pct: scenario.reservoir_level_pct || null
          })
        });
        data = await res.json();
      } else {
        setIsSimulating(false);
        const res = await fetch(`${API_URL}/api/ml/flood-risk/${citySlug}`);
        data = await res.json();
      }
      updateMapLayer(data);
    } catch (err) {
      console.error("Failed to fetch flood ML data", err);
    }
  };

  const updateMapLayer = (data: any) => {
    if (!mapInstance) return;

    if (mapInstance.getSource('flood-risk')) {
      mapInstance.getSource('flood-risk').setData(data);
    } else {
      mapInstance.addSource('flood-risk', {
        type: 'geojson',
        data: data
      });

      mapInstance.addLayer({
        id: 'flood-risk-fill',
        type: 'fill',
        source: 'flood-risk',
        paint: {
          'fill-color': [
            'match',
            ['get', 'risk_level'],
            'High', '#ef4444',
            'Moderate', '#f59e0b',
            'Low', '#10b981',
            '#888'
          ],
          'fill-opacity': 0.65
        }
      });

      mapInstance.addLayer({
        id: 'flood-risk-line',
        type: 'line',
        source: 'flood-risk',
        paint: {
          'line-color': '#000000',
          'line-width': 1,
          'line-opacity': 0.3
        }
      });

      mapInstance.on('mousemove', 'flood-risk-fill', (e: any) => {
        if (e.features.length > 0) {
          const feature = e.features[0];
          setHoverInfo({
            x: e.point.x,
            y: e.point.y,
            props: feature.properties
          });
        }
      });

      mapInstance.on('mouseleave', 'flood-risk-fill', () => {
        setHoverInfo(null);
      });
    }
  };

  const runSimulation = () => {
    fetchRiskData({ rainfall_24h: rainfallOverride, reservoir_level_pct: reservoirOverride });
  };

  const resetSimulation = () => {
    setRainfallOverride(0);
    setReservoirOverride(60);
    fetchRiskData();
  };

  return (
    <>
      {/* Dynamic SHAP Explanation Tooltip Overlay */}
      {hoverInfo && hoverInfo.props && (
        <div 
          className="absolute z-50 bg-black/90 backdrop-blur-md border border-gray-700 p-3.5 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.8)] pointer-events-none w-72"
          style={{ left: hoverInfo.x + 15, top: hoverInfo.y + 15 }}
        >
          <div className="flex justify-between items-start mb-2.5">
            <div>
              <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Ward {hoverInfo.props.ward_no}</div>
              <div className="text-sm font-bold text-white line-clamp-1">{hoverInfo.props.name}</div>
            </div>
            <div className={`text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded shadow-sm border ${
              hoverInfo.props.risk_level === 'High' ? 'bg-red-900/40 text-red-400 border-red-800' :
              hoverInfo.props.risk_level === 'Moderate' ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800' :
              'bg-green-900/40 text-green-400 border-green-800'
            }`}>
              {hoverInfo.props.risk_level}
            </div>
          </div>
          
          <div className="text-xs text-gray-300 font-mono mb-3 bg-gray-900/50 p-1.5 rounded border border-gray-800 flex justify-between">
            <span>Model Probability</span>
            <span className="font-bold text-white">{(hoverInfo.props.probability * 100).toFixed(1)}%</span>
          </div>
          
          <div className="border-t border-gray-800/80 pt-2.5">
            <div className="text-[9px] text-blue-400 uppercase tracking-widest font-bold mb-2 flex items-center gap-1.5">
              <Activity size={10} /> SHAP Feature Contributors
            </div>
            {hoverInfo.props.top_features && JSON.parse(hoverInfo.props.top_features).map((f: any, i: number) => (
              <div key={i} className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-gray-400 truncate w-36">{f.name}</span>
                <span className={`text-[11px] font-mono font-bold ${f.contribution > 0 ? 'text-orange-400' : 'text-blue-400'}`}>
                  {f.contribution > 0 ? '+' : ''}{f.contribution.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Simulation Interactive Panel */}
      <div className="absolute left-6 top-24 z-10 w-[340px] bg-black/80 backdrop-blur-xl border border-gray-800/80 p-5 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.8)]">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-white text-[11px] font-bold uppercase tracking-widest flex items-center gap-2">
            <AlertTriangle size={14} className={isSimulating ? 'text-red-500 animate-pulse' : 'text-blue-500'}/> 
            Flood Risk ML Simulator
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors bg-gray-900 p-1 rounded-md">
            <X size={14} />
          </button>
        </div>

        <div className="space-y-5 mb-5">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Droplet size={12} className="text-blue-400" /> Rainfall Delta (24h)
              </label>
              <span className="text-xs font-mono font-bold text-white bg-gray-900 px-2 py-0.5 rounded border border-gray-700">+{rainfallOverride} mm</span>
            </div>
            <input type="range" min="0" max="300" value={rainfallOverride} onChange={(e) => setRainfallOverride(Number(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-gray-800 rounded-lg cursor-pointer" />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Activity size={12} className="text-teal-400" /> Upstream Reservoir Level
              </label>
              <span className="text-xs font-mono font-bold text-white bg-gray-900 px-2 py-0.5 rounded border border-gray-700">{reservoirOverride}%</span>
            </div>
            <input type="range" min="30" max="100" value={reservoirOverride} onChange={(e) => setReservoirOverride(Number(e.target.value))} className="w-full accent-teal-500 h-1.5 bg-gray-800 rounded-lg cursor-pointer" />
          </div>
        </div>

        <div className="flex gap-2.5">
          <button onClick={runSimulation} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold uppercase tracking-widest py-2.5 rounded-lg transition-colors shadow-sm">
            Run Inference
          </button>
          <button onClick={resetSimulation} className="px-5 bg-[#111] hover:bg-gray-800 text-gray-400 hover:text-white text-[11px] font-bold uppercase tracking-widest py-2.5 rounded-lg transition-colors border border-gray-800">
            Reset
          </button>
        </div>

        {/* Legend */}
        <div className="mt-5 pt-3 border-t border-gray-800/50 flex justify-between items-center">
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-red-500 rounded shadow-[0_0_5px_rgba(239,68,68,0.6)]"/><span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">High Risk</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-yellow-500 rounded shadow-[0_0_5px_rgba(234,179,8,0.6)]"/><span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">Moderate</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-green-500 rounded shadow-[0_0_5px_rgba(34,197,94,0.6)]"/><span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">Low</span></div>
        </div>
      </div>
    </>
  );
}
