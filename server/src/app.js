const express = require('express');
const cors = require('cors');
const config = require('./config');
const requireAuth = require('./middleware/requireAuth');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const readingRoutes = require('./routes/readings');
const reportRoutes = require('./routes/reports');

const app = express();

app.use(cors({ origin: config.clientUrl }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/readings', requireAuth, readingRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

app.use((req, res) => res.status(404).json({ message: 'Not found.' }));
app.use(errorHandler);

module.exports = app;
