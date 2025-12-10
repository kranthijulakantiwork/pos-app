# Food Truck POS System

A modern, offline-first Point of Sale (POS) application built for food trucks. This Progressive Web App (PWA) ensures reliable operation even in areas with poor or no internet connectivity.

## Features

- **Offline-First Architecture**: Continues to function seamlessly without an internet connection using IndexedDB for local data persistence.
- **Progressive Web App (PWA)**: Installable on devices, offering a native app-like experience.
- **Modern UI/UX**: Built with React, Tailwind CSS, and Radix UI for a responsive and accessible interface.
- **Real-time Updates**: Uses an event emitter pattern for efficient state management and UI updates.

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **UI Components**: [Radix UI](https://www.radix-ui.com/)
- **PWA Support**: `next-pwa`
- **Local Storage**: IndexedDB (Custom implementation)

## Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

## Installation

1.  Clone the repository:

    ```bash
    git clone <repository-url>
    cd <project-directory>
    ```

2.  Install dependencies:
    ```bash
    npm install
    # or
    yarn install
    ```

## Build and Run

### Development

To start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Production

To build the application for production:

```bash
npm run build -- --webpack
```

To start the production server:

```bash
npm start
```

## Project Structure

```
├── app/                # Next.js App Router pages and layouts
│   ├── api/            # API routes
│   ├── globals.css     # Global styles
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Main POS interface
├── components/         # Reusable UI components
├── hooks/              # Custom React hooks
├── lib/                # Core logic and utilities
│   └── pos/            # POS-specific logic (IndexedDB, Event Emitter)
├── public/             # Static assets (images, manifest.json)
├── styles/             # Additional styles
├── next.config.mjs     # Next.js and PWA configuration
├── package.json        # Project dependencies and scripts
└── tsconfig.json       # TypeScript configuration
```

## Architecture Overview

### Offline-First Data Layer

The application uses a custom `OfflineDataStore` (located in `lib/pos/offline-data-store.ts`) that interacts with `IndexedDB` (`lib/pos/indexed-db.ts`). This ensures that all transactions, menu items, and settings are stored locally on the device.

- **Writes**: Data is written to IndexedDB first.
- **Reads**: Data is read from IndexedDB to ensure speed and offline availability.
- **Sync**: (Future implementation) A synchronization mechanism will push local changes to the server when connectivity is restored.

### PWA Configuration

The project is configured as a PWA using `next-pwa` in `next.config.mjs`. It uses a service worker to cache assets and API responses, enabling the app to load instantly and work offline.

- **Manifest**: `public/manifest.json` defines the app's appearance and behavior when installed.
- **Service Worker**: Automatically generated and registered to handle caching strategies (StaleWhileRevalidate, CacheFirst, NetworkFirst).
