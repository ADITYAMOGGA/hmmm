# Overview

This is a modern real-time messaging application called "ChatFlow" built with a full-stack architecture. The application features user authentication, real-time messaging, conversation management, and user search functionality. It provides a clean, responsive interface with a modern purple/blue color theme and gradient backgrounds, moving away from the traditional WhatsApp green theme to create a unique visual identity.

# User Preferences

Preferred communication style: Simple, everyday language.
Real-time notifications: Friend requests should be received instantly and live.

# Recent Changes

## Migration from Replit Agent (August 2025)
- ✓ Configured Supabase credentials for database connectivity
- ✓ Resolved TypeScript errors in database layer
- ✓ Implemented real-time friend request polling (2-second intervals)
- ✓ Added friend request count endpoint and visual notifications
- ✓ Enhanced friend request acceptance to properly create friendships
- ✓ Added notification system for friend request alerts
- ✓ Optimized query invalidation for instant UI updates

## Real-Time Friend Request System (August 2025)
- ✓ Friend requests now received instantly with 2-second polling
- ✓ Live notification badges in header showing friend request count
- ✓ Accept/reject buttons working with proper friendship creation
- ✓ Real-time UI updates across all components after actions
- ✓ Comprehensive query cache invalidation for immediate updates

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript for type safety and developer experience
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, modern UI components
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds
- **Component Strategy**: Modular component architecture with reusable UI components from shadcn/ui

## Backend Architecture
- **Runtime**: Node.js with Express.js for the REST API server
- **Language**: TypeScript for type safety across the full stack
- **Session Management**: Express sessions with memory store for user authentication
- **API Design**: RESTful endpoints for authentication, messaging, and user management
- **Development**: Development server with hot module replacement and error overlay

## Database Architecture
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless hosting
- **Schema**: Well-defined tables for users, messages, and conversations with proper relationships
- **Migrations**: Drizzle Kit for database schema management and migrations

## Authentication & Security
- **Password Security**: bcrypt for password hashing
- **Session Management**: Server-side sessions with configurable expiration
- **Data Validation**: Zod schemas for input validation and type safety

## Key Features
- **Real-time Messaging**: Polling-based message updates (2-second intervals)
- **User Management**: Registration, login, logout, and user search
- **Conversation Management**: Automatic conversation creation and management
- **Responsive Design**: Mobile-first design with WhatsApp-inspired UI
- **Message Status**: Read/unread message tracking
- **Online Status**: User online/offline status tracking

# External Dependencies

## Core Technologies
- **React 18**: Frontend framework with hooks and modern patterns
- **Express.js**: Backend web framework for Node.js
- **TypeScript**: Type safety across the entire application
- **Tailwind CSS**: Utility-first CSS framework for styling

## Database & ORM
- **Neon Database**: Serverless PostgreSQL hosting (`@neondatabase/serverless`)
- **Drizzle ORM**: Type-safe database operations (`drizzle-orm`)
- **Drizzle Kit**: Database migrations and schema management

## UI Components
- **shadcn/ui**: Complete component library built on Radix UI primitives
- **Radix UI**: Accessible, unstyled UI components for complex interactions
- **Lucide React**: Icon library for consistent iconography

## Authentication & Security
- **bcryptjs**: Password hashing and verification
- **express-session**: Session management middleware
- **connect-pg-simple**: PostgreSQL session store

## Development Tools
- **Vite**: Build tool with React plugin and development server
- **TanStack Query**: Server state management and caching
- **PostCSS**: CSS processing with Tailwind integration
- **ESBuild**: Fast JavaScript bundler for production builds

## Replit Integration
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Development enhancement for Replit environment