const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');
const bodyParser = require('body-parser');
const cors  = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const salesRoutes = require('./routes/salesRoutes');
const customerRoutes = require('./routes/customerRoutes');
const reportRoutes = require('./routes/reportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const mixerRoutes = require('./routes/mixerRoutes');
const packagingRoutes = require('./routes/packagingRoutes');
const alertRoutes = require('./routes/alertRoutes');
const errorHandler = require('./middleware/errorHandler');
const startCronJobs = require('./jobs/cronJobs');
const logger = require('./utils/logger');
require("dotenv").config();
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      callback(null, origin); // Reflect the request origin
    },
    credentials: true
  }
});

// Make io accessible throughout the app via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  console.log('[Socket.io] Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('[Socket.io] Client disconnected:', socket.id);
  });
});

app.use(cors({
  origin: function (origin, callback) {
    callback(null, origin); // Reflect the request origin
  },
  credentials: true
}));

app.use(helmet());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
app.use(bodyParser.json());

// Apply global rate limiting to all requests
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // limit each IP to 500 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

connectDB();

// Initialize Cron Jobs
startCronJobs(io);

app.get('/', (req, res) => res.send("API is running"));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/mixer', mixerRoutes);
app.use('/api/packaging', packagingRoutes);
app.use('/api/alerts', alertRoutes);

// Global Error Handler should be last middleware before starting server
app.use(errorHandler);

const port = process.env.PORT || 8000;
server.listen(port, (err) => {
    if(!err)
        logger.info("Server is Running || App is listening on port "+ port);
    else 
        logger.error("Error occurred, server can't start " + err);
    }
);