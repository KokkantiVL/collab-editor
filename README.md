# CollabEdit - Real-Time Collaborative Text Editor

A full-featured real-time collaborative text editor built with **Next.js 14**, **TipTap/ProseMirror**, and **Yjs (CRDT)** over WebSockets. Supports conflict-free offline merges, multi-cursor presence, autosave, and role-based document sharing with PostgreSQL persistence.

## Features

- **Real-Time Collaboration** — Multiple users can edit the same document simultaneously with conflict-free merging via Yjs CRDTs
- **Multi-Cursor Presence** — See other users' cursors and selections in real-time with colored indicators
- **Offline Support** — Yjs CRDTs enable seamless offline editing with automatic conflict resolution on reconnect
- **Autosave** — Documents are automatically persisted to PostgreSQL via the WebSocket server
- **Role-Based Sharing** — Share documents with other users as Editor (read/write) or Viewer (read-only)
- **Rich Text Editing** — Full formatting toolbar: headings, bold/italic/underline, lists, task lists, blockquotes, code, links, images, text alignment, highlighting, and more
- **Version History** — Track document changes over time
- **Authentication** — JWT-based auth with secure httpOnly cookies

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Editor | TipTap v2 (ProseMirror) |
| Real-Time | Yjs (CRDT), y-websocket, Hocuspocus Server |
| Styling | Tailwind CSS |
| Auth | JWT (jose), bcryptjs |
| Database | PostgreSQL + Prisma ORM |
| State | Zustand |
| Icons | Lucide React |

## Architecture

```
┌─────────────┐     WebSocket      ┌──────────────────┐
│   Browser    │◄──────────────────►│  Hocuspocus WS   │
│  (TipTap +   │   Yjs CRDT sync   │  Server (:1234)  │
│   Yjs)       │                    │                  │
└──────┬───────┘                    └────────┬─────────┘
       │ HTTP                                │
       ▼                                     ▼
┌──────────────┐                    ┌──────────────────┐
│  Next.js API │                    │   PostgreSQL     │
│  Routes      │───────────────────►│   (Prisma ORM)   │
│  (:3000)     │                    │                  │
└──────────────┘                    └──────────────────┘
```

## Prerequisites

- **Node.js** ≥ 18
- **PostgreSQL** ≥ 14
- **npm** or **yarn**

## Getting Started

### 1. Clone and Install

```bash
cd collab-editor
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL connection string:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/collab_editor?schema=public"
JWT_SECRET="your-super-secret-key-here"
NEXT_PUBLIC_WS_URL="ws://localhost:1234"
WS_PORT=1234
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Set Up Database

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database (creates tables)
npx prisma db push

# (Optional) Seed with demo users
npx prisma db seed
```

### 4. Start Development Servers

```bash
# Start both Next.js and WebSocket server concurrently
npm run dev
```

Or start them separately:

```bash
# Terminal 1: Next.js
npm run dev:next

# Terminal 2: WebSocket server
npm run dev:ws
```

### 5. Open the App

Visit [http://localhost:3000](http://localhost:3000)

**Demo Accounts** (after seeding):
- `alice@example.com` / `password123`
- `bob@example.com` / `password123`

## Project Structure

```
collab-editor/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed data
├── server/
│   └── websocket.ts           # Hocuspocus WebSocket server
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/          # Login, register, me endpoints
│   │   │   └── documents/     # CRUD + share + versions
│   │   ├── (dashboard)/       # Dashboard page
│   │   ├── editor/[id]/       # Editor page
│   │   ├── login/             # Login page
│   │   ├── register/          # Registration page
│   │   ├── globals.css        # Global styles + TipTap styles
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Root redirect
│   ├── components/
│   │   ├── editor/
│   │   │   ├── CollaborativeEditor.tsx   # Main editor with Yjs
│   │   │   ├── EditorToolbar.tsx         # Formatting toolbar
│   │   │   └── PresenceIndicator.tsx     # Online user avatars
│   │   └── ui/
│   │       └── ShareModal.tsx            # Document sharing dialog
│   ├── hooks/
│   │   └── useAuth.ts         # Auth store (Zustand)
│   ├── lib/
│   │   ├── auth.ts            # JWT utilities
│   │   └── prisma.ts          # Prisma client singleton
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   └── middleware.ts          # Route protection
├── .env.example
├── next.config.js
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── tsconfig.server.json
```

## Key Concepts

### Yjs CRDT
Yjs is a high-performance CRDT (Conflict-free Replicated Data Type) implementation that enables real-time collaboration. Changes from multiple users are automatically merged without conflicts, even when users are offline.

### Hocuspocus Server
The WebSocket server acts as a relay and persistence layer for Yjs documents. It handles:
- Authentication and authorization per document
- Syncing Yjs state between connected clients
- Persisting document state to PostgreSQL
- Managing awareness (cursor positions, user presence)

### Role-Based Access
- **Owner**: Full control — edit, share, delete
- **Editor**: Can edit document content
- **Viewer**: Read-only access, cursor not broadcast

## License

MIT
