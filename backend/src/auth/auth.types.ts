export type UserRole = 'user' | 'admin';

export type RequestUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  created_at: string;
  updated_at: string;
};
