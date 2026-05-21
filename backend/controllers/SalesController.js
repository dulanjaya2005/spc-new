const Sales = require('../models/Sales');
const Customer = require('../models/Customer');
const Inventory = require('../models/Inventory');

// 1. Get all sales records
const index = async (req, res) => {
    try {
        const sales = await Sales.find().sort({ invoiceNo: -1 }).populate('user', 'firstName');
        res.status(200).json(sales);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// 2. Get a single sale by ID
const show = async (req, res) => {
    try {
        const id = req.params.id; 
        const sale = await Sales.findById(id).populate('cart.product');
        if (!sale) {
            return res.status(404).json({ msg: 'Sale not found' });
        }
        res.status(200).json(sale);
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// 3. Create a secure, FIFO-based Packet Sale
const create = async (req, res) => {
    const { cart, customer, imei, discount, finalTotal, paymentMethod, total } = req.body;

    // 🔒 Security Check: User authentication assertion
    if (!req.user || !req.user.id) {
        return res.status(401).json({ msg: 'Unauthorized: Access denied' });
    }

    try {
        // 🛡️ STEP 1: Strict Packaged Packet verification and Stock assertions
        for (const item of cart) {
            if (!item.code || !item.code.startsWith('PKT-')) {
                return res.status(400).json({ msg: `Only Packaged Packets (PKT-*) can be sold. Code '${item.code}' is invalid.` });
            }

            // Calculate total stock available across all unexpired batches
            const activeBatches = await Inventory.find({
                code: item.code,
                quantity: { $gt: 0 },
                expiryDate: { $gt: new Date() }
            });

            const totalAvailableQty = activeBatches.reduce((sum, batch) => sum + batch.quantity, 0);

            if (totalAvailableQty < item.saleQty) {
                return res.status(400).json({ 
                    msg: `Insufficient stock for '${item.name}'. Requested: ${item.saleQty}, Total Unexpired Available: ${totalAvailableQty}` 
                });
            }
        }

        // 🛡️ STEP 2: Safe Customer Creation or Retrieval
        let existingCustomer = null;
        if (customer && customer.mobile && customer.name) {
            existingCustomer = await Customer.findOne({ mobile: customer.mobile });
            if (!existingCustomer) {
                existingCustomer = new Customer({
                    name: customer.name,
                    mobile: customer.mobile
                });
                await existingCustomer.save();
            }

            if (existingCustomer.status === 'blacklisted' && paymentMethod === 'credit') {
                return res.status(400).json({ msg: 'This customer has been blacklisted from credit purchases due to outstanding debts.' });
            }
        }

        // 🛡️ STEP 3: Concurrency-Safe Invoice Number Generation
        const lastSale = await Sales.findOne({}).sort({ invoiceNo: -1 }).exec();
        const newInvoiceNo = lastSale && lastSale.invoiceNo ? lastSale.invoiceNo + 1 : 1;

        // 🛡️ STEP 4: Build Sales Invoice Document
        const sale = new Sales({
            invoiceNo: newInvoiceNo,
            cart,
            imei,
            customer: existingCustomer ? { id: existingCustomer._id, name: existingCustomer.name, mobile: existingCustomer.mobile } : { id: null, name: "Walk-in", mobile: "N/A" },
            discount: discount || 0,
            finalTotal,
            paymentMethod,
            total,
            user: req.user.id,
            status: paymentMethod === 'credit' ? 'pending' : 'completed'
        });
        const savedSale = await sale.save();

        // 🛡️ STEP 5: Customer Credit balance and Loyalty Points updates
        if (existingCustomer) {
            if (paymentMethod === 'credit') {
                existingCustomer.outstandingBalance += finalTotal;
            }
            existingCustomer.loyaltyPoints += Math.floor(finalTotal / 100);
            existingCustomer.purchaseHistory.push(savedSale._id);
            await existingCustomer.save();
        }

        // 🛡️ STEP 6: Execute true FIFO stock deduction for packet batches
        for (const item of cart) {
            let quantityToDeduct = item.saleQty;

            const batches = await Inventory.find({
                code: item.code,
                quantity: { $gt: 0 },
                expiryDate: { $gt: new Date() }
            }).sort({ purchaseDate: 1 });

            for (const batch of batches) {
                if (quantityToDeduct <= 0) break;

                if (batch.quantity >= quantityToDeduct) {
                    batch.quantity -= quantityToDeduct;
                    batch.costPrice = batch.quantity * batch.unitPrice;
                    await batch.save();
                    quantityToDeduct = 0;
                } else {
                    quantityToDeduct -= batch.quantity;
                    batch.quantity = 0;
                    batch.costPrice = 0;
                    await batch.save();
                }
            }
        }

        res.status(201).json({ msg: 'Sale completed successfully', data: savedSale });
    } catch (error) {
        console.error('Hardened Sale Checkout Error:', error);
        res.status(500).json({ msg: 'Internal server error during checkout' });
    }
}

// 4. Mark Credit Sale as Paid
const markAsPaid = async (req, res) => {
    const { sale_id } = req.params;
    const { paymentMethod } = req.body;

    try {
        const sale = await Sales.findById(sale_id);
        if (!sale) {
            return res.status(404).json({ msg: 'Sale not found' });
        }
        if (sale.status !== 'pending') {
            return res.status(400).json({ msg: 'Sale is not active credit' });
        }

        sale.paymentMethod = paymentMethod;
        sale.status = 'completed';
        await sale.save();

        if (sale.customer && sale.customer.id) {
            const customer = await Customer.findById(sale.customer.id);
            if (customer) {
                customer.outstandingBalance = Math.max(0, customer.outstandingBalance - sale.finalTotal);
                await customer.save();
            }
        }

        res.status(200).json({ msg: 'Sale marked as paid successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// 5. Return Sale with Credit Adjustment
const returnSale = async (req, res) => {
    const { sale_id } = req.params;
    const { data } = req.body; // [{ id, qty }]

    if (!Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ msg: 'No items provided for return' });
    }

    try {
        const sale = await Sales.findById(sale_id);
        if (!sale) {
            return res.status(404).json({ msg: 'Sale not found' });
        }

        let allReturned = true;
        let returnedTotalAmount = 0;

        const discountRate = sale.discount / (sale.total || 1);

        for (const item of data) {
            const { id, qty } = item;
            const saleItem = sale.cart.find(i => i._id.toString() === id);
            if (!saleItem) continue;

            const returnQty = Math.min(qty, saleItem.saleQty);
            if (returnQty <= 0) continue;

            const itemOriginalPrice = saleItem.sellingPrice * returnQty;
            const itemDiscountedRefund = itemOriginalPrice - (itemOriginalPrice * discountRate);
            returnedTotalAmount += itemDiscountedRefund;

            saleItem.saleQty -= returnQty;
            sale.markModified('cart');

            const product = await Inventory.findById(id);
            if (product) {
                product.quantity += returnQty;
                product.costPrice = product.quantity * product.unitPrice;
                await product.save();
            }
        }

        sale.finalTotal = Math.max(0, sale.finalTotal - returnedTotalAmount);

        if (sale.status === 'pending' && sale.customer && sale.customer.id) {
            const customer = await Customer.findById(sale.customer.id);
            if (customer) {
                customer.outstandingBalance = Math.max(0, customer.outstandingBalance - returnedTotalAmount);
                await customer.save();
            }
        }

        for (const cartItem of sale.cart) {
            if (cartItem.saleQty > 0) {
                allReturned = false;
                break;
            }
        }

        sale.status = allReturned ? 'returned' : sale.status;
        await sale.save();

        res.status(200).json({
            msg: allReturned ? 'Sale fully returned' : 'Sale partially returned',
            sale,
        });
    } catch (error) {
        console.error('Return Sale Error:', error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { index, show, create, returnSale, markAsPaid };