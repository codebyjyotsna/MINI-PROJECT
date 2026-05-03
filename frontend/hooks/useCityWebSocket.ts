import { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppStore } from '@/lib/store';
import { ServerToClientEvents, ClientToServerEvents } from '../../../packages/shared/types';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';

export function useCityWebSocket(slug: string) {
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);

  useEffect(() => {
    if (!slug) return;

    // Connect with auto-connect & exponential backoff configured by default in socket.io-client
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(WS_URL, {
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('subscribe', [slug]);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // Event Handlers pushing to Zustand
    socket.on('aqi:update', (data) => {
      setLastUpdate(new Date());
      useAppStore.setState((state) => ({
        filters: { ...state.filters, lastAqi: data }
      }));
    });

    socket.on('weather:update', (data) => {
      setLastUpdate(new Date());
      useAppStore.setState((state) => ({
        filters: { ...state.filters, lastWeather: data }
      }));
    });

    socket.on('transit:positions', (data) => {
      setLastUpdate(new Date());
      useAppStore.setState((state) => {
        // Upsert vehicles batch into a master tracker dictionary
        const existing = state.filters.vehicles || {};
        const updated = { ...existing };
        data.vehicles.forEach(v => {
          updated[v.id] = v;
        });
        return { filters: { ...state.filters, vehicles: updated } };
      });
    });

    socket.on('incident:new', (data) => {
      setLastUpdate(new Date());
      useAppStore.setState((state) => ({
        filters: { ...state.filters, lastIncident: data }
      }));
    });

    socket.on('city:stats', (data) => {
      setLastUpdate(new Date());
      useAppStore.setState((state) => ({
        filters: { ...state.filters, cityStats: data }
      }));
    });

    return () => {
      if (socket.connected) {
        socket.emit('unsubscribe', [slug]);
        socket.disconnect();
      }
    };
  }, [slug]);

  return { connected, lastUpdate };
}
