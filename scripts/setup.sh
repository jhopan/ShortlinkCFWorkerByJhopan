#!/bin/bash

# Cloudflare Workers URL Shortener - Automated Setup Script
# Version: 2.0
# Platform: Linux/macOS

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Flags
SKIP_INSTALL=false
SKIP_LOGIN=false
SKIP_DEPLOY=false

# Parse arguments
while [[ "$#" -gt 0 ]]; do
    case $1 in
        --skip-install) SKIP_INSTALL=true ;;
        --skip-login) SKIP_LOGIN=true ;;
        --skip-deploy) SKIP_DEPLOY=true ;;
        *) echo "Unknown parameter: $1"; exit 1 ;;
    esac
    shift
done

# Print functions
print_header() {
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║                                                           ║${NC}"
    echo -e "${CYAN}║    🚀 CLOUDFLARE URL SHORTENER - AUTO SETUP v2.0 🚀      ║${NC}"
    echo -e "${CYAN}║                                                           ║${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_step() {
    echo ""
    echo -e "${YELLOW}[Step $1]${NC} $2"
    echo -e "${CYAN}─────────────────────────────────────────────────${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Main setup
print_header

# Step 1: Check Node.js
print_step 1 "Checking Node.js Installation"

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js found: $NODE_VERSION"
else
    print_error "Node.js not found!"
    print_info "Please install Node.js from: https://nodejs.org/"
    print_info "Or use: brew install node (macOS) / apt install nodejs (Linux)"
    exit 1
fi

# Step 2: Check and Install Wrangler
print_step 2 "Checking Wrangler Installation"

if [ "$SKIP_INSTALL" = false ]; then
    if command -v wrangler &> /dev/null; then
        WRANGLER_VERSION=$(wrangler --version)
        print_success "Wrangler already installed: $WRANGLER_VERSION"
        
        read -p "Update to latest version? (y/N): " update
        if [[ $update == "y" || $update == "Y" ]]; then
            print_info "Updating wrangler..."
            npm install -g wrangler@latest
            print_success "Wrangler updated!"
        fi
    else
        print_info "Installing wrangler globally..."
        npm install -g wrangler
        print_success "Wrangler installed!"
    fi
else
    print_info "Skipping wrangler installation (--skip-install flag)"
fi

# Step 3: Cloudflare Login
print_step 3 "Cloudflare Authentication"

if [ "$SKIP_LOGIN" = false ]; then
    print_info "Checking current authentication..."
    
    if wrangler whoami &> /dev/null; then
        print_success "Already logged in to Cloudflare!"
        wrangler whoami
        
        read -p "Login with different account? (y/N): " relogin
        if [[ $relogin == "y" || $relogin == "Y" ]]; then
            print_info "Opening Cloudflare login in browser..."
            wrangler login
        fi
    else
        print_info "Opening Cloudflare login in browser..."
        print_info "Please authorize Wrangler in your browser window..."
        wrangler login
        
        sleep 2
        wrangler whoami
        print_success "Login successful!"
    fi
else
    print_info "Skipping login (--skip-login flag)"
fi

# Step 4: Check wrangler.toml
print_step 4 "Checking Configuration"

if [ ! -f "wrangler.toml" ]; then
    print_error "wrangler.toml not found!"
    print_info "Please run this script from the project directory."
    exit 1
fi
print_success "wrangler.toml found"

# Step 5: Create KV Namespace
print_step 5 "KV Namespace Setup"

# Check if KV ID already exists
if grep -q 'id = "[a-f0-9]\+"' wrangler.toml; then
    EXISTING_ID=$(grep -oP 'id = "\K[a-f0-9]+' wrangler.toml | head -1)
    print_success "KV namespace ID already configured: $EXISTING_ID"
    
    read -p "Create new KV namespace? (y/N): " recreate
    if [[ $recreate == "y" || $recreate == "Y" ]]; then
        print_info "Creating new KV namespace..."
        KV_OUTPUT=$(wrangler kv:namespace create "SHORTLINKS")
        print_success "KV namespace created!"
        
        # Extract ID
        KV_ID=$(echo "$KV_OUTPUT" | grep -oP 'id = "\K[a-f0-9]+')
        print_info "New KV ID: $KV_ID"
        
        # Update wrangler.toml
        sed -i.bak "s/id = \"[a-f0-9]*\"/id = \"$KV_ID\"/" wrangler.toml
        print_success "wrangler.toml updated with new KV ID!"
    else
        print_info "Using existing KV namespace"
    fi
else
    print_warning "KV namespace ID not found in wrangler.toml"
    print_info "Creating KV namespace..."
    
    KV_OUTPUT=$(wrangler kv:namespace create "SHORTLINKS")
    print_success "KV namespace created!"
    
    # Extract ID
    KV_ID=$(echo "$KV_OUTPUT" | grep -oP 'id = "\K[a-f0-9]+')
    print_info "KV ID: $KV_ID"
    
    # Update wrangler.toml
    sed -i.bak "s/id = \"YOUR_KV_NAMESPACE_ID\"/id = \"$KV_ID\"/" wrangler.toml
    sed -i.bak "s/id = \"\"/id = \"$KV_ID\"/" wrangler.toml
    print_success "wrangler.toml updated with KV ID!"
fi

# Step 6: Validate Configuration
print_step 6 "Validating Setup"

print_info "Checking index.js..."
if [ -f "index.js" ]; then
    FILE_SIZE=$(du -k "index.js" | cut -f1)
    print_success "index.js found (${FILE_SIZE} KB)"
    
    if [ $FILE_SIZE -gt 1024 ]; then
        print_warning "File size exceeds 1MB Cloudflare limit!"
    fi
else
    print_error "index.js not found!"
    exit 1
fi

print_info "Checking credentials..."
if grep -q "jhosuashortlink@gmail.com" index.js; then
    print_warning "Still using default credentials!"
    print_info "Remember to change email/password in index.js lines 10-11"
else
    print_success "Custom credentials configured"
fi

# Step 7: Deploy
print_step 7 "Deployment"

if [ "$SKIP_DEPLOY" = false ]; then
    read -p "Deploy worker now? (Y/n): " deploy
    if [[ $deploy != "n" && $deploy != "N" ]]; then
        print_info "Deploying worker to Cloudflare..."
        echo ""
        
        wrangler deploy
        
        echo ""
        print_success "Deployment complete!"
        
        # Get worker name
        WORKER_NAME=$(grep -oP 'name = "\K[^"]+' wrangler.toml | head -1)
        
        echo ""
        echo -e "${GREEN}╔═══════════════════════════════════════════════════════════╗${NC}"
        echo -e "${GREEN}║                                                           ║${NC}"
        echo -e "${GREEN}║              🎉 SETUP COMPLETED SUCCESSFULLY! 🎉          ║${NC}"
        echo -e "${GREEN}║                                                           ║${NC}"
        echo -e "${GREEN}╚═══════════════════════════════════════════════════════════╝${NC}"
        echo ""
        echo -e "${CYAN}Your URL Shortener is now live at:${NC}"
        echo -e "${YELLOW}https://${WORKER_NAME}.workers.dev${NC} 🚀"
        echo ""
        echo -e "${CYAN}Next Steps:${NC}"
        echo -e "  1. Visit: ${YELLOW}https://${WORKER_NAME}.workers.dev/shortlink/login${NC}"
        echo -e "  2. Login with your credentials"
        echo -e "  3. Create your first shortlink!"
        echo -e "  4. (Optional) Change credentials in index.js"
        echo ""
    else
        print_info "Skipping deployment"
        print_info "Run 'wrangler deploy' manually when ready"
    fi
else
    print_info "Skipping deployment (--skip-deploy flag)"
fi

# Final Summary
echo ""
echo -e "${CYAN}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                    SETUP SUMMARY                          ║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}✅ Node.js installed${NC}"
echo -e "${GREEN}✅ Wrangler installed${NC}"
echo -e "${GREEN}✅ Cloudflare authenticated${NC}"
echo -e "${GREEN}✅ KV namespace configured${NC}"
echo -e "${GREEN}✅ Worker ready to deploy${NC}"
echo ""
echo -e "${CYAN}Documentation:${NC}"
echo "  - QUICK_START.md     - Quick deployment guide"
echo "  - README.md          - Full documentation"
echo "  - DEPLOYMENT_GUIDE.md - Detailed deployment steps"
echo ""
