'use strict';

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
  address: { type: 'string', required: false, max: 200, label: 'Address' },
  agentId: { type: 'string', required: false, max: 36, label: 'Agent ID' },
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
  for (const key of ['q','type','dealType','sort','order','page','limit']) {
    if (query[key] !== undefined && typeof query[key] !== 'string') errors.push('Invalid query parameter: ' + key);
  }
  if (q.length > 200) errors.push('Search is too long.');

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
    if (!Number.isSafeInteger(parsedPage) || parsedPage < 1 || parsedPage > 1000000) {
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

function enforceBusinessRules(data) {
  if (data.type !== 'apartment' && Number(data.rooms) === 0) {
    throw createDomainError('BAD_REQUEST', 'Only apartments may have zero rooms (studio).');
  }
  if (data.agentId) validateId(data.agentId);
}
function validateId(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw createDomainError('BAD_REQUEST','Invalid UUID.');
  }
}
async function listProperties(query = {}, options = {}) {
  const filters = normalizeQuery(query);
  const limit = filters.limit || options.defaultLimit || 10;
  let page = filters.page || 1;
  let result = await repository.findPage(filters, limit, (page-1)*limit);
  const totalPages = Math.max(1,Math.ceil(result.total/limit));
  if (options.clampPage && page>totalPages) {
    page=totalPages;
    result=await repository.findPage(filters,limit,(page-1)*limit);
  }
  return {items:result.items,filters,total:result.total,pagination:{
    page,limit,total:result.total,totalPages,hasPrev:page>1,hasNext:page<totalPages,
    prevPage:page-1,nextPage:page+1
  }};
}
async function getPropertyById(id) {
  validateId(id);
  const record=await repository.findById(id);
  if (!record) throw createDomainError('NOT_FOUND','Property was not found.');
  return record;
}
async function createProperty(payload) {
  enforceBusinessRules(payload);
  return repository.insert(payload);
}
async function updateProperty(id,payload) {
  enforceBusinessRules(payload);
  const current=await getPropertyById(id);
  const updated=await repository.updateById(id,{...payload,agentId:payload.agentId || current.agentId});
  if (!updated) throw createDomainError('NOT_FOUND','Property was not found.');
  return updated;
}
async function deleteProperty(id) {
  validateId(id);
  if (!await repository.removeById(id)) throw createDomainError('NOT_FOUND','Property was not found.');
  return true;
}

module.exports = {
  validateId,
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
