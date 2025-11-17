import React, { useState } from 'react';
import { BarChart3, Download, Filter, Calendar, TrendingUp, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const Reports = () => {
  const { user } = useAuth();
  const [selectedReport, setSelectedReport] = useState('monthly');
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [loading, setLoading] = useState(false);

  const reportTypes = [
    { id: 'monthly', name: 'Monthly Report', description: 'Monthly performance metrics' },
    { id: 'quarterly', name: 'Quarterly Report', description: 'Quarterly analysis and trends' },
    { id: 'annual', name: 'Annual Report', description: 'Yearly comprehensive report' },
    { id: 'kpi', name: 'KPI Dashboard', description: 'Key Performance Indicators' },
    { id: 'comparative', name: 'Comparative Analysis', description: 'Cross-district comparison' }
  ];

  const periods = [
    { id: 'current', name: 'Current Period' },
    { id: 'last3', name: 'Last 3 Months' },
    { id: 'last6', name: 'Last 6 Months' },
    { id: 'last12', name: 'Last 12 Months' }
  ];

  // Demo data
  const monthlyData = [
    { month: 'Jan', opd: 12000, ipd: 2400, deliveries: 800, vaccinations: 1500 },
    { month: 'Feb', opd: 13500, ipd: 2600, deliveries: 850, vaccinations: 1650 },
    { month: 'Mar', opd: 14200, ipd: 2800, deliveries: 900, vaccinations: 1800 },
    { month: 'Apr', opd: 15100, ipd: 2950, deliveries: 920, vaccinations: 1750 },
    { month: 'May', opd: 15800, ipd: 3100, deliveries: 980, vaccinations: 1900 },
    { month: 'Jun', opd: 16200, ipd: 3250, deliveries: 1050, vaccinations: 2000 }
  ];

  const facilityPerformance = [
    { name: 'District Hospital', score: 85, patients: 5000, satisfaction: 4.2 },
    { name: 'CHC North', score: 78, patients: 2500, satisfaction: 3.9 },
    { name: 'CHC South', score: 82, patients: 2800, satisfaction: 4.0 },
    { name: 'PHC Central', score: 75, patients: 1200, satisfaction: 3.8 },
    { name: 'PHC East', score: 80, patients: 1500, satisfaction: 4.1 }
  ];

  const kpiData = [
    { name: 'Bed Occupancy', value: 78, target: 80, color: '#0ea5e9' },
    { name: 'Patient Satisfaction', value: 4.1, target: 4.5, color: '#10b981' },
    { name: 'Staff Availability', value: 85, target: 90, color: '#f59e0b' },
    { name: 'Equipment Uptime', value: 92, target: 95, color: '#ef4444' }
  ];

  const handleExport = (format) => {
    setLoading(true);
    // Simulate export
    setTimeout(() => {
      setLoading(false);
      const blob = new Blob([`${selectedReport} report in ${format} format`], { 
        type: format === 'pdf' ? 'application/pdf' : 'text/csv' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedReport}_report.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const renderChart = () => {
    switch (selectedReport) {
      case 'monthly':
        return (
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="opd" stroke="#0ea5e9" strokeWidth={2} name="OPD Patients" />
                <Line type="monotone" dataKey="ipd" stroke="#10b981" strokeWidth={2} name="IPD Admissions" />
                <Line type="monotone" dataKey="deliveries" stroke="#f59e0b" strokeWidth={2} name="Deliveries" />
                <Line type="monotone" dataKey="vaccinations" stroke="#ef4444" strokeWidth={2} name="Vaccinations" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        );
      
      case 'kpi':
        return (
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpiData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#0ea5e9" name="Current" />
                <Bar dataKey="target" fill="#94a3b8" name="Target" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      
      case 'comparative':
        return (
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facilityPerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="score" fill="#10b981" name="Performance Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      
      default:
        return (
          <div className="h-96 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p>Select a report type to view charts and data</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">Generate and analyze healthcare performance reports</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => handleExport('csv')}
            disabled={loading}
            className="btn-outline"
          >
            {loading ? <LoadingSpinner size="sm" className="mr-2" /> : <Download className="w-5 h-5 mr-2" />}
            Export CSV
          </button>
          <button 
            onClick={() => handleExport('pdf')}
            disabled={loading}
            className="btn-primary"
          >
            {loading ? <LoadingSpinner size="sm" color="white" className="mr-2" /> : <Download className="w-5 h-5 mr-2" />}
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Report Type */}
          <div>
            <label className="form-label">Report Type</label>
            <select
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value)}
              className="form-input"
            >
              {reportTypes.map(type => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          {/* Time Period */}
          <div>
            <label className="form-label">Time Period</label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="form-input"
            >
              {periods.map(period => (
                <option key={period.id} value={period.id}>
                  {period.name}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Date Range */}
          <div>
            <label className="form-label">Custom Range</label>
            <input
              type="date"
              className="form-input"
              placeholder="Select date range"
            />
          </div>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Patients</p>
              <p className="text-2xl font-bold text-gray-900">89,234</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                <span className="text-sm text-green-600">+5.2% from last month</span>
              </div>
            </div>
            <Activity className="w-8 h-8 text-primary-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Average Score</p>
              <p className="text-2xl font-bold text-gray-900">82.5</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                <span className="text-sm text-green-600">+2.1% improvement</span>
              </div>
            </div>
            <BarChart3 className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Bed Occupancy</p>
              <p className="text-2xl font-bold text-gray-900">78%</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Satisfaction</p>
              <p className="text-2xl font-bold text-gray-900">4.1/5.0</p>
              <div className="flex text-yellow-400 mt-2">
                {[1, 2, 3, 4].map((star) => (
                  <svg key={star} className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                  </svg>
                ))}
                <svg className="w-4 h-4 text-gray-300 fill-current" viewBox="0 0 20 20">
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {reportTypes.find(r => r.id === selectedReport)?.name}
              </h3>
              <p className="text-sm text-gray-600">
                {reportTypes.find(r => r.id === selectedReport)?.description}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <Calendar className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>
        
        <div className="p-6">
          {renderChart()}
        </div>
      </div>

      {/* Facility Performance Table */}
      {selectedReport === 'comparative' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Facility Performance Ranking</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">Rank</th>
                  <th className="table-header-cell">Facility</th>
                  <th className="table-header-cell">Score</th>
                  <th className="table-header-cell">Patients Served</th>
                  <th className="table-header-cell">Satisfaction</th>
                  <th className="table-header-cell">Performance</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {facilityPerformance.map((facility, index) => (
                  <tr key={facility.name} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="flex items-center">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-orange-100 text-orange-800' :
                          'bg-gray-50 text-gray-600'
                        }`}>
                          {index + 1}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="font-medium text-gray-900">{facility.name}</div>
                    </td>
                    <td className="table-cell">
                      <div className="font-semibold text-gray-900">{facility.score}</div>
                    </td>
                    <td className="table-cell">
                      <div>{facility.patients.toLocaleString()}</div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center">
                        <span className="mr-1">{facility.satisfaction}</span>
                        <div className="flex text-yellow-400">
                          {[...Array(Math.floor(facility.satisfaction))].map((_, i) => (
                            <svg key={i} className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                              <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                            </svg>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            facility.score >= 80 ? 'bg-green-500' :
                            facility.score >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${facility.score}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;