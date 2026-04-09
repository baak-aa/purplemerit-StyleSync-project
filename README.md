# StyleSync

## Project Overview

StyleSync is a full-stack tool that analyzes any website URL and extracts base design tokens (color, typography, spacing). Tokens are editable in a dashboard and immediately applied to a live component preview via CSS variables.

## Tech Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express + Puppeteer
- State: In-memory frontend state (no DB)

## Core Features

- URL analysis flow (`POST /analyze`)
- Fallback token response if scraping fails
- Token editor (colors, font family, font size, spacing)
- Real-time live preview updates via CSS variables
- Snapshot gallery (save and compare style guides)
- Animated loading skeletons and polished error UI
- Export tokens as JSON

## Setup Instructions

### 1. Run Backend

```bash
cd backend
npm install
npm run dev
```

Backend URL: `http://localhost:4000`

### 2. Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

### 3. Production Build

```bash
cd frontend
npm run build
```

## API

### `POST /analyze`

Request:

```json
{ "url": "https://example.com" }
```

Response shape:

```json
{
  "colors": {
    "primary": "#2563eb",
    "secondary": "#1e293b",
    "accent": "#0f766e"
  },
  "typography": {
    "fontFamily": "Inter, sans-serif",
    "baseSize": "16px"
  },
  "spacing": {
    "base": 8
  }
}
```

When blocked/failing, fallback tokens are returned with:

```json
{
  "fallback": true,
  "message": "Scraping failed, fallback tokens returned."
}
```

## What We Done (3 Website Style Guides)

This is what we done: extracted and previewed design tokens from Microsoft, Amazon, and Dribbble URLs in StyleSync.

### 1. Microsoft Style Guide Extraction

![Microsoft Style Guide](docs/screenshots/microsoft-style-guide.png)
![alt text](<Screenshot (352).png>)

### 2. Amazon Style Guide Extraction

![Amazon Style Guide](docs/screenshots/amazon-style-guide.png)
![alt text](<Screenshot (353).png>)

### 3. Dribbble Style Guide Extraction

![Dribbble Style Guide](docs/screenshots/dribbble-style-guide.png)
![alt text](<Screenshot (354).png>)

Use these exact file names in your repo:

- `docs/screenshots/microsoft-style-guide.png`
- `docs/screenshots/amazon-style-guide.png`
- `docs/screenshots/dribbble-style-guide.png`

## Deployment Links

- Frontend (Vercel): `https://your-frontend-domain.vercel.app`
- Backend (Render/Railway): `https://your-backend-domain`

Set frontend environment variable in Vercel:

- `VITE_API_BASE_URL=https://your-backend-domain`

## Submission Checklist

- Working URL analysis + fallback
- Live preview updates with token edits
- At least 3 saved snapshots visible in gallery
- README includes screenshots + deployment links
