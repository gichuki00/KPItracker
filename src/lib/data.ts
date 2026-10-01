'use client';

import { KPIData, KPICategory } from '@/types';

const KPI_DATA_KEY = 'kpi_data';
const CATEGORIES_KEY = 'kpi_categories';

const DEFAULT_CATEGORIES: KPICategory[] = [
  { name: 'Sales', color: '#3b82f6' },
  { name: 'Marketing', color: '#10b981' },
  { name: 'Operations', color: '#f59e0b' },
  { name: 'Finance', color: '#ef4444' },
  { name: 'Customer Service', color: '#8b5cf6' },
];

export const dataManager = {
  getCategories(): KPICategory[] {
    if (typeof window === 'undefined') return DEFAULT_CATEGORIES;
    const stored = localStorage.getItem(CATEGORIES_KEY);
    if (!stored) {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    return JSON.parse(stored);
  },

  getKPIData(): KPIData[] {
    if (typeof window === 'undefined') return [];
    const stored = localStorage.getItem(KPI_DATA_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  addKPI(data: Omit<KPIData, 'id'>): KPIData {
    const currentData = this.getKPIData();
    const newKPI: KPIData = {
      ...data,
      id: Date.now().toString(),
    };
    const updatedData = [...currentData, newKPI];
    localStorage.setItem(KPI_DATA_KEY, JSON.stringify(updatedData));
    return newKPI;
  },

  updateKPI(id: string, data: Partial<KPIData>): KPIData | null {
    const currentData = this.getKPIData();
    const index = currentData.findIndex(kpi => kpi.id === id);
    if (index === -1) return null;
    
    const updatedKPI = { ...currentData[index], ...data };
    currentData[index] = updatedKPI;
    localStorage.setItem(KPI_DATA_KEY, JSON.stringify(currentData));
    return updatedKPI;
  },

  deleteKPI(id: string): boolean {
    const currentData = this.getKPIData();
    const filteredData = currentData.filter(kpi => kpi.id !== id);
    if (filteredData.length === currentData.length) return false;
    
    localStorage.setItem(KPI_DATA_KEY, JSON.stringify(filteredData));
    return true;
  },

  getKPIByCategory(category: string): KPIData[] {
    return this.getKPIData().filter(kpi => kpi.category === category);
  },

  getKPISummary() {
    const data = this.getKPIData();
    const categories = this.getCategories();
    
    return categories.map(category => {
      const categoryData = data.filter(kpi => kpi.category === category.name);
      const totalValue = categoryData.reduce((sum, kpi) => sum + kpi.value, 0);
      const totalTarget = categoryData.reduce((sum, kpi) => sum + kpi.target, 0);
      const achievement = totalTarget > 0 ? (totalValue / totalTarget) * 100 : 0;
      
      return {
        category: category.name,
        color: category.color,
        totalValue,
        totalTarget,
        achievement,
        count: categoryData.length,
      };
    });
  },
};
