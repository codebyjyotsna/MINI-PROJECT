-- validation_queries.sql
-- India Digital Twin Integrity & Coverage Validation Queries

-- 1. Total cities by state and tier
SELECT 
    s.name AS state,
    c.tier,
    COUNT(c.id) AS total_cities,
    SUM(c.population) AS total_urban_population
FROM cities c
JOIN districts d ON c.district_id = d.id
JOIN states s ON d.state_id = s.id
GROUP BY s.name, c.tier
ORDER BY s.name, c.tier;

-- 2. Cities missing spatial coordinates (lat/lng/geometry)
SELECT 
    c.id, 
    c.name, 
    d.name AS district_name,
    s.name AS state_name 
FROM cities c
JOIN districts d ON c.district_id = d.id
JOIN states s ON d.state_id = s.id
WHERE c.lat IS NULL OR c.lng IS NULL;

-- 3. Cities with Population = 0 (Data gap identification)
SELECT 
    id, 
    name, 
    slug,
    tier
FROM cities 
WHERE population = 0 OR population IS NULL;

-- 4. Duplicate name+state combinations (Integrity check)
SELECT 
    c.name AS city_name, 
    s.name AS state_name, 
    COUNT(*) as duplicate_count,
    ARRAY_AGG(c.slug) AS affected_slugs
FROM cities c
JOIN districts d ON c.district_id = d.id
JOIN states s ON d.state_id = s.id
GROUP BY c.name, s.name
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 5. Data completeness check (Total counts matching requested numbers)
SELECT 
    (SELECT count(*) FROM states) as total_states_uts,
    (SELECT count(*) FROM districts) as total_districts,
    (SELECT count(*) FROM cities) as total_cities;
