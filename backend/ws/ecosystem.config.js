module.exports = {
  apps: [{
    name: "city-twin-ws-cluster",
    script: "./server.js",
    
    // Cluster Mode Initialization
    instances: "max", // Automatically utilizes all available vCPUs on the t3.large instance (2 vCPUs)
    exec_mode: "cluster",
    
    // High-Availability Recovery
    max_memory_restart: "1G", // Restarts process instantly if memory leaks exceed 1GB
    autorestart: true,
    watch: false,
    
    // Production Variables
    env_production: {
      NODE_ENV: "production",
      PORT: 8080,
      KAFKA_BROKERS: "b-1.city-twin-kafka.xxxx.c2.kafka.ap-south-1.amazonaws.com:9092",
      KAFKA_CONSUMER_GROUP: "ws-prod-cluster-group",
      REDIS_URL: "redis://city-twin-cache.xxxx.0001.aps1.cache.amazonaws.com:6379"
    },

    // Centralized Logging
    error_file: "/var/log/pm2/ws-error.log",
    out_file: "/var/log/pm2/ws-out.log",
    merge_logs: true,
    time: true
  }]
}
