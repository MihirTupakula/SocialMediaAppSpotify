// Re-export shared types
export * from '@shared/types/api';

// Frontend-specific types (if any)
export interface User {
  id: string;
  email: string;
  username?: string;
  avatar_url?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}
