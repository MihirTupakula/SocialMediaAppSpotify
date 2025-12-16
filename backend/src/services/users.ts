import jwt from 'jsonwebtoken';
import { config } from '../config';

/**
 * Issue a JWT token for the app API
 */
export function issueJwt(userId: string): string {
  return jwt.sign({ userId }, config.jwt.secret, {
    expiresIn: '7d',
  });
}

/**
 * Verify a JWT token and return the userId
 */
export function verifyJwt(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
    return { userId: decoded.userId };
  } catch (error) {
    return null;
  }
}

