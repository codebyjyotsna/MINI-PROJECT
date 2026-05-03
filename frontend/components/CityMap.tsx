"use client";

import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useAppStore } from '@/lib/store';
import { mapConfig } from '@/lib/map-config';
import { getCityBounds } from '@/lib/api';

export default function CityMap({ slug }: { slug: string }) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const { setMapRef } = useAppStore();

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: mapConfig.basemap,
      center: [78.9629, 20.5937],
      zoom: 4,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({}), 'bottom-right');

    map.on('load', () => {
      setMapRef(map);

      // Add Martin sources and layers
      Object.entries(mapConfig.sources).forEach(([id, source]) => {
        map.addSource(id, source as any);
      });

      mapConfig.layers.forEach((layer) => {
        map.addLayer(layer as any);
      });

      // Fly to city bounds
      getCityBounds(slug).then((boundsData) => {
        if (boundsData && boundsData.geometry) {
           let lngs: number[] = [];
           let lats: number[] = [];
           
           const extractCoords = (arr: any[]) => {
             if (typeof arr[0] === 'number') {
               lngs.push(arr[0]);
               lats.push(arr[1]);
             } else {
               arr.forEach(extractCoords);
             }
           };
           extractCoords(boundsData.geometry.coordinates);

           if (lngs.length > 0) {
             const bbox: [number, number, number, number] = [
               Math.min(...lngs), Math.min(...lats),
               Math.max(...lngs), Math.max(...lats)
             ];
             map.fitBounds(bbox, { padding: 50, duration: 1000 });
           }
        }
      }).catch(console.error);
    });

    return () => {
      setMapRef(null);
      map.remove();
    };
  }, [slug]);

  return <div ref={mapContainer} className="w-full h-full bg-[#0a0a0a]" />;
}
