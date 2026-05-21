# ManuFlow — System Architecture & Technical Specification

This document provides a highly detailed, comprehensive system architecture and technical specification for **ManuFlow**, an intelligent internal production and delivery shop management system. It serves as a thorough onboarding and handoff reference for senior software engineers.

---

## 1. System Architecture Overview

ManuFlow is built using the **MERN (MongoDB, Express, React, Node.js)** architecture pattern, utilizing a decoupled RESTful API design.

```mermaid
graph TD
    subgraph Frontend [React Frontend - Port 5173]
        UI[UI Components - Syne / JetBrains Mono]
        ZStore[Zustand Store - Persisted Auth & UI]
        RQ[TanStack Query - Data Fetching & Caching]
        WS_Client[Socket.io Client - Event Listener]
    end

    subgraph Backend [Express API - Port 8000]
        Server[server.js - Server Entrypoint]
        Routes[Express Routers - /api/auth, /api/inventory...]
        AuthM[authMiddleware - JWT Verifier]
        RoleM[roleMiddleware - RBAC Enforcer]
        Controllers[API Controllers - FIFO, Batch Costing]
        WS_Server[Socket.io Server - Real-time Broadcaster]
    end

    subgraph Database [Storage Layer]
        MongoDB[(MongoDB Atlas - Direct Replica Shard Set)]
    end

    UI --> ZStore
    UI --> RQ
    RQ -->|HTTP / Bearer JWT| AuthM
    AuthM --> RoleM
    RoleM --> Controllers
    Controllers -->|Mongoose ODM| MongoDB
    WS_Server -->|WebSockets / Polling| WS_Client
    WS_Client -->|Invalidate Query Keys| RQ
```

### Core Architecture Components:
1. **Decoupled API Routing:** Built with modular Express routers mounted in the central `server.js` file, ensuring separation of concerns.
2. **Direct Shard MongoDB Connection:** Uses a custom direct replica set connection string rather than standard `mongodb+srv://` to bypass local ISP DNS resolution issues (SLT/Dialog) in Sri Lanka.
3. **Role-Based Access Control (RBAC):** Restricts administrative endpoints (Staff CRUD, raw material inventory additions, recipes) to verified roles using specialized JWT extraction and role middleware.
4. **WebSocket Sync Engine:** Features a integrated `socket.io` server that broadcasts live events on stock updates, mixer batch completion, and near-expiry alerts, driving a reactive, zero-refresh frontend.

---

## 2. Directory Structure

```
backend/
├── config/                 # Database and server configurations
├── controllers/            # Controller logic (handles requests, validations, algorithms)
│   ├── AlertController.js  # Dynamically aggregates stock level and expiry warnings
│   ├── AuthController.js   # Manages Auth & secure Admin-only Staff CRUD
│   ├── InventoryController.js # Handles raw materials and bulk stock levels
│   ├── MixerController.js  # Runs raw material mixing batches & FIFO deductions
│   ├── PackagingController.js # Converts bulk product into retail packets
│   └── RecipeController.js # Manages finished goods ingredient masters
├── middleware/             # Express middlewares
│   ├── authMiddleware.js   # Validates JWT tokens and injects req.user
│   └── roleMiddleware.js   # Enforces role permissions (Admin, Manager, Operator)
├── models/                 # Mongoose Database Schemas (User, Inventory, Recipe, etc.)
└── server.js               # Application entrypoint and socket setup
```

---

## 3. Database Schema Specification (All Mongoose Models)

Below are the formal, concrete schema structures deployed in MongoDB Atlas via Mongoose ODM.

### 3.1 User & Staff Schema
Stores standard authentication credentials and RBAC roles (`admin`, `manager`, `cashier`, `operator`).
```javascript
const userSchema = new mongoose.Schema({
  firstName:   { type: String, required: true },
  lastName:    { type: String },
  email:       { type: String, required: true, unique: true },
  phoneNumber: { type: String, required: true },
  password:    { type: String, required: true },
  role:        { type: String, required: true, enum: ['admin', 'manager', 'cashier', 'operator'] }
}, { timestamps: true });
```

### 3.2 Inventory Schema
Enforces strict batching. Each purchase batch has its own price, purchase date, and expiry date to execute true FIFO accounting.
```javascript
const inventorySchema = new mongoose.Schema({
  code:               { type: String, required: true }, // Not unique, groups batches of same item
  name:               { type: String, required: true },
  description:        { type: String },
  costPrice:          { type: Number, required: true },
  unitPrice:          { type: Number, required: true },
  initialQty:         { type: Number, required: true },
  quantity:           { type: Number, required: true },
  purchaseDate:       { type: Date,   required: true },
  expiryDate:         { type: Date },
  minStockAlertLevel: { type: Number, default: 10 }
}, { timestamps: true });
```

### 3.3 Recipe Schema (Finished Product Template)
Defines ingredients and raw material quantities required to produce bulk finished goods.
```javascript
const recipeSchema = new mongoose.Schema({
  finishedProduct:      { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
  name:                 { type: String, required: true },
  status:               { type: String, enum: ["DRAFT", "ACTIVE"], default: "DRAFT" },
  ingredients: [
    {
      rawMaterial:      { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
      quantityRequired: { type: Number, required: true }
    }
  ],
  expectedOutputWeight: { type: Number, required: true } // in kg
}, { timestamps: true });
```

### 3.4 MixerBatch Schema (Production Runs)
Logs active mixing runs, the exact batches of raw materials used, and historical unit prices at the time of deduction.
```javascript
const mixerBatchSchema = new mongoose.Schema({
  batchNumber:       { type: String, required: true, unique: true },
  recipe:            { type: Schema.Types.ObjectId, ref: "Recipe", required: true },
  status:            { type: String, enum: ["DRAFT", "FINISHED", "CANCELLED"], default: "DRAFT" },
  rawMaterialsUsed: [
    {
      inventoryItem:    { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
      quantityDeducted: { type: Number, required: true },
      purchaseDate:     { type: Date },
      expiryDate:       { type: Date },
      unitPrice:        { type: Number }
    }
  ],
  expectedOutput:    { type: Number, required: true },
  actualOutput:      { type: Number, default: 0 },
  manufacturingDate: { type: Date,   default: Date.now },
  expiryDate:        { type: Date }
}, { timestamps: true });
```

### 3.5 PackagingMaterial Schema
Manages empty retail packets and retail bags.
```javascript
const packagingMaterialSchema = new mongoose.Schema({
  code:               { type: String, required: true, unique: true },
  name:               { type: String, required: true },
  quantity:           { type: Number, required: true },
  costPrice:          { type: Number, required: true },
  minStockAlertLevel: { type: Number, default: 100 }
}, { timestamps: true });
```

### 3.6 Sales & Invoicing Schema
Records retail transactions at the point of sale.
```javascript
const salesSchema = new mongoose.Schema({
  invoiceNo:     { type: Number, required: true, unique: true },
  cart:          { type: Array,  required: true },
  customer:      { type: Object, required: true }, // Sub-document matching Customer schema profile
  imei:          { type: String },
  finalTotal:    { type: Number, required: true },
  paymentMethod: { type: String, required: true }, // e.g., "cash", "card", "credit"
  total:         { type: Number, required: true },
  user:          { type: Schema.Types.ObjectId, ref: "User", required: true },
  status:        { type: String, enum: ["completed", "pending", "returned"], default: "completed" }
}, { timestamps: true });
```

### 3.7 Customer Schema
Manages the CRM registry, outstanding balance credit tracking, loyalty rewards points, and status restrictions.
```javascript
const customerSchema = new mongoose.Schema({
  name:               { type: String, required: true, trim: true },
  mobile:             { type: String, required: true, unique: true, trim: true },
  email:              { type: String, lowercase: true, trim: true },
  address:            { type: String },
  outstandingBalance: { type: Number, default: 0 },
  loyaltyPoints:      { type: Number, default: 0 },
  status:             { type: String, enum: ["active", "blacklisted"], default: "active" },
  purchaseHistory:    [{ type: Schema.Types.ObjectId, ref: "Sales" }]
}, { timestamps: true });
```


---

## 4. Key Security & Authorization Middlewares

### 4.1 `authMiddleware.js`
Validates JWT tokens passed inside the HTTP header (`Authorization: Bearer <Token>`), decodes the user metadata, and mounts it into the Express request flow.
```javascript
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded.user; // contains id, role, email
```

### 4.2 `roleMiddleware.js`
Restricts access to specific secure endpoints based on user roles. Rejects unauthorized access with a `403 Forbidden` error.
```javascript
const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ msg: 'Access denied: insufficient permissions' });
    }
    next();
  };
};
```

---

## 5. Algorithmic Processing Engine

### 5.1 First-In, First-Out (FIFO) Inventory Deduction
To prevent spoilage and compute accurate gross profits, ingredients are deducted from the oldest unexpired batches:
1. Queries active inventory items (grouped by product classification `code`) where `quantity > 0`.
2. Excludes expired items (`expiryDate > Date.now()`).
3. Sorts batches by `purchaseDate` in ascending order.
4. Progressively deducts the requested quantity across batches until satisfied. Updates batch totals in MongoDB.

### 5.2 Bulk to Packet Cost Accounting Math
Converts bulk powder (e.g., loose curry powder in kg) into individual retail packets (e.g., 100g packets):
1. **Deductions:** Deducts plastic bags from `PackagingMaterial` stock, and deducts raw powder weight (kg) from bulk inventories using the FIFO bulk deduction algorithm.
2. **Batch Cost Calculation:** Calculates the total cost of the packing run:
   $$\text{Batch Cost} = (\text{Bags Count} \times \text{Bag Price}) + \text{Cost of Bulk Powder Deducted}$$
3. **Average Unit Cost Rebalancing:** Dynamically updates the finished packet stock, recalculating its weighted cost price:
   $$\text{New Cost Price} = \frac{(\text{Current Packet Stock} \times \text{Current Unit Price}) + \text{Packing Batch Cost}}{\text{Current Packet Stock} + \text{New Packet Count}}$$

---

## 6. Frontend Architectural Integration

The frontend code uses several advanced styling and state-management patterns:

### 6.1 Font & Typography Specs
The UI is loaded with two Google Web Fonts to guarantee a premium technical look:
* **Syne:** Employed as the primary geometric display typeface for high-impact figures, stats, widgets, and headings.
* **JetBrains Mono:** Employed for technical text elements (e.g. batch numbers, raw material barcodes, MongoDB IDs, and decimal numbers).

### 6.2 HSL Variable-Based Dark Mode
Styling is configured using custom TailWind utility classes over dynamic HSL values:
* **Rich Charcoal Slates:** The background uses Slate-Zinc HSL mixes (`--background: 220 20% 6%`) that reduce eye fatigue during long warehouse shifts.
* **Vibrant Emerald Accents:** A pure neon emerald theme (`--primary: 142 70% 45%`) handles all indicators, active statuses, and dashboard charts.
* **Glassmorphism Design Tokens:** Elements use `.glass-card` and `.stat-card` wrappers that feature blur backdrops (`backdrop-blur-md bg-white/5 border border-white/10`) to look extremely premium.

### 6.3 State Persistence (Zustand)
User authentication is managed through a Zustand store persisted directly in the browser's local storage:
```typescript
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'manuflow_auth' }
  )
);
```

### 6.4 Socket-Driven React Invalidation
Instead of continuous interval polling, the React UI listens for WebSocket broadcast events via `socket.io-client`:
* On events like `stock:update`, `production:created`, or `alerts:low-stock`, the client intercepts the broadcast and triggers invalidation on TanStack Query cache keys:
  ```typescript
  queryClient.invalidateQueries({ queryKey: ['inventory'] });
  queryClient.invalidateQueries({ queryKey: ['alerts'] });
  ```
* This causes TanStack Query to perform an invisible background HTTP refetch, maintaining a perfectly synchronized dashboard in real-time.
