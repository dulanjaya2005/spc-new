const Sales = require('../models/Sales');
const Expenses = require('../models/Expenses');
const Cashier = require('../models/Cashier');

// daily profit report
const summary = async (req, res) => {
    try {
        const { start_date, end_date } = req.body; // Expecting date in 'YYYY-MM-DD' format
        if (!start_date || !end_date) {
            return res.status(400).json({ msg: 'Date is required' });
        }

        const offsetMinutes = 5.5 * 60; // IST offset in minutes

        const startDate = new Date(new Date(start_date).setHours(0, 0, 0, 0));
        startDate.setMinutes(startDate.getMinutes() + offsetMinutes);

        const endDate = new Date(new Date(end_date).setHours(23, 59, 59, 999));
        endDate.setMinutes(endDate.getMinutes() + offsetMinutes);

        if (startDate > endDate) {
            return res.status(400).json({ msg: 'Start date must be before end date' });
        }

        const sales = await Sales.find({
            updatedAt: { $gte: startDate, $lte: endDate },
            status: { $ne: 'returned' }
        }).populate('cart.product');

        const expenses = await Expenses.find({
            createdAt: { $gte: startDate, $lte: endDate }
        });

        let totalSalesProfit = 0;
        for (const sale of sales) {
            for (const item of sale.cart) {
                const costPrice = item.costPrice;
                const sellingPrice = item.sellingPrice;
                const qty = item.saleQty || 1;

                const profit = (sellingPrice - costPrice) * qty;
                totalSalesProfit += profit;
            }
        }

        // Cashier Opened Balance
        const cashierOpenedBalance = await Cashier.findOne({
            createdAt: { $gte: startDate, $lte: endDate }
        });

        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
        const totalSales = sales.reduce((sum, s) => sum + s.finalTotal, 0);
        const remains = totalSales - totalExpenses;

        res.status(200).json({ sales, expenses, totalSales, totalExpenses, remains, totalSalesProfit, cashierOpenedBalance });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

module.exports = { summary };