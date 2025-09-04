# Connect Society Backend

A complete NestJS monorepo backend setup with Firebase integration, authentication, monitoring, and modern development tools.

## 🚀 Features

- **🏗️ Nx Monorepo**: Scalable workspace management with shared packages
- **🔥 Firebase Integration**: Firestore, Authentication, Storage, and Messaging
- **🔐 Authentication**: Firebase Auth + JWT with role-based permissions
- **📊 Monitoring**: Prometheus metrics, Sentry error tracking, Winston logging
- **🧪 Testing**: Jest with Firebase mocks and comprehensive coverage
- **🐳 Docker**: Multi-stage builds with Firebase emulator support
- **🔧 CI/CD**: GitHub Actions with automated testing and deployment
- **📝 Documentation**: Swagger/OpenAPI integration
- **🛡️ Security**: Helmet, CORS, input validation, and security scanning

## 📁 Project Structure

```
/
├── apps/
│   ├── backend/                 # NestJS backend application
│   │   ├── src/
│   │   │   ├── modules/         # Feature modules
│   │   │   ├── common/          # Shared components (pipes, filters, interceptors)
│   │   │   ├── config/          # Configuration management
│   │   │   ├── firebase/        # Firebase integration
│   │   │   ├── auth/            # Authentication & authorization
│   │   │   ├── main.ts          # Application entry point
│   │   │   └── app.module.ts    # Root module
│   │   └── ...
│   └── backend-e2e/             # End-to-end tests
├── packages/
│   ├── types/                   # Shared TypeScript types & interfaces
│   ├── config/                  # Shared configuration utilities
│   ├── logger/                  # Winston logging service
│   └── firebase/                # Firebase service wrappers
├── .github/
│   ├── workflows/               # GitHub Actions CI/CD
│   └── dependabot.yml           # Automated dependency updates
├── monitoring/                  # Prometheus & Grafana configs
├── docker-compose.yml           # Development environment
├── Dockerfile                   # Multi-stage production build
└── firebase.json                # Firebase emulator configuration
```

## 🛠️ Prerequisites

- **Node.js** 18+ and npm
- **Docker** and Docker Compose
- **Firebase CLI** (for emulators)
- **Git** with proper SSH/HTTPS setup

## ⚡ Quick Start

### 1. Clone and Setup

```bash
# Clone the repository
git clone <repository-url>
cd connect-society

# Install dependencies
npm install

# Setup Husky hooks
npm run prepare

# Copy environment template
cp env.template .env
```

### 2. Configure Environment

Edit `.env` with your Firebase credentials:

```bash
# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.firebaseio.com/
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=24h

# Application Configuration
NODE_ENV=development
PORT=3000
```

### 3. Development with Docker (Recommended)

```bash
# Start all services including Firebase emulators
npm run docker:dev

# Or start specific services
docker-compose up backend firestore firebase-auth
```

### 4. Local Development

```bash
# Start Firebase emulators
npm run emulator:start

# In another terminal, start the backend
npm run dev:backend
```

## 📚 Available Scripts

### Development
```bash
npm run dev:backend          # Start backend in development mode
npm run emulator:start       # Start Firebase emulators
npm run emulator:start:backend # Start specific emulators for backend
```

### Building
```bash
npm run build:backend        # Build backend application
npm run docker:build         # Build Docker image
```

### Testing
```bash
npm run test:backend         # Run backend tests
npm run test:backend:e2e     # Run end-to-end tests
npm run lint                 # Run ESLint
npm run format               # Format code with Prettier
npm run format:check         # Check code formatting
```

### Docker
```bash
npm run docker:dev           # Start development environment
npm run docker:build         # Build production Docker image
```

## 🔐 Authentication Flow

1. **Client**: Authenticates with Firebase and gets ID token
2. **Backend**: Validates Firebase ID token
3. **Backend**: Creates/updates user in Firestore
4. **Backend**: Issues JWT access & refresh tokens
5. **Client**: Uses JWT for subsequent API calls

### Example Usage

```typescript
// Login
POST /api/auth/login
{
  "idToken": "firebase-id-token"
}

// Response
{
  "success": true,
  "data": {
    "accessToken": "jwt-access-token",
    "refreshToken": "jwt-refresh-token",
    "expiresIn": 86400,
    "user": {
      "id": "user123",
      "email": "user@example.com",
      "displayName": "John Doe"
    }
  }
}
```

## 🗄️ Database Structure

### Firestore Collections

- **users**: User profiles and preferences
- **posts**: Content posts with metadata
- **comments**: Post comments and replies
- **notifications**: User notifications
- **analytics**: Application analytics data

### Security Rules

Firestore and Storage security rules are configured in:
- `firestore.rules` - Database access rules
- `storage.rules` - File storage access rules

## 📊 Monitoring & Observability

### Metrics
- **Prometheus**: Metrics collection at `:9090/metrics`
- **Grafana**: Dashboards at `http://localhost:3001`
- **Health Checks**: Available at `/api/health`

### Logging
- **Winston**: Structured logging with multiple transports
- **Sentry**: Error tracking and performance monitoring
- **Request Logging**: Automatic HTTP request/response logging

### Key Metrics Tracked
- HTTP request duration and count
- Firebase operation performance
- Authentication success/failure rates
- Memory and CPU usage
- Active connections

## 🧪 Testing Strategy

### Unit Tests
```bash
npm run test:backend         # Run all unit tests
npm run test:backend -- --watch # Watch mode
npm run test:backend -- --coverage # With coverage
```

### E2E Tests
```bash
npm run test:backend:e2e     # Run end-to-end tests
```

### Firebase Emulator Testing
- Automatic Firebase mocking in test environment
- Isolated test database and auth
- Consistent test data setup

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment | Yes | development |
| `PORT` | Server port | No | 3000 |
| `FIREBASE_PROJECT_ID` | Firebase project ID | Yes | - |
| `FIREBASE_CLIENT_EMAIL` | Service account email | Yes* | - |
| `FIREBASE_PRIVATE_KEY` | Service account key | Yes* | - |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `SENTRY_DSN` | Sentry error tracking | No | - |

*Required in production, optional in development with emulators

### Package Configuration

Each package in the monorepo has its own configuration:
- **types**: Shared TypeScript definitions
- **config**: Environment and validation utilities
- **logger**: Winston logging configuration
- **firebase**: Firebase service abstractions

## 🚀 Deployment

### Docker Deployment

```bash
# Build production image
docker build -t connect-society-backend .

# Run with environment
docker run -p 3000:3000 --env-file .env connect-society-backend
```

### CI/CD Pipeline

The GitHub Actions pipeline includes:
1. **Testing**: Lint, type-check, and unit tests
2. **Security**: Dependency audit and vulnerability scanning
3. **Building**: Application build and Docker image creation
4. **Deployment**: Automatic deployment to staging/production

### Environment Setup

1. **Staging**: Auto-deploys from `develop` branch
2. **Production**: Auto-deploys from `main` branch
3. **Pull Requests**: Runs tests and security scans

## 🛡️ Security

### Implemented Security Measures
- **Helmet**: Security headers
- **CORS**: Cross-origin request configuration
- **Input Validation**: Class-validator decorators
- **Authentication**: Firebase + JWT token validation
- **Authorization**: Role-based permission system
- **Rate Limiting**: Request throttling
- **Security Scanning**: Automated vulnerability detection

### Security Headers
- Content Security Policy (CSP)
- X-Frame-Options
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy

## 🤝 Contributing

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** changes (`git commit -m 'feat: add amazing feature'`)
4. **Push** to branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): description

feat(auth): add password reset functionality
fix(api): resolve validation error handling
docs(readme): update installation instructions
```

### Code Standards
- **ESLint**: Code linting and formatting
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks
- **TypeScript**: Strict type checking

## 📝 API Documentation

### Swagger/OpenAPI
- **Development**: `http://localhost:3000/docs`
- **Interactive**: Full API exploration with request/response examples
- **Authentication**: Bearer token support for protected endpoints

### Key Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/login` | User login | No |
| POST | `/api/auth/refresh` | Refresh tokens | No |
| GET | `/api/auth/profile` | Get user profile | Yes |
| PUT | `/api/auth/profile` | Update profile | Yes |
| GET | `/api/health` | Health check | No |
| GET | `/metrics` | Prometheus metrics | No |

## 🔧 Troubleshooting

### Common Issues

#### Firebase Emulator Connection Issues
```bash
# Reset Firebase emulators
firebase emulators:start --export-on-exit --import=./firebase-export

# Clear emulator data
rm -rf firebase-export/
```

#### Docker Issues
```bash
# Clean Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache
```

#### Node.js Version Issues
```bash
# Use Node Version Manager
nvm use 18
nvm alias default 18
```

### Getting Help

1. **Check Logs**: Application logs in `./logs/` directory
2. **Health Check**: Visit `/api/health` endpoint
3. **Metrics**: Check Prometheus metrics at `:9090/metrics`
4. **Issues**: Create GitHub issue with reproduction steps

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [NestJS](https://nestjs.com/) - Progressive Node.js framework
- [Firebase](https://firebase.google.com/) - Backend-as-a-Service platform
- [Nx](https://nx.dev/) - Extensible build framework
- [Docker](https://www.docker.com/) - Containerization platform
