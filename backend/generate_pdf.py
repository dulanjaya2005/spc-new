import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether
from reportlab.lib.units import inch

pdf_path = r"c:\Users\Shanuka\Desktop\New folder\api_documentation.pdf"
doc = SimpleDocTemplate(pdf_path, pagesize=letter,
                        rightMargin=54, leftMargin=54,
                        topMargin=54, bottomMargin=54)

styles = getSampleStyleSheet()

# Colors
PRIMARY = colors.HexColor('#C0392B') # Chili Red
SECONDARY = colors.HexColor('#2C3E50') # Charcoal Navy
ACCENT = colors.HexColor('#E67E22') # Spice Orange
TEXT_COLOR = colors.HexColor('#2C3E50')
MUTED = colors.HexColor('#7F8C8D')
BG_CODE = colors.HexColor('#F8F9F9')
BORDER_CODE = colors.HexColor('#BDC3C7')

# Custom Styles
title_style = ParagraphStyle(
    'TitleStyle',
    parent=styles['Heading1'],
    fontName='Helvetica-Bold',
    fontSize=26,
    leading=30,
    textColor=PRIMARY,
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
    fontSize=16,
    leading=20,
    textColor=SECONDARY,
    spaceBefore=20,
    spaceAfter=10,
    keepWithNext=True
)

h2_style = ParagraphStyle(
    'H2Style',
    parent=styles['Heading3'],
    fontName='Helvetica-Bold',
    fontSize=12,
    leading=15,
    textColor=ACCENT,
    spaceBefore=12,
    spaceAfter=6,
    keepWithNext=True
)

body_style = ParagraphStyle(
    'BodyStyle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=10,
    leading=14,
    textColor=TEXT_COLOR,
    spaceAfter=8
)

code_style = ParagraphStyle(
    'CodeStyle',
    parent=styles['Normal'],
    fontName='Courier',
    fontSize=8.5,
    leading=11,
    textColor=colors.HexColor('#27AE60'),
    backColor=BG_CODE,
    borderColor=BORDER_CODE,
    borderWidth=0.5,
    borderPadding=8,
    spaceBefore=6,
    spaceAfter=10
)

info_box_style = ParagraphStyle(
    'InfoBoxStyle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9.5,
    leading=13,
    textColor=colors.HexColor('#2980B9'),
    backColor=colors.HexColor('#EBF5FB'),
    borderColor=colors.HexColor('#AED6F1'),
    borderWidth=0.5,
    borderPadding=10,
    spaceBefore=8,
    spaceAfter=12
)

story = []

# =========================================================================
# TITLE PAGE
# =========================================================================
story.append(Spacer(1, 1.5 * inch))
story.append(Paragraph("Spicy Product Delivery Shop", title_style))
story.append(Paragraph("Backend API Documentation", ParagraphStyle('Sub', parent=title_style, fontSize=18, leading=22, textColor=SECONDARY)))
story.append(Spacer(1, 0.2 * inch))
story.append(Paragraph("A highly-hardened, production-ready backend API catalog.", subtitle_style))
story.append(Spacer(1, 1.8 * inch))

meta_text = """
<b>Author:</b> Pasindu Shyaminda & Antigravity AI<br/>
<b>Date:</b> May 2026<br/>
<b>Version:</b> 1.1.0 (Production Level with Hardened Sales & CRM)<br/>
<b>Environment:</b> NodeJS / Express / MongoDB
"""
story.append(Paragraph(meta_text, ParagraphStyle('Meta', parent=body_style, alignment=1, fontSize=10, leading=16)))
story.append(PageBreak())

# =========================================================================
# SECTION 1: AUTHENTICATION
# =========================================================================
story.append(Paragraph("1. Authentication & Base Connection", h1_style))
story.append(Paragraph("This API handles JSON payloads. Ensure that the proper HTTP header is set for all protected endpoints.", body_style))

conn_info = """
<b>Base URL:</b> <code>http://localhost:8000/api</code><br/>
<b>Content-Type:</b> <code>application/json</code><br/>
<b>Authorization Header:</b> All protected endpoints require a JWT bearer token passed in the headers:
"""
story.append(Paragraph(conn_info, body_style))

story.append(Paragraph(
    "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwYzcyYjJmOWIxZDhiMmJhZDAwMDAwMSIsIm5hbWUiOiJTaGFudWthIiwiZW1haWwiOiJhZG1pbkB0aHVuYXBhaGEuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzEzNDU2MDAwLCJleHAiOjE3MTM1NDI0MDB9.s2tGZXJleTExcG9yd29yZGluZGVtby1zZWNyZXRrZXk",
    code_style
))

story.append(Spacer(1, 10))

# =========================================================================
# SECTION 2: AUTH MODULE
# =========================================================================
story.append(Paragraph("2. Authentication Module (/api/auth)", h1_style))

login_box = []
login_box.append(Paragraph("2.1 User Login", h2_style))
login_box.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/auth/login</code><br/><b>Auth Required:</b> No", body_style))
login_box.append(Paragraph("<b>Request Body:</b>", body_style))
login_box.append(Paragraph(
    '{\n  "email": "admin@thunapaha.com",\n  "password": "securepassword123"\n}',
    code_style
))
login_box.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
login_box.append(Paragraph(
    '{\n  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwYzcyYjJm...",\n  "user": {\n    "id": "60c72b2f9b1d8b2bad000001",\n    "name": "Shanuka",\n    "email": "admin@thunapaha.com",\n    "role": "admin"\n  }\n}',
    code_style
))
story.append(KeepTogether(login_box))

story.append(Spacer(1, 15))

# =========================================================================
# SECTION 3: INVENTORY MODULE
# =========================================================================
story.append(Paragraph("3. Inventory Module (/api/inventory)", h1_style))
story.append(Paragraph("Manages raw materials, bulk products, and packaged finished items.", body_style))
story.append(Paragraph(
    "<b>Code Prefixes Guide:</b><br/>"
    "• <b>RAW-</b> : Raw Materials (e.g., <code>RAW-PEPPER-01</code>)<br/>"
    "• <b>BLK-</b> : Bulk Finished Spicy Powder (e.g., <code>BLK-CHILI-POWDER</code>)<br/>"
    "• <b>PKT-</b> : Packed Spicy Retail Packets (e.g., <code>PKT-CHILI-100G</code>)",
    info_box_style
))

inv_all = []
inv_all.append(Paragraph("3.1 Get All Inventory Items", h2_style))
inv_all.append(Paragraph("<b>Method:</b> GET<br/><b>Path:</b> <code>/api/inventory</code><br/><b>Auth Required:</b> Yes", body_style))
inv_all.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
inv_all.append(Paragraph(
    '[\n  {\n    "_id": "60c72b2f9b1d8b2bad000002",\n    "code": "RAW-PEPPER-01",\n    "name": "Black Pepper Raw",\n    "description": "High quality organic black pepper seeds",\n    "costPrice": 15000,\n    "unitPrice": 1500,\n    "initialQty": 10,\n    "quantity": 8.5,\n    "purchaseDate": "2026-05-10T00:00:00.000Z",\n    "expiryDate": "2027-05-10T00:00:00.000Z",\n    "minStockAlertLevel": 5\n  }\n]',
    code_style
))
story.append(KeepTogether(inv_all))

story.append(Spacer(1, 15))

inv_add = []
inv_add.append(Paragraph("3.2 Add New Inventory Item", h2_style))
inv_add.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/inventory/create</code><br/><b>Auth Required:</b> Yes", body_style))
inv_add.append(Paragraph("<b>Request Body:</b>", body_style))
inv_add.append(Paragraph(
    '{\n  "code": "RAW-PEPPER-01",\n  "name": "Black Pepper Raw",\n  "description": "High quality organic black pepper seeds",\n  "unitPrice": 1500,\n  "quantity": 10,\n  "purchaseDate": "2026-05-10",\n  "expiryDate": "2027-05-10",\n  "minStockAlertLevel": 5\n}',
    code_style
))
inv_add.append(Paragraph("<b>Success Response (201 Created):</b>", body_style))
inv_add.append(Paragraph(
    '{\n  "msg": "Inventory item added successfully"\n}',
    code_style
))
story.append(KeepTogether(inv_add))

story.append(PageBreak())

# =========================================================================
# SECTION 4: RECIPE MASTER
# =========================================================================
story.append(Paragraph("4. Recipe / Product Master Module (/api/recipes)", h1_style))
story.append(Paragraph("Defines standard formulas converting raw materials to finished bulk products.", body_style))

rec_create = []
rec_create.append(Paragraph("4.1 Create Recipe (Save as DRAFT or ACTIVE)", h2_style))
rec_create.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/recipes/create</code><br/><b>Auth Required:</b> No", body_style))
rec_create.append(Paragraph("<b>Request Body:</b>", body_style))
rec_create.append(Paragraph(
    '{\n  "finishedProduct": "60c72b2f9b1d8b2bad000009",\n  "name": "Standard Chicken Curry Powder Mix",\n  "status": "ACTIVE",\n  "ingredients": [\n    {\n      "rawMaterial": "60c72b2f9b1d8b2bad000002",\n      "quantityRequired": 0.5\n    },\n    {\n      "rawMaterial": "60c72b2f9b1d8b2bad000003",\n      "quantityRequired": 0.3\n    }\n  ],\n  "expectedOutputWeight": 1.0\n}',
    code_style
))
rec_create.append(Paragraph("<b>Success Response (201 Created):</b>", body_style))
rec_create.append(Paragraph(
    '{\n  "msg": "Finished Product Master (Recipe) created successfully",\n  "recipe": {\n    "_id": "60c72b2f9b1d8b2bad000005",\n    "finishedProduct": "60c72b2f9b1d8b2bad000009",\n    "name": "Standard Chicken Curry Powder Mix",\n    "status": "ACTIVE",\n    "ingredients": [\n      { "rawMaterial": "60c72b2f9b1d8b2bad000002", "quantityRequired": 0.5, "_id": "60ca" },\n      { "rawMaterial": "60c72b2f9b1d8b2bad000003", "quantityRequired": 0.3, "_id": "60cb" }\n    ],\n    "expectedOutputWeight": 1.0\n  }\n}',
    code_style
))
story.append(KeepTogether(rec_create))

story.append(Spacer(1, 15))

# =========================================================================
# SECTION 5: PRODUCTION BATCHING
# =========================================================================
story.append(Paragraph("5. Production Batch / Mixing Module (/api/mixer)", h1_style))
story.append(Paragraph("Handles raw materials to bulk finished products with real-time FIFO stock subtraction.", body_style))

batch_create = []
batch_create.append(Paragraph("5.1 Create Production Batch (DRAFT Status)", h2_style))
batch_create.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/mixer/create-batch</code><br/><b>Auth Required:</b> No", body_style))
batch_create.append(Paragraph("<b>Request Body:</b>", body_style))
batch_create.append(Paragraph(
    '{\n  "recipeId": "60c72b2f9b1d8b2bad000005",\n  "productionQuantity": 10.0\n}',
    code_style
))
batch_create.append(Paragraph("<b>Success Response (201 Created):</b>", body_style))
batch_create.append(Paragraph(
    '{\n  "msg": "Production Batch created in DRAFT status. Stock deducted via FIFO successfully",\n  "batch": {\n    "_id": "60c72b2f9b1d8b2bad000006",\n    "batchNumber": "BATCH-20260518-0001",\n    "recipe": "60c72b2f9b1d8b2bad000005",\n    "status": "DRAFT",\n    "rawMaterialsUsed": [\n      { "inventoryItem": "60c72b2f92", "quantityDeducted": 5.0, "unitPrice": 1500 }\n    ],\n    "expectedOutput": 10.0\n  }\n}',
    code_style
))
story.append(KeepTogether(batch_create))

story.append(PageBreak())

batch_comp = []
batch_comp.append(Paragraph("5.2 Complete Production Batch (Increases Bulk Stock)", h2_style))
batch_comp.append(Paragraph("<b>Method:</b> PUT<br/><b>Path:</b> <code>/api/mixer/complete-batch/:id</code><br/><b>Auth Required:</b> No", body_style))
batch_comp.append(Paragraph("<b>Request Body:</b>", body_style))
batch_comp.append(Paragraph(
    '{\n  "actualOutput": 9.8,\n  "expiryDate": "2027-11-18"\n}',
    code_style
))
batch_comp.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
batch_comp.append(Paragraph(
    '{\n  "msg": "Production batch completed. Finished product stock updated in real-time.",\n  "batch": {\n    "_id": "60c72b2f9b1d8b2bad000006",\n    "status": "FINISHED",\n    "actualOutput": 9.8\n  }\n}',
    code_style
))
story.append(KeepTogether(batch_comp))

story.append(Spacer(1, 15))

# =========================================================================
# SECTION 6: PACKAGING CONVERSION
# =========================================================================
story.append(Paragraph("6. Packaging Conversion Module (/api/packaging)", h1_style))
story.append(Paragraph("Converts bulk spicy powder to retail packets, tracking packaging material cost allocations.", body_style))

pack_bulk = []
pack_bulk.append(Paragraph("6.1 Pack Bulk Product (Deductions & Cost Calculations)", h2_style))
pack_bulk.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/packaging/pack</code><br/><b>Auth Required:</b> No", body_style))
pack_bulk.append(Paragraph("<b>Request Body:</b>", body_style))
pack_bulk.append(Paragraph(
    '{\n  "bulkProductId": "60c72b2f9b1d8b2bad000009",\n  "packetProductId": "60c72b2f9b1d8b2bad000010",\n  "emptyPacketMaterialId": "60c72b2f9b1d8b2bad000008",\n  "packetSizeGrams": 100,\n  "packetCount": 50\n}',
    code_style
))
pack_bulk.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
pack_bulk.append(Paragraph(
    '{\n  "msg": "Packaging completed successfully. Stocks and costs calculated.",\n  "details": {\n    "bulkDeductedKg": 5.0,\n    "bagsDeducted": 50,\n    "packetsAdded": 50,\n    "batchPackingCost": 7750.0,\n    "expiryDate": "2027-11-18T00:00:00.000Z"\n  }\n}',
    code_style
))
story.append(KeepTogether(pack_bulk))

story.append(PageBreak())

# =========================================================================
# SECTION 7: ALERTS
# =========================================================================
story.append(Paragraph("7. Notifications & Alerts Module (/api/alerts)", h1_style))
story.append(Paragraph("Retrieves stock notifications, expired items, and low materials thresholds.", body_style))

alert_low = []
alert_low.append(Paragraph("7.1 Get Low-Stock Alerts", h2_style))
alert_low.append(Paragraph("<b>Method:</b> GET<br/><b>Path:</b> <code>/api/alerts/low-stock</code><br/><b>Auth Required:</b> No", body_style))
alert_low.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
alert_low.append(Paragraph(
    '{\n  "lowRawMaterials": [\n    { "_id": "60c72b2f92", "code": "RAW-PEPPER-01", "name": "Black Pepper", "quantity": 2.1, "minStockAlertLevel": 5 }\n  ],\n  "lowFinishedProducts": [\n    { "_id": "60c72b2f10", "code": "PKT-CHILI-100G", "name": "Chili Packet 100g", "quantity": 3, "minStockAlertLevel": 15 }\n  ],\n  "lowPackaging": [\n    { "_id": "60c72b2f08", "code": "BAG-100G", "name": "100g Empty Bag", "quantity": 45, "minStockAlertLevel": 100 }\n  ]\n}',
    code_style
))
story.append(KeepTogether(alert_low))

story.append(Spacer(1, 15))

# =========================================================================
# SECTION 8: HARDENED SALES & CRM MODULE (NEW)
# =========================================================================
story.append(Paragraph("8. Hardened Retail Sales & CRM Module (/api/sales)", h1_style))
story.append(Paragraph("Secures invoicing checkouts, limits sales to packets (PKT-*), enforces unexpired FIFO deductions, updates customer debt lines, and computes proportional returns.", body_style))

sale_create = []
sale_create.append(Paragraph("8.1 Create Secure Retail Checkout", h2_style))
sale_create.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/sales/create</code><br/><b>Auth Required:</b> Yes (Global/Route authMiddleware)", body_style))
sale_create.append(Paragraph("<b>Request Body (Credit Sale Example):</b>", body_style))
sale_create.append(Paragraph(
    '{\n  "cart": [\n    {\n      "_id": "60c72b2f9b1d8b2bad000010",\n      "code": "PKT-CHILI-100G",\n      "name": "Chili Packet 100g",\n      "sellingPrice": 180,\n      "saleQty": 10\n    }\n  ],\n  "customer": {\n    "name": "Malshan Spice Dealer",\n    "mobile": "0771234567"\n  },\n  "discount": 100,\n  "total": 1800,\n  "finalTotal": 1700,\n  "paymentMethod": "credit"\n}',
    code_style
))
sale_create.append(Paragraph("<b>Success Response (201 Created):</b>", body_style))
sale_create.append(Paragraph(
    '{\n  "msg": "Sale completed successfully",\n  "data": {\n    "invoiceNo": 1045,\n    "cart": [\n      { "_id": "60c72b2f9b1d8b2bad000010", "code": "PKT-CHILI-100G", "saleQty": 10 }\n    ],\n    "customer": { "id": "60c72b2f9b1d8b2bad000022", "name": "Malshan Spice Dealer", "mobile": "0771234567" },\n    "discount": 100,\n    "finalTotal": 1700,\n    "paymentMethod": "credit",\n    "status": "pending"\n  }\n}',
    code_style
))
story.append(KeepTogether(sale_create))

story.append(PageBreak())

sale_pay = []
sale_pay.append(Paragraph("8.2 Mark Credit Sale as Paid", h2_style))
sale_pay.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/sales/mark-as-paid/:sale_id</code><br/><b>Auth Required:</b> Yes", body_style))
sale_pay.append(Paragraph("<b>Request Body:</b>", body_style))
sale_pay.append(Paragraph(
    '{\n  "paymentMethod": "cash"\n}',
    code_style
))
sale_pay.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
sale_pay.append(Paragraph(
    '{\n  "msg": "Sale marked as paid successfully"\n}',
    code_style
))
story.append(KeepTogether(sale_pay))

story.append(Spacer(1, 15))

sale_ret = []
sale_ret.append(Paragraph("8.3 Return Sales Items with Proportional Refund & Debt Adjustments", h2_style))
sale_ret.append(Paragraph("<b>Method:</b> POST<br/><b>Path:</b> <code>/api/sales/return/:sale_id</code><br/><b>Auth Required:</b> Yes", body_style))
sale_ret.append(Paragraph("<b>Request Body:</b>", body_style))
sale_ret.append(Paragraph(
    '{\n  "data": [\n    {\n      "id": "60c72b2f9b1d8b2bad000010",\n      "qty": 2\n    }\n  ]\n}',
    code_style
))
sale_ret.append(Paragraph("<b>Success Response (200 OK):</b>", body_style))
sale_ret.append(Paragraph(
    '{\n  "msg": "Sale partially returned",\n  "sale": {\n    "_id": "60c72b2f9b1d8b2bad000066",\n    "invoiceNo": 1045,\n    "finalTotal": 1360,\n    "status": "pending"\n  }\n}',
    code_style
))
story.append(KeepTogether(sale_ret))

doc.build(story)
print("PDF created successfully at:", pdf_path)
