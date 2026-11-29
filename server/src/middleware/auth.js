import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Session from '../models/Session.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/,'') || req.cookies?.session;
    if (!token) return res.status(401).json({ message: 'Login required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.uid);
    if (!user || user.status === 'blocked') return res.status(401).json({ message: 'Account unavailable' });
    const session = await Session.findOne({ userId: user._id, deviceId: payload.deviceId, expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ message: 'Session expired or replaced' });
    if (session.tokenHash) {
      const providedHash = crypto.createHash('sha256').update(token).digest();
      const storedHash = Buffer.from(session.tokenHash, 'hex');
      if (storedHash.length !== providedHash.length || !crypto.timingSafeEqual(storedHash, providedHash)) {
        return res.status(401).json({ message: 'Invalid session' });
      }
    }
    req.user = user; req.deviceId = payload.deviceId;
    session.lastActive = new Date(); await session.save();
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    return next(error);
  }
}
export function requireApproved(req, res, next) {
  if (req.user.role === 'admin') return next();
  if (req.user.status !== 'approved') return res.status(403).json({ message: `Account ${req.user.status}` });
  next();
}
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  next();
}
