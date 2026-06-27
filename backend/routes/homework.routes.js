const express = require('express');
const router = express.Router();
const homeworkController = require('../controllers/homework.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { isTeacher } = require('../middlewares/role.middleware');
const { uploadHomeworkImage } = require('../middlewares/upload.middleware');

router.use(verifyToken);

router.get('/', homeworkController.getHomework);

router.post('/', isTeacher, (req, res, next) => {
  uploadHomeworkImage(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message || 'Image upload failed' });
    next();
  });
}, homeworkController.createHomework);

router.get('/:homeworkId/submissions', isTeacher, homeworkController.getHomeworkSubmissions);
router.post('/:homeworkId/grade', isTeacher, homeworkController.gradeHomework);

module.exports = router;
