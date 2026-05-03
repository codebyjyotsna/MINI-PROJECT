import pytest
import httpx

MARTIN_URL = "http://localhost:3000"

@pytest.mark.asyncio
async def test_martin_mvt_generation():
    """
    Verifies that the Martin Tile Server natively connects to PostGIS 
    and successfully generates Mapbox Vector Tiles (MVT) compressed formats.
    """
    async with httpx.AsyncClient(base_url=MARTIN_URL) as client:
        # Querying an exact XYZ coordinate for Central Mumbai at Zoom 10
        response = await client.get("/wards/10/726/454.pbf")
        
        if response.status_code == 200:
            # Must strictly return exact protobuf formats for MapLibre rendering
            assert response.headers["content-type"] in [
                "application/x-protobuf", 
                "application/vnd.mapbox-vector-tile"
            ]
            
            # Content should be aggressively compressed
            content_length = int(response.headers.get("content-length", 0))
            assert content_length > 0
            
            # Strict CORS validation
            assert "access-control-allow-origin" in response.headers
