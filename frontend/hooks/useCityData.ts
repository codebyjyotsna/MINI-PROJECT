import { useState, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export function useInfrastructure(citySlug: string) {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    fetch(`${API_URL}/api/cities/${citySlug}/infrastructure`)
      .then(res => res.json()).then(setData).catch(console.error);
  }, [citySlug]);
  return { data };
}

export function useDemographics(citySlug: string) {
  const [wards, setWards] = useState<any[]>([]);
  useEffect(() => {
    fetch(`${API_URL}/api/cities/${citySlug}/wards/demographics`)
      .then(res => res.json()).then(d => setWards(d.wards || [])).catch(console.error);
  }, [citySlug]);
  return { wards };
}

export function useGovernance(citySlug: string) {
  const [complaints, setComplaints] = useState<any[]>([]);
  useEffect(() => {
    fetch(`${API_URL}/api/cities/${citySlug}/complaints`)
      .then(res => res.json()).then(d => setComplaints(d.complaints || [])).catch(console.error);
  }, [citySlug]);
  
  const submitComplaint = async (payload: any) => {
    try {
      await fetch(`${API_URL}/api/complaints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city_slug: citySlug, ...payload })
      });
      // Mock optimistic reload
      setComplaints([{
        id: Date.now(),
        category: payload.category,
        description: payload.description,
        lat: payload.lat,
        lng: payload.lng,
        status: 'open',
        created_at: new Date().toISOString()
      }, ...complaints]);
    } catch(err) {
      console.error(err);
    }
  };
  
  return { complaints, submitComplaint };
}
