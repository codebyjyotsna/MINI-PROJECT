-- 001_create_schema.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Create Enums
CREATE TYPE city_tier AS ENUM ('metro', 'tier1', 'tier2', 'tier3');

-- Create Tables
CREATE TABLE states (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(10) NOT NULL,
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE districts (
    id SERIAL PRIMARY KEY,
    state_id INT REFERENCES states(id),
    name VARCHAR(255) NOT NULL,
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE cities (
    id SERIAL PRIMARY KEY,
    district_id INT REFERENCES districts(id),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    population INT,
    area_km2 FLOAT,
    lat FLOAT,
    lng FLOAT,
    geometry GEOMETRY(MULTIPOLYGON, 4326),
    tier city_tier,
    config JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE wards (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    ward_no VARCHAR(50),
    name VARCHAR(255),
    geometry GEOMETRY(MULTIPOLYGON, 4326),
    population INT
);

CREATE TABLE sensors (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    type VARCHAR(100),
    lat FLOAT,
    lng FLOAT,
    status VARCHAR(50),
    last_ping TIMESTAMPTZ
);

CREATE TABLE sensor_readings (
    id BIGSERIAL,
    sensor_id INT REFERENCES sensors(id),
    city_id INT REFERENCES cities(id), -- Added for composite index (city_id, recorded_at)
    metric VARCHAR(100),
    value FLOAT,
    recorded_at TIMESTAMPTZ NOT NULL,
    -- TimescaleDB requires the partitioning column to be part of the primary key
    PRIMARY KEY (id, recorded_at)
);

-- Convert to TimescaleDB hypertable partitioned by month
SELECT create_hypertable('sensor_readings', 'recorded_at', chunk_time_interval => INTERVAL '1 month');

CREATE TABLE incidents (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    type VARCHAR(100),
    severity VARCHAR(50),
    lat FLOAT,
    lng FLOAT,
    description TEXT,
    status VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ
);

CREATE TABLE city_layers (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    layer_type VARCHAR(100),
    source_url TEXT,
    refresh_interval_sec INT,
    is_active BOOLEAN DEFAULT TRUE
);

-- Materialized View for Cities Search
CREATE MATERIALIZED VIEW cities_search AS
SELECT 
    c.id AS city_id,
    c.name AS city_name,
    c.slug,
    d.name AS district_name,
    s.name AS state_name,
    setweight(to_tsvector('english', coalesce(c.name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(d.name, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(s.name, '')), 'C') as search_vector
FROM cities c
LEFT JOIN districts d ON c.district_id = d.id
LEFT JOIN states s ON d.state_id = s.id;
