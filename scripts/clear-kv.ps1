# Script to clear all KV data
Write-Host "Clearing all KV data..." -ForegroundColor Yellow

# Get all keys
$keys = wrangler kv key list --namespace-id=6446bc3090ff4703bc62693709af3123 | ConvertFrom-Json

if ($keys.Count -eq 0) {
    Write-Host "No keys found in KV" -ForegroundColor Green
} else {
    Write-Host "Found $($keys.Count) keys, deleting..." -ForegroundColor Cyan
    
    foreach ($key in $keys) {
        Write-Host "Deleting: $($key.name)" -ForegroundColor Gray
        wrangler kv key delete --namespace-id=6446bc3090ff4703bc62693709af3123 $key.name
    }
    
    Write-Host "All keys deleted!" -ForegroundColor Green
}
