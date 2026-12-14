import jwt from 'jsonwebtoken'

export const signToken = (user) => jwt.sign(
  { id: user.id, role: user.role, assignedBuildings: user.assignedBuildings || [], assignedClients: user.assignedClients || [] },
  process.env.JWT_SECRET || 'development-secret-change-me',
  { expiresIn: '8h' },
)

export const authenticate = (req, res, next) => {
  const authorization = req.headers.authorization
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' })
  }

  try {
    req.user = jwt.verify(authorization.slice(7), process.env.JWT_SECRET || 'development-secret-change-me')
    next()
  } catch {
    res.status(401).json({ message: 'Invalid or expired token.' })
  }
}

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have permission to access this resource.' })
  }
  next()
}
