const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!req.userRole) {
      return res.status(401).json({ message: 'Role not found!' });
    }
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({ message: 'Access denied for your role.' });
    }
    next();
  };
};

const isAdmin = checkRole('admin');
const isTeacher = checkRole('teacher', 'admin');
const isStudent = checkRole('student');

module.exports = {
  checkRole,
  isAdmin,
  isTeacher,
  isStudent,
};
