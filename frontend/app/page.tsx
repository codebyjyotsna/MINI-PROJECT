import { getCities } from '@/lib/api';
import dynamic from 'next/dynamic';

const GlobalDashboard = dynamic(() => import('@/components/GlobalDashboard'), { ssr: false });

export default async function Home() {
  const citiesData = await getCities(1, 100);
  const cities = citiesData.items || [];
  
  return <GlobalDashboard cities={cities} />;
}
