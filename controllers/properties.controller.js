'use strict';

const propertiesService = require('../services/properties.service');
const external = require('../services/location.client');

const FLASH_MESSAGES = {
  created: 'Property listing created successfully.',
  updated: 'Property listing updated successfully.',
  deleted: 'Property listing deleted successfully.',
};

function buildPageUrl(filters, targetPage, limit) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.type) params.set('type', filters.type);
  if (filters.dealType) params.set('dealType', filters.dealType);
  if (filters.hasExplicitSort) params.set('sort', filters.sort);
  if (filters.hasExplicitOrder) params.set('order', filters.order);
  if (limit) params.set('limit', String(limit));
  params.set('page', String(targetPage));
  return `/properties?${params.toString()}`;
}

async function listPage(req, res) {
  const { items, filters, total, pagination } = await propertiesService.listProperties(req.query, {
    paginate: true,
    clampPage: true,
    defaultLimit: 6,
  });

  const flashKey = typeof req.query.msg === 'string' ? req.query.msg : '';
  const flashMessage = FLASH_MESSAGES[flashKey] || null;

  res.render('properties/list', {
    title: 'Property Listings',
    properties: items,
    total,
    filters,
    pagination,
    prevUrl: pagination && pagination.hasPrev ? buildPageUrl(filters, pagination.prevPage, pagination.limit) : null,
    nextUrl: pagination && pagination.hasNext ? buildPageUrl(filters, pagination.nextPage, pagination.limit) : null,
    propertyTypes: propertiesService.PROPERTY_TYPES,
    dealTypes: propertiesService.DEAL_TYPES,
    sortFields: propertiesService.SORT_FIELDS,
    sortOrders: propertiesService.SORT_ORDERS,
    flashMessage,
  });
}

function newFormPage(req, res) {
  res.render('properties/form', {
    title: 'New Property Listing',
    mode: 'create',
    actionUrl: '/properties',
    values: {},
    errors: [],
    fieldErrors: {},
    propertyTypes: propertiesService.PROPERTY_TYPES,
    dealTypes: propertiesService.DEAL_TYPES,
  });
}

async function createAction(req, res) {
  const created = await propertiesService.createProperty(req.validated);
  res.redirect(303, `/properties/${encodeURIComponent(created.id)}?msg=created`);
}

function showPage(req, res) {
  const flashKey = typeof req.query.msg === 'string' ? req.query.msg : '';
  const flashMessage = FLASH_MESSAGES[flashKey] || null;

  res.render('properties/show', {
    title: req.property.title,
    property: req.property,
    flashMessage,
  });
}

function editFormPage(req, res) {
  res.render('properties/form', {
    title: `Edit: ${req.property.title}`,
    mode: 'edit',
    actionUrl: `/properties/${encodeURIComponent(req.property.id)}`,
    values: req.property,
    errors: [],
    fieldErrors: {},
    propertyTypes: propertiesService.PROPERTY_TYPES,
    dealTypes: propertiesService.DEAL_TYPES,
  });
}

async function updateAction(req, res) {
  const updated = await propertiesService.updateProperty(req.property.id, req.validated);
  res.redirect(303, `/properties/${encodeURIComponent(updated.id)}?msg=updated`);
}

async function deleteAction(req, res) {
  await propertiesService.deleteProperty(req.property.id);
  res.redirect(303, '/properties?msg=deleted');
}

// JSON API shares the same service and validation as HTML forms.
async function listApi(req, res) {
  const { items, pagination, total } = await propertiesService.listProperties(req.query);
  res.json({data:items,meta:{page:pagination.page,limit:pagination.limit,total}});
}

async function showApi(req, res) {
  const include=req.query.include;
  if (include !== undefined && include !== 'external') {
    const err = new Error('include must be external.'); err.code='BAD_REQUEST'; throw err;
  }
  if (include === 'external') {
    const q = [req.property.address,req.property.city,'Kazakhstan'].filter(Boolean).join(', ');
    const result=await external.lookup(q);
    return res.json({...req.property,external:result.data});
  }
  res.json(req.property);
}
async function createApi(req,res) {
  const created=await propertiesService.createProperty(req.validated);
  res.location('/api/properties/'+created.id).status(201).json(created);
}
async function updateApi(req,res) {
  res.json(await propertiesService.updateProperty(req.property.id,req.validated));
}
async function deleteApi(req,res) {
  await propertiesService.deleteProperty(req.property.id);
  res.status(204).end();
}

module.exports = {
  listPage,
  newFormPage,
  createAction,
  showPage,
  editFormPage,
  updateAction,
  deleteAction,
  listApi,
  showApi,
  createApi,
  updateApi,
  deleteApi,
};
