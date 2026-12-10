
# ConnectHub Pro

### Real-Time Messaging & Team Collaboration Platform

ConnectHub Pro is a modern full-stack communication platform designed for seamless messaging, secure file sharing, and team collaboration through a responsive and intuitive user interface.

![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

---

## Live Demo

[![Live Website](https://img.shields.io/badge/Live_Website-Visit_Now-7C3AED?style=for-the-badge&logo=vercel)](https://connect-hub-pro.vercel.app/)
[![Backend API](https://img.shields.io/badge/Backend-API-22C55E?style=for-the-badge&logo=render)](https://connecthub-pro-backend.onrender.com)
[![GitHub](https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github)](https://github.com/satyam7vishwakarma/ConnectHub-Pro)

| Service | URL |
|---|---|
| Live Application | https://connect-hub-pro.vercel.app/ |
| Backend API | https://connecthub-pro-backend.onrender.com |
| API Health Check | https://connecthub-pro-backend.onrender.com/api/health |
| GitHub Repository | https://github.com/satyam7vishwakarma/ConnectHub-Pro |

> The backend is hosted on Render's free tier. Initial requests may take longer when the service wakes up after inactivity.

---

## Overview

ConnectHub Pro combines real-time communication, group management, authentication, file sharing, and notifications in a modern dark-themed interface.

The project demonstrates practical full-stack development concepts, including REST API architecture, WebSocket communication, database modeling, cloud storage, authentication, authorization, responsive UI development, and cloud deployment.

---

## Features

### Authentication and Security

- User registration and login
- Login using email or username
- JWT-based authentication
- Password hashing using bcrypt
- Protected frontend routes
- Protected backend API routes
- Socket.IO authentication
- Session invalidation after password changes
- API rate limiting
- Input validation
- Conversation membership authorization
- CORS configuration
- HTTP security headers using Helmet

### Real-Time Messaging

- Private one-to-one conversations
- Instant message delivery using Socket.IO
- Online and offline presence
- Typing indicators
- Message read receipts
- Message replies
- Edit sent text messages
- Delete sent messages
- Copy message content
- Message timestamps
- Message history pagination
- Conversation activity synchronization
- Message idempotency support

### Advanced Emoji Picker

- Extensive Unicode emoji library
- Emoji search functionality
- Emoji categories
- Recently used emojis
- Skin tone selection
- Country flags
- Smileys and expressions
- Animals, food, travel, sports, and symbols
- Native Unicode emoji rendering
- Dark-themed emoji picker
- Responsive emoji selection interface
- No external emoji API key required

### Group Collaboration

- Create group conversations
- Add group members
- Remove group members
- Group administrator permissions
- Promote group members
- Rename groups
- Leave groups
- Group member management
- Real-time group activity updates

### File Sharing

- Image sharing and previews
- Animated GIF file support
- PDF document sharing
- Word document sharing
- Excel spreadsheet sharing
- Text file sharing
- Private Supabase Storage
- Authenticated file downloads
- File type validation
- File signature validation
- File size validation
- Maximum attachment size of 10 MB
- Upload progress indicators
- Fullscreen image previews

### Notifications

- Unread message counters
- Unread conversation indicators
- Desktop notifications
- Notification sounds
- Conversation activity updates
- Notification preferences
- Browser title unread counters

### Profile and Settings

- Profile customization
- Avatar upload and removal
- Biography management
- Password management
- Account information
- Notification preferences
- Secure logout
- Session invalidation after password changes

### User Experience

- Modern premium dark-themed interface
- Responsive mobile and desktop layouts
- Smooth animations
- Interactive components
- Loading indicators
- Error handling
- Toast notifications
- Searchable user directory
- Responsive chat workspace
- Route-based code splitting

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React | User interface development |
| TypeScript | Type-safe development |
| Vite | Development server and build tool |
| Tailwind CSS | Responsive styling |
| Motion | Animations and transitions |
| Lucide React | Modern interface icons |
| React Router | Client-side routing |
| Axios | HTTP API communication |
| Socket.IO Client | Real-time communication |
| Emoji Picker React | Unicode emoji library |
| React Hot Toast | Toast notifications |
| Date-fns | Date and time formatting |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| MongoDB | NoSQL database |
| Mongoose | Database modeling |
| Socket.IO | Real-time WebSocket communication |
| JSON Web Token | Authentication |
| bcryptjs | Password hashing |
| Helmet | HTTP security headers |
| Express Rate Limit | API rate limiting |
| Multer | Multipart file uploads |
| Supabase SDK | Cloud file storage |
| dotenv | Environment configuration |
| CORS | Cross-origin access configuration |

### Cloud Infrastructure

| Platform | Purpose |
|---|---|
| Vercel | Frontend deployment |
| Render | Backend deployment |
| MongoDB Atlas | Cloud database |
| Supabase Storage | Cloud file storage |
| GitHub | Source code management |

---

## System Architecture

```mermaid
flowchart TD
    A[React TypeScript Frontend]
    B[Express REST API]
    C[Socket.IO Server]
    D[(MongoDB Atlas)]
    E[Supabase Storage]
    F[JWT Authentication]
    G[Private Attachments]
    H[Public Profile Avatars]

    A <-->|HTTPS REST API| B
    A <-->|Real-Time Events| C
    B --> F
    C --> F
    B --> D
    C --> D
    B --> E
    E --> G
    E --> H
```

---

## Application Workflow

```mermaid
flowchart LR
    A[User Registration] --> B[Login]
    B --> C[JWT Authentication]
    C --> D[Chat Dashboard]
    D --> E[Search Users]
    D --> F[Create Group]
    E --> G[Private Chat]
    F --> H[Group Chat]
    G --> I[Send Messages]
    H --> I
    I --> J[(MongoDB)]
    I --> K[Socket.IO Events]
    K --> L[Real-Time Delivery]
```

---

## Project Structure

```text
ConnectHub-Pro/
|
|-- backend/
|   |-- config/
|   |   |-- db.js
|   |   `-- supabase.js
|   |
|   |-- controllers/
|   |   |-- attachmentController.js
|   |   |-- authController.js
|   |   |-- conversationController.js
|   |   |-- groupController.js
|   |   |-- groupManagementController.js
|   |   |-- messageActionController.js
|   |   |-- messageController.js
|   |   |-- notificationController.js
|   |   |-- profileController.js
|   |   |-- readReceiptController.js
|   |   `-- userController.js
|   |
|   |-- middleware/
|   |   |-- authMiddleware.js
|   |   |-- avatarMiddleware.js
|   |   `-- uploadMiddleware.js
|   |
|   |-- models/
|   |   |-- User.js
|   |   |-- Conversation.js
|   |   `-- Message.js
|   |
|   |-- routes/
|   |   |-- authRoutes.js
|   |   |-- conversationRoutes.js
|   |   `-- userRoutes.js
|   |
|   |-- sockets/
|   |   `-- socket.js
|   |
|   |-- utils/
|   |   |-- generateToken.js
|   |   `-- secureMessageDelivery.js
|   |
|   |-- .env.example
|   |-- .gitignore
|   |-- package.json
|   |-- package-lock.json
|   `-- server.js
|
|-- frontend/
|   |-- public/
|   |
|   |-- src/
|   |   |-- assets/
|   |   |-- components/
|   |   |-- context/
|   |   |-- hooks/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- types/
|   |   |-- App.tsx
|   |   |-- index.css
|   |   `-- main.tsx
|   |
|   |-- .env.example
|   |-- .gitignore
|   |-- package.json
|   |-- package-lock.json
|   |-- vite.config.ts
|   `-- vercel.json
|
|-- .gitignore
`-- README.md
```

---

## Getting Started

### Prerequisites

Make sure the following tools and services are available:

- Node.js 24
- npm
- Git
- MongoDB replica set or MongoDB Atlas
- Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/satyam7vishwakarma/ConnectHub-Pro.git
cd ConnectHub-Pro
```

### 2. Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example`.

Configure the required environment variables:

```env
PORT=5001
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/connecthub_pro?replicaSet=rs0

JWT_SECRET=YOUR_SECURE_RANDOM_SECRET
JWT_EXPIRES_IN=7d

FRONTEND_URL=http://localhost:5173
TRUST_PROXY=0

SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
SUPABASE_BUCKET=chat-attachments
```

Replace all placeholder values with your own credentials.

For local MongoDB, configure a replica set named `rs0` or adjust the connection string to match your configuration. MongoDB transactions require a replica set or supported Atlas deployment.

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Supabase Storage Setup

Create a Supabase project and configure the following storage buckets:

| Bucket | Visibility | Maximum File Size |
|---|---|---|
| chat-attachments | Private | 10 MB |
| avatars | Public | 2 MB |

Supported attachment formats:

- JPEG
- PNG
- WebP
- GIF
- PDF
- TXT
- DOC
- DOCX
- XLSX

Supported avatar formats:

- JPEG
- PNG
- WebP

Keep the Supabase secret key on the backend only.

### 4. Start the Backend

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5001
```

Health check:

```text
http://localhost:5001/api/health
```

### 5. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm ci
```

Create a `.env` file using `.env.example`.

```env
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## Production Build

Create an optimized frontend production build:

```bash
cd frontend
npm run build
```

Preview the production build:

```bash
npm run preview
```

Start the backend in production mode after configuring the required environment variables:

```bash
cd backend
npm start
```

---

## API Modules

### Authentication and Profile

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/me | Get authenticated user |
| PATCH | /api/auth/profile | Update user profile |
| POST | /api/auth/avatar | Upload profile avatar |
| DELETE | /api/auth/avatar | Remove profile avatar |
| PATCH | /api/auth/change-password | Change account password |

### User Management

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/users/search | Search users |

### Conversations

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/conversations | Get conversations |
| GET | /api/conversations/:id | Get conversation details |
| POST | /api/conversations/private | Create private conversation |
| POST | /api/conversations/group | Create group conversation |
| PATCH | /api/conversations/:id/group | Manage group |
| GET | /api/conversations/unread-counts | Get unread message counts |

### Messages and Attachments

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/conversations/:id/messages | Get message history |
| POST | /api/conversations/:id/messages | Send text message |
| POST | /api/conversations/:id/messages/:messageId/reply | Reply to message |
| PATCH | /api/conversations/:id/messages/:messageId | Edit message |
| DELETE | /api/conversations/:id/messages/:messageId | Delete message |
| PATCH | /api/conversations/:id/read | Mark messages as read |
| POST | /api/conversations/:id/attachments | Upload attachment |
| GET | /api/conversations/:id/attachments/:messageId | Download attachment |

### System

| Method | Endpoint | Description |
|---|---|---|
| GET | / | API information |
| GET | /api/health | Server and database health |

---

## Real-Time Events

Socket.IO enables real-time synchronization between connected users.

| Event | Purpose |
|---|---|
| connection:ready | Authenticated connection ready |
| message:new | New message delivery |
| message:updated | Message edit or deletion |
| message:read | Message read receipt |
| conversation:updated | Conversation activity update |
| conversation:removed | Conversation access removal |
| presence:get | Request member presence |
| typing:set | Update typing status |
| typing:update | Receive typing activity |

---

## Database Design

ConnectHub Pro uses three primary MongoDB models.

### User

- Name
- Username
- Email
- Hashed password
- Avatar
- Biography
- Status
- Last seen
- Role
- Account status
- Token version
- Timestamps

### Conversation

- Conversation type
- Group name
- Avatar
- Members
- Administrators
- Private conversation key
- Last message
- Last message timestamp
- Created by
- Timestamps

### Message

- Conversation reference
- Sender reference
- Message content
- Message type
- Attachment metadata
- Reply reference
- Read receipts
- Client message ID
- Edited status
- Deleted status
- Timestamps

---

## Performance Optimizations

- Route-based code splitting
- Optimized Vite production builds
- Paginated message history
- Indexed MongoDB queries
- Unique indexes for private conversations
- Unique client message identifiers
- Debounced user search
- Efficient conversation sorting
- Real-time event synchronization
- Notification refresh debouncing
- Lazy-loaded emoji rendering
- Attachment object URL cleanup
- Responsive asset rendering

---

## Cloud Deployment

ConnectHub Pro is deployed using cloud infrastructure.

### Frontend - Vercel

```text
https://connect-hub-pro.vercel.app/
```

Configuration:

| Setting | Value |
|---|---|
| Framework | Vite |
| Root Directory | frontend |
| Build Command | npm run build |
| Install Command | npm ci |
| Output Directory | dist |
| Node.js | 24.x |

Production environment variables:

```env
VITE_API_URL=https://connecthub-pro-backend.onrender.com/api
VITE_SOCKET_URL=https://connecthub-pro-backend.onrender.com
```

### Backend - Render

```text
https://connecthub-pro-backend.onrender.com
```

Configuration:

| Setting | Value |
|---|---|
| Runtime | Node.js |
| Root Directory | backend |
| Build Command | npm ci |
| Start Command | npm start |
| Health Check | /api/health |
| Environment | Production |

The backend uses MongoDB Atlas and Supabase Storage.

Production environment variables must be configured securely through the Render dashboard.

### Database - MongoDB Atlas

- Cloud-hosted MongoDB database
- Separate application database
- Restricted database user permissions
- Database indexing
- Transaction support

### File Storage - Supabase

- Private chat attachment bucket
- Public profile avatar bucket
- Authenticated attachment access
- File type and size restrictions

---

## Security Practices

ConnectHub Pro implements several application security measures:

- JWT signature verification
- Token expiration validation
- Password hashing using bcrypt
- Token version-based session invalidation
- Protected API routes
- Socket authentication
- Conversation membership validation
- Message ownership verification
- Group administrator authorization
- API rate limiting
- File size and type validation
- File signature validation
- Private attachment storage
- Authenticated file downloads
- Environment-based secret management
- CORS origin restrictions
- HTTP security headers

### Security Notes

- Never commit environment credentials.
- Never expose MongoDB credentials or JWT secrets.
- Never expose Supabase secret keys to the frontend.
- Profile avatars are publicly accessible.
- Messages are not end-to-end encrypted.
- File signature validation is not a replacement for malware scanning.
- Dependency audits do not guarantee complete application security.
- Additional integration, concurrency, security, and load testing is required before commercial production use.

---

## Testing

### Dependency Audit

Backend:

```bash
cd backend
npm audit --omit=dev
```

Frontend:

```bash
cd frontend
npm audit --omit=dev
```

### Production Build Verification

```bash
cd frontend
npm run build
```

### Recommended Manual Testing

- User registration and login
- Authentication and authorization
- Private messaging between two users
- Group creation and member management
- Online presence and typing indicators
- Message read receipts
- Message replies, editing, and deletion
- Emoji selection and message delivery
- Image, GIF, and document sharing
- Attachment access permissions
- Unread message notifications
- Profile customization
- Password changes and session invalidation
- Mobile responsive layouts
- Logout and protected routes

---

## Future Enhancements

- Voice calling
- Video calling
- Online GIF search picker
- End-to-end encryption
- Advanced message search
- Message reactions
- Message forwarding
- Pinned messages
- Archived conversations
- Browser push notifications
- Progressive Web App support
- Automated integration tests
- Automated end-to-end tests
- Malware scanning
- Background storage cleanup
- Advanced monitoring and analytics
- Horizontal scaling

---

## Project Status

| Module | Status |
|---|---|
| Authentication | Implemented |
| Private Messaging | Implemented |
| Group Collaboration | Implemented |
| Real-Time Communication | Implemented |
| Online Presence | Implemented |
| Typing Indicators | Implemented |
| Read Receipts | Implemented |
| Message Actions | Implemented |
| Full Emoji Picker | Implemented |
| GIF File Support | Implemented |
| File Sharing | Implemented |
| Notifications | Implemented |
| Profile Management | Implemented |
| Responsive Interface | Implemented |
| Security Middleware | Implemented |
| Production Build | Successful |
| Dependency Audit | Passed at last check |
| MongoDB Atlas | Configured |
| Supabase Storage | Configured |
| Backend Deployment | Live |
| Frontend Deployment | Live |
| Comprehensive Integration Testing | Ongoing |

The core application is implemented and deployed as a full-stack portfolio project.

---

## Learning Outcomes

This project demonstrates practical experience with:

- Full-stack application development
- MERN stack architecture
- TypeScript development
- RESTful API design
- WebSocket communication
- Real-time event-driven systems
- Database schema design
- MongoDB transactions and indexing
- JWT authentication and authorization
- Secure file upload workflows
- Cloud storage integration
- Responsive UI development
- Application performance optimization
- Git and GitHub workflows
- Cloud deployment
- Production environment configuration

---

## Author

### Satyam Vishwakarma

**Full Stack Developer**

Passionate about building modern, responsive, secure, and scalable full-stack web applications.

[![GitHub](https://img.shields.io/badge/GitHub-satyam7vishwakarma-181717?style=for-the-badge&logo=github)](https://github.com/satyam7vishwakarma)

---

## Support

If you find this project useful, consider giving the repository a star.

---

<div align="center">

### Connect. Chat. Collaborate.

**ConnectHub Pro**

Built with React, TypeScript, Node.js, Express.js, MongoDB, Socket.IO, Tailwind CSS, and Supabase.

Developed by **Satyam Vishwakarma**

</div>
