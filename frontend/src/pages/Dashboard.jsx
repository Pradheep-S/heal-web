import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  Activity, 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  Heart,
  Baby,
  Shield
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { reportsService } from '../services/apiService';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    kpis: {},
    monthlyTrends: [],
    facilityTypes: [],
    performanceScore: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch KPI data for current month
      const currentDate = new Date();
      const kpiResponse = await reportsService.getKPIReport({
        year: currentDate.getFullYear(),
        month: currentDate.getMonth() + 1
      });

      // Fetch monthly trends for last 6 months
      const monthlyResponse = await reportsService.getMonthlyReport({
        startDate: new Date(currentDate.getFullYear(), currentDate.getMonth() - 5, 1).toISOString(),
        endDate: currentDate.toISOString()
      });

      if (kpiResponse.success) {
        setDashboardData(prev => ({
          ...prev,
          kpis: kpiResponse.data.kpis || {},
          performanceScore: kpiResponse.data.overallPerformance?.score || 0,
          facilityTypes: generateFacilityTypeData(),
          monthlyTrends: generateMonthlyTrendsData()
        }));
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Set default data for demo purposes
      setDashboardData({
        kpis: {
          totalFacilities: 1245,
          totalOPDPatients: 45678,
          totalIPDAdmissions: 8934,
          averageBedOccupancyRate: 78.5,
          averagePatientSatisfaction: 4.2,
          institutionalDeliveryRate: 89.3,
          totalDeliveries: 1234,
          totalVaccinations: 5678
        },
        monthlyTrends: generateMonthlyTrendsData(),
        facilityTypes: generateFacilityTypeData(),
        performanceScore: 82.5
      });
    } finally {
      setLoading(false);
    }
  };

  const generateMonthlyTrendsData = () => {
    return [
      { month: 'Jul', opd: 42000, ipd: 8200, deliveries: 1100, satisfaction: 4.1 },
      { month: 'Aug', opd: 43500, ipd: 8400, deliveries: 1150, satisfaction: 4.2 },
      { month: 'Sep', opd: 44200, ipd: 8600, deliveries: 1200, satisfaction: 4.0 },
      { month: 'Oct', opd: 45100, ipd: 8750, deliveries: 1180, satisfaction: 4.3 },
      { month: 'Nov', opd: 45800, ipd: 8900, deliveries: 1220, satisfaction: 4.2 },
      { month: 'Dec', opd: 45678, ipd: 8934, deliveries: 1234, satisfaction: 4.2 }
    ];
  };

  const generateFacilityTypeData = () => {
    return [
      { name: 'PHC', value: 850, color: '#0ea5e9' },
      { name: 'CHC', value: 245, color: '#10b981' },
      { name: 'SDH', value: 89, color: '#f59e0b' },
      { name: 'DH', value: 45, color: '#ef4444' },
      { name: 'Medical College', value: 16, color: '#8b5cf6' }
    ];
  };

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    return `${greeting}, ${user?.name}!`;
  };

  const getPerformanceColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const StatCard = ({ title, value, icon: Icon, trend, trendValue, color = 'primary' }) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
            {title}
          </p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {trend && (
            <div className="flex items-center mt-2">
              {trend === 'up' ? (
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {trendValue}% from last month
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`w-6 h-6 text-${color}-600`} />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {getWelcomeMessage()}
            </h1>
            <p className="text-gray-600 mt-1">
              Here's what's happening with your healthcare system today.
            </p>
          </div>
          <div className={`px-4 py-2 rounded-full ${getPerformanceColor(dashboardData.performanceScore)}`}>
            <span className="text-sm font-medium">
              Overall Score: {dashboardData.performanceScore}%
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Facilities"
          value={dashboardData.kpis.totalFacilities || 0}
          icon={Building2}
          trend="up"
          trendValue={2.5}
          color="primary"
        />
        <StatCard
          title="OPD Patients"
          value={dashboardData.kpis.totalOPDPatients || 0}
          icon={Users}
          trend="up"
          trendValue={5.2}
          color="green"
        />
        <StatCard
          title="IPD Admissions"
          value={dashboardData.kpis.totalIPDAdmissions || 0}
          icon={Activity}
          trend="up"
          trendValue={1.8}
          color="blue"
        />
        <StatCard
          title="Bed Occupancy"
          value={`${dashboardData.kpis.averageBedOccupancyRate?.toFixed(1) || 0}%`}
          icon={Heart}
          trend="down"
          trendValue={0.5}
          color="purple"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends Chart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Monthly Trends</h3>
            <BarChart3 className="w-5 h-5 text-gray-400" />
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboardData.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="opd" 
                  stroke="#0ea5e9" 
                  strokeWidth={2}
                  name="OPD Patients"
                />
                <Line 
                  type="monotone" 
                  dataKey="ipd" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="IPD Admissions"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Facility Types Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Facility Distribution</h3>
            <Building2 className="w-5 h-5 text-gray-400" />
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dashboardData.facilityTypes}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {dashboardData.facilityTypes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Key Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Patient Satisfaction</h4>
            <Heart className="w-5 h-5 text-red-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {dashboardData.kpis.averagePatientSatisfaction?.toFixed(1) || '0.0'}
            <span className="text-lg text-gray-500">/5.0</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
            <div 
              className="bg-red-500 h-2 rounded-full" 
              style={{ width: `${((dashboardData.kpis.averagePatientSatisfaction || 0) / 5) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Institutional Deliveries</h4>
            <Baby className="w-5 h-5 text-pink-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {dashboardData.kpis.institutionalDeliveryRate?.toFixed(1) || '0.0'}%
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {dashboardData.kpis.totalDeliveries || 0} deliveries this month
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Vaccinations</h4>
            <Shield className="w-5 h-5 text-green-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {dashboardData.kpis.totalVaccinations?.toLocaleString() || '0'}
          </div>
          <p className="text-sm text-gray-600 mt-2">
            Immunizations administered
          </p>
        </div>
      </div>

      {/* Quick Actions based on Role */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Building2 className="w-6 h-6 text-primary-600 mb-2" />
            <div className="font-medium text-gray-900">Manage Facilities</div>
            <div className="text-sm text-gray-600">Add or update facility information</div>
          </button>
          
          {['district', 'state', 'admin', 'superadmin'].includes(user?.role) && (
            <button className="p-4 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <BarChart3 className="w-6 h-6 text-green-600 mb-2" />
              <div className="font-medium text-gray-900">Generate Reports</div>
              <div className="text-sm text-gray-600">View analytics and insights</div>
            </button>
          )}
          
          <button className="p-4 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Activity className="w-6 h-6 text-blue-600 mb-2" />
            <div className="font-medium text-gray-900">Performance Entry</div>
            <div className="text-sm text-gray-600">Update monthly performance data</div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;