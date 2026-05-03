import os
import csv
import json
import asyncio
import asyncpg
import urllib.request
import re

DB_URI = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/city_twin")

def download_file(url, filepath):
    if not os.path.exists(filepath):
        print(f"Downloading {url} to {filepath}...")
        try:
            # Setting a User-Agent to bypass basic blocks
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req) as response, open(filepath, 'wb') as out_file:
                out_file.write(response.read())
        except Exception as e:
            print(f"Failed to download {url}: {e}")
            return False
    return True

def generate_slug(name, state):
    base = re.sub(r'[^a-z0-9]+', '-', str(name).lower()).strip('-')
    state_code = re.sub(r'[^a-z0-9]+', '-', str(state).lower()).strip('-')
    return f"{base}-{state_code}"

def compute_tier(pop):
    try:
        pop = int(float(pop)) if pop else 0
    except:
        pop = 0
        
    if pop > 4000000: return 'metro'
    if pop > 1000000: return 'tier1'
    if pop > 100000: return 'tier2'
    return 'tier3'

async def main():
    os.makedirs("data", exist_ok=True)
    
    # 1 & 2. Data Sources Download
    # Datameet robust mirror for India districts GeoJSON
    district_geojson_url = "https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson"
    download_file(district_geojson_url, "data/districts.geojson")
    
    # Simplemaps IN Cities (using raw github mirror for stability if direct block)
    simplemaps_url = "https://simplemaps.com/static/data/country-cities/in/in.csv"
    download_file(simplemaps_url, "data/in.csv")
    
    print("Connecting to Database...")
    try:
        conn = await asyncpg.connect(DB_URI)
    except Exception as e:
        print(f"DB Connection failed: {e}")
        return

    unmatched = []
    
    print("Phase 1: Upserting States & Districts geometries...")
    if os.path.exists("data/districts.geojson"):
        with open("data/districts.geojson", "r", encoding="utf-8") as f:
            try:
                data = json.load(f)
            except Exception as e:
                print(f"Invalid GeoJSON: {e}")
                data = {}
                
        features = data.get("features", [])
        for feature in features:
            props = feature.get("properties", {})
            state_name = props.get("NAME_1", "Unknown")
            district_name = props.get("NAME_2", "Unknown")
            geom = json.dumps(feature.get("geometry"))
            
            if not geom or geom == 'null': continue
            
            # Fetch/Insert State safely without explicit schema unique constraints
            state_id = await conn.fetchval("SELECT id FROM states WHERE name = $1", state_name)
            if not state_id:
                state_id = await conn.fetchval(
                    "INSERT INTO states (name, code) VALUES ($1, $2) RETURNING id", 
                    state_name, state_name[:3].upper()
                )
                
            # Fetch/Insert District
            district_id = await conn.fetchval("SELECT id FROM districts WHERE name = $1 AND state_id = $2", district_name, state_id)
            if not district_id:
                try:
                    await conn.execute("""
                        INSERT INTO districts (state_id, name, geometry)
                        VALUES ($1, $2, ST_Multi(ST_GeomFromGeoJSON($3)))
                    """, state_id, district_name, geom)
                except Exception as e:
                    print(f"Failed to insert geometry for {district_name}: {e}")
            
    print("Phase 2: Geocoding & Upserting 4000+ Cities...")
    if os.path.exists("data/in.csv"):
        with open("data/in.csv", "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                name = row.get("city", "")
                state = row.get("admin_name", "")
                pop = row.get("population", "")
                lat = row.get("lat", "")
                lng = row.get("lng", "")
                
                if not name or not lat or not lng: continue
                
                try:
                    pop_int = int(float(pop)) if pop else 0
                except:
                    pop_int = 0
                
                # Filter strictly for Census ULB equivalent population
                if pop_int < 10000:
                    continue
                    
                lat_f, lng_f = float(lat), float(lng)
                slug = generate_slug(name, state)
                tier = compute_tier(pop_int)
                
                # Configure Layer availability matrix logically
                config = {
                    "available_layers": ["roads", "buildings", "wards", "pois", "sensors", "transit", "aqi", "weather"] if tier == 'metro' 
                    else ["roads", "buildings", "wards", "pois", "aqi", "weather"] if tier == 'tier1'
                    else ["roads", "wards", "weather"] if tier == 'tier2'
                    else ["roads", "weather"]
                }
                
                # Spatial assignment query (Geocoding point within District polygons)
                district_id = await conn.fetchval("""
                    SELECT id FROM districts 
                    WHERE ST_Within(ST_SetSRID(ST_MakePoint($1, $2), 4326), geometry)
                    LIMIT 1
                """, lng_f, lat_f)
                
                if not district_id:
                    unmatched.append({
                        "city": name, "state": state, "lat": lat_f, "lng": lng_f, 
                        "reason": "Failed ST_Within spatial district assignment"
                    })
                    continue
                    
                try:
                    await conn.execute("""
                        INSERT INTO cities (district_id, name, slug, population, lat, lng, tier, config)
                        VALUES ($1, $2, $3, $4, $5, $6, $7::city_tier, $8)
                        ON CONFLICT (slug) DO UPDATE SET 
                        population = EXCLUDED.population,
                        tier = EXCLUDED.tier,
                        config = EXCLUDED.config
                    """, district_id, name, slug, pop_int, lat_f, lng_f, tier, json.dumps(config))
                except Exception as e:
                    unmatched.append({"city": name, "state": state, "lat": lat_f, "lng": lng_f, "reason": str(e)})

    # Log unresolved spatial entities
    if unmatched:
        with open("unmatched.csv", "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=["city", "state", "lat", "lng", "reason"])
            writer.writeheader()
            writer.writerows(unmatched)
        print(f"Logged {len(unmatched)} unresolvable cities natively to unmatched.csv")

    await conn.close()
    print("India Digital Twin Bulk Ingestion Pipeline Completed Successfully.")

if __name__ == "__main__":
    asyncio.run(main())
