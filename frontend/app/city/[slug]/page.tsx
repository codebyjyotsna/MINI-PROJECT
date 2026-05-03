import AppShell from '@/components/AppShell';
import { getCityDetails } from '@/lib/api';
import { notFound } from 'next/navigation';

export default async function CityPage({ params }: { params: { slug: string } }) {
  try {
    const city = await getCityDetails(params.slug);
    if (!city) return notFound();
    
    return <AppShell city={city} slug={params.slug} />;
  } catch (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0a0a] text-white">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4 text-red-500">Error</h1>
          <p>Could not load city details for {params.slug}</p>
        </div>
      </div>
    );
  }
}
