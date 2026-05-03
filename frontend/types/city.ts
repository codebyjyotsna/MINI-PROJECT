export interface City {
  id: number;
  name: string;
  slug: string;
  state: string;
  district: string;
  population?: number;
  tier?: string;
  lat?: number;
  lng?: number;
}

export interface CityDetail extends City {
  district_name: string;
  state_name: string;
  area_km2?: number;
  config: {
    sensor_count?: number;
    data_freshness?: string;
    available_layers?: string[];
    [key: string]: any;
  };
}
