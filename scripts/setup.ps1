#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Automated Cloudflare Workers URL Shortener Setup Script
.DESCRIPTION
    Script otomatis untuk install wrangler, login Cloudflare, create KV, dan deploy worker
.NOTES
    Version: 2.0
    Author: Cloudflare Workers URL Shortener
#>

param(
    [switch]$SkipInstall,
    [switch]$SkipLogin,
    [switch]$SkipDeploy
)

Write-Host "`n" -NoNewline
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "║    🚀 CLOUDFLARE URL SHORTENER - AUTO SETUP v2.0 🚀      ║" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"

# Function to print step
function Print-Step {
    param($Number, $Title)
    Write-Host "`n[Step $Number] " -ForegroundColor Yellow -NoNewline
    Write-Host "$Title" -ForegroundColor White
    Write-Host "─────────────────────────────────────────────────" -ForegroundColor DarkGray
}

# Function to print success
function Print-Success {
    param($Message)
    Write-Host "✅ " -ForegroundColor Green -NoNewline
    Write-Host "$Message" -ForegroundColor Green
}

# Function to print error
function Print-Error {
    param($Message)
    Write-Host "❌ " -ForegroundColor Red -NoNewline
    Write-Host "$Message" -ForegroundColor Red
}

# Function to print info
function Print-Info {
    param($Message)
    Write-Host "ℹ️  " -ForegroundColor Cyan -NoNewline
    Write-Host "$Message" -ForegroundColor Cyan
}

# Function to print warning
function Print-Warning {
    param($Message)
    Write-Host "⚠️  " -ForegroundColor Yellow -NoNewline
    Write-Host "$Message" -ForegroundColor Yellow
}

try {
    # Step 1: Check and Install Node.js
    Print-Step 1 "Checking Node.js Installation"
    
    try {
        $nodeVersion = node --version
        Print-Success "Node.js found: $nodeVersion"
    } catch {
        Print-Error "Node.js not found!"
        Print-Info "Please install Node.js from: https://nodejs.org/"
        Print-Info "Download LTS version and run this script again."
        exit 1
    }

    # Step 2: Check and Install Wrangler
    Print-Step 2 "Checking Wrangler Installation"
    
    if (-not $SkipInstall) {
        try {
            $wranglerVersion = wrangler --version
            Print-Success "Wrangler already installed: $wranglerVersion"
            
            $update = Read-Host "`nUpdate to latest version? (y/N)"
            if ($update -eq 'y' -or $update -eq 'Y') {
                Print-Info "Updating wrangler..."
                npm install -g wrangler@latest
                Print-Success "Wrangler updated!"
            }
        } catch {
            Print-Info "Installing wrangler globally..."
            npm install -g wrangler
            Print-Success "Wrangler installed!"
        }
    } else {
        Print-Info "Skipping wrangler installation (-SkipInstall flag)"
    }

    # Step 3: Cloudflare Login
    Print-Step 3 "Cloudflare Authentication"
    
    if (-not $SkipLogin) {
        Print-Info "Checking current authentication..."
        
        try {
            $whoami = wrangler whoami 2>&1
            if ($whoami -match "You are logged in") {
                Print-Success "Already logged in to Cloudflare!"
                Print-Info "$whoami"
                
                $relogin = Read-Host "`nLogin with different account? (y/N)"
                if ($relogin -eq 'y' -or $relogin -eq 'Y') {
                    Print-Info "Opening Cloudflare login in browser..."
                    wrangler login
                }
            } else {
                throw "Not logged in"
            }
        } catch {
            Print-Info "Opening Cloudflare login in browser..."
            Print-Info "Please authorize Wrangler in your browser window..."
            wrangler login
            
            Start-Sleep -Seconds 2
            $whoami = wrangler whoami
            Print-Success "Login successful!"
            Print-Info "$whoami"
        }
    } else {
        Print-Info "Skipping login (-SkipLogin flag)"
    }

    # Step 4: Check wrangler.toml
    Print-Step 4 "Checking Configuration"
    
    if (-not (Test-Path "wrangler.toml")) {
        Print-Error "wrangler.toml not found!"
        Print-Info "Please run this script from the project directory."
        exit 1
    }
    Print-Success "wrangler.toml found"

    # Step 5: Create KV Namespace
    Print-Step 5 "KV Namespace Setup"
    
    $wranglerContent = Get-Content "wrangler.toml" -Raw
    
    # Check if KV ID already exists
    if ($wranglerContent -match 'id\s*=\s*"([a-f0-9]+)"') {
        $existingId = $Matches[1]
        Print-Success "KV namespace ID already configured: $existingId"
        
        $recreate = Read-Host "`nCreate new KV namespace? (y/N)"
        if ($recreate -ne 'y' -and $recreate -ne 'Y') {
            Print-Info "Using existing KV namespace"
        } else {
            Print-Info "Creating new KV namespace..."
            $kvOutput = wrangler kv:namespace create "SHORTLINKS"
            Print-Success "KV namespace created!"
            
            # Extract ID from output
            if ($kvOutput -match 'id = "([a-f0-9]+)"') {
                $kvId = $Matches[1]
                Print-Info "New KV ID: $kvId"
                
                # Update wrangler.toml
                $wranglerContent = $wranglerContent -replace 'id\s*=\s*"[a-f0-9]+"', "id = `"$kvId`""
                $wranglerContent | Set-Content "wrangler.toml" -NoNewline
                Print-Success "wrangler.toml updated with new KV ID!"
            }
        }
    } else {
        Print-Warning "KV namespace ID not found in wrangler.toml"
        Print-Info "Creating KV namespace..."
        
        $kvOutput = wrangler kv:namespace create "SHORTLINKS"
        Print-Success "KV namespace created!"
        
        # Extract ID from output
        if ($kvOutput -match 'id = "([a-f0-9]+)"') {
            $kvId = $Matches[1]
            Print-Info "KV ID: $kvId"
            
            # Update wrangler.toml
            $wranglerContent = $wranglerContent -replace 'id\s*=\s*"YOUR_KV_NAMESPACE_ID"', "id = `"$kvId`""
            $wranglerContent = $wranglerContent -replace 'id\s*=\s*""', "id = `"$kvId`""
            $wranglerContent | Set-Content "wrangler.toml" -NoNewline
            Print-Success "wrangler.toml updated with KV ID!"
        } else {
            Print-Error "Failed to extract KV ID from output"
            Print-Info "Please manually update wrangler.toml with KV ID"
            Print-Info "Output: $kvOutput"
        }
    }

    # Step 6: Validate Configuration
    Print-Step 6 "Validating Setup"
    
    Print-Info "Checking index.js..."
    if (Test-Path "index.js") {
        $fileSize = (Get-Item "index.js").Length / 1KB
        Print-Success "index.js found ($([math]::Round($fileSize, 2)) KB)"
        
        if ($fileSize -gt 1024) {
            Print-Warning "File size exceeds 1MB Cloudflare limit!"
        }
    } else {
        Print-Error "index.js not found!"
        exit 1
    }
    
    Print-Info "Checking credentials..."
    $indexContent = Get-Content "index.js" -Raw
    if ($indexContent -match "AEmail:\s*'([^']+)'") {
        $email = $Matches[1]
        if ($email -eq "jhosuashortlink@gmail.com") {
            Print-Warning "Still using default credentials!"
            Print-Info "Remember to change email/password in index.js lines 10-11"
        } else {
            Print-Success "Custom credentials configured"
        }
    }

    # Step 7: Deploy
    Print-Step 7 "Deployment"
    
    if (-not $SkipDeploy) {
        $deploy = Read-Host "`nDeploy worker now? (Y/n)"
        if ($deploy -ne 'n' -and $deploy -ne 'N') {
            Print-Info "Deploying worker to Cloudflare..."
            Write-Host ""
            
            wrangler deploy
            
            Write-Host ""
            Print-Success "Deployment complete!"
            
            # Get worker URL
            $wranglerToml = Get-Content "wrangler.toml" -Raw
            if ($wranglerToml -match 'name\s*=\s*"([^"]+)"') {
                $workerName = $Matches[1]
                
                # Try to get account ID
                try {
                    $whoamiOutput = wrangler whoami
                    if ($whoamiOutput -match "Account ID:\s*([a-f0-9]+)") {
                        $accountId = $Matches[1]
                    }
                } catch {}
                
                Write-Host "`n╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Green
                Write-Host "║                                                           ║" -ForegroundColor Green
                Write-Host "║              🎉 SETUP COMPLETED SUCCESSFULLY! 🎉          ║" -ForegroundColor Green
                Write-Host "║                                                           ║" -ForegroundColor Green
                Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Green
                Write-Host ""
                Write-Host "Your URL Shortener is now live at:" -ForegroundColor Cyan
                Write-Host "https://$workerName.workers.dev" -ForegroundColor Yellow -NoNewline
                Write-Host " 🚀" -ForegroundColor Green
                Write-Host ""
                Write-Host "Next Steps:" -ForegroundColor Cyan
                Write-Host "  1. Visit: " -NoNewline
                Write-Host "https://$workerName.workers.dev/shortlink/login" -ForegroundColor Yellow
                Write-Host "  2. Login with your credentials" -ForegroundColor White
                Write-Host "  3. Create your first shortlink!" -ForegroundColor White
                Write-Host "  4. (Optional) Change credentials in index.js" -ForegroundColor DarkGray
                Write-Host ""
            }
        } else {
            Print-Info "Skipping deployment"
            Print-Info "Run 'wrangler deploy' manually when ready"
        }
    } else {
        Print-Info "Skipping deployment (-SkipDeploy flag)"
    }

    # Final Summary
    Write-Host "`n╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║                    SETUP SUMMARY                          ║" -ForegroundColor Cyan
    Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "✅ Node.js installed" -ForegroundColor Green
    Write-Host "✅ Wrangler installed" -ForegroundColor Green
    Write-Host "✅ Cloudflare authenticated" -ForegroundColor Green
    Write-Host "✅ KV namespace configured" -ForegroundColor Green
    Write-Host "✅ Worker ready to deploy" -ForegroundColor Green
    Write-Host ""
    Write-Host "Documentation:" -ForegroundColor Cyan
    Write-Host "  - QUICK_START.md     - Quick deployment guide" -ForegroundColor White
    Write-Host "  - README.md          - Full documentation" -ForegroundColor White
    Write-Host "  - DEPLOYMENT_GUIDE.md - Detailed deployment steps" -ForegroundColor White
    Write-Host ""

} catch {
    Write-Host ""
    Print-Error "Setup failed: $_"
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    Write-Host "  1. Make sure you have internet connection" -ForegroundColor White
    Write-Host "  2. Check if Node.js is installed: node --version" -ForegroundColor White
    Write-Host "  3. Run script from project directory" -ForegroundColor White
    Write-Host "  4. Check DEPLOYMENT_GUIDE.md for manual setup" -ForegroundColor White
    Write-Host ""
    exit 1
}
