-- 002_indexes.sql

-- 1. Spatial Indexes (GIST) for all geometry columns
CREATE INDEX idx_states_geom ON states USING GIST (geometry);
CREATE INDEX idx_districts_geom ON districts USING GIST (geometry);
CREATE INDEX idx_cities_geom ON cities USING GIST (geometry);
CREATE INDEX idx_wards_geom ON wards USING GIST (geometry);

-- 2. Composite Index for (city_id, recorded_at) on sensor_readings
CREATE INDEX idx_sensor_readings_city_time ON sensor_readings (city_id, recorded_at DESC);

-- 3. Additional Useful Indexes
CREATE INDEX idx_sensors_city_id ON sensors (city_id);
CREATE INDEX idx_incidents_city_id ON incidents (city_id);
CREATE INDEX idx_wards_city_id ON wards (city_id);
CREATE INDEX idx_city_layers_city_id ON city_layers (city_id);

-- 4. Full-text search index on materialized view
CREATE INDEX idx_cities_search_vector ON cities_search USING GIN (search_vector);
