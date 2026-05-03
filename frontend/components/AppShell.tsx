"use client";
import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { CityDetail } from '@/types/city';
import TabBar from './TabBar';
import CitySelector from './CitySelector';
import EnvironmentTab from './tabs/EnvironmentTab';
import MobilityTab from './tabs/MobilityTab';
import InfrastructureTab from './tabs/InfrastructureTab';
import DemographicsTab from './tabs/DemographicsTab';
import CivicTab from './tabs/CivicTab';
import GovernanceTab from './tabs/GovernanceTab';
import { Settings } from 'lucide-react';
import dynamic from 'next/dynamic';

const CityMap = dynamic(() => import('./CityMap'), { ssr: false });

export default function AppShell({ city, slug }: { city: CityDetail, slug: string }) {
  const { setActiveCity } = useAppStore();
  const activeTab = useAppStore(state => state.activeTab);

  useEffect(() => {
    setActiveCity(city);
  }, [city, setActiveCity]);

  return (
    <div className="flex h-screen w-full bg-[#0a0a0a] text-white overflow-hidden font-sans">
      <TabBar />
      
      <div className="flex flex-col flex-1 h-full relative">
        {/* Header Overlay */}
        <header className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-6 bg-gradient-to-b from-black/90 via-black/50 to-transparent pointer-events-none">
          <div className="flex items-center gap-6 pointer-events-auto">
            <div className="flex flex-col items-start">
              <CitySelector currentCityName={city.name} />
              <p className="text-sm font-medium text-gray-400 drop-shadow ml-3 -mt-1">{city.district_name}, {city.state_name}</p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-blue-900/40 backdrop-blur-md text-blue-300 border border-blue-500/30 px-3 py-1.5 rounded-lg text-xs font-mono shadow-[0_0_10px_rgba(37,99,235,0.2)]">
                POPULATION: {(city.population || 0).toLocaleString()}
              </div>
              <div className="flex items-center gap-2 bg-green-900/40 backdrop-blur-md text-green-400 border border-green-500/30 px-3 py-1.5 rounded-lg text-xs font-mono shadow-[0_0_10px_rgba(34,197,94,0.2)]">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]"></span>
                LIVE SENSORS
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 pointer-events-auto">
            <button className="p-2.5 bg-gray-800/50 backdrop-blur-md border border-gray-700/50 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 transition-all">
              <Settings size={20} />
            </button>
          </div>
        </header>

        {/* Main Content (Map) */}
        <main className="flex-1 w-full h-full relative">
          <CityMap slug={slug} />
          {activeTab === 'environment' && <EnvironmentTab citySlug={slug} />}
          {activeTab === 'mobility' && <MobilityTab citySlug={slug} />}
          {activeTab === 'infrastructure' && <InfrastructureTab citySlug={slug} />}
          {activeTab === 'demographics' && <DemographicsTab citySlug={slug} />}
          {activeTab === 'civic' && <CivicTab citySlug={slug} />}
          {activeTab === 'governance' && <GovernanceTab citySlug={slug} />}
        </main>
      </div>
    </div>
  );
}
