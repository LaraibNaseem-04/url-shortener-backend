// src/api/routes/shorturls.js
const express = require('express');
const router = express.Router();
const controller = require('../controllers/shorturl.controller');

router.post('/shorturls', controller.createShorturl);
router.get('/shorturls/:shortcode', controller.getStats);
router.get('/:shortcode', controller.redirect);

module.exports = router;
