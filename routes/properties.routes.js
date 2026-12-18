'use strict';

const express = require('express');
const controller = require('../controllers/properties.controller');
const validate = require('../middlewares/validate');
const loadProperty = require('../middlewares/load-property');
const { propertySchema } = require('../services/properties.service');

const router = express.Router();

// List and create form (NOTE: /new MUST be registered before /:id!)
router.get('/', controller.listPage);
router.get('/new', controller.newFormPage);
router.post('/', validate(propertySchema), controller.createAction);

// Single-property routes using loadProperty middleware
router.get('/:id', loadProperty, controller.showPage);
router.get('/:id/edit', loadProperty, controller.editFormPage);
router.post('/:id', loadProperty, validate(propertySchema), controller.updateAction);
router.post('/:id/delete', loadProperty, controller.deleteAction);

module.exports = router;
