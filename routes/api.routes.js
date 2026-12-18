'use strict';

const express = require('express');
const propertiesController = require('../controllers/properties.controller');
const calculatorController = require('../controllers/calculator.controller');
const loadProperty = require('../middlewares/load-property');

const router = express.Router();

router.get('/properties', propertiesController.listApi);
router.get('/properties/:id', loadProperty, propertiesController.showApi);
router.get('/calculate', calculatorController.calculateApi);

module.exports = router;
