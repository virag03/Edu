const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { isAdmin, isTeacher } = require('../middlewares/role.middleware');

router.use(verifyToken);

router.get('/lists', isTeacher, adminController.getLists);

router.use(isAdmin);

router.post('/users', adminController.createUser);
router.delete('/users/:id', adminController.deleteUser);
router.post('/classes', adminController.createClass);
router.delete('/classes/:id', adminController.deleteClass);
router.post('/subjects', adminController.createSubject);
router.post('/enroll', adminController.enrollStudent);
router.post('/timetable', adminController.createTimetableSlot);

module.exports = router;
