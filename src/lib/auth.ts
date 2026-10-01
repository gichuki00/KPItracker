'use client';

import { User } from '@/types';

const USERS_KEY = 'kpi_users';
const SESSION_KEY = 'kpi_session';

// Default users
const DEFAULT_USERS: User[] = [
  { id: '1', username: 'admin', role: 'admin' },
  { id: '2', username: 'user', role: 'user' },
];

export const auth = {
  getUsers(): User[] {
    if (typeof window === 'undefined') return DEFAULT_USERS;
    const stored = localStorage.getItem(USERS_KEY);
    if (!stored) {
      localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return JSON.parse(stored);
  },

  login(username: string, password: string): User | null {
    const users = this.getUsers();
    const user = users.find(u => u.username === username);
    
    // Simple password check (in production, use proper authentication)
    if (user && password === 'password') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      return user;
    }
    return null;
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
  },

  getCurrentUser(): User | null {
    if (typeof window === 'undefined') return null;
    const session = localStorage.getItem(SESSION_KEY);
    return session ? JSON.parse(session) : null;
  },

  isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  },

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  },
};
