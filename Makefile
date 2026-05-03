.PHONY: up down seed osm-import

up:
	docker-compose up -d

down:
	docker-compose down

seed:
	@echo "Running database schema and seed migrations..."
	docker-compose exec -T postgres psql -U postgres -d city_twin -f /scripts/001_create_schema.sql
	docker-compose exec -T postgres psql -U postgres -d city_twin -f /scripts/002_indexes.sql
	docker-compose exec -T postgres psql -U postgres -d city_twin -f /scripts/003_seed_cities.sql
	@echo "Seeding completed successfully!"

osm-import:
	@echo "Starting OSM Data Import..."
	bash import_osm.sh
