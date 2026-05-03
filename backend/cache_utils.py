import json
import functools
import aioredis
from typing import Optional, Callable
from fastapi import Request

redis_client = None

async def init_redis():
    global redis_client
    redis_client = await aioredis.from_url("redis://localhost:6379", decode_responses=True)

def cache_response(ttl_seconds: int = 300, key_prefix: str = "endpoint"):
    """
    FastAPI decorator to cache exact JSON responses in Redis natively.
    Constructs highly deterministic keys formatted as: city:{slug}:{key_prefix}
    """
    def decorator(func: Callable):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            if not redis_client:
                return await func(*args, **kwargs)
                
            # Extract slug dynamically from kwargs or request path
            slug = kwargs.get('slug', 'global')
            cache_key = f"city:{slug}:{key_prefix}"
            
            # 1. Attempt Cache Hit
            cached_data = await redis_client.get(cache_key)
            if cached_data:
                return json.loads(cached_data)
                
            # 2. Cache Miss -> Execute DB/ML Logic
            response = await func(*args, **kwargs)
            
            # 3. Store Result
            await redis_client.setex(cache_key, ttl_seconds, json.dumps(response))
            return response
        return wrapper
    return decorator

async def invalidate_city_cache(slug: str, prefix: Optional[str] = None):
    """
    Triggered exclusively by Kafka consumer events whenever real-world state shifts.
    (e.g., A new High-Severity incident is posted -> instantly invalidates incident cache)
    """
    if not redis_client: return
    
    if prefix:
        pattern = f"city:{slug}:{prefix}"
    else:
        # Nuclear invalidation for massive events
        pattern = f"city:{slug}:*"
        
    # Find all matching keys dynamically and purge
    keys = await redis_client.keys(pattern)
    if keys:
        await redis_client.delete(*keys)
