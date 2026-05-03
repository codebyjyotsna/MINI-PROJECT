# Airflow Setup for India Digital Twin

## 1. Environment Initialization
Ensure you have Apache Airflow (2.8+) running. Install the required dependencies in your Airflow environment:

```bash
pip install -r requirements.txt
```

## 2. Connections & Variables Setup
The DAG relies on dynamic Airflow Variables. Configure these in the **Airflow UI** (Admin -> Variables) or via the Airflow CLI:

### Required Variables:
- `CPCB_API_KEY`: Your real API key from data.gov.in. *(Defaults to 'DEMO_KEY' if unset)*
- `DATABASE_URL`: Your PostGIS connection string. *(e.g., `postgresql://postgres:postgres@localhost:5432/city_twin`)*
- `KAFKA_BROKERS`: Comma-separated list of Kafka broker endpoints. *(e.g., `localhost:9092`)*

**CLI Setup Example:**
```bash
airflow variables set CPCB_API_KEY "your-api-key"
airflow variables set DATABASE_URL "postgresql://postgres:postgres@localhost:5432/city_twin"
airflow variables set KAFKA_BROKERS "localhost:9092"
```

## 3. Running Unit Tests
Validate the India CPCB AQI calculations using pytest before deploying:
```bash
pytest tests/test_aqi.py
```
