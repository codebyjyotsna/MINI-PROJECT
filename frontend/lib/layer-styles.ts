import { LayerSpecification } from 'maplibre-gl';

export const LAYER_ORDER = [
  'city_boundaries-fill',
  'wards-fill',
  'ward-heatmap',
  'wards-stroke',
  'roads-line',
  'buildings-extrusion',
  'sensors-circle',
  'sensors-pulse',
  'incidents-cluster',
  'incidents-symbol'
];

export function buildLayerStyles(theme: 'dark' | 'light'): LayerSpecification[] {
  const isDark = theme === 'dark';

  return [
    {
      id: 'city_boundaries-fill',
      type: 'fill',
      source: 'martin',
      'source-layer': 'city_boundaries',
      paint: {
        'fill-color': isDark ? 'rgba(74, 222, 128, 0.02)' : 'rgba(74, 222, 128, 0.05)',
        'fill-outline-color': '#4ade80'
      }
    },
    {
      id: 'wards-fill',
      type: 'fill',
      source: 'martin',
      'source-layer': 'wards',
      paint: {
        'fill-color': '#3b82f6',
        'fill-opacity': 0.05
      }
    },
    {
      id: 'ward-heatmap',
      type: 'fill',
      source: 'martin',
      'source-layer': 'wards',
      paint: {
        // Choropleth using Colorbrewer YlOrRd 5-class palette based on Population
        'fill-color': [
          'interpolate',
          ['linear'],
          ['get', 'population'],
          0, '#ffffb2',
          50000, '#fecc5c',
          100000, '#fd8d3c',
          250000, '#f03b20',
          500000, '#bd0026'
        ],
        'fill-opacity': 0.6
      },
      layout: {
        visibility: 'none' // Can be toggled on via UI
      }
    },
    {
      id: 'wards-stroke',
      type: 'line',
      source: 'martin',
      'source-layer': 'wards',
      paint: {
        'line-color': isDark ? '#ffffff' : '#000000',
        'line-width': [
          'case',
          ['boolean', ['feature-state', 'hover'], false],
          2,
          0
        ],
        'line-opacity': [
          'case',
          ['boolean', ['feature-state', 'hover'], false],
          1,
          0
        ]
      }
    },
    {
      id: 'roads-line',
      type: 'line',
      source: 'martin',
      'source-layer': 'roads',
      filter: ['has', 'highway'],
      paint: {
        'line-color': [
          'match',
          ['get', 'highway'],
          'motorway', '#e55f3c',
          'primary', '#f0a500',
          'secondary', '#c8c800',
          'residential', '#888888',
          'service', '#555555',
          isDark ? '#333333' : '#cccccc' // default fallback
        ],
        'line-width': [
          'interpolate',
          ['exponential', 1.5],
          ['zoom'],
          10, ['match', ['get', 'highway'], 'motorway', 2, 'primary', 1.5, 0.5],
          15, ['match', ['get', 'highway'], 'motorway', 6, 'primary', 4, 2],
          20, ['match', ['get', 'highway'], 'motorway', 12, 'primary', 8, 4]
        ]
      }
    },
    {
      id: 'buildings-extrusion',
      type: 'fill-extrusion',
      source: 'martin',
      'source-layer': 'buildings',
      minzoom: 14,
      filter: ['has', 'building'],
      paint: {
        'fill-extrusion-color': isDark ? '#1a2a3a' : '#e2e8f0',
        // Calculate height: building:levels * 3.5m, defaulting to 1 level if missing
        'fill-extrusion-height': [
          '*',
          [
            'case',
            ['has', 'building:levels'],
            ['to-number', ['get', 'building:levels']],
            1
          ],
          3.5
        ],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.9
      }
    },
    {
      id: 'sensors-circle',
      type: 'circle',
      source: 'martin',
      'source-layer': 'sensors',
      paint: {
        'circle-radius': [
          'interpolate', ['linear'], ['zoom'],
          10, 3,
          15, 6
        ],
        'circle-color': [
          'match',
          ['get', 'type'],
          'air', 'purple',
          'traffic', 'cyan',
          'water', 'blue',
          'power', 'yellow',
          '#ffffff'
        ],
        'circle-stroke-width': 1,
        'circle-stroke-color': isDark ? '#000000' : '#ffffff'
      }
    },
    {
      id: 'sensors-pulse',
      type: 'circle',
      source: 'martin',
      'source-layer': 'sensors',
      filter: ['==', ['get', 'status'], 'active'],
      paint: {
        // Initial state for pulse animation (to be driven by requestAnimationFrame in Map component)
        'circle-radius': 15,
        'circle-color': 'transparent',
        'circle-stroke-width': 2,
        'circle-stroke-color': [
          'match',
          ['get', 'type'],
          'air', 'purple',
          'traffic', 'cyan',
          'water', 'blue',
          'power', 'yellow',
          '#ffffff'
        ],
        'circle-stroke-opacity': 0.8
      }
    },
    {
      id: 'incidents-cluster',
      type: 'circle',
      // Note: Clustering natively works on GeoJSON sources in MapLibre, 
      // Ensure 'incidents' is added via map.addSource('incidents', { type: 'geojson', data: '...', cluster: true })
      source: 'incidents',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#ef4444',
        'circle-radius': ['step', ['get', 'point_count'], 15, 10, 20, 50, 25],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    },
    {
      id: 'incidents-symbol',
      type: 'symbol',
      source: 'incidents',
      filter: ['!', ['has', 'point_count']],
      layout: {
        'icon-image': [
          'match',
          ['get', 'severity'],
          'high', 'icon-high',
          'medium', 'icon-medium',
          'low', 'icon-low',
          'icon-default'
        ],
        'icon-size': 1,
        'icon-allow-overlap': true,
        // Optional SDF rendering config if icons support it
        'icon-sdf': true 
      },
      paint: {
        'icon-color': [
          'match',
          ['get', 'severity'],
          'high', '#ef4444',
          'medium', '#f59e0b',
          'low', '#3b82f6',
          '#ffffff'
        ]
      }
    }
  ];
}
