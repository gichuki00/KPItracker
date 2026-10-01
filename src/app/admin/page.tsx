'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { dbDataManager } from '@/lib/dbData';
import { hrDataManager } from '@/lib/hrData';
import { KPIData, HREmployee } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, LogOut, BarChart3, RefreshCw, Users } from 'lucide-react';

export default function AdminPage() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [kpiData, setKpiData] = useState<KPIData[]>([]);
  const [categories, setCategories] = useState<{ name: string; color: string }[]>([]);
  const [hrEmployees, setHrEmployees] = useState<HREmployee[]>([]);
  const [loadingHR, setLoadingHR] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    value: '',
    target: '',
    category: '',
  });

  useEffect(() => {
    if (!isAdmin) {
      router.push('/login');
      return;
    }
    loadData();
  }, [isAdmin, router]);

  const loadData = async () => {
    try {
      const response = await fetch('/api/kpi');
      const data = await response.json();
      setKpiData(data);
      setCategories(dbDataManager.getCategories());
    } catch (error) {
      console.error('Error loading KPI data:', error);
    }
  };

  const loadHRData = async () => {
    setLoadingHR(true);
    try {
      const employees = await hrDataManager.loadHRData();
      setHrEmployees(employees);
      
      // Insert employees into database
      dbDataManager.clearHREmployees();
      employees.forEach(emp => {
        dbDataManager.insertHREmployee(emp);
      });
      
      setLoadingHR(false);
      alert(`Loaded ${employees.length} employees from HR dataset and inserted into database`);
    } catch (error) {
      console.error('Error loading HR data:', error);
      setLoadingHR(false);
      alert('Error loading HR data. Please ensure hr-data.json is in the public folder.');
    }
  };

  const generateKPIsFromHR = async () => {
    if (hrEmployees.length === 0) {
      alert('Please load HR data first');
      return;
    }

    const hrKPIs = hrDataManager.transformToKPIs(hrEmployees);
    
    try {
      await fetch('/api/kpi/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kpis: hrKPIs,
          employees: hrEmployees,
        }),
      });

      loadData();
      alert(`Generated ${hrKPIs.length} KPIs from HR data and inserted ${hrEmployees.length} employees`);
    } catch (error) {
      console.error('Error generating KPIs:', error);
      alert('Failed to generate KPIs');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.value || !formData.target || !formData.category) {
      alert('Please fill in all fields');
      return;
    }

    try {
      await fetch('/api/kpi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          value: parseFloat(formData.value),
          target: parseFloat(formData.target),
          category: formData.category,
          date: new Date().toISOString().split('T')[0],
          createdBy: user?.id || 'unknown',
        }),
      });

      setFormData({ title: '', value: '', target: '', category: '' });
      loadData();
    } catch (error) {
      console.error('Error adding KPI:', error);
      alert('Failed to add KPI');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this KPI?')) {
      try {
        await fetch(`/api/kpi?id=${id}`, { method: 'DELETE' });
        loadData();
      } catch (error) {
        console.error('Error deleting KPI:', error);
        alert('Failed to delete KPI');
      }
    }
  };

  const handleLogout = () => {
    logout();
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">KPI Tracker - Admin</h1>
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
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Add KPI Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add New KPI</CardTitle>
              <CardDescription>Enter the details for a new Key Performance Indicator</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">KPI Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Monthly Revenue"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="value">Current Value</Label>
                    <Input
                      id="value"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="target">Target Value</Label>
                    <Input
                      id="target"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.target}
                      onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.name} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add KPI
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Statistics */}
          <Card>
            <CardHeader>
              <CardTitle>Statistics</CardTitle>
              <CardDescription>Overview of all KPIs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Total KPIs</span>
                  <span className="text-2xl font-bold text-blue-600">{kpiData.length}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Categories</span>
                  <span className="text-2xl font-bold text-green-600">{categories.length}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Total Value</span>
                  <span className="text-2xl font-bold text-purple-600">
                    {kpiData.reduce((sum, kpi) => sum + kpi.value, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Total Target</span>
                  <span className="text-2xl font-bold text-orange-600">
                    {kpiData.reduce((sum, kpi) => sum + kpi.target, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-4 bg-indigo-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">HR Employees Loaded</span>
                  <span className="text-2xl font-bold text-indigo-600">{hrEmployees.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* HR Data Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                HR Data Integration
              </CardTitle>
              <CardDescription>Load HR dataset and generate KPIs automatically</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={loadHRData}
                disabled={loadingHR}
                className="w-full"
                variant="outline"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loadingHR ? 'animate-spin' : ''}`} />
                {loadingHR ? 'Loading HR Data...' : 'Load HR Dataset'}
              </Button>
              <Button
                onClick={generateKPIsFromHR}
                disabled={hrEmployees.length === 0}
                className="w-full"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Generate KPIs from HR Data
              </Button>
              <p className="text-xs text-gray-500 text-center">
                {hrEmployees.length > 0 
                  ? `${hrEmployees.length} employees loaded. Ready to generate KPIs.`
                  : 'Load HR data first to generate KPIs automatically.'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* KPI Table */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>All KPIs</CardTitle>
            <CardDescription>Manage your Key Performance Indicators</CardDescription>
          </CardHeader>
          <CardContent>
            {kpiData.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No KPIs added yet. Add your first KPI above.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Achievement</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kpiData.map((kpi) => {
                    const achievement = kpi.target > 0 ? (kpi.value / kpi.target) * 100 : 0;
                    const category = categories.find(c => c.name === kpi.category);
                    return (
                      <TableRow key={kpi.id}>
                        <TableCell className="font-medium">{kpi.title}</TableCell>
                        <TableCell>
                          <span
                            className="inline-block px-2 py-1 rounded-full text-xs font-medium"
                            style={{ backgroundColor: `${category?.color}20`, color: category?.color }}
                          >
                            {kpi.category}
                          </span>
                        </TableCell>
                        <TableCell>{kpi.value.toFixed(2)}</TableCell>
                        <TableCell>{kpi.target.toFixed(2)}</TableCell>
                        <TableCell>
                          <span className={`font-medium ${achievement >= 100 ? 'text-green-600' : achievement >= 75 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {achievement.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell>{kpi.date}</TableCell>
                        <TableCell>
                          <Button
                            onClick={() => handleDelete(kpi.id)}
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
