# Personal Productivity Platform

A RESTful API combining User Authentication (RBAC), Task Management, and a Blog/CMS system.

## Tech Stack
- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication

## Setup Instructions

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Environment Variables**
    Create a `.env` file in the root directory (copy from `.env.example`).
    ```
    PORT=5000
    MONGO_URI=mongodb://localhost:27017/productivity_platform
    JWT_SECRET=your_jwt_secret
    JWT_EXPIRE=30d
    NODE_ENV=development
    ```

3.  **Start Server**
    ```bash
    # Development
    npm run dev  # (If nodemon installed, else use npm start)
    
    # Production
    npm start
    ```

## API Endpoints

### Auth System
- `POST /api/v1/auth/register` - Register user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh-token` - Refresh access token
- `GET /api/v1/auth/profile` - Get current user profile
- `PUT /api/v1/auth/profile` - Update profile details
- `GET /api/v1/auth/admin/users` - Get all users (Admin)
- `PUT /api/v1/auth/admin/users/:id` - Update user (Admin)

### Task Management
- `GET /api/v1/tasks` - Get all tasks (Filter: status, priority, date, search)
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/:id` - Get single task
- `PUT /api/v1/tasks/:id` - Update task
- `DELETE /api/v1/tasks/:id` - Delete task
- `PUT /api/v1/tasks/:id/assign` - Assign task (Admin)

### Blog/CMS System
- `GET /api/v1/posts` - Get all posts (Filter: author, date, tags)
- `POST /api/v1/posts` - Create post
- `GET /api/v1/posts/:slug` - Get single post
- `PUT /api/v1/posts/:slug` - Update post
- `DELETE /api/v1/posts/:slug` - Delete post
- `POST /api/v1/posts/:slug/comments` - Add comment
- `DELETE /api/v1/comments/:id` - Delete comment
- `POST /api/v1/posts/:slug/like` - Like post
- `DELETE /api/v1/posts/:slug/like` - Unlike post

## Testing
Use Postman or Curl to test the endpoints. Authenticate using the Bearer token returned from Login/Register.
