'use strict';

const express = require('express');
const propertiesService = require('../services/properties.service');

const router = express.Router();

router.get('/', async (req, res) => {
  const { items, total } = await propertiesService.listProperties({ sort: 'createdAt', order: 'desc' }, { paginate: false });
  res.render('home', {
    title: 'Home — Real Estate Listings',
    totalListings: total,
    recentListings: items.slice(0, 3),
  });
});

router.get('/about', (req, res) => {
  res.render('about', {
    title: 'About — Real Estate Listings',
    studentName: 'Temirgaliyev Nurassyl',
    studentGroup: 'SE-2523',
    variant: 'Variant 12 — Real Estate Listings',
  });
});

module.exports = router;
