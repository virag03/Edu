const express = require('express');
const router = express.Router();
const timetableController = require('../controllers/timetable.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.get('/', verifyToken, timetableController.getTimetable);

module.exports = router;
