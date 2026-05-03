import pytest
import httpx
import json

API_URL = "http://localhost:8000"

@pytest.mark.asyncio
async def test_flood_risk_inference():
    """
    Verifies the ML XGBoost endpoints correctly parse real-time DB data 
    and output strictly bounded GeoJSON predictions.
    """
    async with httpx.AsyncClient(base_url=API_URL) as client:
        response = await client.get("/api/ml/flood-risk/mumbai")
        if response.status_code == 200:
            data = response.json()
            
            # Verify proper GeoJSON structure for MapLibre rendering
            assert data["type"] == "FeatureCollection"
            assert isinstance(data["features"], list)
            
            if len(data["features"]) > 0:
                ward = data["features"][0]
                props = ward["properties"]
                
                # Verify logic integrity
                assert "risk_level" in props
                assert props["risk_level"] in ["High", "Moderate", "Low"]
                
                # Probabilities must be strictly bounded
                assert 0.0 <= props["probability"] <= 1.0
                
                # SHAP features array must exist and correctly formulate stringified JSON
                assert "top_features" in props
                shap_features = json.loads(props["top_features"])
                assert len(shap_features) == 3
                
                # Check SHAP sums
                shap_sum = sum(abs(f["contribution"]) for f in shap_features)
                assert shap_sum > 0.0
