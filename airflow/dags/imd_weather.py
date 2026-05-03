import json
import asyncio
import logging
from datetime import datetime, timedelta
import requests
import asyncpg
from kafka import KafkaProducer

from airflow.decorators import dag, task
from airflow.models import Variable

default_args = {
    'owner': 'city_twin',
    'depends_on_past': False,
    'retries': 2,
    'retry_delay': timedelta(minutes=5),
}

@dag(
    dag_id='imd_weather_ingestion',
    default_args=default_args,
    schedule_interval='@hourly',
    start_date=datetime(2023, 1, 1),
    catchup=False,
    tags=['weather', 'imd', 'india-twin'],
)
def imd_weather_ingestion_dag():

    @task
    def fetch_cities():
        """Fetch all 50 major cities from PostGIS."""
        async def _fetch():
            db_url = Variable.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/city_twin")
            conn = await asyncpg.connect(db_url)
            rows = await conn.fetch("SELECT id, slug, name, lat, lng FROM cities WHERE lat IS NOT NULL LIMIT 50")
            await conn.close()
            return [dict(r) for r in rows]
        return asyncio.run(_fetch())

    @task
    def fetch_weather_data(cities):
        """Fetch current weather and 7-day forecast from OpenWeatherMap API."""
        api_key = Variable.get("OWM_API_KEY", "DEMO_KEY")
        results = []
        for city in cities:
            try:
                # OpenWeatherMap One Call API 3.0 supports 7-day daily forecast
                url = f"https://api.openweathermap.org/data/3.0/onecall?lat={city['lat']}&lon={city['lng']}&exclude=minutely,hourly,alerts&units=metric&appid={api_key}"
                res = requests.get(url, timeout=10)
                
                if res.status_code != 200:
                    logging.warning(f"Failed to fetch weather for {city['name']}: {res.status_code}")
                    continue
                
                data = res.json()
                current = data.get("current", {})
                daily = data.get("daily", [])
                
                # Extract Rainfall correctly
                rain_1h = current.get("rain", {}).get("1h", 0.0) if isinstance(current.get("rain"), dict) else 0.0
                
                results.append({
                    "city_id": city["id"],
                    "city_slug": city["slug"],
                    "lat": city["lat"],
                    "lng": city["lng"],
                    "readings": {
                        "temp": current.get("temp"),
                        "humidity": current.get("humidity"),
                        "wind_speed": current.get("wind_speed"),
                        "rain_1h": rain_1h,
                        "visibility": current.get("visibility"),
                        "weather_condition": current.get("weather", [{}])[0].get("main")
                    },
                    "forecast": [
                        {
                            "dt": d.get("dt"),
                            "temp_min": d.get("temp", {}).get("min"),
                            "temp_max": d.get("temp", {}).get("max"),
                            "condition": d.get("weather", [{}])[0].get("main")
                        } for d in daily[:7]
                    ]
                })
            except Exception as e:
                logging.error(f"Error fetching city {city['name']}: {e}")
        
        logging.info(f"Fetched weather for {len(results)} cities.")
        return results

    @task
    def upsert_postgres(weather_data):
        """Upsert weather metrics into sensor_readings and store 7-day forecast inside cities.config JSONB."""
        async def _upsert():
            db_url = Variable.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/city_twin")
            conn = await asyncpg.connect(db_url)
            
            processed = []
            
            for wd in weather_data:
                # Upsert virtual sensor for the city representing the weather station
                sensor_id = await conn.fetchval("""
                    INSERT INTO sensors (city_id, type, lat, lng, status, last_ping)
                    VALUES ($1, 'weather_station', $2, $3, 'active', NOW())
                    ON CONFLICT (id) DO UPDATE SET last_ping = NOW()
                    RETURNING id
                """, wd['city_id'], wd['lat'], wd['lng'])
                
                # Extract readings payload
                readings = wd['readings']
                metrics = [
                    (sensor_id, 'temp', readings.get('temp')),
                    (sensor_id, 'humidity', readings.get('humidity')),
                    (sensor_id, 'wind_speed', readings.get('wind_speed')),
                    (sensor_id, 'rain_1h', readings.get('rain_1h'))
                ]
                
                valid_metrics = [m for m in metrics if m[2] is not None]
                
                if valid_metrics:
                    try:
                        await conn.executemany("""
                            INSERT INTO sensor_readings (sensor_id, metric, value, recorded_at)
                            VALUES ($1, $2, $3, NOW())
                            ON CONFLICT (sensor_id, metric, recorded_at)
                            DO UPDATE SET value = EXCLUDED.value
                        """, [(m[0], m[1], float(m[2])) for m in valid_metrics])
                    except asyncpg.exceptions.PostgresError as e:
                        logging.warning(f"ON CONFLICT unsupported on readings. Proceeding with raw inserts. {e}")
                        await conn.executemany("""
                            INSERT INTO sensor_readings (sensor_id, metric, value, recorded_at)
                            VALUES ($1, $2, $3, NOW())
                        """, [(m[0], m[1], float(m[2])) for m in valid_metrics])
                
                # Update City JSONB Config with 7-day forecast
                forecast_json = json.dumps(wd['forecast'])
                await conn.execute("""
                    UPDATE cities 
                    SET config = jsonb_set(
                        COALESCE(config, '{}'::jsonb),
                        '{weather_forecast}',
                        $1::jsonb
                    )
                    WHERE id = $2
                """, forecast_json, wd['city_id'])
                
                processed.append({
                    "city_slug": wd["city_slug"],
                    "current": readings,
                    "forecast": wd["forecast"]
                })
                
            await conn.close()
            return processed
            
        return asyncio.run(_upsert())

    @task
    def publish_kafka(weather_data):
        """Broadcast payload via Kafka city-twin.weather.updates topic."""
        brokers = Variable.get("KAFKA_BROKERS", "localhost:9092")
        producer = KafkaProducer(
            bootstrap_servers=brokers.split(','),
            value_serializer=lambda v: json.dumps(v).encode('utf-8')
        )
        
        count = 0
        for wd in weather_data:
            producer.send(
                'city-twin.weather.updates',
                key=wd['city_slug'].encode('utf-8'),
                value=wd
            )
            count += 1
            
        producer.flush()
        logging.info(f"Published {count} weather updates to Kafka.")

    # Orchestrate
    cities = fetch_cities()
    w_data = fetch_weather_data(cities)
    upserted = upsert_postgres(w_data)
    publish_kafka(upserted)

imd_dag = imd_weather_ingestion_dag()
