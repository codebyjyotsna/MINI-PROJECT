"use client";

import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { City } from '@/types/city';
import { getCityBounds } from '@/lib/api';
import { mapConfig } from '@/lib/map-config';
import { Building2, Activity, Users, ShieldAlert, ChevronRight, Globe2, ArrowLeft } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import TabBar from './TabBar';

// Dynamically import tabs to avoid SSR issues
import dynamic from 'next/dynamic';
const EnvironmentTab = dynamic(() => import('./tabs/EnvironmentTab'), { ssr: false });
const MobilityTab = dynamic(() => import('./tabs/MobilityTab'), { ssr: false });
const InfrastructureTab = dynamic(() => import('./tabs/InfrastructureTab'), { ssr: false });
const DemographicsTab = dynamic(() => import('./tabs/DemographicsTab'), { ssr: false });
const CivicTab = dynamic(() => import('./tabs/CivicTab'), { ssr: false });
const GovernanceTab = dynamic(() => import('./tabs/GovernanceTab'), { ssr: false });

export default function GlobalDashboard({ cities }: { cities: City[] }) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const { activeCity, setActiveCity, activeTab, setActiveTab, setMapRef, mapRef } = useAppStore();

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: mapConfig.basemap,
      center: [78.9629, 22.5937], // Center of India
      zoom: 3.8,
      pitch: 45,
      bearing: 0,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      setMapRef(map);
      
      // Add Martin sources and layers
      Object.entries(mapConfig.sources).forEach(([id, source]) => {
        map.addSource(id, source as any);
      });

      mapConfig.layers.forEach((layer) => {
        map.addLayer(layer as any);
      });
      
      // Add glowing markers for all cities
      cities.forEach(city => {
        if (city.lat && city.lng) {
          const el = document.createElement('div');
          el.className = 'w-3 h-3 bg-blue-400 rounded-full border border-blue-200 shadow-[0_0_15px_rgba(96,165,250,0.8)] cursor-pointer hover:scale-150 transition-transform duration-300';
          
          el.addEventListener('click', () => {
             setActiveCity(city as any);
             setActiveTab('map');
             getCityBounds(city.slug).then((boundsData) => {
                if (boundsData && boundsData.geometry) {
                   let lngs: number[] = [];
                   let lats: number[] = [];
                   const extractCoords = (arr: any[]) => {
                     if (typeof arr[0] === 'number') {
                       lngs.push(arr[0]);
                       lats.push(arr[1]);
                     } else {
                       arr.forEach(extractCoords);
                     }
                   };
                   extractCoords(boundsData.geometry.coordinates);
                   if (lngs.length > 0) {
                     const bbox: [number, number, number, number] = [
                       Math.min(...lngs), Math.min(...lats),
                       Math.max(...lngs), Math.max(...lats)
                     ];
                     map.fitBounds(bbox, { padding: 50, duration: 1500, pitch: 60 });
                   }
                } else {
                   map.flyTo({ center: [city.lng!, city.lat!], zoom: 12, pitch: 60, essential: true });
                }
             }).catch(() => {
                map.flyTo({ center: [city.lng!, city.lat!], zoom: 12, pitch: 60, essential: true });
             });
          });

          new maplibregl.Marker({ element: el })
            .setLngLat([city.lng, city.lat])
            .setPopup(
              new maplibregl.Popup({ offset: 25, className: 'dark-popup' })
              .setHTML(`
                <div style="background: rgba(17,24,39,0.95); padding: 10px; border-radius: 8px; border: 1px solid rgba(55,65,81,1); color: white; min-width: 150px;">
                  <h3 style="font-weight: bold; margin: 0; color: #60A5FA;">${city.name}</h3>
                  <p style="font-size: 11px; margin: 2px 0 8px 0; color: #9CA3AF;">${city.state}</p>
                </div>
              `)
            )
            .addTo(map);
        }
      });
    });

    return () => {
      setMapRef(null);
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities]); // map initializes only once with the global cities array

  const totalPop = cities.reduce((acc, c) => acc + (c.population || 0), 0);

  const handleCityClick = (city: City) => {
    setActiveCity(city as any);
    setActiveTab('map');
    if (mapRef) {
      getCityBounds(city.slug).then((boundsData) => {
         if (boundsData && boundsData.geometry) {
            let lngs: number[] = [];
            let lats: number[] = [];
            const extractCoords = (arr: any[]) => {
              if (typeof arr[0] === 'number') {
                lngs.push(arr[0]);
                lats.push(arr[1]);
              } else {
                arr.forEach(extractCoords);
              }
            };
            extractCoords(boundsData.geometry.coordinates);
            if (lngs.length > 0) {
              const bbox: [number, number, number, number] = [
                Math.min(...lngs), Math.min(...lats),
                Math.max(...lngs), Math.max(...lats)
              ];
              mapRef.fitBounds(bbox, { padding: 50, duration: 1500, pitch: 60 });
            }
         } else if (city.lat && city.lng) {
            mapRef.flyTo({ center: [city.lng, city.lat], zoom: 12, pitch: 60, essential: true });
         }
      }).catch(() => {
         if (city.lat && city.lng) {
            mapRef.flyTo({ center: [city.lng, city.lat], zoom: 12, pitch: 60, essential: true });
         }
      });
    }
  };

  const resetToGlobal = () => {
    setActiveCity(null);
    setActiveTab('map');
    if (mapRef) {
      mapRef.flyTo({ center: [78.9629, 22.5937], zoom: 3.8, pitch: 45, essential: true });
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#050505] text-white overflow-hidden font-sans relative">
      {/* Universal Tab Navigation */}
      <TabBar />

      <div className="flex flex-col flex-1 relative overflow-hidden">
        {/* Header */}
        <header className="flex-none p-6 border-b border-gray-800/50 bg-black/40 backdrop-blur-xl z-20 relative shadow-lg">
          <div className="flex justify-between items-center max-w-[1600px] mx-auto w-full">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-500/20 border border-blue-500/30 rounded-xl cursor-pointer" onClick={resetToGlobal}>
                <Globe2 className="text-blue-400 hover:scale-110 transition-transform" size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  India Digital Twin
                </h1>
                <p className="text-xs text-blue-400 font-mono tracking-widest mt-0.5">NATIONAL COMMAND CENTER</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex flex-col xl:flex-row max-w-[1600px] mx-auto w-full gap-6 p-6 overflow-hidden relative z-10">
          
          {/* Contextual Left Panel */}
          <div className="w-full xl:w-[400px] flex flex-col gap-6 overflow-hidden shrink-0">
            {!activeCity ? (
               // Global Stats & List
               <>
                 <div className="grid grid-cols-2 gap-4 flex-none">
                   <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/60 p-4 rounded-2xl">
                     <div className="flex items-center gap-3 mb-3 text-blue-400">
                       <Building2 size={18} />
                       <h3 className="font-medium text-xs text-gray-400">Cities Tracked</h3>
                     </div>
                     <p className="text-3xl font-mono tracking-tight">{cities.length}</p>
                   </div>
                   <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/60 p-4 rounded-2xl">
                     <div className="flex items-center gap-3 mb-3 text-green-400">
                       <Users size={18} />
                       <h3 className="font-medium text-xs text-gray-400">Population</h3>
                     </div>
                     <p className="text-3xl font-mono tracking-tight">{(totalPop / 1000000).toFixed(1)}<span className="text-sm text-gray-500 ml-1">M</span></p>
                   </div>
                 </div>

                 <div className="flex-1 bg-gray-900/30 backdrop-blur-xl border border-gray-800/60 rounded-2xl flex flex-col overflow-hidden shadow-2xl relative">
                   <div className="p-5 border-b border-gray-800/50 flex justify-between items-center">
                     <h2 className="font-semibold text-sm tracking-wide text-gray-200">INTEGRATED CITIES</h2>
                   </div>
                   <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin scrollbar-thumb-gray-700">
                     {cities.map((city) => (
                       <div 
                         key={city.slug} 
                         onClick={() => handleCityClick(city)} 
                         className="flex items-center justify-between p-3 bg-gray-800/20 hover:bg-blue-900/30 rounded-xl transition-all duration-200 group border border-transparent hover:border-blue-700/50 cursor-pointer"
                       >
                         <div>
                           <h3 className="font-medium text-gray-200 group-hover:text-blue-300 transition-colors">{city.name}</h3>
                           <p className="text-xs text-gray-500 mt-1">{city.state}</p>
                         </div>
                         <ChevronRight size={16} className="text-gray-500 group-hover:text-blue-400" />
                       </div>
                     ))}
                   </div>
                 </div>
               </>
            ) : (
               // City Detail Focus
               <div className="flex-1 bg-gray-900/30 backdrop-blur-xl border border-blue-900/50 rounded-2xl flex flex-col overflow-hidden shadow-[0_0_30px_rgba(37,99,235,0.15)] relative">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
                  <div className="p-4 border-b border-gray-800/50 flex items-center gap-3 bg-gray-800/20">
                     <button 
                        onClick={resetToGlobal} 
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                        title="Back to Global Dashboard"
                     >
                        <ArrowLeft size={20} />
                     </button>
                     <div>
                        <h2 className="font-bold text-xl text-white">{activeCity.name}</h2>
                        <p className="text-xs text-blue-400 font-mono mt-0.5">{activeCity.state} • Tier {activeCity.tier}</p>
                     </div>
                  </div>
                  <div className="p-6 flex flex-col gap-6">
                     <div className="bg-gray-800/40 border border-gray-700/50 p-5 rounded-xl">
                        <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-2">Population</p>
                        <p className="text-3xl font-mono text-white">{(activeCity.population || 0).toLocaleString()}</p>
                     </div>
                     <div className="bg-gray-800/40 border border-gray-700/50 p-5 rounded-xl">
                        <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-2">Network Status</p>
                        <div className="flex items-center gap-3">
                           <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                           <p className="text-lg font-mono text-green-400">Live Sensors Active</p>
                        </div>
                     </div>
                     <div className="mt-4 p-4 bg-blue-900/20 border border-blue-900/50 rounded-xl">
                        <p className="text-sm text-blue-200">
                           Select an analytical lens from the left sidebar to overlay specialized data for {activeCity.name}.
                        </p>
                     </div>
                  </div>
               </div>
            )}
          </div>

          {/* Right Panel: Map & Data Overlays */}
          <div className="flex-1 h-full w-full bg-gray-900/20 backdrop-blur-xl border border-gray-800/60 rounded-2xl overflow-hidden relative shadow-[0_0_40px_rgba(0,0,0,0.5)]">
            {/* The MapLibre Canvas */}
            <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,0.8)] z-0" />

            {/* Overlays rendering strictly within the Right Panel box */}
            {activeTab !== 'map' && (
               <div className="absolute inset-0 z-20 overflow-hidden transition-opacity duration-300 pointer-events-none">
                  {!activeCity ? (
                     <div className="flex flex-col items-center justify-center h-full text-center p-8 pointer-events-auto">
                        <ShieldAlert size={64} className="text-blue-500/50 mb-6" />
                        <h2 className="text-2xl font-bold text-white mb-3">Global View Not Supported</h2>
                        <p className="text-gray-400 max-w-md text-sm leading-relaxed">
                           Analytical overlays are generated per-city. Please select a city from the list on the left to activate the {activeTab} lens.
                        </p>
                     </div>
                  ) : (
                     <div className="absolute inset-0 pointer-events-none">
                        {activeTab === 'environment' && <EnvironmentTab citySlug={activeCity.slug} />}
                        {activeTab === 'mobility' && <MobilityTab citySlug={activeCity.slug} />}
                        {activeTab === 'infrastructure' && <InfrastructureTab citySlug={activeCity.slug} />}
                        {activeTab === 'demographics' && <DemographicsTab citySlug={activeCity.slug} />}
                        {activeTab === 'civic' && <CivicTab citySlug={activeCity.slug} />}
                        {activeTab === 'governance' && <GovernanceTab citySlug={activeCity.slug} />}
                     </div>
                  )}
               </div>
            )}
          </div>
        </main>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .dark-popup .maplibregl-popup-content {
          background: transparent !important;
          padding: 0 !important;
          box-shadow: none !important;
        }
        .dark-popup .maplibregl-popup-tip {
          border-top-color: rgba(17,24,39,0.95) !important;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #374151;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #4B5563;
        }
      `}} />
    </div>
  );
}
