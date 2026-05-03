import { Server, Socket } from 'socket.io';
import { Kafka } from 'kafkajs';
import http from 'http';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  TransitVehicle
} from '../../packages/shared/types';

const PORT = process.env.PORT || 4000;
const KAFKA_BROKERS = (process.env.KAFKA_BROKERS || 'localhost:29092').split(',');

const server = http.createServer();
const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: { origin: '*' }
});

// For batching transit positions locally before emitting
const transitBatches = new Map<string, TransitVehicle[]>();

const kafka = new Kafka({
  clientId: 'city-twin-ws',
  brokers: KAFKA_BROKERS
});

const consumer = kafka.consumer({ groupId: 'city-twin-ws-server' });

async function initKafka() {
  await consumer.connect();
  console.log('Kafka consumer connected');

  await consumer.subscribe({ topic: 'city-twin.aqi.updates', fromBeginning: false });
  await consumer.subscribe({ topic: 'city-twin.weather.updates', fromBeginning: false });
  await consumer.subscribe({ topic: 'city-twin.transit.positions', fromBeginning: false });
  await consumer.subscribe({ topic: 'city-twin.incidents', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (!message.value) return;
      try {
        const payload = JSON.parse(message.value.toString());
        const city_slug = payload.city_slug;
        if (!city_slug) return;

        const room = `city:${city_slug}`;

        if (topic === 'city-twin.aqi.updates') {
          io.to(room).emit('aqi:update', {
            city_slug,
            station_id: payload.station,
            aqi: payload.metric === 'AQI' ? payload.value : 0,
            pm25: payload.metric === 'PM2.5' ? payload.value : undefined,
            pm10: payload.metric === 'PM10' ? payload.value : undefined,
            timestamp: payload.timestamp || new Date().toISOString()
          });
        }
        else if (topic === 'city-twin.weather.updates') {
          const readings = payload.current || payload.readings || {};
          io.to(room).emit('weather:update', {
            city_slug,
            temp: readings.temp || 0,
            humidity: readings.humidity || 0,
            rain_1h: readings.rain_1h || 0,
            condition: readings.weather_condition || 'Unknown'
          });
        }
        else if (topic === 'city-twin.transit.positions') {
          if (!transitBatches.has(city_slug)) {
            transitBatches.set(city_slug, []);
          }
          transitBatches.get(city_slug)!.push({
            id: payload.vehicle_id,
            route: payload.route_id,
            lat: payload.lat,
            lng: payload.lng,
            bearing: payload.bearing
          });
        }
        else if (topic === 'city-twin.incidents') {
          io.to(room).emit('incident:new', {
            city_slug,
            id: payload.id || Date.now(),
            type: payload.type || 'unknown',
            severity: payload.severity || 'low',
            lat: payload.lat,
            lng: payload.lng,
            description: payload.description || ''
          });
        }
      } catch (err) {
        console.error('Failed to parse Kafka message', err);
      }
    }
  });
}

// Flush transit batches every 1 second (Max 200 per batch)
setInterval(() => {
  for (const [city_slug, vehicles] of transitBatches.entries()) {
    if (vehicles.length > 0) {
      const batch = vehicles.splice(0, 200);
      io.to(`city:${city_slug}`).emit('transit:positions', {
        city_slug,
        vehicles: batch
      });
    }
  }
}, 1000);

// Heartbeat city stats (30s)
setInterval(() => {
  const rooms = io.sockets.adapter.rooms;
  for (const [room] of rooms.entries()) {
    if (room.startsWith('city:')) {
      const city_slug = room.split(':')[1];
      io.to(room).emit('city:stats', {
        city_slug,
        active_sensors: Math.floor(Math.random() * 50) + 100,
        avg_aqi: Math.floor(Math.random() * 150) + 50,
        incident_count: Math.floor(Math.random() * 5)
      });
    }
  }
}, 30000);

// Websocket Handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('subscribe', (slugs) => {
    slugs.forEach(slug => {
      socket.join(`city:${slug}`);
      console.log(`Socket ${socket.id} joined room city:${slug}`);
    });
  });

  socket.on('unsubscribe', (slugs) => {
    slugs.forEach(slug => {
      socket.leave(`city:${slug}`);
      console.log(`Socket ${socket.id} left room city:${slug}`);
    });
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

initKafka().catch(console.error);

server.listen(PORT, () => {
  console.log(`WebSocket server routing running on port ${PORT}`);
});
