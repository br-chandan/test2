#!/bin/bash

# SmartERP 360 - Kubernetes Deployment Script

set -e

NAMESPACE=${K8S_NAMESPACE:-"smarterp"}

echo "☸️  SmartERP 360 Kubernetes Deployment"
echo "======================================"
echo "Namespace: $NAMESPACE"
echo ""

# Create namespace
echo "📁 Creating namespace..."
kubectl apply -f k8s/namespace.yaml

# Apply ConfigMap and Secrets
echo "🔧 Applying configuration..."
kubectl apply -f k8s/configmap.yaml

# Deploy databases
echo "🗄️  Deploying databases..."
kubectl apply -f k8s/databases.yaml

# Wait for databases to be ready
echo "⏳ Waiting for databases to be ready..."
kubectl wait --for=condition=ready pod -l app=mongodb -n $NAMESPACE --timeout=120s || true
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=120s || true
kubectl wait --for=condition=ready pod -l app=redis -n $NAMESPACE --timeout=60s || true

# Deploy services
echo "🚀 Deploying application services..."
kubectl apply -f k8s/services.yaml

# Apply Ingress
echo "🌐 Configuring ingress..."
kubectl apply -f k8s/ingress.yaml

# Wait for deployments
echo "⏳ Waiting for deployments to be ready..."
kubectl rollout status deployment/api-gateway -n $NAMESPACE
kubectl rollout status deployment/frontend -n $NAMESPACE

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Deployment status:"
kubectl get pods -n $NAMESPACE
echo ""
echo "🔗 Services:"
kubectl get services -n $NAMESPACE
