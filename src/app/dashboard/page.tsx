'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { dbDataManager } from '@/lib/dbData';
import { KPIData, HREmployee } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LogOut, BarChart3, PieChart, TrendingUp, Users } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

export default function DashboardPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const [kpiData, setKpiData] = useState<KPIData[]>([]);
  const [categories, setCategories] = useState<{ name: string; color: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [summary, setSummary] = useState<any[]>([]);
  const [hrEmployees, setHrEmployees] = useState<HREmployee[]>([]);
  const [departmentStats, setDepartmentStats] = useState<any[]>([]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadData();
  }, [isAuthenticated, router]);

  const loadData = async () => {
    try {
      const [kpiResponse, categoryResponse] = await Promise.all([
        fetch('/api/kpi'),
        fetch('/api/categories'),
      ]);
      
      const data = await kpiResponse.json();
      const cats = await categoryResponse.json();
      
      setKpiData(data);
      setCategories(cats);
      
      // Calculate summary
      const summaryData = cats.map((cat: any) => {
        const categoryData = data.filter((kpi: KPIData) => kpi.category === cat.name);
        const totalValue = categoryData.reduce((sum: number, kpi: KPIData) => sum + kpi.value, 0);
        const totalTarget = categoryData.reduce((sum: number, kpi: KPIData) => sum + kpi.target, 0);
        const achievement = totalTarget > 0 ? (totalValue / totalTarget) * 100 : 0;
        
        return {
          category: cat.name,
          color: cat.color,
          totalValue,
          totalTarget,
          achievement,
          count: categoryData.length,
        };
      });
      
      setSummary(summaryData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const loadHRData = async () => {
    try {
      const [employeesResponse, statsResponse] = await Promise.all([
        fetch('/api/hr-employees'),
        fetch('/api/department-stats'),
      ]);
      
      const employees = await employeesResponse.json();
      const stats = await statsResponse.json();
      
      setHrEmployees(employees);
      setDepartmentStats(stats);
    } catch (error) {
      console.error('Error loading HR data:', error);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadHRData();
    }
  }, [isAuthenticated]);

  const handleLogout = () => {
    logout();
  };

  const filteredData = selectedCategory === 'all' 
    ? kpiData 
    : kpiData.filter(kpi => kpi.category === selectedCategory);

  const pieData = summary.map(item => ({
    name: item.category,
    value: item.totalValue,
    color: item.color,
  }));

  const barData = summary.map(item => ({
    category: item.category,
    value: item.totalValue,
    target: item.totalTarget,
    achievement: item.achievement,
  }));

  const lineData = kpiData
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .reduce((acc: any[], kpi) => {
      const existing = acc.find(item => item.date === kpi.date);
      if (existing) {
        existing.value += kpi.value;
      } else {
        acc.push({ date: kpi.date, value: kpi.value });
      }
      return acc;
    }, []);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">KPI Tracker - Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Welcome, {user?.username}</span>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-5 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total KPIs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{kpiData.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {kpiData.reduce((sum, kpi) => sum + kpi.value, 0).toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Target</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {kpiData.reduce((sum, kpi) => sum + kpi.target, 0).toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Avg Achievement</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {summary.length > 0 
                  ? (summary.reduce((sum, item) => sum + item.achievement, 0) / summary.length).toFixed(1)
                  : '0'}%
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="h-4 w-4" />
                HR Employees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-indigo-600">{hrEmployees.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Category Filter */}
        <div className="mb-6">
          <Select value={selectedCategory} onValueChange={(value) => setSelectedCategory(value || 'all')}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.name} value={cat.name}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Charts */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="bar">Bar Chart</TabsTrigger>
            <TabsTrigger value="pie">Pie Chart</TabsTrigger>
            <TabsTrigger value="trend">Trend</TabsTrigger>
            <TabsTrigger value="hr">HR Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Value vs Target by Category
                  </CardTitle>
                  <CardDescription>Compare actual values against targets</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="value" fill="#3b82f6" name="Actual" />
                      <Bar dataKey="target" fill="#94a3b8" name="Target" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    Distribution by Category
                  </CardTitle>
                  <CardDescription>Value distribution across categories</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="bar">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Achievement Rate by Category
                </CardTitle>
                <CardDescription>Percentage of target achieved per category</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar 
                      dataKey="achievement" 
                      fill="#10b981" 
                      name="Achievement %"
                      unit="%"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pie">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Detailed Category Breakdown
                </CardTitle>
                <CardDescription>Value distribution with detailed breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <RechartsPieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) => `${name}: ${value.toFixed(0)} (${((percent || 0) * 100).toFixed(0)}%)`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trend">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Value Trend Over Time
                </CardTitle>
                <CardDescription>KPI values over time</CardDescription>
              </CardHeader>
              <CardContent>
                {lineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={lineData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        name="Total Value"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-gray-500 py-8">No trend data available yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hr" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Department Distribution
                  </CardTitle>
                  <CardDescription>Employee count by department</CardDescription>
                </CardHeader>
                <CardContent>
                  {departmentStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={departmentStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="department" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="totalEmployees" fill="#3b82f6" name="Employees" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-gray-500 py-8">No HR data available.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Attrition Rate by Department
                  </CardTitle>
                  <CardDescription>Percentage of employees who left by department</CardDescription>
                </CardHeader>
                <CardContent>
                  {departmentStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={departmentStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="department" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar 
                          dataKey="attritionRate" 
                          fill="#ef4444" 
                          name="Attrition Rate %"
                          unit="%"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-gray-500 py-8">No HR data available.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Average Income by Department
                  </CardTitle>
                  <CardDescription>Monthly income comparison across departments</CardDescription>
                </CardHeader>
                <CardContent>
                  {departmentStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={departmentStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="department" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar 
                          dataKey="avgIncome" 
                          fill="#10b981" 
                          name="Avg Monthly Income"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-gray-500 py-8">No HR data available.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    Job Satisfaction by Department
                  </CardTitle>
                  <CardDescription>Average satisfaction scores (1-4 scale)</CardDescription>
                </CardHeader>
                <CardContent>
                  {departmentStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={departmentStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="department" />
                        <YAxis domain={[0, 4]} />
                        <Tooltip />
                        <Legend />
                        <Bar 
                          dataKey="avgSatisfaction" 
                          fill="#8b5cf6" 
                          name="Avg Satisfaction"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-gray-500 py-8">No HR data available.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* KPI List */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>KPI Details</CardTitle>
            <CardDescription>
              {selectedCategory === 'all' ? 'All KPIs' : `KPIs in ${selectedCategory}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredData.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No KPIs found.</p>
            ) : (
              <div className="space-y-4">
                {filteredData.map((kpi) => {
                  const achievement = kpi.target > 0 ? (kpi.value / kpi.target) * 100 : 0;
                  const category = categories.find(c => c.name === kpi.category);
                  return (
                    <div
                      key={kpi.id}
                      className="flex items-center justify-between p-4 bg-white border rounded-lg hover:shadow-md transition-shadow"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{kpi.title}</h3>
                          <span
                            className="inline-block px-2 py-1 rounded-full text-xs font-medium"
                            style={{ backgroundColor: `${category?.color}20`, color: category?.color }}
                          >
                            {kpi.category}
                          </span>
                        </div>
                        <div className="flex gap-6 text-sm text-gray-600">
                          <span>Value: {kpi.value.toFixed(2)}</span>
                          <span>Target: {kpi.target.toFixed(2)}</span>
                          <span>Date: {kpi.date}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`text-2xl font-bold ${
                            achievement >= 100 ? 'text-green-600' : achievement >= 75 ? 'text-yellow-600' : 'text-red-600'
                          }`}
                        >
                          {achievement.toFixed(1)}%
                        </div>
                        <div className="text-xs text-gray-500">Achievement</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
