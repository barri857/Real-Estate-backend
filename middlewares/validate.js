'use strict';

/**
 * Reusable schema-based validator middleware factory.
 * Supports: string, number, integer, date, enum, required, min, max, gt.
 * Collects ALL field errors and passes a 400 error to next(err).
 */
function validate(schema, options = {}) {
  const source = options.source || 'body';

  return (req, res, next) => {
    const rawInput = req[source] || {};
    const sanitized = {};
    const fieldErrors = {};
    const messages = [];

    for (const [field, rules] of Object.entries(schema)) {
      const label = rules.label || field;
      const rawValue = rawInput[field];
      if (rawValue !== null && rawValue !== undefined && typeof rawValue !== 'string' && typeof rawValue !== 'number') {
        const msg = label + ' must be a single value.';
        fieldErrors[field] = msg;
        messages.push(msg);
        continue;
      }
      const strValue = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();

      if (strValue === '') {
        if (rules.required) {
          const msg = `${label} is required.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else {
          sanitized[field] = rules.type === 'string' ? '' : null;
        }
        continue;
      }

      if (rules.type === 'string') {
        if (rules.min !== undefined && strValue.length < rules.min) {
          const msg = `${label} must be at least ${rules.min} characters.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else if (rules.max !== undefined && strValue.length > rules.max) {
          const msg = `${label} must be at most ${rules.max} characters.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        }
        sanitized[field] = strValue;
        continue;
      }

      if (rules.type === 'enum') {
        const allowed = rules.values || [];
        if (!allowed.includes(strValue)) {
          const msg = `${label} must be one of: ${allowed.join(', ')}.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        }
        sanitized[field] = strValue;
        continue;
      }

      if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(strValue);
        if (!Number.isFinite(num)) {
          const msg = `${label} must be a valid number.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else if (rules.type === 'integer' && !Number.isInteger(num)) {
          const msg = `${label} must be a whole number (integer).`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else if (rules.gt !== undefined && num <= rules.gt) {
          const msg = `${label} must be greater than ${rules.gt}.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else if (rules.min !== undefined && num < rules.min) {
          const msg = `${label} must be at least ${rules.min}.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        } else if (rules.max !== undefined && num > rules.max) {
          const msg = `${label} must be at most ${rules.max}.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        }
        sanitized[field] = Number.isFinite(num) ? num : strValue;
        continue;
      }

      if (rules.type === 'date') {
        const timestamp = Date.parse(strValue);
        if (Number.isNaN(timestamp)) {
          const msg = `${label} must be a valid date.`;
          fieldErrors[field] = msg;
          messages.push(msg);
        }
        sanitized[field] = strValue;
        continue;
      }

      sanitized[field] = strValue;
    }

    req.validated = sanitized;

    if (messages.length > 0) {
      const err = new Error(messages.join(' '));
      err.code = 'BAD_REQUEST';
      err.details = messages;
      err.fieldErrors = fieldErrors;
      err.formData = sanitized;
      err.validationContext = options.context || null;
      return next(err);
    }

    next();
  };
}

module.exports = validate;
