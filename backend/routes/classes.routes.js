const express = require('express');
const router = express.Router();
const classesController = require('../controllers/classes.controller');

router.get('/', classesController.getPublicClasses);

module.exports = router;
