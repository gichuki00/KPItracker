'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { dataManager } from '@/lib/data';
import { KPIData } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, LogOut, BarChart3 } from 'lucide-react';

export default function AdminPage() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [kpiData, setKpiData] = useState<KPIData[]>([]);
  const [categories, setCategories] = useState<{ name: string; color: string }[]>([]);
  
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

  const loadData = () => {
    setKpiData(dataManager.getKPIData());
    setCategories(dataManager.getCategories());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.value || !formData.target || !formData.category) {
      alert('Please fill in all fields');
      return;
    }

    dataManager.addKPI({
      title: formData.title,
      value: parseFloat(formData.value),
      target: parseFloat(formData.target),
      category: formData.category,
      date: new Date().toISOString().split('T')[0],
      createdBy: user?.id || 'unknown',
    });

    setFormData({ title: '', value: '', target: '', category: '' });
    loadData();
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this KPI?')) {
      dataManager.deleteKPI(id);
      loadData();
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
              </div>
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
