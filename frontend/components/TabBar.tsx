"use client";
import { useAppStore } from '@/lib/store';
import { Map, Wind, Bus, Zap, Brain, Users, MessageSquare } from 'lucide-react';

const TABS = [
  { id: 'map', icon: Map, label: 'Map View' },
  { id: 'environment', icon: Wind, label: 'Environment' },
  { id: 'mobility', icon: Bus, label: 'Mobility' },
  { id: 'infrastructure', icon: Zap, label: 'Infrastructure' },
  { id: 'demographics', icon: Users, label: 'Demographics' },
  { id: 'civic', icon: MessageSquare, label: 'Civic / Complaints' },
  { id: 'governance', icon: Brain, label: 'Governance & AI' }
];

export default function TabBar() {
  const { activeTab, setActiveTab } = useAppStore();

  return (
    <div className="flex flex-col gap-4 p-4 border-r border-gray-800 bg-[#0a0a0a] h-full w-20 items-center z-20 shadow-xl">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            title={tab.label}
            className={`p-3 rounded-xl transition-all ${isActive ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.5)] scale-110' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
          >
            <Icon size={24} />
          </button>
        );
      })}
    </div>
  );
}
