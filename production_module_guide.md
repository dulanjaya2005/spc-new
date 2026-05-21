# Finished Product & Production Management Backend Guide 🎓

මෙම මාර්ගෝපදේශය (Guide) මඟින් Spicy Product Delivery Shop පද්ධතියේ **Finished Product & Production Management Module** එකෙහි backend එක ඔයාම තනිවම සාදා ගන්නා ආකාරය පියවරෙන් පියවර පැහැදිලි කර දෙයි. 

අපි මීට පෙර නිර්මාණය කළ මූලික `Mixer` module එක පදනම් කරගෙන, ඉතිරි සංකීර්ණ කොටස් (FIFO deduction, Expiry, Packaging/Bulk conversion, Alerts) එකතු කරන ආකාරය මෙහි අඩංගු වේ.

---

## 🧭 System Workflow Overview

නිෂ්පාදන ක්‍රියාවලිය සිදුවන ආකාරය සාරාංශයක් ලෙස පහත සටහනෙන් බලාගත හැක:

```mermaid
graph TD
    A["Raw Materials (In Stock)"] -->|"Step 1: Raw Material Validation & FIFO"| B["Mixer Batch (DRAFT Status)"]
    B -->|"Step 2: Weighing & Actual Output"| C["Mixer Batch (FINISHED Status)"]
    C -->|"Step 3: Stock Update"| D["Finished Bulk Stock (e.g. 10kg Curry Powder)"]
    D -->|"Step 4: Packaging Management"| E["Packets Stock (e.g. 100g, 200g Packets)"]
```

---

## 🛠️ Step 1: Recipe (Finished Product Master) Management

නිෂ්පාදනයක් කිරීමට ප්‍රථමයෙන්, එම නිමි භාණ්ඩය සෑදීමට අවශ්‍ය අමුද්‍රව්‍ය ප්‍රමාණ (Standard Recipe) නිර්වචනය කර තැබිය යුතුය.

### 1. Recipe Schema Design (`models/Recipe.js`)
අලුතින් `Recipe` නමින් schema එකක් හදන්න. එමඟින් නිමි භාණ්ඩයට අවශ්‍ය raw materials වල ප්‍රමාණ (Templates) සේව් කර තැබිය හැක.

```javascript
const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
    finishedProduct: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Inventory', // finished product ID
        required: true,
        unique: true
    },
    ingredients: [
        {
            rawMaterial: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Inventory', // raw material ID
                required: true
            },
            quantityRequired: {
                type: Number, // e.g., 0.5 (kg or units)
                required: true
            }
        }
    ],
    expectedOutputWeight: {
        type: Number, // e.g., 1 (kg) - Expected output for these ingredients
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Recipe', recipeSchema);
```

### 💡 ඔයා කළ යුතු දේ:
* **Endpoints:** `POST /api/recipes/create`, `GET /api/recipes`, `PUT /api/recipes/:id`, `DELETE /api/recipes/:id` ලෙස සාදා ගන්න.
* **Logic:** Recipe එකක් create කිරීමේදී `finishedProduct` එක ඇත්තටම Inventory එකේ තියෙනවද සහ `ingredients` වල තියෙන raw materials ඇත්තටම Inventory එකේ තියෙනවද කියා validate කරන්න.

---

## ⚖️ Step 2: FIFO (First-In, First-Out) Raw Material Validation & Deduction

FIFO ක්‍රමය යනු **පළමුව මිලදී ගත් අමුද්‍රව්‍ය තොග පළමුව නිෂ්පාදනය සඳහා යොදා ගැනීමයි**. මේ සඳහා raw materials වල `purchaseDate` හෝ `expiryDate` උපයෝගී කරගත හැක.

### FIFO Algorithm ක්‍රියාත්මක කරන ආකාරය:

අපි හිතමු අපිට **Test Chilly 2kg** අවශ්‍යයි කියා. Inventory එකේ Chilly වල විවිධ දිනවල ගත් batches 3ක් තියෙනවා:
1. Batch A: 1kg (Purchase Date: May 1)
2. Batch B: 1.5kg (Purchase Date: May 5)
3. Batch C: 3kg (Purchase Date: May 10)

FIFO ක්‍රමයට අනුව අපි Batch A එකෙන් 1kg ගෙන ඉතිරි 1kg Batch B එකෙන් ලබාගත යුතුය.

```mermaid
graph TD
    A[Start: Need 2kg Chilly] --> B[Query Chilly Stock Batches Sorted by Purchase Date Ascending]
    B --> C[Loop Batches]
    C --> D{"Batch A (1kg) <br>Is it enough?"}
    D -- No --> E[Deduct all 1kg from Batch A <br>Remaining needed: 1kg]
    E --> F{"Batch B (1.5kg) <br>Is it enough?"}
    F -- Yes --> G[Deduct 1kg from Batch B <br>Remaining needed: 0kg]
    G --> H[End: FIFO Deduction Success]
```

### 💻 FIFO Logic Code Structure Example:
ඔයාගේ `MixerController.js` එකේ stock deduct කරන කොට පහත ආකාරයේ algorithm එකක් ලියන්න:

```javascript
const deductStockFIFO = async (rawMaterialId, totalQuantityNeeded) => {
    // 1. Query all inventory batches for this raw material, sorted by oldest first
    // Note: If you store batches as separate documents in Inventory, sort by purchaseDate: 1
    const stockBatches = await Inventory.find({ 
        _id: rawMaterialId,
        quantity: { $gt: 0 },
        expiryDate: { $gt: new Date() } // Prevent expired ingredients
    }).sort({ purchaseDate: 1 });

    let remainingNeeded = totalQuantityNeeded;

    for (const batch of stockBatches) {
        if (remainingNeeded <= 0) break;

        if (batch.quantity >= remainingNeeded) {
            // This batch has enough stock
            batch.quantity -= remainingNeeded;
            batch.costPrice = batch.quantity * batch.unitPrice;
            await batch.save();
            remainingNeeded = 0;
        } else {
            // Deduct whatever is available and move to the next batch
            remainingNeeded -= batch.quantity;
            batch.quantity = 0;
            batch.costPrice = 0;
            await batch.save();
        }
    }

    if (remainingNeeded > 0) {
        throw new Error(`Insufficient non-expired stock. Still missing: ${remainingNeeded}`);
    }
};
```

---

## 📦 Step 3: Packaging Management (Bulk to Packet Conversion)

නිෂ්පාදනය කරන ලද Bulk Spicy Powder (උදා: 10kg bulk curry powder) කුඩා පැකට් වලට (100g, 200g, 500g) ඇසිරීම මෙහිදී සිදුවේ.

### 1. Packaging Material Schema Design (`models/PackagingMaterial.js`)
ඇසුරුම්කරණයට අවශ්‍ය හිස් බෑග්, බෝතල් සහ පෙට්ටි වල තොග පාලනය කිරීමට මෙය අවශ්‍ය වේ.

```javascript
const mongoose = require('mongoose');

const packagingMaterialSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true }, // e.g., "100g Empty Packet Bag"
    quantity: { type: Number, required: true, default: 0 },
    costPrice: { type: Number, required: true } // Unit cost of 1 packet bag
}, { timestamps: true });

module.exports = mongoose.model('PackagingMaterial', packagingMaterialSchema);
```

### 2. Packaging Process Logic Flow (Bulk ➡️ Packets)
අපි හිතමු **10kg Bulk Curry Powder** එකෙන් **100g පැකට් 50ක්** හදන්න අවශ්‍යයි කියලා.
* **Bulk Powder Deducted:** `50 * 100g = 5kg` bulk stock එකෙන් අඩු විය යුතුය.
* **Packaging Materials Deducted:** හිස් පැකට් බෑග් (100g size) 50ක් තොගයෙන් අඩු විය යුතුය.
* **Finished Packets Created/Added:** `100g Curry Powder Packets` වල තොගය 50කින් වැඩි විය යුතුය.

#### 💻 Packaging API Controller Example:
```javascript
const packBulkProduct = async (req, res) => {
    const { bulkProductId, packetProductId, emptyPacketMaterialId, packetSizeGrams, packetCount } = req.body;

    try {
        const totalWeightNeededKg = (packetSizeGrams * packetCount) / 1000; // e.g. (100g * 50) / 1000 = 5kg

        // 1. Validate Bulk Product Stock
        const bulkProduct = await Inventory.findById(bulkProductId);
        if (bulkProduct.quantity < totalWeightNeededKg) {
            return res.status(400).json({ msg: "Insufficient bulk stock to pack" });
        }

        // 2. Validate Empty Packet Bag Stock
        const emptyPackets = await PackagingMaterial.findById(emptyPacketMaterialId);
        if (emptyPackets.quantity < packetCount) {
            return res.status(400).json({ msg: "Insufficient empty packaging bags" });
        }

        // 3. Deduct Bulk Stock
        bulkProduct.quantity -= totalWeightNeededKg;
        bulkProduct.costPrice = bulkProduct.quantity * bulkProduct.unitPrice;
        await bulkProduct.save();

        // 4. Deduct Packaging Materials
        emptyPackets.quantity -= packetCount;
        await emptyPackets.save();

        // 5. Add Packet Stock (e.g. 100g Curry Powder Packets)
        const packetProduct = await Inventory.findById(packetProductId);
        packetProduct.quantity += packetCount;
        
        // Calculate new cost: bulk powder cost + packet bag cost
        const bagCostContribution = emptyPackets.costPrice * packetCount;
        const bulkPowderCostContribution = bulkProduct.unitPrice * totalWeightNeededKg;
        const totalPackingBatchCost = bagCostContribution + bulkPowderCostContribution;
        
        // Update price if necessary
        packetProduct.costPrice = packetProduct.quantity * packetProduct.unitPrice;
        await packetProduct.save();

        res.status(200).json({ msg: "Packaging completed successfully!" });
    } catch (error) {
        res.status(500).json({ msg: "Server error" });
    }
};
```

---

## 🚨 Step 4: Expiry Management & Low Stock Alerts

නිෂ්පාදනය කරන Spicy Products වල කල් ඉකුත්වීමේ දින සහ අඩු තොග (Low Stock) පිළිබඳ දැනුම්දීම් ලබාගැනීම.

### 1. Near Expiry Alerts (දින 30ක් ඇතුලත කල් ඉකුත්වන ද්‍රව්‍ය)
මෙම query එක මඟින් ඉදිරි දින 30 ඇතුළත කල් ඉකුත්වන අමුද්‍රව්‍ය හෝ නිෂ්පාදන ලබාගත හැක:

```javascript
const getNearExpiryAlerts = async (req, res) => {
    try {
        const today = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(today.getDate() + 30);

        const items = await Inventory.find({
            expiryDate: {
                $gte: today,
                $lte: thirtyDaysFromNow
            }
        });
        res.status(200).json(items);
    } catch (error) {
        res.status(500).json({ msg: "Server error" });
    }
};
```

### 2. Expired Stock Alerts (කල් ඉකුත් වූ ද්‍රව්‍ය)
```javascript
const getExpiredStock = async (req, res) => {
    const expiredItems = await Inventory.find({ expiryDate: { $lt: new Date() } });
    res.status(200).json(expiredItems);
};
```

### 3. Low Stock Alerts (තොග අවම මට්ටමක පවතින ද්‍රව්‍ය)
Inventory schema එකට `minStockAlertLevel` නමින් field එකක් ඇතුලත් කරගන්න. 

```javascript
const getLowStockAlerts = async (req, res) => {
    // Finds items where current quantity is less than or equal to their safe alert level
    const lowStockItems = await Inventory.find({
        $expr: { $lte: ["$quantity", "$minStockAlertLevel"] }
    });
    res.status(200).json(lowStockItems);
};
```

---

## 🏆 Summary Checklist for Self-Implementation

ඔයා මේ දේවල් එකින් එක තනිවම හදද්දී පහත checklist එක පාවිච්චි කරන්න:

- [ ] **Recipe Module:**
  - [ ] `models/Recipe.js` schema එක සාදන්න.
  - [ ] Recipe create/edit/delete CRUD endpoints ලියන්න.
- [ ] **FIFO stock deduction:**
  - [ ] `MixerController.js` එකෙහි raw material deduct කරන logic එකට FIFO sorting (`purchaseDate: 1`) එකතු කරන්න.
  - [ ] කල් ඉකුත් වූ අමුද්‍රව්‍ය භාවිත කිරීම වැලැක්වීමට `expiryDate: { $gt: new Date() }` filter එක දමන්න.
- [ ] **Packaging Module:**
  - [ ] `models/PackagingMaterial.js` schema එක සාදන්න.
  - [ ] Bulk stock එක පැකට් බවට පත් කිරීමේ `/api/packaging/convert` endpoint එක ලියන්න.
- [ ] **Alerts & Expiry:**
  - [ ] Near-expiry, Expired, සහ Low-stock සඳහා endpoints සාදා query ලියන්න.

මෙම කේතයන් සහ logic සම්බන්ධයෙන් ඕනෑම තැනකදී ගැටලුවක් මතු වුවහොත්, මගෙන් විමසන්න. මම ඔයාට ලියපු code එකේ ඇති වැරදි පෙන්වා දෙමින් එය නිවැරදි කරගන්න උදව් කරන්නම්! Happy Coding! 💻🔥
