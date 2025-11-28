import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { User } from '../models/user.model.js';

export const auth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    if (!token) return res.status(401).json({ error: 'unauthorized', message: 'No token provided' });

    const payload = jwt.verify(token, config.jwt.secret);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ error: 'unauthorized', message: 'Invalid token' });

    if (user.changedPasswordAfter(payload.iat)) {
      return res.status(401).json({ error: 'unauthorized', message: 'Password changed recently. Please login again.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'unauthorized', message: 'Invalid token' });
  }
};

export const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'forbidden', message: 'Insufficient role' });
  }
  next();
};
