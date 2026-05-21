import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether
from reportlab.lib.units import inch

pdf_path = r"c:\Users\Shanuka\Desktop\New folder\backend_architecture_specification.pdf"
doc = SimpleDocTemplate(pdf_path, pagesize=letter,
                        rightMargin=54, leftMargin=54,
                        topMargin=54, bottomMargin=54)

styles = getSampleStyleSheet()

# Corporate Themes
PRIMARY = colors.HexColor('#2C3E50') # Charcoal Navy
SECONDARY = colors.HexColor('#C0392B') # Spicy Red
ACCENT = colors.HexColor('#16A085') # Dark Emerald
TEXT_COLOR = colors.HexColor('#34495E')
MUTED = colors.HexColor('#7F8C8D')
BG_CODE = colors.HexColor('#F4F6F6')
BORDER_CODE = colors.HexColor('#D5D8DC')

# Custom Styles
title_style = ParagraphStyle(
    'TitleStyle',
    parent=styles['Heading1'],
    fontName='Helvetica-Bold',
    fontSize=26,
    leading=30,
    textColor=SECONDARY,
    alignment=1,
    spaceAfter=15
)

subtitle_style = ParagraphStyle(
    'SubtitleStyle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=12,
    leading=16,
    textColor=MUTED,
    alignment=1,
    spaceAfter=40
)

h1_style = ParagraphStyle(
    'H1Style',
    parent=styles['Heading2'],
    fontName='Helvetica-Bold',
    fontSize=15,
    leading=19,
    textColor=PRIMARY,
    spaceBefore=18,
    spaceAfter=10,
    keepWithNext=True
)

h2_style = ParagraphStyle(
    'H2Style',
    parent=styles['Heading3'],
    fontName='Helvetica-Bold',
    fontSize=11,
    leading=14,
    textColor=ACCENT,
    spaceBefore=8,
    spaceAfter=4,
    keepWithNext=True
)

body_style = ParagraphStyle(
    'BodyStyle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9.5,
    leading=14,
    textColor=TEXT_COLOR,
    spaceAfter=6
)

code_style = ParagraphStyle(
    'CodeStyle',
    parent=styles['Normal'],
    fontName='Courier',
    fontSize=8,
    leading=10.5,
    textColor=colors.HexColor('#2E4053'),
    backColor=BG_CODE,
    borderColor=BORDER_CODE,
    borderWidth=0.5,
    borderPadding=6,
    spaceBefore=4,
    spaceAfter=8
)

info_box_style = ParagraphStyle(
    'InfoBoxStyle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=13,
    textColor=colors.HexColor('#78281F'),
    backColor=colors.HexColor('#FDEDEC'),
    borderColor=colors.HexColor('#F5B7B1'),
    borderWidth=0.5,
    borderPadding=8,
    spaceBefore=6,
    spaceAfter=10
)

story = []

# =========================================================================
# TITLE PAGE
# =========================================================================
story.append(Spacer(1, 1.2 * inch))
story.append(Paragraph("Spicy Product Delivery Shop", title_style))
story.append(Paragraph("System Architecture & Database Specification", ParagraphStyle('Sub', parent=title_style, fontSize=16, leading=20, textColor=PRIMARY)))
story.append(Spacer(1, 0.2 * inch))
story.append(Paragraph("A comprehensive system specification covering Node.js architecture, Mongoose schemas, FIFO batching, and cost accounting algorithms.", subtitle_style))
story.append(Spacer(1, 2.0 * inch))

meta_text = """
<b>Author:</b> Pasindu Shyaminda & Antigravity AI<br/>
<b>Date:</b> May 2026<br/>
<b>Version:</b> 1.1.0 (Hardened Sales & CRM System Specification)<br/>
<b>Modules:</b> All 9 Core Database Modules Deployed<br/>
<b>Database Model:</b> MongoDB Atlas / Mongoose ODM
"""
story.append(Paragraph(meta_text, ParagraphStyle('Meta', parent=body_style, alignment=1, fontSize=9.5, leading=16)))
story.append(PageBreak())

# =========================================================================
# SECTION 1: ARCHITECTURE OVERVIEW
# =========================================================================
story.append(Paragraph("1. System Architecture Overview", h1_style))
story.append(Paragraph("The system is designed following the decoupled <b>MERN (MongoDB, Express, React, Node.js)</b> architecture pattern. The backend acts as a highly resilient RESTful API executing computational inventories, FIFO raw material deductions, real-time packaging costing math, and automated alert queries.", body_style))

conn_info = """
• <b>Node.js & Express:</b> The core application runtime listening on <code>Port 8000</code>. Employs Express router mounts to direct calls to controllers.<br/>
• <b>Mongoose ODM:</b> Used as the Object Document Mapper to define static schemas, validations, and virtual populated fields.<br/>
• <b>MongoDB Shard-List Connection:</b> Hardened to direct shard connections for maximum stability, bypassing SRV record lookups that crash on certain local ISP networks.<br/>
• <b>JWT Middleware:</b> Intercepts and decodes standard JSON Web Tokens in the Authorization header to authenticate requests.
"""
story.append(Paragraph(conn_info, body_style))
story.append(Spacer(1, 10))

# =========================================================================
# SECTION 2: FILE TREE
# =========================================================================
story.append(Paragraph("2. Backend Directory Structure Walkthrough", h1_style))
story.append(Paragraph(
    "backend/<br/>"
    "├── config/                 # Database configurations<br/>"
    "├── controllers/            # Controller logic (handles requests, validations, algorithms)<br/>"
    "│   ├── AlertController.js<br/>"
    "│   ├── AuthController.js<br/>"
    "│   ├── InventoryController.js<br/>"
    "│   ├── MixerController.js<br/>"
    "│   ├── PackagingController.js<br/>"
    "│   ├── RecipeController.js<br/>"
    "│   └── SalesController.js  # Secures packet checkout, FIFO batches, returns, & CRM<br/>"
    "├── middleware/             # Middlewares (CORS, JWT Authentication)<br/>"
    "│   └── authMiddleware.js<br/>"
    "├── models/                 # Mongoose Schemas (User, Inventory, Recipe, MixerBatch, etc.)<br/>"
    "└── server.js               # Application entry-point and port mounts",
    code_style
))
story.append(PageBreak())

# =========================================================================
# SECTION 3: DATABASE SCHEMA DESIGN
# =========================================================================
story.append(Paragraph("3. Mongoose Database Schema Design (All 9 Modules)", h1_style))
story.append(Paragraph("Below is the formal, concrete definition of all 9 Mongoose models deployed in the system. The collections are modeled to support batching, tracking, expiration alerts, sales invoicing, and cash drawers.", body_style))

# 3.1 User Schema
user_sch = []
user_sch.append(Paragraph("3.1 User Schema", h2_style))
user_sch.append(Paragraph(
    'const userSchema = new mongoose.Schema({\n'
    '  firstName:   { type: String, required: true },\n'
    '  lastName:    { type: String },\n'
    '  email:       { type: String, required: true, unique: true },\n'
    '  phoneNumber: { type: String, required: true },\n'
    '  password:    { type: String, required: true },\n'
    '  role:        { type: String, required: true }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(user_sch))

story.append(Spacer(1, 8))

# 3.2 Inventory Schema
inv_sch = []
inv_sch.append(Paragraph("3.2 Inventory Schema", h2_style))
inv_sch.append(Paragraph(
    'const inventorySchema = new mongoose.Schema({\n'
    '  code:               { type: String, required: true },\n'
    '  name:               { type: String, required: true },\n'
    '  description:        { type: String },\n'
    '  costPrice:          { type: Number, required: true },\n'
    '  unitPrice:          { type: Number, required: true },\n'
    '  initialQty:         { type: Number, required: true },\n'
    '  quantity:           { type: Number, required: true },\n'
    '  purchaseDate:       { type: Date,   required: true },\n'
    '  expiryDate:         { type: Date },\n'
    '  minStockAlertLevel: { type: Number, default: 10 }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(inv_sch))

story.append(PageBreak())

# 3.3 Recipe Schema
rec_sch = []
rec_sch.append(Paragraph("3.3 Recipe Schema (Finished Product Master)", h2_style))
rec_sch.append(Paragraph(
    'const recipeSchema = new mongoose.Schema({\n'
    '  finishedProduct:      { type: Schema.Types.ObjectId, ref: "Inventory", required: true },\n'
    '  name:                 { type: String, required: true },\n'
    '  status:               { type: String, enum: ["DRAFT", "ACTIVE"], default: "DRAFT" },\n'
    '  ingredients: [\n'
    '    {\n'
    '      rawMaterial:      { type: Schema.Types.ObjectId, ref: "Inventory", required: true },\n'
    '      quantityRequired: { type: Number, required: true }\n'
    '    }\n'
    '  ],\n'
    '  expectedOutputWeight: { type: Number, required: true }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(rec_sch))

story.append(Spacer(1, 8))

# 3.4 MixerBatch Schema
mb_sch = []
mb_sch.append(Paragraph("3.4 MixerBatch Schema (Production Runs)", h2_style))
mb_sch.append(Paragraph(
    'const mixerBatchSchema = new mongoose.Schema({\n'
    '  batchNumber:       { type: String, required: true, unique: true },\n'
    '  recipe:            { type: Schema.Types.ObjectId, ref: "Recipe", required: true },\n'
    '  status:            { type: String, enum: ["DRAFT", "FINISHED", "CANCELLED"], default: "DRAFT" },\n'
    '  rawMaterialsUsed: [\n'
    '    {\n'
    '      inventoryItem: { type: Schema.Types.ObjectId, ref: "Inventory", required: true },\n'
    '      quantityDeducted: { type: Number, required: true },\n'
    '      purchaseDate:  { type: Date },\n'
    '      expiryDate:    { type: Date },\n'
    '      unitPrice:     { type: Number }\n'
    '    }\n'
    '  ],\n'
    '  expectedOutput:    { type: Number, required: true },\n'
    '  actualOutput:      { type: Number, default: 0 },\n'
    '  manufacturingDate: { type: Date,   default: Date.now },\n'
    '  expiryDate:        { type: Date }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(mb_sch))

story.append(PageBreak())

# 3.5 PackagingMaterial Schema
pm_sch = []
pm_sch.append(Paragraph("3.5 PackagingMaterial Schema", h2_style))
pm_sch.append(Paragraph(
    'const packagingMaterialSchema = new mongoose.Schema({\n'
    '  code:               { type: String, required: true, unique: true },\n'
    '  name:               { type: String, required: true },\n'
    '  quantity:           { type: Number, required: true },\n'
    '  costPrice:          { type: Number, required: true },\n'
    '  minStockAlertLevel: { type: Number, default: 100 }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(pm_sch))

story.append(Spacer(1, 8))

# 3.6 Cashier Schema
cash_sch = []
cash_sch.append(Paragraph("3.6 Cashier Schema (Drawer Shifts)", h2_style))
cash_sch.append(Paragraph(
    'const cashierSchema = new mongoose.Schema({\n'
    '  amount: { type: Number, required: true },\n'
    '  user:   { type: Schema.Types.ObjectId, ref: "User", required: true }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(cash_sch))

story.append(Spacer(1, 8))

# 3.7 Customer Schema
cust_sch = []
cust_sch.append(Paragraph("3.7 Customer Schema (CRM Profile & Outstanding Debt)", h2_style))
cust_sch.append(Paragraph(
    'const customerSchema = new mongoose.Schema({\n'
    '  name:               { type: String, required: true, trim: true },\n'
    '  mobile:             { type: String, required: true, unique: true, trim: true },\n'
    '  email:              { type: String, lowercase: true, trim: true },\n'
    '  address:            { type: String },\n'
    '  outstandingBalance: { type: Number, default: 0 },\n'
    '  loyaltyPoints:      { type: Number, default: 0 },\n'
    '  status:             { type: String, enum: ["active", "blacklisted"], default: "active" },\n'
    '  purchaseHistory:    [{ type: Schema.Types.ObjectId, ref: "Sales" }]\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(cust_sch))

story.append(PageBreak())

# 3.8 Expense Schema
exp_sch = []
exp_sch.append(Paragraph("3.8 Expense Schema", h2_style))
exp_sch.append(Paragraph(
    'const expensesSchema = new mongoose.Schema({\n'
    '  name:          { type: String, required: true },\n'
    '  description:   { type: String },\n'
    '  category:      { type: String, required: true },\n'
    '  amount:        { type: Number, required: true },\n'
    '  paymentMethod: { type: String },\n'
    '  user:          { type: Schema.Types.ObjectId, ref: "User", required: true }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(exp_sch))

story.append(Spacer(1, 8))

# 3.9 Sales Schema
sales_sch = []
sales_sch.append(Paragraph("3.9 Sales Schema (Billing Transactions)", h2_style))
sales_sch.append(Paragraph(
    'const salesSchema = new mongoose.Schema({\n'
    '  invoiceNo:     { type: Number, required: true, unique: true },\n'
    '  cart:          { type: Array,  required: true },\n'
    '  customer:      { type: Object, required: true },\n'
    '  imei:          { type: String },\n'
    '  finalTotal:    { type: Number, required: true },\n'
    '  paymentMethod: { type: String, required: true },\n'
    '  total:         { type: Number, required: true },\n'
    '  user:          { type: Schema.Types.ObjectId, ref: "User", required: true },\n'
    '  status:        { type: String, enum: ["completed", "pending", "returned"], default: "completed" }\n'
    '}, { timestamps: true });',
    code_style
))
story.append(KeepTogether(sales_sch))

story.append(PageBreak())

# =========================================================================
# SECTION 4: ALGORITHMS
# =========================================================================
story.append(Paragraph("4. Core Backend Algorithms & Cost Accounting", h1_style))

# 4.1 FIFO
fifo_alg = []
fifo_alg.append(Paragraph("4.1 First-In, First-Out (FIFO) Stock Deduction", h2_style))
fifo_alg.append(Paragraph(
    "To minimize inventory spoilage, raw ingredients must be deducted from the oldest active purchase batches. "
    "The system implements a true multi-batch FIFO algorithm:<br/>"
    "1. Finds the general product classification <code>code</code> based on reference ID.<br/>"
    "2. Queries all unexpired inventory items matching that <code>code</code> with active stock (<code>quantity > 0</code>).<br/>"
    "3. Sorts batches ascending by <code>purchaseDate</code>.<br/>"
    "4. Deducts the required weight sequentially, saving the remaining quantities in Mongoose and tracking exact batch costs."
, body_style))
story.append(KeepTogether(fifo_alg))

story.append(Spacer(1, 8))

# 4.2 Lifecycle State Machine
life_alg = []
life_alg.append(Paragraph("4.2 Production Batch Lifecycle & Refund Rollbacks", h2_style))
life_alg.append(Paragraph(
    "To maintain absolute database consistency, mixer batches are managed under a strict State Machine:<br/>"
    "• <b>DRAFT:</b> Immediate FIFO stock deduction. Deducted quantities and batch unit costs are logged.<br/>"
    "• <b>FINISHED:</b> Bulk finished product stock is increased by the <code>actualOutput</code> weight. Average unit cost updated.<br/>"
    "• <b>CANCELLED:</b> Provides complete rollback capability. Loops through the registered <code>rawMaterialsUsed</code> and refunds exact quantities directly back to their original batch document IDs.",
    body_style
))
story.append(KeepTogether(life_alg))

story.append(Spacer(1, 8))

# 4.3 Cost Accounting Math
cost_alg = []
cost_alg.append(Paragraph("4.3 Bulk to Packet Conversion Costing Model", h2_style))
cost_alg.append(Paragraph(
    "Converting bulk powders to retail packets requires calculating accurate packet unit costs based on "
    "actual ingredients used:<br/>"
    "<b>Step 1:</b> Deduct packaging bags from <code>PackagingMaterial</code> stock.<br/>"
    "<b>Step 2:</b> Deduct needed bulk powder weight (kg) using the FIFO bulk deduction algorithm.<br/>"
    "<b>Step 3:</b> Calculate exact total packing batch cost:<br/>"
    "&nbsp;&nbsp;&nbsp;&nbsp;<i>Packing Cost = (Bags Count * Bag Price) + Weighted Bulk Powder Cost</i><br/>"
    "<b>Step 4:</b> Add new packets to inventory, and recalculate new average cost price:<br/>"
    "&nbsp;&nbsp;&nbsp;&nbsp;<i>New Cost Price = (Current Packet Quantity * Packet Unit Price) + Packing Batch Cost</i>",
    body_style
))
story.append(KeepTogether(cost_alg))

story.append(Spacer(1, 8))

# 4.4 Sales Refund Proportional Model
ref_alg = []
ref_alg.append(Paragraph("4.4 Sales Returns & CRM Proportional Discount Adjustment (NEW)", h2_style))
ref_alg.append(Paragraph(
    "Returning retail packets requires safeguarding the system from <i>Financial Leakage</i> due to original invoice-wide discounts:<br/>"
    "<b>Step 1:</b> Compute discount rate of original invoice: "
    "$$\\text{Discount Rate} = \\frac{\\text{Invoice Discount}}{\\text{Invoice Retail Total}}$$<br/>"
    "<b>Step 2:</b> Deduct proportional discount from returning item value: "
    "$$\\text{Net Refund} = (\\text{Return Qty} \\times \\text{Unit Price}) - (\\text{Original Value} \\times \\text{Discount Rate})$$<br/>"
    "<b>Step 3:</b> Adjust Customer <code>outstandingBalance</code> for credit transactions dynamically, preventing credit theft.",
    body_style
))
story.append(KeepTogether(ref_alg))

story.append(PageBreak())

# =========================================================================
# SECTION 5: ALERTS ENGINE
# =========================================================================
story.append(Paragraph("5. Notifications & Alert Aggregation Engine", h1_style))
story.append(Paragraph(
    "Alerts are computed dynamically on database reads using high-performance MongoDB aggregations:<br/>"
    "• <b>Low Stock:</b> Employs an <code>$expr</code> query comparing <code>quantity</code> against custom <code>minStockAlertLevel</code> fields, defaulting to <code>10</code> if null:<br/>"
    "&nbsp;&nbsp;&nbsp;&nbsp;<code>$expr: { $lte: ['$quantity', { $ifNull: ['$minStockAlertLevel', 10] }] }</code><br/>"
    "• <b>Near-Expiry (30 Days):</b> Returns active stocks expiring within the next 30 days.<br/>"
    "• <b>Expired:</b> Identifies and alerts on any active stocks that have crossed their expiration dates.",
    info_box_style
))

doc.build(story)
print("Complete System Architecture PDF created successfully at:", pdf_path)
