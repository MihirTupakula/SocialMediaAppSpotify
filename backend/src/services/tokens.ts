// Legacy file - use services/users.ts instead
// Keeping for backward compatibility
import { issueJwt, verifyJwt } from './users';
import { JWTPayload } from '../types';

export function issueJWT(payload: JWTPayload): string {
  return issueJwt(payload.userId);
}

export function verifyJWT(token: string): JWTPayload {
  const result = verifyJwt(token);
  if (!result) {
    throw new Error('Invalid or expired token');
  }
  return { userId: result.userId };
}

