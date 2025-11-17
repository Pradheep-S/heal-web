#!/bin/bash

# HEAL Project Validation Script
# This script validates the project structure and provides status information

set -e

echo "🏥 HEAL Project Status Check"
echo "============================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
TOTAL_CHECKS=0
PASSED_CHECKS=0

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓${NC} $1"
    ((PASSED_CHECKS++))
}

print_fail() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check if file exists
check_file() {
    ((TOTAL_CHECKS++))
    if [ -f "$1" ]; then
        print_success "$1 exists"
        return 0
    else
        print_fail "$1 missing"
        return 1
    fi
}

# Check if directory exists
check_dir() {
    ((TOTAL_CHECKS++))
    if [ -d "$1" ]; then
        print_success "$1/ directory exists"
        return 0
    else
        print_fail "$1/ directory missing"
        return 1
    fi
}

# Check project structure
check_project_structure() {
    echo "📁 Project Structure"
    echo "===================="
    
    # Root files
    check_file "package.json"
    check_file "README.md"
    check_file "docker-compose.yml"
    check_file "setup.sh"
    
    # Backend structure
    echo ""
    echo "Backend Structure:"
    check_dir "backend"
    check_file "backend/package.json"
    check_file "backend/server.js"
    check_file "backend/.env.example"
    check_file "backend/Dockerfile"
    
    # Backend directories
    check_dir "backend/src"
    check_dir "backend/src/models"
    check_dir "backend/src/controllers"
    check_dir "backend/src/routes"
    check_dir "backend/src/middleware"
    check_dir "backend/src/services"
    check_dir "backend/src/config"
    check_dir "backend/src/utils"
    
    # Frontend structure
    echo ""
    echo "Frontend Structure:"
    check_dir "frontend"
    check_file "frontend/package.json"
    check_file "frontend/index.html"
    check_file "frontend/vite.config.js"
    check_file "frontend/.env.example"
    check_file "frontend/Dockerfile"
    
    # Frontend directories
    check_dir "frontend/src"
    check_dir "frontend/src/components"
    check_dir "frontend/src/pages"
    check_dir "frontend/src/context"
    check_dir "frontend/src/services"
    check_dir "frontend/src/utils"
    check_dir "frontend/public"
    
    echo ""
}

# Check key backend files
check_backend_files() {
    echo "🔧 Backend Implementation"
    echo "========================"
    
    # Models
    check_file "backend/src/models/User.js"
    check_file "backend/src/models/Facility.js"
    check_file "backend/src/models/PerformanceEntry.js"
    check_file "backend/src/models/AuditLog.js"
    check_file "backend/src/models/ChatDocument.js"
    check_file "backend/src/models/Vector.js"
    
    # Controllers
    check_file "backend/src/controllers/authController.js"
    check_file "backend/src/controllers/userController.js"
    check_file "backend/src/controllers/facilityController.js"
    check_file "backend/src/controllers/reportController.js"
    check_file "backend/src/controllers/chatController.js"
    
    # Routes
    check_file "backend/src/routes/auth.js"
    check_file "backend/src/routes/users.js"
    check_file "backend/src/routes/facilities.js"
    check_file "backend/src/routes/reports.js"
    check_file "backend/src/routes/chat.js"
    
    # Middleware
    check_file "backend/src/middleware/auth.js"
    check_file "backend/src/middleware/rbac.js"
    check_file "backend/src/middleware/rateLimiter.js"
    check_file "backend/src/middleware/errorHandler.js"
    
    # Services
    check_file "backend/src/services/exportService.js"
    check_file "backend/src/services/chatService.js"
    
    # Config and Utils
    check_file "backend/src/config/database.js"
    check_file "backend/src/config/logger.js"
    check_file "backend/src/utils/AppError.js"
    check_file "backend/src/utils/catchAsync.js"
    
    echo ""
}

# Check key frontend files
check_frontend_files() {
    echo "⚛️ Frontend Implementation"
    echo "=========================="
    
    # Main files
    check_file "frontend/src/App.jsx"
    check_file "frontend/src/main.jsx"
    
    # Context
    check_file "frontend/src/context/AuthContext.jsx"
    
    # Pages
    check_file "frontend/src/pages/Login.jsx"
    check_file "frontend/src/pages/Dashboard.jsx"
    check_file "frontend/src/pages/Facilities.jsx"
    check_file "frontend/src/pages/Users.jsx"
    check_file "frontend/src/pages/Reports.jsx"
    check_file "frontend/src/pages/Chat.jsx"
    check_file "frontend/src/pages/Profile.jsx"
    
    # Components
    check_file "frontend/src/components/Layout.jsx"
    check_file "frontend/src/components/ProtectedRoute.jsx"
    check_file "frontend/src/components/Navigation.jsx"
    check_file "frontend/src/components/UserForm.jsx"
    check_file "frontend/src/components/FacilityForm.jsx"
    check_file "frontend/src/components/PerformanceForm.jsx"
    
    # Services
    check_file "frontend/src/services/api.js"
    check_file "frontend/src/services/auth.js"
    
    # Utils and Config
    check_file "frontend/src/utils/constants.js"
    check_file "frontend/tailwind.config.js"
    
    echo ""
}

# Check configuration files
check_configuration() {
    echo "⚙️ Configuration Files"
    echo "======================"
    
    # Docker files
    check_file "docker-compose.yml"
    check_file "docker-compose.dev.yml"
    check_file "backend/Dockerfile"
    check_file "frontend/Dockerfile"
    check_file "nginx.conf"
    
    # Environment examples
    check_file "backend/.env.example"
    check_file "frontend/.env.example"
    
    # MongoDB setup
    check_file "mongo-init.js"
    
    echo ""
}

# Count files and provide summary
provide_summary() {
    echo "📊 Project Summary"
    echo "=================="
    
    # Count files
    TOTAL_FILES=$(find . -type f -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" | wc -l)
    BACKEND_JS_FILES=$(find backend -type f -name "*.js" 2>/dev/null | wc -l)
    FRONTEND_JSX_FILES=$(find frontend -type f \( -name "*.js" -o -name "*.jsx" \) 2>/dev/null | wc -l)
    
    print_info "Total project files: $TOTAL_FILES"
    print_info "Backend JavaScript files: $BACKEND_JS_FILES"
    print_info "Frontend React files: $FRONTEND_JSX_FILES"
    
    # Check package.json files
    if [ -f "package.json" ] && [ -f "backend/package.json" ] && [ -f "frontend/package.json" ]; then
        print_success "All package.json files present"
    fi
    
    echo ""
    echo "📈 Validation Results"
    echo "===================="
    print_info "Checks passed: $PASSED_CHECKS/$TOTAL_CHECKS"
    
    if [ "$PASSED_CHECKS" -eq "$TOTAL_CHECKS" ]; then
        echo -e "${GREEN}🎉 All checks passed! Project is complete and ready to run.${NC}"
    else
        FAILED=$((TOTAL_CHECKS - PASSED_CHECKS))
        echo -e "${YELLOW}⚠️ $FAILED checks failed. Some files may be missing.${NC}"
    fi
    
    echo ""
}

# Show next steps
show_next_steps() {
    echo "🚀 Next Steps"
    echo "============="
    echo ""
    echo "1. Run setup script:"
    echo "   ./setup.sh"
    echo ""
    echo "2. Configure environment variables:"
    echo "   cp backend/.env.example backend/.env"
    echo "   cp frontend/.env.example frontend/.env"
    echo "   # Edit the .env files with your settings"
    echo ""
    echo "3. Start development:"
    echo "   npm run dev              # Start both backend and frontend"
    echo "   npm run docker:dev       # Or use Docker"
    echo ""
    echo "4. Access the application:"
    echo "   Frontend: http://localhost:5173"
    echo "   Backend API: http://localhost:5000"
    echo ""
    echo "5. Seed demo data:"
    echo "   npm run seed"
    echo ""
}

# Main execution
main() {
    check_project_structure
    check_backend_files
    check_frontend_files
    check_configuration
    provide_summary
    show_next_steps
}

# Run main function
main