# FixItNow - All Services at One Place

A comprehensive web platform connecting users with local home service professionals including plumbers, electricians, appliance technicians, carpenters, and more.

## Features

- **User Dashboard**: Browse services, book appointments, track service status
- **Service Provider Dashboard**: Manage job requests, update availability, track earnings
- **Admin Dashboard**: Platform management, user oversight, analytics
- **Secure Authentication**: JWT-based with role-based access control
- **Real-time Updates**: Live notifications and status updates
- **MongoDB Integration**: Robust data storage and management

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Authentication**: JWT with bcrypt
- **Real-time**: Socket.io

## Installation

1. Clone the repository
2. Install dependencies: `npm install`
3. Setup environment variables (see .env.example)
4. Start the server: `npm run dev`

## Project Structure

```
FixitNow/
├── server.js              # Main server file
├── config/                # Configuration files
├── models/                # MongoDB models
├── routes/                # API routes
├── middleware/            # Custom middleware
├── controllers/           # Route controllers
├── public/                # Static files
│   ├── css/              # Stylesheets
│   ├── js/               # Client-side JavaScript
│   └── assets/           # Images, icons
└── views/                 # HTML templates
    ├── user/             # User dashboard views
    ├── provider/         # Service provider views
    └── admin/            # Admin dashboard views
```

## API Endpoints

### Authentication
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/profile

### Users
- GET /api/users/profile
- PUT /api/users/profile
- GET /api/users/bookings

### Services
- GET /api/services
- POST /api/services/book
- GET /api/services/categories

### Admin
- GET /api/admin/users
- GET /api/admin/providers
- GET /api/admin/analytics

## License

MIT License