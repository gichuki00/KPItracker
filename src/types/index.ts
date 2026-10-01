export interface User {
  id: string;
  username: string;
  role: 'admin' | 'user';
}

export interface KPIData {
  id: string;
  title: string;
  value: number;
  target: number;
  category: string;
  date: string;
  createdBy: string;
}

export interface KPICategory {
  name: string;
  color: string;
}
