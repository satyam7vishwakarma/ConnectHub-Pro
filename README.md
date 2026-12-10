
# ConnectHub Pro

### Real-Time Messaging & Team Collaboration Platform

ConnectHub Pro is a modern full-stack communication platform
designed for seamless messaging, secure file sharing, and
team collaboration.

![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

## Overview

ConnectHub Pro combines real-time communication, group
management, authentication, file sharing, and notifications
in a responsive and modern user interface.

## Features

### Authentication and Security

- User registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Protected API routes
- Socket authentication
- Session invalidation after password changes
- API rate limiting
- Input validation
- Conversation membership authorization

### Real-Time Messaging

- Private conversations
- Instant message delivery
- Online and offline presence
- Typing indicators
- Read receipts
- Message replies
- Edit and delete messages
- Emoji support
- Message history pagination

### Group Collaboration

- Create group conversations
- Add and remove members
- Group administrator permissions
- Promote group members
- Rename groups
- Leave groups

### File Sharing

- Image sharing and previews
- PDF and document sharing
- Private Supabase Storage
- Authenticated file downloads
- File type and size validation
- Upload progress indicators

### Notifications

- Unread message counters
- Desktop notifications
- Notification sounds
- Conversation activity updates

### Profile and Settings

- Profile customization
- Avatar upload and removal
- Biography management
- Password management
- Notification preferences

### User Experience

- Modern dark-themed interface
- Responsive mobile and desktop layouts
- Smooth animations
- Loading indicators
- Error handling
- Lazy-loaded application routes

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Animations | Motion |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Real-Time | Socket.IO |
| Authentication | JWT, bcrypt |
| File Storage | Supabase Storage |
| HTTP Client | Axios |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[React TypeScript Frontend]
    B[Express REST API]
    C[Socket.IO Server]
    D[(MongoDB)]
    E[Supabase Storage]

    A <-->|HTTP REST API| B
    A <-->|Real-Time Events| C
    B --> D
    C --> D
    B --> E
```

## Project Structure

```text
ConnectHub-Pro/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── sockets/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- MongoDB replica set or MongoDB Atlas
- Supabase account
- Git

### Clone Repository

```bash
git clone https://github.com/satyam7vishwakarma/ConnectHub-Pro.git
cd ConnectHub-Pro
```

### Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example`.

Configure MongoDB, JWT, and Supabase credentials.

Create the following Supabase Storage buckets:

- chat-attachments: private, maximum 10 MB
- avatars: public, maximum 2 MB

Start the backend:

```bash
npm run dev
```

Backend URL: http://localhost:5001

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm ci
```

Create a `.env` file using `.env.example`.

```bash
npm run dev
```

Frontend URL: http://localhost:5173

## Production Build

```bash
cd frontend
npm run build
```

## API Modules

| Endpoint | Description |
|---|---|
| /api/health | Server health |
| /api/auth | Authentication and profile |
| /api/users | User search |
| /api/conversations | Private and group conversations |

## Performance

- Route-based code splitting
- Lazy loading
- Paginated message history
- Indexed database queries
- Optimized production bundles
- Debounced user search
- Real-time event synchronization

## Deployment

Planned deployment infrastructure:

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- File Storage: Supabase

Live demo links will be added after deployment.

## Security Notes

- Never commit environment credentials.
- Private attachments require authorization.
- Profile avatars are publicly accessible.
- File validation is not a replacement for malware scanning.
- Messages are not end-to-end encrypted.
- Additional security and load testing is required before
  commercial production use.

## Future Enhancements

- Voice and video calling
- End-to-end encryption
- Advanced message search
- Push notifications
- Message reactions
- Automated integration tests
- Malware scanning

## Project Status

Core application implemented.
Production build successful.
Dependency audits completed.
Final integration testing and cloud deployment pending.

## Author

**Satyam Vishwakarma**

Full Stack Developer

GitHub: https://github.com/satyam7vishwakarma

---

Built with React, TypeScript, Node.js, MongoDB,
Socket.IO and Supabase.
