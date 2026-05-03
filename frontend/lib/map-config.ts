export const MARTIN_URL = 'http://localhost:3001';

export const mapConfig = {
  basemap: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  sources: {
    martin: {
      type: 'vector',
      url: `${MARTIN_URL}/catalog`,
    }
  },
  layers: [
    {
      id: 'city-boundary',
      type: 'fill',
      source: 'martin',
      'source-layer': 'cities',
      paint: {
        'fill-color': 'rgba(74, 222, 128, 0.05)',
        'fill-outline-color': '#4ade80'
      }
    },
    {
      id: 'city-wards',
      type: 'line',
      source: 'martin',
      'source-layer': 'wards',
      paint: {
        'line-color': '#1f2937',
        'line-width': 1,
        'line-dasharray': [2, 2]
      }
    },
    {
      id: 'city-roads',
      type: 'line',
      source: 'martin',
      'source-layer': 'city_roads',
      paint: {
        'line-color': [
          'match',
          ['get', 'road_class'],
          'motorway', '#ef4444',
          'trunk', '#f97316',
          'primary', '#facc15',
          'secondary', '#4ade80',
          '#6b7280'
        ],
        'line-width': [
          'match',
          ['get', 'road_class'],
          'motorway', 3,
          'trunk', 2.5,
          'primary', 2,
          'secondary', 1.5,
          1
        ]
      }
    },
    {
      id: 'city-pois',
      type: 'circle',
      source: 'martin',
      'source-layer': 'city_pois',
      paint: {
        'circle-radius': 4,
        'circle-color': [
          'match',
          ['get', 'category'],
          'hospital', '#ef4444',
          'school', '#facc15',
          'park', '#4ade80',
          'station', '#3b82f6',
          '#9ca3af'
        ],
        'circle-stroke-width': 1,
        'circle-stroke-color': '#000'
      }
    },
    {
      id: 'city-sensors',
      type: 'circle',
      source: 'martin',
      'source-layer': 'sensors',
      paint: {
        'circle-radius': 6,
        'circle-color': '#a855f7',
        'circle-blur': 0.2,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    }
  ]
};
