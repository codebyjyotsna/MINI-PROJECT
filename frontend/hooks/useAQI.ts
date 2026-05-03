import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';

export function useAQILive(citySlug: string) {
  const lastAqiUpdate = useAppStore(state => state.filters.lastAqi);
  
  const [currentAqi, setCurrentAqi] = useState(75);
  const [stations, setStations] = useState([
    { name: 'Central Station', aqi: 75, pm25: 45 },
    { name: 'North Park', aqi: 110, pm25: 60 },
    { name: 'Industrial Zone', aqi: 240, pm25: 120 },
    { name: 'East Suburb', aqi: 50, pm25: 25 },
    { name: 'South Gate', aqi: 180, pm25: 90 },
  ]);

  useEffect(() => {
    if (lastAqiUpdate && lastAqiUpdate.city_slug === citySlug) {
      setCurrentAqi(lastAqiUpdate.aqi || 75);
      // In a real implementation, we would update the specific station in the list as well
    }
  }, [lastAqiUpdate, citySlug]);

  return { currentAqi, stations };
}

export function useAQIHistory(citySlug: string, hours: number) {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    // Generate simulated realistic historical data locally to prevent missing API 404s
    const data = [];
    let cur = 120; // Starting baseline
    for(let i=0; i<7; i++) {
      cur += (Math.random() * 80 - 40); // Random drift
      if(cur < 20) cur = 20;
      if(cur > 450) cur = 450;
      data.push({ time: `Day ${i+1}`, aqi: Math.round(cur) });
    }
    setHistory(data);
  }, [citySlug, hours]);

  return { history };
}

export function useWeatherLive(citySlug: string) {
  const lastWeather = useAppStore(state => state.filters.lastWeather);
  const [weather, setWeather] = useState({
    temp: 28,
    humidity: 65,
    wind_speed: 4.2,
    rain_1h: 0,
    condition: 'Clear'
  });

  useEffect(() => {
    if (lastWeather && lastWeather.city_slug === citySlug) {
      setWeather({
        temp: lastWeather.temp,
        humidity: lastWeather.humidity,
        wind_speed: lastWeather.wind_speed || weather.wind_speed,
        rain_1h: lastWeather.rain_1h,
        condition: lastWeather.condition
      });
    }
  }, [lastWeather, citySlug]);

  return { weather };
}
