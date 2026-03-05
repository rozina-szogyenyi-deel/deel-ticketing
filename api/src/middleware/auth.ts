import { Request, Response, NextFunction } from 'express';
import { findOne } from '../db';
import type { User } from '../types';

/**
 * Development auth middleware.
 *
 * The caller identifies themselves via the `x-user-id` header (or `userId`
 * query param). In production this would be replaced with proper JWT
 * verification against Deel's auth service.
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const userId =
    (req.headers['x-user-id'] as string | undefined) ||
    (req.query['userId'] as string | undefined);

  if (!userId) {
    res.status(401).json({ error: 'Missing authentication. Provide x-user-id header.' });
    return;
  }

  const user = findOne<User>('users', (u) => u.id === userId);
  if (!user) {
    res.status(401).json({ error: 'User not found.' });
    return;
  }

  req.currentUser = user;
  next();
};

/** Restrict a route to specific roles. */
export const requireRole = (...roles: User['role'][]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!roles.includes(req.currentUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions.' });
      return;
    }
    next();
  };
