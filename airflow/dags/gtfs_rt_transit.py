import json
import asyncio
import logging
from datetime import datetime, timedelta
import requests
import asyncpg
from kafka import KafkaProducer

from airflow.decorators import dag, task
from airflow.models import Variable
from airflow.exceptions import AirflowFailException

try:
    from google.transit import gtfs_realtime_pb2
except ImportError:
    gtfs_realtime_pb2 = None

default_args = {
    'owner': 'city_twin',
    'depends_on_past': False,
    'retries': 1,
    'retry_delay': timedelta(minutes=1),
}

@dag(
    dag_id='gtfs_rt_transit',
    default_args=default_args,
    schedule_interval='*/2 * * * *',
    start_date=datetime(2023, 1, 1),
    catchup=False,
    tags=['transit', 'gtfs', 'india-twin'],
)
def gtfs_rt_transit_dag():

    @task
    def fetch_and_parse():
        """
        Fetches and natively parses Protobuf GTFS Realtime feeds for specified transit agencies.
        Utilizes a DLQ (Dead Letter Queue) on Kafka for parse failures.
        """
        if gtfs_realtime_pb2 is None:
            raise AirflowFailException("gtfs-realtime-bindings package is missing from environment.")
            
        brokers = Variable.get("KAFKA_BROKERS", "localhost:9092")
        producer = KafkaProducer(
            bootstrap_servers=brokers.split(','),
            value_serializer=lambda v: json.dumps(v).encode('utf-8')
        )
        
        # Load configurable Transit Endpoints
        feeds = [
            {"city_slug": "bengaluru", "url": Variable.get("GTFS_URL_BMTC", "https://demo.transit/bmtc/rt")},
            {"city_slug": "delhi", "url": Variable.get("GTFS_URL_DTC", "https://demo.transit/dtc/rt")},
            {"city_slug": "mumbai", "url": Variable.get("GTFS_URL_BEST", "https://demo.transit/best/rt")}
        ]
        
        vehicles = []
        delayed_vehicles = []
        
        for f in feeds:
            city_slug = f["city_slug"]
            try:
                # 1. Fetch GTFS-RT Protobuf Payload
                res = requests.get(f['url'], timeout=10)
                res.raise_for_status()
                
                # 2. Parse via Protobuf bindings
                feed = gtfs_realtime_pb2.FeedMessage()
                feed.ParseFromString(res.content)
                
                for entity in feed.entity:
                    if entity.HasField('vehicle'):
                        v = entity.vehicle
                        v_id = v.vehicle.id
                        r_id = v.trip.route_id
                        
                        # Extract metrics, applying safe defaults where missing
                        lat = v.position.latitude if v.HasField('position') else 0.0
                        lng = v.position.longitude if v.HasField('position') else 0.0
                        bearing = v.position.bearing if v.HasField('position') else 0.0
                        speed = v.position.speed if v.HasField('position') else 0.0
                        ts = v.timestamp if v.HasField('timestamp') else int(datetime.now().timestamp())
                        
                        vehicles.append({
                            "city_slug": city_slug,
                            "vehicle_id": v_id,
                            "route_id": r_id,
                            "lat": lat,
                            "lng": lng,
                            "bearing": bearing,
                            "speed": speed,
                            "updated_at": ts
                        })
                        
                        # 3. Delay Detection
                        # If the trip descriptor indicates a schedule relationship delay (or we simulate it for prototype)
                        # We trigger incident thresholds for >5 minutes (300 seconds)
                        delay = v.trip.delay if v.trip.HasField('delay') else 0
                        if delay > 300:
                            delayed_vehicles.append({
                                "city_slug": city_slug,
                                "vehicle_id": v_id,
                                "route_id": r_id,
                                "delay_seconds": delay,
                                "lat": lat,
                                "lng": lng
                            })
                            
            except Exception as e:
                logging.error(f"Failed to process GTFS payload for {city_slug}. Firing to DLQ. Error: {e}")
                producer.send('city-twin.transit.dlq', key=city_slug.encode('utf-8'), value={
                    "city": city_slug, 
                    "error": str(e),
                    "timestamp": datetime.now().isoformat()
                })
        
        producer.flush()
        return {"vehicles": vehicles, "delayed": delayed_vehicles}

    @task
    def upsert_and_incidents(parsed_data):
        """Upsert vehicle geospatial locations and spawn incidents if severely delayed."""
        vehicles = parsed_data['vehicles']
        delayed = parsed_data['delayed']
        
        async def _upsert():
            db_url = Variable.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/city_twin")
            conn = await asyncpg.connect(db_url)
            
            # Dynamically ensure table architecture is prepped
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS transit_vehicles (
                    vehicle_id VARCHAR(100),
                    city_id INT REFERENCES cities(id),
                    route_id VARCHAR(100),
                    lat FLOAT,
                    lng FLOAT,
                    bearing FLOAT,
                    speed FLOAT,
                    updated_at TIMESTAMPTZ,
                    PRIMARY KEY (vehicle_id, city_id)
                )
            """)
            
            # Hashmap city_slug resolution
            city_map = {}
            rows = await conn.fetch("SELECT id, slug FROM cities")
            for r in rows:
                city_map[r['slug']] = r['id']
                
            # Aggregate Upsert Arguments
            upsert_args = []
            for v in vehicles:
                city_id = city_map.get(v['city_slug'])
                if city_id:
                    dt = datetime.fromtimestamp(v['updated_at']) if v.get('updated_at') else datetime.now()
                    upsert_args.append((
                        v['vehicle_id'], city_id, v['route_id'],
                        v['lat'], v['lng'], v.get('bearing', 0.0), v.get('speed', 0.0), dt
                    ))
            
            if upsert_args:
                await conn.executemany("""
                    INSERT INTO transit_vehicles (vehicle_id, city_id, route_id, lat, lng, bearing, speed, updated_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    ON CONFLICT (vehicle_id, city_id)
                    DO UPDATE SET
                        lat = EXCLUDED.lat,
                        lng = EXCLUDED.lng,
                        bearing = EXCLUDED.bearing,
                        speed = EXCLUDED.speed,
                        updated_at = EXCLUDED.updated_at
                """, upsert_args)
            
            # Aggregate Incident Thresholds
            incident_args = []
            for d in delayed:
                city_id = city_map.get(d['city_slug'])
                if city_id:
                    incident_args.append((
                        city_id,
                        'transit_delay',
                        'low',
                        d['lat'],
                        d['lng'],
                        f"Transit Vehicle {d['vehicle_id']} on route {d['route_id']} is operating critically behind schedule (>5 mins).",
                        'open',
                        datetime.now()
                    ))
                    
            if incident_args:
                await conn.executemany("""
                    INSERT INTO incidents (city_id, type, severity, lat, lng, description, status, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                """, incident_args)
                
            await conn.close()
            
        asyncio.run(_upsert())
        return vehicles

    @task
    def publish_kafka(vehicles):
        """Broadcast live bus transits locally to city_slug partitions."""
        brokers = Variable.get("KAFKA_BROKERS", "localhost:9092")
        producer = KafkaProducer(
            bootstrap_servers=brokers.split(','),
            value_serializer=lambda v: json.dumps(v).encode('utf-8')
        )
        
        count = 0
        for v in vehicles:
            producer.send(
                'city-twin.transit.positions',
                key=v['city_slug'].encode('utf-8'),
                value=v
            )
            count += 1
            
        producer.flush()
        logging.info(f"Published {count} live transit coordinates to Kafka.")

    # Orchestrate
    parsed = fetch_and_parse()
    upsert_and_incidents(parsed)
    publish_kafka(parsed['vehicles'])

transit_dag = gtfs_rt_transit_dag()
