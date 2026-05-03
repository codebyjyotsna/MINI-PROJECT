#!/bin/bash

# ====================================================================
# India Digital Twin - OSM Data Import Script
# ====================================================================
# HARDWARE / RESOURCE REQUIREMENTS:
# - Disk Space: ~1.5 GB for PBF + ~15 GB for PostGIS extraction & tables
# - RAM: At least 8-16 GB (osm2pgsql is configured to use 4GB cache)
# ====================================================================

set -e

DB_NAME="city_twin"
DB_HOST="localhost"
PBF_URL="https://download.geofabrik.de/asia/india-latest.osm.pbf"
PBF_FILE="india-latest.osm.pbf"
STYLE_FILE="india.style"
SQL_FILE="004_osm_post_process.sql"

echo "========================================================="
echo " Starting OpenStreetMap Import for India Digital Twin    "
echo "========================================================="

# 1. Download India PBF
if [ ! -f "$PBF_FILE" ]; then
    echo "[1/4] Downloading India OSM data (est. 1.3 GB)..."
    # Using wget to download, -c continues an interrupted download
    wget -c "$PBF_URL" -O "$PBF_FILE"
else
    echo "[1/4] PBF file '$PBF_FILE' already exists. Skipping download."
fi

# 2. Check for required files
if [ ! -f "$STYLE_FILE" ]; then
    echo "Error: Style file '$STYLE_FILE' not found."
    exit 1
fi

if [ ! -f "$SQL_FILE" ]; then
    echo "Error: Post-processing SQL file '$SQL_FILE' not found."
    exit 1
fi

echo "[2/4] Verifying PostGIS connection to database: $DB_NAME"
# Attempt to connect to check if the DB is running
psql -h "$DB_HOST" -d "$DB_NAME" -c "SELECT 1;" > /dev/null

# 3. Import data into PostGIS
echo "[3/4] Importing data into PostGIS using osm2pgsql (This will take a while)..."
# osm2pgsql flags explained:
# -c: Create new tables (overwrites existing planet_osm_*)
# -d: Database name
# -H: Database Host
# --slim: Keep data in DB during import (required for large imports and updates)
# --hstore: Store any extra tags not in the .style file in an hstore column
# -S: Path to custom style file
# -C: Cache size in MB (4000 = 4GB)
# -l: Use lat/lon (EPSG:4326) instead of the default Spherical Mercator (3857)
osm2pgsql -c -d "$DB_NAME" -H "$DB_HOST" --slim --hstore -S "$STYLE_FILE" -C 4000 -l "$PBF_FILE"

# 4. Post-process and extract city-specific data
echo "[4/4] Running Post-Processing SQL (Spatial Joins and Statistics)..."
psql -h "$DB_HOST" -d "$DB_NAME" -f "$SQL_FILE"

echo "========================================================="
echo " Import and Post-Processing Completed Successfully!      "
echo "========================================================="
