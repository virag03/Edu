const express = require('express');
const router = express.Router();
const announcementsController = require('../controllers/announcements.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { isTeacher, isAdmin } = require('../middlewares/role.middleware');

router.use(verifyToken);

router.get('/', announcementsController.getAnnouncements);
router.post('/', isTeacher, announcementsController.createAnnouncement);

module.exports = router;
