# Overview

This is a full-stack chat application built with React, Express, and PostgreSQL. The application features real-time messaging with user authentication, role-based access control, and an admin panel for user management. The frontend uses modern React patterns with TanStack Query for state management and shadcn/ui components for the interface. The backend provides RESTful APIs for authentication and messaging, with PostgreSQL for persistent user data and in-memory storage for chat messages.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client uses a modern React setup with TypeScript and Vite as the build tool. The application follows a component-based architecture with:

- **State Management**: TanStack Query for server state management with automatic caching and refetching
- **UI Components**: shadcn/ui component library built on Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with a custom dark theme and CSS variables for consistent theming
- **Routing**: Wouter for lightweight client-side routing
- **Authentication Flow**: AuthWrapper component that conditionally renders based on user authentication status

The frontend implements polling-based real-time updates for messages, fetching new messages every 2 seconds to simulate real-time chat functionality.

## Backend Architecture
The server uses Express.js with TypeScript following a modular architecture:

- **Database Layer**: Drizzle ORM for type-safe database operations with PostgreSQL
- **Storage Layer**: Abstracted storage interface supporting both database operations (users) and in-memory storage (messages)
- **Authentication**: Session-based authentication with role-based access control (user/admin roles)
- **API Design**: RESTful endpoints for authentication and messaging operations

The backend implements a hybrid storage approach where user data persists in PostgreSQL while chat messages are stored in memory for simplicity.

## Data Storage Solutions
- **PostgreSQL**: Primary database for user accounts, authentication, and persistent data
- **Drizzle ORM**: Type-safe database toolkit with schema migrations
- **In-Memory Storage**: Chat messages stored in application memory for real-time performance
- **Session Storage**: User sessions managed server-side for authentication state

The database schema includes a users table with fields for authentication, role management, and user metadata.

## Authentication and Authorization
The application implements session-based authentication with role-based access control:

- **User Registration/Login**: Standard email/username and password authentication
- **Session Management**: Server-side session storage with user ID tracking
- **Role-Based Access**: Admin and user roles with different permission levels
- **Protected Routes**: Frontend route protection based on authentication status
- **Admin Features**: Special admin panel accessible only to users with admin role

## External Dependencies
- **Neon Database**: PostgreSQL database provider (@neondatabase/serverless)
- **shadcn/ui**: Component library built on Radix UI primitives
- **TanStack Query**: Server state management and data fetching
- **Drizzle**: Type-safe ORM and database toolkit
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Wouter**: Lightweight routing library for React
- **Zod**: TypeScript-first schema validation library

The application is configured for deployment on Replit with specialized plugins for development tooling and error handling.