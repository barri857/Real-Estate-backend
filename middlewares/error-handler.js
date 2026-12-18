'use strict';

const { PROPERTY_TYPES, DEAL_TYPES } = require('../services/properties.service');

const CODE_TO_STATUS = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

const STATUS_TO_ERROR_NAME = {
  400: 'BadRequest',
  404: 'NotFound',
  409: 'Conflict',
  500: 'InternalServerError',
};

function resolveStatus(err) {
  if (err && err.code && CODE_TO_STATUS[err.code]) {
    return CODE_TO_STATUS[err.code];
  }
  if (err && Number.isInteger(err.status) && [400, 404, 409].includes(err.status)) {
    return err.status;
  }
  return 500;
}

// Central Express error handler MUST have 4 parameters: (err, req, res, next)
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = resolveStatus(err);
  const errorName = STATUS_TO_ERROR_NAME[status] || 'InternalServerError';
  const details = Array.isArray(err.details) ? err.details : [];
  const publicMessage =
    status === 500 ? 'An unexpected server error occurred. Please try again later.' : err.message;

  if (status === 500) {
    console.error(err.stack || err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    const payload = {
      error: errorName,
      message: publicMessage,
    };
    if (details.length > 0 && status !== 500) {
      payload.details = details;
    }
    return res.status(status).json(payload);
  }

  // Re-render property form on POST validation/business-rule errors (400 / 409)
  const cleanPath = req.originalUrl.split('?')[0];
  const isPropertyCreate = req.method === 'POST' && cleanPath === '/properties';
  const updateMatch = req.method === 'POST' ? cleanPath.match(/^\/properties\/([^/]+)$/) : null;
  const isPropertyUpdate = Boolean(updateMatch);

  if ((status === 400 || status === 409) && (isPropertyCreate || isPropertyUpdate)) {
    const isEdit = isPropertyUpdate;
    const formValues = err.formData || req.validated || req.body || {};
    const targetId = isEdit ? (req.property && req.property.id) || decodeURIComponent(updateMatch[1]) : null;
    const actionUrl = isEdit ? `/properties/${encodeURIComponent(targetId)}` : '/properties';
    return res.status(status).render('properties/form', {
      title: isEdit ? 'Edit Property Listing' : 'New Property Listing',
      mode: isEdit ? 'edit' : 'create',
      actionUrl,
      values: formValues,
      errors: details.length > 0 ? details : [publicMessage],
      fieldErrors: err.fieldErrors || {},
      propertyTypes: PROPERTY_TYPES,
      dealTypes: DEAL_TYPES,
    });
  }

  return res.status(status).render('error', {
    title: `${status} — ${errorName}`,
    status,
    errorName,
    message: publicMessage,
    details: status === 500 ? [] : details,
  });
}

module.exports = errorHandler;
