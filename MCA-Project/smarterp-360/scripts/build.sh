#!/bin/bash

# SmartERP 360 - Build Script
# Builds all services and frontend for production

set -e

echo "🏗️  SmartERP 360 Production Build"
echo "================================="

# Build services
echo ""
echo "📦 Building backend services..."

services=("api-gateway" "auth-service" "procurement-service" "inventory-service" "sales-service" "finance-service" "hr-service" "ai-service")

for service in "${services[@]}"; do
    echo "  Building $service..."
    cd "services/$service"
    npm run build
    cd ../..
done

# Build frontend
echo ""
echo "📦 Building frontend..."
cd frontend
npm run build
cd ..

echo ""
echo "✅ Build complete!"
echo ""
echo "📁 Build artifacts:"
echo "  - Services: services/*/dist/"
echo "  - Frontend: frontend/dist/"
