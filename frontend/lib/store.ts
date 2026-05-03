import { create } from 'zustand';
import { Map as MapLibreMap } from 'maplibre-gl';
import { CityDetail } from '@/types/city';

interface AppState {
  activeCity: CityDetail | null;
  activeTab: string;
  mapRef: MapLibreMap | null;
  filters: Record<string, any>;
  setActiveCity: (city: CityDetail | null) => void;
  setActiveTab: (tab: string) => void;
  setMapRef: (map: MapLibreMap | null) => void;
  setFilters: (filters: Record<string, any>) => void;
  inferenceResults: Record<string, any>;
  setInferenceResult: (type: string, data: any) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeCity: null,
  activeTab: 'map',
  mapRef: null,
  filters: {},
  setActiveCity: (city) => set({ activeCity: city }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setMapRef: (map) => set({ mapRef: map }),
  setFilters: (filters) => set({ filters }),
  inferenceResults: {},
  setInferenceResult: (type, data) => set((state) => ({ inferenceResults: { ...state.inferenceResults, [type]: data } })),
}));
