from locust import HttpUser, task, between, events
import socketio
import time
import random

cities = [
    "mumbai-maharashtra", "delhi-delhi", "bangalore-karnataka", 
    "chennai-tamil-nadu", "hyderabad-telangana", "pune-maharashtra", 
    "ahmedabad-gujarat", "kolkata-west-bengal"
]

class CityTwinUser(HttpUser):
    # Simulates active user clicking around randomly every 2 to 5 seconds
    wait_time = between(2, 5)
    
    def on_start(self):
        """Executed dynamically when each of the 100+ concurrent workers spins up"""
        self.city = random.choice(cities)
        self.sio = socketio.Client()
        
        start_timer = time.time()
        try:
            # 1. Measure WebSocket Connection Latency
            self.sio.connect("http://localhost:8080")
            events.request.fire(
                request_type="WebSocket",
                name="connect",
                response_time=(time.time() - start_timer) * 1000,
                response_length=0,
                exception=None,
            )
            
            # 2. Subscribe user to their random dedicated city room
            self.sio.emit("subscribe", [self.city])
            
            # 3. Setup background listener measuring event payload latency
            @self.sio.on('aqi:update')
            def on_aqi(data):
                # Calculate latency from server timestamp to local client receipt
                if 'timestamp' in data:
                    latency = (time.time() - data['timestamp']) * 1000
                    events.request.fire("WebSocket", "aqi_message_latency", latency, len(str(data)), None)
                
        except Exception as e:
            events.request.fire("WebSocket", "connect", (time.time() - start_timer) * 1000, 0, e)

    def on_stop(self):
        """Cleanup logic when the load test concludes"""
        if self.sio.connected:
            self.sio.disconnect()

    @task(4)
    def load_dashboard_core_api(self):
        """Heavily hits the static high-performance core datasets"""
        self.client.get(f"/api/cities/{self.city}", name="/api/cities/{slug}")
        
    @task(3)
    def load_ml_inference(self):
        """Stresses the Redis Cache layer using the expensive ML outputs"""
        self.client.get(f"/api/ml/aqi-forecast/{self.city}", name="/api/ml/aqi-forecast")
        self.client.get(f"/api/ml/civic/flood/{self.city}", name="/api/ml/civic/flood")
        
    @task(1)
    def load_heavy_spatial_incidents(self):
        """Executes complex PostGIS spatial bounding requests sparsely"""
        self.client.get(f"/api/cities/{self.city}/complaints", name="/api/cities/{slug}/complaints")
