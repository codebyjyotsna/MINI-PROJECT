import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';

export function useMobilityData(citySlug: string) {
  const [congestionHistory, setCongestionHistory] = useState<any[]>([]);
  const [transitRoutes, setTransitRoutes] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  
  // Fast real-time Zustand selector
  const liveVehicles = useAppStore(state => state.filters.vehicles);

  useEffect(() => {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    
    // Fetch Congestion History
    fetch(`${API_URL}/api/cities/${citySlug}/traffic/congestion-history?hours=24`)
      .then(res => res.json())
      .then(data => setCongestionHistory(data.history || []))
      .catch(console.error);

    // Fetch Transit Routes
    fetch(`${API_URL}/api/cities/${citySlug}/transit/routes`)
      .then(res => res.json())
      .then(data => setTransitRoutes(data.routes || []))
      .catch(console.error);

    // Fetch Accident Incidents
    fetch(`${API_URL}/api/cities/${citySlug}/incidents?type=transit_delay&days=30`)
      .then(res => res.json())
      .then(data => setIncidents(data.incidents || []))
      .catch(console.error);
  }, [citySlug]);

  return { congestionHistory, transitRoutes, incidents, liveVehicles };
}
