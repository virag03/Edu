const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { isTeacher } = require('../middlewares/role.middleware');

router.use(verifyToken);

router.get('/', attendanceController.getAttendance);
router.get('/class/:classId', isTeacher, attendanceController.getClassAttendanceForDate);
router.post('/', isTeacher, attendanceController.recordAttendance);

module.exports = router;
