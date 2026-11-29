'use strict';

const fs = require('fs');
const path = require('path');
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

// In production a single process serves both the API and the built React app.
// The build is optional in dev, so missing dist/ must not break the API.
const clientDist = path.join(__dirname, '..', '..', 'dist');
const indexFile = path.join(clientDist, 'index.html');
if (fs.existsSync(indexFile)) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', (req, res, next) => {
    // Unknown API paths still return the normal JSON 404.
    if (req.path.startsWith('/api/')) return next();
    // All other paths are client-side routes handled by React Router.
    res.sendFile(indexFile);
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
