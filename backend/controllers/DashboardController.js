const Sales = require('../models/Sales');
const Inventory = require('../models/Inventory');
const Cashier = require('../models/Cashier');
const Expenses = require('../models/Expenses');
const jwt = require('jsonwebtoken');

const dashboard = async (req, res) => {
    try {
        // Total Products
        const totalProducts = await Inventory.countDocuments();

        // -------------------------------------------------------------------------------

        // Total Sales Today
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));
        const sales = await Sales.find({
            updatedAt: { $gte: startOfDay, $lte: endOfDay }
        });
        const totalSales = sales.reduce((sum, sale) => sum + sale.finalTotal, 0);

        // -------------------------------------------------------------------------------

        // Low Stock Items
        const threshold = 1; // Define your low stock threshold
        const lowStock = await Inventory.countDocuments({ quantity: { $lt: threshold } });

        // -------------------------------------------------------------------------------

        // Pending Orders
        const pendingCount = await Sales.countDocuments({ status: 'pending' });

        // -------------------------------------------------------------------------------

        // Sales by month for the current year
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth(); // 0 = Jan, 11 = Dec

        // Get last 6 months (but within current year only)
        const startMonth = Math.max(currentMonth - 5, 0);
        const salesByMonth = await Sales.aggregate([
        {
            $match: {
            updatedAt: {
                $gte: new Date(currentYear, startMonth, 1),
                $lte: new Date(currentYear, currentMonth + 1, 0) // end of current month
            }
            }
        },
        {
            $group: {
                _id: { $month: "$updatedAt" },
                total: { $sum: "$finalTotal" }
            }
        },
        { $sort: { _id: 1 } }
        ]);

        // Now ensure all 3 months are present (fill missing ones with total = 0)
        const results = [];
        for (let m = startMonth + 1; m <= currentMonth + 1; m++) {
            const found = salesByMonth.find(item => item._id === m);
            results.push({
                month: m,
                total: found ? found.total : 0
            });
        }

        // -------------------------------------------------------------------------------

        // Get last 6 months expenses
        const expensesByMonth = await Expenses.aggregate([
            {
                $match: {
                    updatedAt: {
                        $gte: new Date(currentYear, startMonth, 1),
                        $lte: new Date(currentYear, currentMonth + 1, 0)
                    }
                }
            },
            {
                $group: {
                    _id: { $month: "$updatedAt" },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Now ensure all 3 months are present (fill missing ones with total = 0)
        const expenseResults = [];
        for (let m = startMonth + 1; m <= currentMonth + 1; m++) {
            const found = expensesByMonth.find(item => item._id === m);
            expenseResults.push({
                month: m,
                total: found ? found.total : 0
            });
        }

        // -------------------------------------------------------------------------------

        // Get profit data by month
        const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);
        const profitByMonth = await Sales.aggregate([
        {
            $match: {
            updatedAt: { $gte: sixMonthsAgo, $lte: today }
            }
        },
        { $unwind: "$cart" }, // break down each cart item
        {
            $project: {
            month: { $month: "$updatedAt" },
            profit: {
                $multiply: [
                { $subtract: ["$cart.sellingPrice", "$cart.costPrice"] },
                "$cart.saleQty"
                ]
            }
            }
        },
        {
            $group: {
            _id: "$month",
            totalProfit: { $sum: "$profit" }
            }
        },
        { $sort: { _id: 1 } }
        ]);

        // Fill missing months with 0
        const profitResults = [];
        const currentMonthProfit = today.getMonth() + 1; // 1–12
        for (let i = 5; i >= 0; i--) {
        const month = currentMonthProfit - i <= 0 ? 12 + (currentMonthProfit - i) : currentMonthProfit - i;
        const found = profitByMonth.find(p => p._id === month);
        profitResults.push({
            month,
            profit: found ? found.totalProfit : 0
        });
        }

        res.status(200).json({ totalProducts, totalSales, lowStockCount:lowStock, pendingCount, salesByMonth: results, expenseResults, profitResults });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
}

// Add Cashier Open Balance
const addCashierOpenBalance = async (req, res) => {
    try {
        const { amount } = req.body;
        const token = req?.header('Authorization')?.replace('Bearer ', ''); 
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const newCashier = new Cashier({ amount, user: decoded?.user?.id });
        await newCashier.save();

        res.status(201).json({ msg: 'Cashier open balance added', data: newCashier });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Get today cashier open balance
const getTodayCashierOpenBalance = async (req, res) => {
    try {
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));

        const cashierData = await Cashier.findOne({
            createdAt: { $gte: startOfDay, $lte: endOfDay }
        });

        res.status(200).json({ cashierData });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Server error' });
    }
};

module.exports = { dashboard, addCashierOpenBalance, getTodayCashierOpenBalance };