#!/bin/bash
# Clear all KV data - Linux/Mac version

set -e

echo "🗑️  Clear KV Data Script"
echo "========================"
echo ""

# Get KV namespace ID from wrangler.toml
kv_id=$(grep 'id = ' wrangler.toml | head -1 | grep -oP 'id = "\K[^"]+')

if [ -z "$kv_id" ]; then
    echo "❌ KV namespace ID not found in wrangler.toml"
    read -p "Enter KV namespace ID: " kv_id
fi

echo "📦 KV Namespace: $kv_id"
echo ""

# Get all keys
echo "📋 Fetching all keys..."
keys=$(wrangler kv key list --namespace-id="$kv_id" --output json 2>/dev/null || echo "[]")

key_count=$(echo "$keys" | jq 'length')

if [ "$key_count" -eq 0 ]; then
    echo "✅ No keys found in KV"
    exit 0
fi

echo "Found $key_count keys"
echo ""

# Confirm deletion
read -p "⚠️  Delete all $key_count keys? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "❌ Cancelled"
    exit 0
fi

echo ""
echo "🗑️  Deleting keys..."

# Delete each key
echo "$keys" | jq -r '.[].name' | while read -r key_name; do
    echo "  Deleting: $key_name"
    wrangler kv key delete --namespace-id="$kv_id" "$key_name" 2>/dev/null || true
done

echo ""
echo "✅ All keys deleted!"
echo ""
