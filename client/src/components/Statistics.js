import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { Download, RefreshCw } from 'lucide-react';
import axios from 'axios';

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/patient-stats');
      setStats(response.data.statistics);
    } catch (err) {
      setError('Failed to load statistics');
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-red-600 mb-2">{error}</p>
          <button 
            onClick={fetchStats}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const categoryData = Object.entries(stats.categories).map(([name, value]) => ({
    name,
    value
  }));

  const messageDayData = Object.entries(stats.messageDays).map(([day, count]) => ({
    day,
    count
  }));

  return (
    <div className="p-6">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Statistics</h1>
            <p className="text-gray-600 mt-2">Comprehensive analytics for your healthcare practice</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={fetchStats}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">
              <Download className="h-4 w-4" />
              <span>Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Patients</h3>
          <p className="text-3xl font-bold text-gray-900">{stats.overview.totalPatients}</p>
          <p className="text-sm text-gray-600 mt-1">All registered patients</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">With Email</h3>
          <p className="text-3xl font-bold text-success-600">{stats.overview.patientsWithEmail}</p>
          <p className="text-sm text-gray-600 mt-1">{stats.overview.emailPercentage}% of total</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">With Phone</h3>
          <p className="text-3xl font-bold text-warning-600">{stats.overview.patientsWithPhone}</p>
          <p className="text-sm text-gray-600 mt-1">{stats.overview.phonePercentage}% of total</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Revenue</h3>
          <p className="text-3xl font-bold text-purple-600">₹{stats.revenue.total.toLocaleString()}</p>
          <p className="text-sm text-gray-600 mt-1">Avg: ₹{stats.revenue.average}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Category Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Patient Categories Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Message Day Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Message Day Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={messageDayData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Communication Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Communication Statistics</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Communications</span>
              <span className="font-semibold text-primary-600">{stats.communication.totalCommunications}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Average per Patient</span>
              <span className="font-semibold text-success-600">{stats.communication.averagePerPatient}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Currency</span>
              <span className="font-semibold text-warning-600">{stats.revenue.currency}</span>
            </div>
          </div>
        </div>

        {/* Revenue Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Statistics</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Revenue</span>
              <span className="font-semibold text-purple-600">₹{stats.revenue.total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Average Revenue</span>
              <span className="font-semibold text-success-600">₹{stats.revenue.average}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Currency</span>
              <span className="font-semibold text-warning-600">{stats.revenue.currency}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Raw Data */}
      <div className="mt-8 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Raw Statistics Data</h3>
        <div className="overflow-x-auto">
          <pre className="text-sm text-gray-600 bg-gray-50 p-4 rounded-md overflow-x-auto">
            {JSON.stringify(stats, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default Statistics;
