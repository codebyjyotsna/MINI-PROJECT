import { CityDetail } from '@/types/city';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function getCityDetails(slug: string): Promise<CityDetail> {
  const res = await fetch(`${API_BASE}/api/cities/${slug}`, { next: { revalidate: 30 } });
  if (!res.ok) throw new Error('Failed to fetch city details');
  return res.json();
}

export async function getCities(page = 1, size = 50): Promise<any> {
  const res = await fetch(`${API_BASE}/api/cities?page=${page}&size=${size}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Failed to fetch cities');
  return res.json();
}

export async function getCityBounds(slug: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/cities/${slug}/bounds`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Failed to fetch city bounds');
  return res.json();
}

export async function getStates(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/states`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Failed to fetch states');
  return res.json();
}

export async function getStateCities(code: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/states/${code}/cities`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Failed to fetch state cities');
  return res.json();
}

export async function searchCities(query: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/cities/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to search cities');
  return res.json();
}
