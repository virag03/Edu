const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacher.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { isTeacher } = require('../middlewares/role.middleware');

router.use(verifyToken, isTeacher);

router.post('/classes', teacherController.createClass);
router.get('/classes', teacherController.getMyClasses);
router.get('/classes/:classId/students', teacherController.getClassStudents);
router.get('/lists', teacherController.getMyLists);
router.post('/subjects', teacherController.createSubject);
router.post('/timetable', teacherController.createTimetableSlot);
router.delete('/timetable/:id', teacherController.deleteTimetableSlot);

module.exports = router;
