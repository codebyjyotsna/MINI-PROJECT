-- 004_osm_post_process.sql

-- 1. Create clean roads table
CREATE TABLE city_roads (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    road_class VARCHAR(100),
    name VARCHAR(255),
    geometry GEOMETRY(MULTILINESTRING, 4326)
);
CREATE INDEX idx_city_roads_geom ON city_roads USING GIST (geometry);
CREATE INDEX idx_city_roads_city_id ON city_roads (city_id);

-- 2. Create POI table
CREATE TABLE city_pois (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    category VARCHAR(100),
    name VARCHAR(255),
    geometry GEOMETRY(POINT, 4326)
);
CREATE INDEX idx_city_pois_geom ON city_pois USING GIST (geometry);
CREATE INDEX idx_city_pois_city_id ON city_pois (city_id);

-- 3. Create buildings table
CREATE TABLE city_buildings (
    id SERIAL PRIMARY KEY,
    city_id INT REFERENCES cities(id),
    area_m2 FLOAT,
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);
CREATE INDEX idx_city_buildings_geom ON city_buildings USING GIST (geometry);
CREATE INDEX idx_city_buildings_city_id ON city_buildings (city_id);

-- Insert Data

-- Insert Roads (Extracting only the LineString parts of intersections)
INSERT INTO city_roads (city_id, road_class, name, geometry)
SELECT 
    c.id AS city_id,
    o.highway AS road_class,
    o.name,
    ST_Multi(ST_CollectionExtract(ST_Intersection(o.way, c.geometry), 2))::GEOMETRY(MULTILINESTRING, 4326) AS geometry
FROM planet_osm_line o
JOIN cities c ON ST_Intersects(o.way, c.geometry)
WHERE o.highway IS NOT NULL;

-- Insert POIs from point data
INSERT INTO city_pois (city_id, category, name, geometry)
SELECT
    c.id AS city_id,
    COALESCE(o.amenity, o.leisure) AS category,
    o.name,
    o.way::GEOMETRY(POINT, 4326) AS geometry
FROM planet_osm_point o
JOIN cities c ON ST_Intersects(o.way, c.geometry)
WHERE o.amenity IN ('hospital','school','police','fire_station','bus_station')
   OR o.leisure IN ('park', 'nature_reserve');

-- Insert POIs from polygon data (taking centroids for simplicity)
INSERT INTO city_pois (city_id, category, name, geometry)
SELECT
    c.id AS city_id,
    COALESCE(o.amenity, o.leisure) AS category,
    o.name,
    ST_Centroid(o.way)::GEOMETRY(POINT, 4326) AS geometry
FROM planet_osm_polygon o
JOIN cities c ON ST_Intersects(o.way, c.geometry)
WHERE o.amenity IN ('hospital','school','police','fire_station','bus_station')
   OR o.leisure IN ('park', 'nature_reserve');

-- Insert Buildings (Extracting only the Polygon parts of intersections)
INSERT INTO city_buildings (city_id, area_m2, geometry)
SELECT 
    c.id AS city_id,
    ST_Area(ST_CollectionExtract(ST_Intersection(o.way, c.geometry), 3)::geography) AS area_m2,
    ST_Multi(ST_CollectionExtract(ST_Intersection(o.way, c.geometry), 3))::GEOMETRY(MULTIPOLYGON, 4326) AS geometry
FROM planet_osm_polygon o
JOIN cities c ON ST_Intersects(o.way, c.geometry)
WHERE o.building IS NOT NULL AND o.building != 'no';

-- 4. Per-city statistics update function
CREATE OR REPLACE FUNCTION update_city_statistics()
RETURNS void AS $$
DECLARE
    city_record RECORD;
    v_road_km FLOAT;
    v_poi_count INT;
    v_building_count INT;
BEGIN
    FOR city_record IN SELECT id FROM cities LOOP
        
        -- Calculate road length in km using geography for accuracy
        SELECT COALESCE(SUM(ST_Length(geometry::geography)) / 1000.0, 0)
        INTO v_road_km
        FROM city_roads WHERE city_id = city_record.id;
        
        -- Count POIs
        SELECT COUNT(*)
        INTO v_poi_count
        FROM city_pois WHERE city_id = city_record.id;
        
        -- Count Buildings
        SELECT COUNT(*)
        INTO v_building_count
        FROM city_buildings WHERE city_id = city_record.id;
        
        -- Update JSONB config column with new stats
        UPDATE cities 
        SET config = jsonb_set(
            jsonb_set(
                jsonb_set(COALESCE(config, '{}'::jsonb), '{road_km}', to_jsonb(v_road_km)),
                '{poi_count}', to_jsonb(v_poi_count)
            ),
            '{building_count}', to_jsonb(v_building_count)
        )
        WHERE id = city_record.id;
        
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Execute the update function
SELECT update_city_statistics();

-- Optional cleanup: Drop raw OSM tables if space is a concern
-- DROP TABLE IF EXISTS planet_osm_line, planet_osm_point, planet_osm_polygon, planet_osm_roads;
