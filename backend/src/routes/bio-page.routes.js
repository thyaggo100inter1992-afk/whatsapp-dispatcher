const express = require('express');
const controller = require('../controllers/bio-page.controller');

const router = express.Router();

router.get('/meta', controller.getMeta);
router.get('/', controller.listPages);
router.get('/:id/stats', controller.getStats);
router.get('/:id', controller.getPage);
router.post('/', controller.createPage);
router.put('/:id', controller.updatePage);
router.delete('/:id', controller.removePage);

module.exports = router;
