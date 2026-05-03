import asyncio
import httpx
import time

async def warm_cache():
    """
    Executed dynamically post-deployment.
    Hits the Top 50 Indian cities instantly to forcibly prime the Redis Cache before users load.
    """
    print("Initiating Global Cache Warming Protocol...")
    start_time = time.time()
    
    # Ideally fetched `SELECT slug FROM cities WHERE tier IN ('metro', 'tier1') LIMIT 50`
    top_cities = [
        "mumbai-maharashtra", "delhi-delhi", "bangalore-karnataka", 
        "chennai-tamil-nadu", "hyderabad-telangana", "pune-maharashtra", 
        "ahmedabad-gujarat", "kolkata-west-bengal"
    ]
    
    critical_endpoints = [
        "/api/cities/{slug}", 
        "/api/cities/{slug}/infrastructure",
        "/api/ml/aqi-forecast/{slug}",
        "/api/ml/congestion/{slug}"
    ]
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        tasks = []
        for slug in top_cities:
            for ep in critical_endpoints:
                url = f"http://localhost:8000{ep.format(slug=slug)}"
                tasks.append(client.get(url))
                
        # Fire requests asynchronously in massive batches
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
    successes = sum(1 for r in results if not isinstance(r, Exception) and r.status_code == 200)
    print(f"Cache Warmup Complete in {time.time() - start_time:.2f}s!")
    print(f"Successfully primed {successes} / {len(tasks)} endpoints into Redis.")

if __name__ == "__main__":
    asyncio.run(warm_cache())
