export interface AqiUpdate {
  city_slug: string;
  station_id?: string;
  pm25?: number;
  pm10?: number;
  aqi: number;
  timestamp: string;
}

export interface WeatherUpdate {
  city_slug: string;
  temp: number;
  humidity: number;
  rain_1h: number;
  condition: string;
}

export interface TransitVehicle {
  id: string;
  route: string;
  lat: number;
  lng: number;
  bearing: number;
}

export interface TransitPositions {
  city_slug: string;
  vehicles: TransitVehicle[];
}

export interface IncidentNew {
  city_slug: string;
  id: number;
  type: string;
  severity: string;
  lat: number;
  lng: number;
  description: string;
}

export interface CityStats {
  city_slug: string;
  active_sensors: number;
  avg_aqi: number;
  incident_count: number;
}

// Socket Event Signatures
export interface ClientToServerEvents {
  subscribe: (slugs: string[]) => void;
  unsubscribe: (slugs: string[]) => void;
}

export interface ServerToClientEvents {
  'aqi:update': (data: AqiUpdate) => void;
  'weather:update': (data: WeatherUpdate) => void;
  'transit:positions': (data: TransitPositions) => void;
  'incident:new': (data: IncidentNew) => void;
  'city:stats': (data: CityStats) => void;
}
