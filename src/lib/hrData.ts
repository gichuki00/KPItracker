'use client';

import { HREmployee, KPIData, KPICategory } from '@/types';

const HR_CATEGORIES: KPICategory[] = [
  { name: 'Attrition', color: '#ef4444' },
  { name: 'Recruitment', color: '#3b82f6' },
  { name: 'Training', color: '#10b981' },
  { name: 'Compensation', color: '#f59e0b' },
  { name: 'Performance', color: '#8b5cf6' },
  { name: 'Engagement', color: '#ec4899' },
];

export const hrDataManager = {
  getCategories(): KPICategory[] {
    return HR_CATEGORIES;
  },

  async loadHRData(): Promise<HREmployee[]> {
    try {
      const response = await fetch('/hr-data.json');
      const data = await response.json();
      return data as HREmployee[];
    } catch (error) {
      console.error('Error loading HR data:', error);
      return [];
    }
  },

  transformToKPIs(employees: HREmployee[]): KPIData[] {
    const kpis: KPIData[] = [];
    const totalEmployees = employees.length;

    // Attrition Rate
    const attritionCount = employees.filter(e => e.Attrition === 'Yes').length;
    const attritionRate = (attritionCount / totalEmployees) * 100;
    kpis.push({
      id: 'attrition-rate',
      title: 'Attrition Rate',
      value: attritionRate,
      target: 10, // Industry standard target
      category: 'Attrition',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Average Monthly Income
    const avgIncome = employees.reduce((sum, e) => sum + e.MonthlyIncome, 0) / totalEmployees;
    kpis.push({
      id: 'avg-income',
      title: 'Average Monthly Income',
      value: avgIncome,
      target: avgIncome * 1.1, // 10% increase target
      category: 'Compensation',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Average Job Satisfaction
    const avgJobSatisfaction = employees.reduce((sum, e) => sum + e.JobSatisfaction, 0) / totalEmployees;
    kpis.push({
      id: 'job-satisfaction',
      title: 'Average Job Satisfaction',
      value: avgJobSatisfaction,
      target: 4, // Scale 1-4, target 4
      category: 'Engagement',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Average Performance Rating
    const avgPerformance = employees.reduce((sum, e) => sum + e.PerformanceRating, 0) / totalEmployees;
    kpis.push({
      id: 'performance-rating',
      title: 'Average Performance Rating',
      value: avgPerformance,
      target: 4, // Scale 1-4, target 4
      category: 'Performance',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Average Training Times
    const avgTraining = employees.reduce((sum, e) => sum + e.TrainingTimesLastYear, 0) / totalEmployees;
    kpis.push({
      id: 'training-times',
      title: 'Average Training Times Last Year',
      value: avgTraining,
      target: 3, // Target 3 trainings per year
      category: 'Training',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Overtime Percentage
    const overtimeCount = employees.filter(e => e.OverTime === 'Yes').length;
    const overtimeRate = (overtimeCount / totalEmployees) * 100;
    kpis.push({
      id: 'overtime-rate',
      title: 'Overtime Rate',
      value: overtimeRate,
      target: 20, // Target under 20%
      category: 'Engagement',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Work Life Balance
    const avgWorkLifeBalance = employees.reduce((sum, e) => sum + e.WorkLifeBalance, 0) / totalEmployees;
    kpis.push({
      id: 'work-life-balance',
      title: 'Average Work Life Balance',
      value: avgWorkLifeBalance,
      target: 4, // Scale 1-4, target 4
      category: 'Engagement',
      date: new Date().toISOString().split('T')[0],
      createdBy: 'system',
    });

    // Department-wise KPIs
    const departments = [...new Set(employees.map(e => e.Department))];
    departments.forEach(dept => {
      const deptEmployees = employees.filter(e => e.Department === dept);
      const deptAttrition = deptEmployees.filter(e => e.Attrition === 'Yes').length;
      const deptAttritionRate = (deptAttrition / deptEmployees.length) * 100;
      
      kpis.push({
        id: `attrition-${dept.toLowerCase().replace(/\s+/g, '-')}`,
        title: `${dept} Attrition Rate`,
        value: deptAttritionRate,
        target: 10,
        category: 'Attrition',
        date: new Date().toISOString().split('T')[0],
        createdBy: 'system',
      });
    });

    return kpis;
  },

  getDepartmentStats(employees: HREmployee[]) {
    const departments = [...new Set(employees.map(e => e.Department))];
    return departments.map(dept => {
      const deptEmployees = employees.filter(e => e.Department === dept);
      const attritionCount = deptEmployees.filter(e => e.Attrition === 'Yes').length;
      const avgIncome = deptEmployees.reduce((sum, e) => sum + e.MonthlyIncome, 0) / deptEmployees.length;
      const avgSatisfaction = deptEmployees.reduce((sum, e) => sum + e.JobSatisfaction, 0) / deptEmployees.length;
      
      return {
        department: dept,
        totalEmployees: deptEmployees.length,
        attritionCount,
        attritionRate: (attritionCount / deptEmployees.length) * 100,
        avgIncome,
        avgSatisfaction,
      };
    });
  },

  getAttritionByCategory(employees: HREmployee[], category: keyof HREmployee) {
    const groups = employees.reduce((acc: any, emp) => {
      const value = emp[category];
      if (!acc[value]) {
        acc[value] = { total: 0, attrition: 0 };
      }
      acc[value].total++;
      if (emp.Attrition === 'Yes') {
        acc[value].attrition++;
      }
      return acc;
    }, {});

    return Object.entries(groups).map(([name, data]: [string, any]) => ({
      name,
      total: data.total,
      attrition: data.attrition,
      attritionRate: (data.attrition / data.total) * 100,
    }));
  },
};
