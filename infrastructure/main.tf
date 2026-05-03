provider "aws" {
  region = "ap-south-1" # Mumbai Deployment Region
}

# -----------------------------------------------------
# Managed Databases & Streaming
# -----------------------------------------------------

# RDS PostgreSQL 15 (PostGIS compatible)
resource "aws_db_instance" "postgres" {
  identifier           = "city-twin-db"
  engine               = "postgres"
  engine_version       = "15.4"
  instance_class       = "db.t3.medium"
  allocated_storage    = 100
  storage_type         = "gp3"
  username             = "cityadmin"
  password             = var.db_password
  publicly_accessible  = false
  skip_final_snapshot  = true
  vpc_security_group_ids = [aws_security_group.db_sg.id]
}

# ElastiCache Redis 7 (Cache Layer)
resource "aws_elasticache_cluster" "redis" {
  cluster_id           = "city-twin-cache"
  engine               = "redis"
  node_type            = "cache.t3.micro"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  port                 = 6379
}

# MSK Kafka (Streaming Bus)
resource "aws_msk_cluster" "kafka" {
  cluster_name           = "city-twin-kafka"
  kafka_version          = "3.4.0"
  number_of_broker_nodes = 2
  broker_node_group_info {
    instance_type = "kafka.t3.small"
    client_subnets = var.private_subnets
    security_groups = [aws_security_group.kafka_sg.id]
  }
}

# -----------------------------------------------------
# EC2 Compute Nodes
# -----------------------------------------------------

# 1. Core API (FastAPI)
resource "aws_instance" "fastapi" {
  ami           = data.aws_ami.amazon_linux_2023.id
  instance_type = "t3.xlarge"
  vpc_security_group_ids = [aws_security_group.api_sg.id]
  tags = { Name = "CityTwin-FastAPI-Core" }
}

# 2. WebSocket Server (Node.js pm2)
resource "aws_instance" "websocket" {
  ami           = data.aws_ami.amazon_linux_2023.id
  instance_type = "t3.large"
  tags = { Name = "CityTwin-WebSocket-Server" }
}

# 3. Martin Tile Server
resource "aws_instance" "martin_tiles" {
  ami           = data.aws_ami.amazon_linux_2023.id
  instance_type = "t3.small"
  tags = { Name = "CityTwin-Martin-Tiles" }
}

# 4. Airflow Data Ingestion Node
resource "aws_instance" "airflow" {
  ami           = data.aws_ami.amazon_linux_2023.id
  instance_type = "t3.medium"
  tags = { Name = "CityTwin-Airflow-Scheduler" }
}

# -----------------------------------------------------
# CDN & Storage (Static Assets & Map Tiles)
# -----------------------------------------------------
resource "aws_s3_bucket" "tiles" {
  bucket = "india-city-twin-tiles-prod"
}

resource "aws_cloudfront_distribution" "cdn" {
  origin {
    domain_name = aws_s3_bucket.tiles.bucket_regional_domain_name
    origin_id   = "S3-StaticTiles"
  }
  enabled = true
  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "S3-StaticTiles"
    viewer_protocol_policy = "redirect-to-https"
    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }
  }
  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

# -----------------------------------------------------
# CloudWatch Alarms
# -----------------------------------------------------
resource "aws_cloudwatch_metric_alarm" "api_latency" {
  alarm_name          = "CityTwin-API-HighLatency"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "TargetResponseTime"
  namespace           = "AWS/ApplicationELB"
  period              = "60"
  statistic           = "Average"
  threshold           = "0.5" # 500ms
  alarm_description   = "API latency exceeded 500ms for 2 consecutive minutes."
  alarm_actions       = [var.sns_pagerduty_arn]
}

resource "aws_cloudwatch_metric_alarm" "kafka_lag" {
  alarm_name          = "CityTwin-Kafka-HighLag"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "3"
  metric_name         = "MaxOffsetLag"
  namespace           = "AWS/Kafka"
  period              = "60"
  statistic           = "Maximum"
  threshold           = "1000"
  alarm_description   = "WebSocket consumers are lagging behind real-time Kafka topics > 1000 messages."
  alarm_actions       = [var.sns_pagerduty_arn]
}
