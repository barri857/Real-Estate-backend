'use strict';

const propertiesService = require('../services/properties.service');

async function loadProperty(req, res, next) {
  const property = await propertiesService.getPropertyById(req.params.id);
  req.property = property;
  res.locals.property = property;
  next();
}

module.exports = loadProperty;
