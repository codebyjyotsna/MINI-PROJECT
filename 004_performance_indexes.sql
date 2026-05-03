-- 004_performance_indexes.sql
-- EXPLAIN ANALYZE queries mapped to high-efficiency indexing

-- 1. City Lookup (Highest Frequency Query)
-- EXPLAIN ANALYZE SELECT * FROM cities WHERE slug = 'mumbai';
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_cities_slug ON cities (slug);

-- 2. TimescaleDB AQI History Query (Time-Series Optimization)
-- EXPLAIN ANALYZE SELECT value FROM sensor_readings WHERE city_id = 1 AND metric = 'pm25' ORDER BY recorded_at DESC LIMIT 24;
-- Note: recorded_at must be DESC to optimize the LIMIT 24 clause.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sensor_readings_city_metric_time 
ON sensor_readings (city_id, metric, recorded_at DESC);

-- 3. Incident Filter (Partial Index targeting ONLY active anomalies)
-- Extremely fast because it skips indexing 99% of historical resolved issues
-- EXPLAIN ANALYZE SELECT * FROM incidents WHERE city_id = 1 AND status = 'open' AND severity = 'high';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_incidents_active_city_severity 
ON incidents (city_id, severity) 
WHERE status = 'open';

-- 4. Active Sensors (Partial Index)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sensors_active_city 
ON sensors (city_id, type) 
WHERE status = 'active';

-- 5. Ward Spatial Join
-- Speeds up massive geocoding assignments:
-- EXPLAIN ANALYZE SELECT id FROM wards WHERE ST_Intersects(geometry, ST_SetSRID(ST_MakePoint(72.8, 19.0), 4326));
CREATE INDEX IF NOT EXISTS idx_wards_geometry_gist ON wards USING GIST (geometry);

-- 6. Spatial Incident Proximity
CREATE INDEX IF NOT EXISTS idx_incidents_geometry_gist 
ON incidents USING GIST (ST_SetSRID(ST_MakePoint(lng, lat), 4326));

-- 7. High-Level Geometry indexing for Martin tile servers
CREATE INDEX IF NOT EXISTS idx_cities_geometry_gist ON cities USING GIST (geometry);
CREATE INDEX IF NOT EXISTS idx_districts_geometry_gist ON districts USING GIST (geometry);
