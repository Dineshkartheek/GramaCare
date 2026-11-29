'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.disable('x-powered-by');

app.use(
  cors({
    origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Lightweight health check for uptime monitoring.
app.get('/health', (req, res) => res.json({ success: true, status: 'ok', service: 'gramacare-api' }));

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
