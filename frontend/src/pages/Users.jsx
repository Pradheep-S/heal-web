import React, { useState } from 'react';
import { Users as UsersIcon, Plus, Search, Shield, UserCheck, UserX, Mail, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import AddUserForm from '../components/AddUserForm';

const Users = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState(getDemoUsers());
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  function getDemoUsers() {
    return [
      {
        _id: '1',
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@health.gov.in',
        role: 'district',
        district: 'Central District',
        state: 'Example State',
        phone: '+91-9876543210',
        isActive: true,
        lastLogin: new Date().toISOString(),
        facilityId: { name: 'Central District Hospital' }
      },
      {
        _id: '2',
        name: 'Dr. Priya Sharma',
        email: 'priya.sharma@health.gov.in',
        role: 'faculty',
        district: 'North District',
        state: 'Example State',
        phone: '+91-9876543211',
        isActive: true,
        lastLogin: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        facilityId: { name: 'CHC North' }
      },
      {
        _id: '3',
        name: 'Dr. Amit Patel',
        email: 'amit.patel@health.gov.in',
        role: 'sub_district',
        district: 'South District',
        state: 'Example State',
        phone: '+91-9876543212',
        isActive: false,
        lastLogin: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        facilityId: { name: 'Sub District Hospital South' }
      },
      {
        _id: '4',
        name: 'Admin User',
        email: 'admin@health.gov.in',
        role: 'admin',
        district: '',
        state: 'Example State',
        phone: '+91-9876543213',
        isActive: true,
        lastLogin: new Date().toISOString(),
        facilityId: null
      }
    ];
  }

  const handleUserAdded = (newUser, message) => {
    setUsers(prev => [newUser, ...prev]);
    setSuccessMessage(message);
    
    // Clear success message after 5 seconds
    setTimeout(() => {
      setSuccessMessage('');
    }, 5000);
  };

  const canManageRole = (targetRole) => {
    const roleHierarchy = {
      faculty: 0,
      sub_district: 1,
      district: 2,
      state: 3,
      admin: 4,
      superadmin: 5
    };

    const userLevel = roleHierarchy[user?.role] || 0;
    const targetLevel = roleHierarchy[targetRole] || 0;

    return userLevel > targetLevel;
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = (u.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                         (u.email?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    const matchesRole = !selectedRole || u.role === selectedRole;
    const canView = canManageRole(u.role) || u._id === user._id;
    
    return matchesSearch && matchesRole && canView;
  });

  const getRoleBadgeColor = (role) => {
    const colors = {
      superadmin: 'badge-danger',
      admin: 'badge-warning',
      state: 'badge-info',
      district: 'badge-success',
      sub_district: 'badge-warning',
      faculty: 'badge-info'
    };
    return colors[role] || 'badge-info';
  };

  const formatLastLogin = (lastLogin) => {
    if (!lastLogin) return 'Never';
    const date = new Date(lastLogin);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';
    if (diffDays <= 7) return `${diffDays - 1} days ago`;
    return date.toLocaleDateString();
  };

  const handleToggleStatus = (userId) => {
    setUsers(users.map(u => 
      u._id === userId 
        ? { ...u, isActive: !u.isActive }
        : u
    ));
  };

  const availableRoles = ['faculty', 'sub_district', 'district', 'state', 'admin']
    .filter(role => canManageRole(role));

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {successMessage && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4">
          <p className="text-green-800">{successMessage}</p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">Manage user accounts and permissions</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="btn-primary"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input pl-10"
              />
            </div>
          </div>

          {/* Role Filter */}
          <div className="sm:w-48">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="form-input"
            >
              <option value="">All Roles</option>
              {availableRoles.map(role => (
                <option key={role} value={role}>
                  {role.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{filteredUsers.length}</p>
            </div>
            <UsersIcon className="w-8 h-8 text-primary-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredUsers.filter(u => u.isActive).length}
              </p>
            </div>
            <UserCheck className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inactive Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredUsers.filter(u => !u.isActive).length}
              </p>
            </div>
            <UserX className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Admins</p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredUsers.filter(u => ['admin', 'superadmin'].includes(u.role)).length}
              </p>
            </div>
            <Shield className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">User</th>
                <th className="table-header-cell">Role</th>
                <th className="table-header-cell">Location</th>
                <th className="table-header-cell">Facility</th>
                <th className="table-header-cell">Contact</th>
                <th className="table-header-cell">Last Login</th>
                <th className="table-header-cell">Status</th>
                <th className="table-header-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {filteredUsers.map((userData) => (
                <tr key={userData._id} className="hover:bg-gray-50">
                  <td className="table-cell">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center mr-3">
                        <UsersIcon className="w-4 h-4 text-gray-600" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{userData.name || 'No Name'}</div>
                        <div className="text-sm text-gray-500">{userData.email || 'No Email'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getRoleBadgeColor(userData.role)}`}>
                      {(userData.role || '').replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm">
                      {userData.district && <div>{userData.district}</div>}
                      <div className="text-gray-500">{userData.state || 'No State'}</div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm">
                      {userData.facilityId?.name || 'N/A'}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm">
                      <div className="flex items-center">
                        <Mail className="w-3 h-3 mr-1 text-gray-400" />
                        {userData.email || 'No Email'}
                      </div>
                      {userData.phone && (
                        <div className="flex items-center mt-1">
                          <Phone className="w-3 h-3 mr-1 text-gray-400" />
                          {userData.phone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm text-gray-600">
                      {formatLastLogin(userData.lastLogin)}
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${userData.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {userData.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="table-cell">
                    {canManageRole(userData.role) && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleToggleStatus(userData._id)}
                          className={`text-xs px-2 py-1 rounded ${
                            userData.isActive 
                              ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                              : 'bg-green-100 text-green-700 hover:bg-green-200'
                          }`}
                        >
                          {userData.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title=""
        size="full"
      >
        <AddUserForm
          onClose={() => setShowAddModal(false)}
          onSuccess={handleUserAdded}
        />
      </Modal>
    </div>
  );
};

export default Users;