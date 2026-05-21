# ManuFlow — Production Intelligence Platform

A production-ready, enterprise-grade frontend for manufacturing operations. Built with React 18, TypeScript, Vite, Tailwind CSS, and a full real-time stack.

---

## ⚡ Quick Start

```bash
# 1. Clone / extract the project
cd manuflow

# 2. Copy environment config
cp .env.example .env

# 3. Edit .env to point at your backend
#    VITE_API_URL=http://localhost:8000/api
#    VITE_SOCKET_URL=http://localhost:8000

# 4. Install dependencies
npm install

# 5. Start development server
npm run dev
```

Open **http://localhost:5173** — you'll land on the login page.

---

## 🏗️ Tech Stack

| Layer | Library |
|---|---|
| Framework | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS + custom design tokens |
| UI Components | Radix UI primitives + custom built |
| Data Fetching | TanStack React Query v5 |
| Global State | Zustand (persisted) |
| Forms | React Hook Form + Zod |
| HTTP Client | Axios (JWT interceptor) |
| Real-time | Socket.IO client |
| Animations | Framer Motion |
| Charts | Recharts |
| Routing | React Router v6 |

---

## 📁 Project Structure

```
src/
├── api/
│   ├── axiosInstance.ts     # Axios + JWT interceptor
│   └── services.ts          # All API modules (auth, inventory, recipes, mixer, packaging, alerts)
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx    # Root shell (sidebar + outlet)
│   │   ├── AuthGuard.tsx    # Route protection + socket init
│   │   └── Sidebar.tsx      # Collapsible nav + theme toggle
│   └── ui/
│       └── index.tsx        # Button, Input, Select, Badge, Card, Modal, Table, Toast, Skeleton
├── hooks/
│   └── useApi.ts            # All React Query hooks (queries + mutations)
├── pages/
│   ├── Login.tsx            # JWT login form
│   ├── Dashboard.tsx        # Stats, charts, recent batches
│   ├── Inventory.tsx        # Stock table + add item modal
│   ├── Recipes.tsx          # Recipe grid/table + create recipe modal
│   ├── Production.tsx       # Batch management + complete batch
│   ├── Packaging.tsx        # Bulk → packet converter
│   └── Alerts.tsx           # Low-stock notification panel
├── services/
│   └── socket.ts            # Socket.IO client + React Query invalidation
├── store/
│   └── index.ts             # Zustand: auth, inventory, alerts, UI
├── types/
│   └── index.ts             # Full TypeScript interfaces
└── lib/
    └── utils.ts             # cn(), formatDate(), formatCurrency(), stock helpers
```

---

## 🔌 Backend API Contract

### Auth
```
POST /auth/login          { email, password } → { user, token }
GET  /auth/me             → { user }
```

### Inventory
```
GET  /inventory           → InventoryItem[]
POST /inventory/create    CreateInventoryDto → InventoryItem
```

### Recipes
```
GET  /recipes             → Recipe[]
POST /recipes/create      CreateRecipeDto → Recipe
```

### Production (Mixer)
```
GET  /mixer/batches            → ProductionBatch[]
POST /mixer/create-batch       CreateBatchDto → ProductionBatch
PUT  /mixer/complete-batch/:id CompleteBatchDto → ProductionBatch
```

### Packaging
```
GET  /packaging/jobs      → PackagingJob[]
POST /packaging/pack      PackDto → PackagingJob
```

### Alerts
```
GET  /alerts/low-stock    → { lowRawMaterials, lowFinishedProducts, lowPackaging }
```

---

## 🔌 Socket.IO Events

The client listens on these server-emitted events:

| Event | Triggers |
|---|---|
| `stock:update` | Invalidates `inventory` + `alerts` queries |
| `production:created` | Invalidates `batches` + `dashboard` queries |
| `alerts:low-stock` | Invalidates `alerts` query |

Connection is established automatically after login with the JWT token as `auth.token`.

---

## 🎨 Design System

- **Font**: Syne (display) + JetBrains Mono (code)
- **Theme**: Dark-first with full light mode, toggled per-user and persisted
- **Colors**: Brand green (`#22c55e`) accent on dark/light neutral backgrounds
- **Components**: Glass-morphism cards, animated sidebar, skeleton loaders, toast notifications
- **Responsive**: Works on mobile (collapsed sidebar) through desktop widescreen

---

## 🛡️ Validation Rules

- **Login**: Email format + min 6-char password (Zod)
- **Inventory**: Quantity ≥ 0, unit required, cost ≥ 0
- **Recipe**: ≥ 1 ingredient, each with valid material ID + quantity > 0
- **Production**: Stock check runs client-side before submission — submit is disabled if any ingredient is insufficient
- **Packaging**: All fields required, packet size and count > 0
- **Expired items**: Highlighted in the inventory table with badge + row tint
- **Low stock**: Row highlight + alert badge; count shown in sidebar nav icon

---

## 🚀 Build for Production

```bash
npm run build
# Output → dist/
# Serve with: npx serve dist
```

Chunks produced (gzip sizes):
- `react-vendor` — 58 KB
- `chart-vendor` — 108 KB
- `motion-vendor` — 36 KB
- `form-vendor` — 23 KB
- App code — 44 KB

---

## 🌍 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api` | Backend REST API base URL |
| `VITE_SOCKET_URL` | `http://localhost:8000` | Socket.IO server URL |
