const express = require('express');
const controller = require('../../controllers/bio-page.controller');

const router = express.Router();

router.get('/:slug', controller.getPublicPage);
router.post('/:slug/click', controller.trackPublicClick);

module.exports = router;
