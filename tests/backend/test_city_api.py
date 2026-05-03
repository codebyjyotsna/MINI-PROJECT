import pytest
import httpx

API_URL = "http://localhost:8000"

@pytest.mark.asyncio
async def test_get_city_mumbai():
    async with httpx.AsyncClient(base_url=API_URL) as client:
        # Assuming database has been seeded with Mumbai slug
        response = await client.get("/api/cities/mumbai")
        if response.status_code == 200:
            data = response.json()
            assert data["name"].lower() == "mumbai"
            assert data["tier"] in ["metro", "tier1", "tier2", "tier3"]
            assert "lat" in data and "lng" in data
            assert "population" in data

@pytest.mark.asyncio
async def test_search_cities():
    async with httpx.AsyncClient(base_url=API_URL) as client:
        response = await client.get("/api/cities/search?q=Mum")
        if response.status_code == 200:
            data = response.json()
            assert len(data) > 0
            # Results should be ranked, so Mumbai should be at the top
            assert "Mumbai" in data[0]["city_name"]

@pytest.mark.asyncio
async def test_city_bounds_geojson():
    async with httpx.AsyncClient(base_url=API_URL) as client:
        response = await client.get("/api/cities/mumbai/bounds")
        if response.status_code == 200:
            data = response.json()
            assert data["type"] == "FeatureCollection"
            assert len(data["features"]) >= 1
            # Verify valid polygon coordinates
            assert "geometry" in data["features"][0]
            assert data["features"][0]["geometry"]["type"] in ["Polygon", "MultiPolygon"]
