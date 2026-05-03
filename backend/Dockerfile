FROM python:3.11-slim

# Install uv for blazingly fast dependency resolution
RUN pip install uv

WORKDIR /app

# Copy requirements and install system-wide via uv
COPY requirements.txt .
RUN uv pip install --system -r requirements.txt

# Mount local code at runtime, but copy as fallback
COPY . .

# Run with Uvicorn utilizing hot reload
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
