'use strict';

const path = require('node:path');
const express = require('express');

const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const pagesRoutes = require('./routes/pages.routes');
const propertiesRoutes = require('./routes/properties.routes');
const calculatorRoutes = require('./routes/calculator.routes');
const apiRoutes = require('./routes/api.routes');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Helper available in all EJS views for clean number formatting
app.locals.formatKZT = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(value)) + ' KZT';
app.locals.studentFooter = `Temirgaliyev Nurassyl, SE-2523, Student ID: ${process.env.STUDENT_ID || 'configured locally'}`;

// 1. Parsers and static assets
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 2. Request logger
app.use(logger);

// 3. Routes
app.use('/api', apiRoutes);
app.use('/properties', propertiesRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/', pagesRoutes);

// 4. 404 Not Found handler
app.use(notFound);

// 5. Central error handler (4 parameters)
app.use(errorHandler);

module.exports = app;
