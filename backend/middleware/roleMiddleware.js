// roleMiddleware.js – enforce role-based access

/**
 * Middleware to allow only users with one of the specified roles.
 * @param {string[]} allowedRoles - array of role strings (e.g., ['admin', 'superadmin'])
 */
function requireRoles(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'Unauthorized – no role information' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden – insufficient permissions' });
    }
    next();
  };
}

module.exports = { requireRoles };
