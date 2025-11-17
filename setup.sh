#!/bin/bash

# HEAL Setup Script
# This script sets up the complete HEAL application development environment

set -e

echo "🏥 HEAL - Health Entry And Analytics Link"
echo "========================================="
echo "Setting up complete healthcare management system..."
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2)
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1)
    
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $NODE_VERSION"
        exit 1
    fi
    
    print_status "Node.js version: $NODE_VERSION ✓"
}

# Check if MongoDB is available
check_mongodb() {
    if ! command -v mongod &> /dev/null && ! command -v docker &> /dev/null; then
        print_warning "MongoDB not found locally and Docker not available."
        print_warning "Please install MongoDB or Docker to run the database."
        echo ""
        echo "Options:"
        echo "1. Install MongoDB locally: https://docs.mongodb.com/manual/installation/"
        echo "2. Install Docker: https://docs.docker.com/get-docker/"
        echo "3. Use MongoDB Atlas (cloud): https://www.mongodb.com/atlas"
        echo ""
    else
        print_status "Database option available ✓"
    fi
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    # Install root dependencies
    print_status "Installing root dependencies..."
    npm install
    
    # Install backend dependencies
    print_status "Installing backend dependencies..."
    cd backend
    npm install
    cd ..
    
    # Install frontend dependencies
    print_status "Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    
    print_status "All dependencies installed successfully ✓"
}

# Create environment files
setup_environment() {
    print_status "Setting up environment files..."
    
    # Backend environment
    if [ ! -f "backend/.env" ]; then
        print_status "Creating backend environment file..."
        cp backend/.env.example backend/.env
        print_warning "Please update backend/.env with your configuration"
    else
        print_status "Backend environment file already exists ✓"
    fi
    
    # Frontend environment
    if [ ! -f "frontend/.env" ]; then
        print_status "Creating frontend environment file..."
        cp frontend/.env.example frontend/.env
        print_warning "Please update frontend/.env with your configuration"
    else
        print_status "Frontend environment file already exists ✓"
    fi
}

# Display next steps
show_next_steps() {
    echo ""
    echo "🎉 Setup completed successfully!"
    echo ""
    echo "Next steps:"
    echo "==========="
    echo ""
    echo "1. Configure environment variables:"
    echo "   - Edit backend/.env (database URL, JWT secret, etc.)"
    echo "   - Edit frontend/.env (API URL, etc.)"
    echo ""
    echo "2. Start the application:"
    echo "   - Development mode: npm run dev"
    echo "   - Backend only: npm run dev:backend"
    echo "   - Frontend only: npm run dev:frontend"
    echo ""
    echo "3. Or use Docker:"
    echo "   - Development: npm run docker:dev"
    echo "   - Production: npm run docker:prod"
    echo ""
    echo "4. Default access:"
    echo "   - Frontend: http://localhost:5173"
    echo "   - Backend API: http://localhost:5000"
    echo ""
    echo "5. Demo credentials (after seeding):"
    echo "   - SuperAdmin: superadmin@heal.gov / password"
    echo "   - Admin: admin@heal.gov / password"
    echo "   - State: state@heal.gov / password"
    echo "   - District: district@heal.gov / password"
    echo "   - Sub District: subdistrict@heal.gov / password"
    echo "   - Faculty: faculty@heal.gov / password"
    echo ""
    echo "6. Seed the database:"
    echo "   npm run seed"
    echo ""
    echo "For more information, see README.md"
    echo ""
}

# Main execution
main() {
    print_status "Starting HEAL setup..."
    
    check_node
    check_mongodb
    install_dependencies
    setup_environment
    
    show_next_steps
}

# Run main function
main