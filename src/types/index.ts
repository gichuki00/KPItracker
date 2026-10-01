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

export interface HREmployee {
  EmployeeNumber: number;
  emp_no: string;
  Attrition: string;
  Department: string;
  JobRole: string;
  Age: number;
  Gender: string;
  MaritalStatus: string;
  EducationField: string;
  Education: string;
  MonthlyIncome: number;
  DailyRate: number;
  HourlyRate: number;
  JobSatisfaction: number;
  EnvironmentSatisfaction: number;
  RelationshipSatisfaction: number;
  WorkLifeBalance: number;
  PerformanceRating: number;
  YearsAtCompany: number;
  YearsInCurrentRole: number;
  TotalWorkingYears: number;
  TrainingTimesLastYear: number;
  PercentSalaryHike: number;
  OverTime: string;
  BusinessTravel: string;
}
