import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User, UserRole } from '../types';
import { CURRENT_USER_ID, setCurrentUser, getUsers } from '../lib/api';

interface AuthContextValue {
  user: User | null;
  allUsers: User[];
  switchUser: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  allUsers: [],
  switchUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState<string>(CURRENT_USER_ID);

  useEffect(() => {
    getUsers().then(setAllUsers);
  }, []);

  const user = allUsers.find((u) => u.id === userId) ?? null;

  const switchUser = (id: string) => {
    setCurrentUser(id);
    setUserId(id);
  };

  return (
    <AuthContext.Provider value={{ user, allUsers, switchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// Role helpers
export const isAdmin = (role?: UserRole) => role === 'hr_admin';
export const isManager = (role?: UserRole) => role === 'manager' || role === 'hr_admin';
