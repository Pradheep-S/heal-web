# HEAL - Health Entry And Analytics Link

A comprehensive MERN stack healthcare data management and analytics platform designed for efficient healthcare facility management, performance tracking, and data-driven decision making.

## 🏥 Overview

HEAL (Health Entry And Analytics Link) is a full-stack web application that provides healthcare administrators and officials with powerful tools to manage facilities, track performance metrics, generate reports, and make data-driven decisions. The system features role-based access control, real-time analytics, AI-powered insights, and comprehensive reporting capabilities.

## ✨ Features

### Core Functionality
- **Role-Based Access Control**: 6-tier hierarchy (Faculty → Sub District → District → State → Admin → Superadmin)
- **Facility Management**: Complete CRUD operations for healthcare facilities
- **Performance Tracking**: Monthly performance entry and monitoring
- **Analytics & Reporting**: Comprehensive KPI tracking and report generation
- **AI Chat Assistant**: Document upload and intelligent query support
- **Audit Logging**: Complete activity tracking for accountability

### User Roles & Permissions
- **Faculty**: Data entry for their facility, view own facility reports
- **Sub District**: Manage multiple facilities, basic reporting
- **District**: Full district management, user management, advanced reports
- **State**: State-wide data access, cross-district analysis
- **Admin**: System administration, user management across states
- **Superadmin**: Complete system access, system configuration

### Technical Features
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **Real-time Charts**: Interactive data visualization with Recharts
- **File Management**: Document upload with AI integration
- **Export Capabilities**: CSV/PDF report generation
- **Security**: JWT authentication, rate limiting, data validation
- **Performance**: Optimized MongoDB queries, caching, pagination

## 🛠️ Technology Stack

### Backend
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **MongoDB**: Database with Mongoose ODM
- **JWT**: Authentication and authorization
- **Winston**: Logging system
- **Joi**: Data validation
- **Multer**: File upload handling
- **OpenAI**: AI chat integration
- **PDFKit**: PDF generation

### Frontend
- **React 18**: User interface library
- **Vite**: Build tool and development server
- **Tailwind CSS**: Utility-first CSS framework
- **React Router**: Client-side routing
- **Recharts**: Chart library
- **React Hook Form**: Form management
- **Axios**: HTTP client
- **React Hot Toast**: Notifications

### Development & Production
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Jest**: Testing framework
- **Docker**: Containerization
- **GitHub Actions**: CI/CD pipeline

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- MongoDB 5.0+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/heal.git
   cd heal
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   cp .env.example .env.local
   # Edit .env.local with your configuration
   npm run dev
   ```

4. **Database Setup**
   ```bash
   # Make sure MongoDB is running
   # The application will create the database automatically
   ```

### Development URLs
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Documentation: http://localhost:5000/api

## 📋 Environment Configuration

### Backend (.env)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/heal_db
JWT_SECRET=your-secure-jwt-secret
JWT_REFRESH_SECRET=your-secure-refresh-secret
FRONTEND_URL=http://localhost:5173
OPENAI_API_KEY=your-openai-api-key
```

### Frontend (.env.local)
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=HEAL
```

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test              # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run with coverage report
```

### Frontend Testing
```bash
cd frontend
npm test
```

## 📦 Production Deployment

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build individual containers
docker build -t heal-backend ./backend
docker build -t heal-frontend ./frontend
```

### Manual Deployment
```bash
# Backend
cd backend
npm install --production
npm start

# Frontend
cd frontend
npm run build
# Serve the dist folder with a web server
```

## 🎯 Demo Credentials

The application includes demo users for testing different role levels:

| Role | Email | Password |
|------|-------|----------|
| Superadmin | superadmin@heal.gov.in | Heal@2024! |
| Admin | admin@heal.gov.in | Heal@2024! |
| State | state@heal.gov.in | Heal@2024! |
| District | district@heal.gov.in | Heal@2024! |
| Sub District | subdistrict@heal.gov.in | Heal@2024! |
| Faculty | faculty@heal.gov.in | Heal@2024! |

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh JWT token
- `GET /api/auth/verify` - Verify current token

### Facility Endpoints
- `GET /api/facilities` - List facilities
- `POST /api/facilities` - Create facility
- `GET /api/facilities/:id` - Get facility details
- `PUT /api/facilities/:id` - Update facility
- `DELETE /api/facilities/:id` - Delete facility

### User Management Endpoints
- `GET /api/users` - List users (admin only)
- `POST /api/users` - Create user (admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Reports Endpoints
- `GET /api/reports/monthly` - Monthly reports
- `GET /api/reports/kpi` - KPI dashboard data
- `GET /api/reports/export/:type/:format` - Export reports

### Chat Endpoints
- `POST /api/chat/message` - Send message to AI
- `POST /api/chat/upload` - Upload document
- `GET /api/chat/history` - Get chat history

## 🗂️ Project Structure

```
heal/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Business logic
│   │   ├── middleware/      # Custom middleware
│   │   ├── models/          # Database schemas
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business services
│   │   ├── utils/           # Utility functions
│   │   └── app.js          # Express app configuration
│   ├── tests/              # Test files
│   ├── uploads/            # File upload directory
│   └── server.js           # Application entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service functions
│   │   ├── utils/          # Utility functions
│   │   └── main.jsx        # Application entry point
│   └── public/             # Static assets
│
├── docs/                   # Documentation
├── docker-compose.yml      # Docker configuration
└── README.md              # This file
```

## 🔒 Security Features

- **Authentication**: JWT-based with refresh tokens
- **Authorization**: Role-based access control
- **Data Validation**: Joi schema validation
- **Rate Limiting**: API rate limiting protection
- **File Upload**: Secure file type validation
- **Data Sanitization**: MongoDB injection prevention
- **HTTPS**: SSL/TLS encryption support
- **CORS**: Cross-origin resource sharing control

## 📊 Performance Monitoring

- **Winston Logging**: Comprehensive application logging
- **Error Tracking**: Centralized error handling
- **Database Indexing**: Optimized MongoDB queries
- **Caching**: Response caching for better performance
- **Health Checks**: System health monitoring endpoints

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow ESLint configuration
- Write tests for new features
- Update documentation
- Use conventional commit messages

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support & Issues

- **Documentation**: Check the docs/ directory
- **Issues**: Use GitHub Issues for bug reports
- **Questions**: Start a GitHub Discussion
- **Email**: support@heal.gov.in

## 🔄 Changelog

### Version 1.0.0 (Initial Release)
- ✅ Complete MERN stack implementation
- ✅ Role-based authentication system
- ✅ Facility management system
- ✅ Performance tracking and KPIs
- ✅ Comprehensive reporting module
- ✅ AI-powered chat assistant
- ✅ Responsive design
- ✅ Export functionality
- ✅ Audit logging system
- ✅ Docker containerization

## 🙏 Acknowledgments

- **MongoDB**: For the excellent NoSQL database
- **React Team**: For the powerful UI library
- **Tailwind CSS**: For the utility-first CSS framework
- **OpenAI**: For AI integration capabilities
- **Healthcare Community**: For inspiration and requirements

---

**Built with ❤️ for improving healthcare data management**

For more information, visit our [documentation](./docs/) or contact our [support team](mailto:support@heal.gov.in).