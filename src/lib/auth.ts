'use client';

import { User } from '@/types';

const SESSION_KEY = 'kpi_session';

export const auth = {
  login(username: string, password: string): User | null {
    // For client-side, we'll use a simple approach
    // In production, this should call an API endpoint
    const users: User[] = [
      { id: '1', username: 'admin', role: 'admin' },
      { id: '2', username: 'user', role: 'user' },
    ];
    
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
