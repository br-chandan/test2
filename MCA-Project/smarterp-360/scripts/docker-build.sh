#!/bin/bash

# SmartERP 360 - Docker Build Script
# Builds Docker images for all services

set -e

REGISTRY=${DOCKER_REGISTRY:-"smarterp360"}
TAG=${VERSION:-"latest"}

echo "🐳 SmartERP 360 Docker Build"
echo "============================"
echo "Registry: $REGISTRY"
echo "Tag: $TAG"
echo ""

# Build services
services=("api-gateway" "auth-service" "procurement-service" "inventory-service" "sales-service" "finance-service" "hr-service" "ai-service")

for service in "${services[@]}"; do
    echo "📦 Building $service..."
    docker build -t "$REGISTRY/$service:$TAG" -f "services/$service/Dockerfile" "services/$service"
    echo "✅ $service built successfully"
    echo ""
done

# Build frontend
echo "📦 Building frontend..."
docker build -t "$REGISTRY/frontend:$TAG" -f "frontend/Dockerfile" "frontend"
echo "✅ frontend built successfully"

echo ""
echo "🎉 All images built successfully!"
echo ""
echo "📋 Built images:"
for service in "${services[@]}"; do
    echo "  - $REGISTRY/$service:$TAG"
done
echo "  - $REGISTRY/frontend:$TAG"

# Optional: Push to registry
if [ "$PUSH" = "true" ]; then
    echo ""
    echo "📤 Pushing images to registry..."
    for service in "${services[@]}"; do
        docker push "$REGISTRY/$service:$TAG"
    done
    docker push "$REGISTRY/frontend:$TAG"
    echo "✅ All images pushed to registry"
fi
