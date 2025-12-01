#!/bin/bash

# SmartERP 360 - Development Setup Script
# This script sets up the development environment

set -e

echo "🚀 SmartERP 360 Development Setup"
echo "=================================="

# Check prerequisites
echo "📋 Checking prerequisites..."

command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "⚠️  Docker is not installed. You'll need it for databases."; }
command -v docker-compose >/dev/null 2>&1 || { echo "⚠️  Docker Compose is not installed."; }

echo "✅ Prerequisites check complete"

# Install root dependencies
echo ""
echo "📦 Installing root dependencies..."
npm install

# Install service dependencies
echo ""
echo "📦 Installing service dependencies..."

services=("api-gateway" "auth-service" "procurement-service" "inventory-service" "sales-service" "finance-service" "hr-service" "ai-service")

for service in "${services[@]}"; do
    echo "  Installing $service dependencies..."
    cd "services/$service"
    npm install
    cd ../..
done

# Install frontend dependencies
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Copy environment files
echo ""
echo "📝 Setting up environment files..."

if [ ! -f .env ]; then
    cp .env.example .env
    echo "  Created .env from .env.example"
else
    echo "  .env already exists, skipping..."
fi

# Start databases with Docker
echo ""
echo "🐳 Starting databases with Docker..."
docker-compose up -d mongodb postgres redis zookeeper kafka

# Wait for databases to be ready
echo ""
echo "⏳ Waiting for databases to be ready..."
sleep 10

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "📚 Quick Start:"
echo "  - Start all services: npm run dev"
echo "  - Start frontend: cd frontend && npm run dev"
echo "  - View API docs: http://localhost:3000/api/docs"
echo ""
echo "🔗 Service URLs:"
echo "  - API Gateway:  http://localhost:3000"
echo "  - Frontend:     http://localhost:5173"
echo "  - MongoDB:      localhost:27017"
echo "  - PostgreSQL:   localhost:5432"
echo "  - Redis:        localhost:6379"
echo "  - Kafka:        localhost:9092"
