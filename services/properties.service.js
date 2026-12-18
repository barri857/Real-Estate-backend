'use strict';

const crypto = require('node:crypto');
const repository = require('../models/properties.repository');

const PROPERTY_TYPES = ['apartment', 'house', 'office'];
const DEAL_TYPES = ['sale', 'rent'];
const SORT_FIELDS = ['price', 'areaM2', 'rooms', 'title', 'createdAt'];
const SORT_ORDERS = ['asc', 'desc'];

const propertySchema = {
  title: { type: 'string', required: true, min: 3, max: 120, label: 'Title' },
  type: { type: 'enum', required: true, values: PROPERTY_TYPES, label: 'Property type' },
  city: { type: 'string', required: true, min: 2, max: 60, label: 'City' },
  areaM2: { type: 'number', required: true, gt: 10, max: 100000, label: 'Area (m²)' },
  rooms: { type: 'integer', required: true, min: 0, max: 20, label: 'Rooms' },
  price: { type: 'number', required: true, gt: 0, max: 100000000000, label: 'Price (KZT)' },
  dealType: { type: 'enum', required: true, values: DEAL_TYPES, label: 'Deal type' },
  description: { type: 'string', required: false, max: 500, label: 'Description' },
};

function createDomainError(code, message, details = null) {
  const err = new Error(message);
  err.code = code;
  if (details) {
    err.details = details;
  }
  return err;
}

function normalizeQuery(query = {}) {
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const type = typeof query.type === 'string' ? query.type.trim() : '';
  const dealType = typeof query.dealType === 'string' ? query.dealType.trim() : '';
  const sort = typeof query.sort === 'string' ? query.sort.trim() : '';
  const order = typeof query.order === 'string' ? query.order.trim() : '';

  const errors = [];

  if (type && !PROPERTY_TYPES.includes(type)) {
    errors.push(`Invalid property type "${type}". Allowed: ${PROPERTY_TYPES.join(', ')}.`);
  }
  if (dealType && !DEAL_TYPES.includes(dealType)) {
    errors.push(`Invalid deal type "${dealType}". Allowed: ${DEAL_TYPES.join(', ')}.`);
  }
  if (sort && !SORT_FIELDS.includes(sort)) {
    errors.push(`Invalid sort field "${sort}". Allowed: ${SORT_FIELDS.join(', ')}.`);
  }
  if (order && !SORT_ORDERS.includes(order)) {
    errors.push(`Invalid sort order "${order}". Allowed: ${SORT_ORDERS.join(', ')}.`);
  }

  let page = null;
  let limit = null;

  if (query.page !== undefined && query.page !== '') {
    const parsedPage = Number(query.page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      errors.push('Query parameter "page" must be a positive integer.');
    } else {
      page = parsedPage;
    }
  }

  if (query.limit !== undefined && query.limit !== '') {
    const parsedLimit = Number(query.limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      errors.push('Query parameter "limit" must be an integer between 1 and 50.');
    } else {
      limit = parsedLimit;
    }
  }

  if (errors.length > 0) {
    throw createDomainError('BAD_REQUEST', errors.join(' '), errors);
  }

  return {
    q,
    type,
    dealType,
    sort: sort || 'createdAt',
    order: order || 'desc',
    hasExplicitSort: Boolean(sort),
    hasExplicitOrder: Boolean(order),
    page,
    limit,
  };
}

function applyFiltersAndSort(items, filters) {
  let result = items.slice();

  if (filters.q) {
    const needle = filters.q.toLowerCase();
    result = result.filter((item) => {
      const haystack = [item.title, item.city, item.type, item.dealType, item.description || '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }

  if (filters.type) {
    result = result.filter((item) => item.type === filters.type);
  }

  if (filters.dealType) {
    result = result.filter((item) => item.dealType === filters.dealType);
  }

  const direction = filters.order === 'asc' ? 1 : -1;
  result.sort((a, b) => {
    const field = filters.sort;
    if (field === 'title') {
      return a.title.localeCompare(b.title) * direction;
    }
    if (field === 'createdAt') {
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * direction;
    }
    return (Number(a[field]) - Number(b[field])) * direction;
  });

  return result;
}

function enforceBusinessRules(data, existingRecords, ignoreId = null) {
  // Business Rule 1 (400): Only studio apartments may have 0 rooms.
  if ((data.type === 'house' || data.type === 'office') && Number(data.rooms) === 0) {
    const msg = `A ${data.type} must have at least 1 room. Only apartments can have 0 rooms (studio).`;
    throw createDomainError('BAD_REQUEST', msg, [msg]);
  }

  // Business Rule 2 (409): No duplicate (title, city, dealType) listings.
  const normTitle = data.title.trim().toLowerCase();
  const normCity = data.city.trim().toLowerCase();
  const normDeal = data.dealType;

  const duplicate = existingRecords.find(
    (item) =>
      item.id !== ignoreId &&
      item.title.trim().toLowerCase() === normTitle &&
      item.city.trim().toLowerCase() === normCity &&
      item.dealType === normDeal
  );

  if (duplicate) {
    const msg = `A ${normDeal} listing titled "${data.title.trim()}" in ${data.city.trim()} already exists.`;
    throw createDomainError('CONFLICT', msg, [msg]);
  }
}

async function listProperties(query = {}, options = {}) {
  const filters = normalizeQuery(query);
  const allRecords = await repository.findAll();
  const matched = applyFiltersAndSort(allRecords, filters);

  if (!options.paginate) {
    return { items: matched, filters, total: matched.length, pagination: null };
  }

  const limit = filters.limit || options.defaultLimit || 6;
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(filters.page || 1, totalPages);
  const start = (currentPage - 1) * limit;
  const items = matched.slice(start, start + limit);

  return {
    items,
    filters,
    total,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      hasPrev: currentPage > 1,
      hasNext: currentPage < totalPages,
      prevPage: currentPage - 1,
      nextPage: currentPage + 1,
    },
  };
}

async function getPropertyById(id) {
  const record = await repository.findById(id);
  if (!record) {
    throw createDomainError('NOT_FOUND', `Property with ID "${id}" was not found.`);
  }
  return record;
}

async function createProperty(payload) {
  const existing = await repository.findAll();
  enforceBusinessRules(payload, existing);

  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    title: payload.title.trim(),
    type: payload.type,
    city: payload.city.trim(),
    areaM2: Number(payload.areaM2),
    rooms: Number(payload.rooms),
    price: Number(payload.price),
    dealType: payload.dealType,
    description: typeof payload.description === 'string' ? payload.description.trim() : '',
    createdAt: now,
    updatedAt: now,
  };

  return repository.insert(record);
}

async function updateProperty(id, payload) {
  const existing = await repository.findAll();
  const current = existing.find((item) => item.id === id);
  if (!current) {
    throw createDomainError('NOT_FOUND', `Property with ID "${id}" was not found.`);
  }

  enforceBusinessRules(payload, existing, id);

  const updated = {
    ...current,
    title: payload.title.trim(),
    type: payload.type,
    city: payload.city.trim(),
    areaM2: Number(payload.areaM2),
    rooms: Number(payload.rooms),
    price: Number(payload.price),
    dealType: payload.dealType,
    description: typeof payload.description === 'string' ? payload.description.trim() : '',
    updatedAt: new Date().toISOString(),
  };

  return repository.updateById(id, updated);
}

async function deleteProperty(id) {
  const removed = await repository.removeById(id);
  if (!removed) {
    throw createDomainError('NOT_FOUND', `Property with ID "${id}" was not found.`);
  }
  return true;
}

module.exports = {
  PROPERTY_TYPES,
  DEAL_TYPES,
  SORT_FIELDS,
  SORT_ORDERS,
  propertySchema,
  listProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
};
