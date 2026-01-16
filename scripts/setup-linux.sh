#!/bin/bash
# Setup script untuk Linux/Mac
# URL Shortener Cloudflare Worker

set -e

echo "🚀 URL Shortener Setup Script"
echo "================================"
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler not found!"
    echo "📦 Installing wrangler..."
    npm install -g wrangler
fi

echo "✅ Wrangler version: $(wrangler --version)"
echo ""

# Login to Cloudflare
echo "🔐 Login to Cloudflare..."
read -p "Already logged in? (y/n): " logged_in
if [ "$logged_in" != "y" ]; then
    wrangler login
fi

echo ""
echo "📝 Worker Configuration"
read -p "Enter worker name (default: url-shortener): " worker_name
worker_name=${worker_name:-url-shortener}

# Create KV namespace
echo ""
echo "🗄️  Creating KV namespace..."
kv_output=$(wrangler kv namespace create SHORTLINKS 2>&1)
kv_id=$(echo "$kv_output" | grep -oP 'id = "\K[^"]+' || echo "")

if [ -z "$kv_id" ]; then
    echo "❌ Failed to create KV namespace"
    echo "Output: $kv_output"
    read -p "Enter KV namespace ID manually: " kv_id
fi

echo "✅ KV Namespace ID: $kv_id"

# Update wrangler.toml
echo ""
echo "📝 Updating wrangler.toml..."
cat > wrangler.toml << EOF
name = "$worker_name"
main = "index.js"
compatibility_date = "2024-01-01"

[[kv_namespaces]]
binding = "SHORTLINKS"
id = "$kv_id"
EOF

echo "✅ wrangler.toml created"

# Deploy
echo ""
read -p "Deploy now? (y/n): " deploy_now
if [ "$deploy_now" = "y" ]; then
    echo "🚀 Deploying worker..."
    wrangler deploy
    echo ""
    echo "✅ Deployment successful!"
    echo ""
    echo "📱 Your URL Shortener:"
    echo "   https://$worker_name.YOUR-SUBDOMAIN.workers.dev"
    echo ""
    echo "🔑 Login credentials:"
    echo "   Email: jhosuashortlink@gmail.com"
    echo "   Password: ShortLinkByJhosua"
    echo ""
    echo "📊 Access dashboard:"
    echo "   https://$worker_name.YOUR-SUBDOMAIN.workers.dev/shortlink/login"
fi

echo ""
echo "✨ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Visit dashboard and login"
echo "2. Create your first shortlink"
echo "3. (Optional) Setup custom domain - see CUSTOM-DOMAIN.md"
echo ""
