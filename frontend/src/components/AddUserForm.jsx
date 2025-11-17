import React, { useState, useEffect } from 'react';
import { User, Mail, Lock, Shield, MapPin, Phone, X } from 'lucide-react';
import { usersService, facilitiesService } from '../services/apiService';

const AddUserForm = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [facilitiesLoading, setFacilitiesLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [facilities, setFacilities] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    facilityId: '',
    district: '',
    state: '',
    subDistrict: '',
    profile: {
      phone: '',
      department: '',
      designation: '',
    }
  });

  const roles = [
    { value: 'faculty', label: 'Faculty' },
    { value: 'sub_district', label: 'Sub District' },
    { value: 'district', label: 'District' },
    { value: 'state', label: 'State' },
    { value: 'admin', label: 'Admin' },
    { value: 'superadmin', label: 'Super Admin' }
  ];

  // Load facilities when faculty role is selected
  useEffect(() => {
    if (formData.role === 'faculty') {
      fetchFacilities();
    } else {
      setFacilities([]);
      setFormData(prev => ({ ...prev, facilityId: '' }));
    }
  }, [formData.role]);

  const fetchFacilities = async () => {
    setFacilitiesLoading(true);
    try {
      const response = await facilitiesService.getFacilities();
      if (response.success) {
        setFacilities(response.data.facilities || response.data || []);
      }
    } catch (error) {
      console.error('Error fetching facilities:', error);
    } finally {
      setFacilitiesLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [section, field] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Required fields
    if (!formData.name?.trim()) newErrors.name = 'Name is required';
    if (!formData.email?.trim()) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm password';
    if (!formData.role) newErrors.role = 'Role is required';
    
    // Name length validation
    if (formData.name && (formData.name.trim().length < 2 || formData.name.trim().length > 100)) {
      newErrors.name = 'Name must be between 2 and 100 characters';
    }
    
    // Email validation
    if (formData.email && !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    // Password validation
    if (formData.password && formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    }
    
    // Confirm password
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    // Role-based required fields
    switch (formData.role) {
      case 'faculty':
        if (!formData.facilityId) newErrors.facilityId = 'Facility is required for faculty role';
        if (!formData.district?.trim()) newErrors.district = 'District is required for faculty role';
        if (!formData.state?.trim()) newErrors.state = 'State is required for faculty role';
        if (!formData.subDistrict?.trim()) newErrors.subDistrict = 'Sub District is required for faculty role';
        break;
      case 'sub_district':
        if (!formData.district?.trim()) newErrors.district = 'District is required for sub-district role';
        if (!formData.state?.trim()) newErrors.state = 'State is required for sub-district role';
        if (!formData.subDistrict?.trim()) newErrors.subDistrict = 'Sub District is required for sub-district role';
        break;
      case 'district':
        if (!formData.district?.trim()) newErrors.district = 'District is required for district role';
        if (!formData.state?.trim()) newErrors.state = 'State is required for district role';
        break;
      case 'state':
        if (!formData.state?.trim()) newErrors.state = 'State is required for state role';
        break;
    }
    
    // Phone validation
    if (formData.profile?.phone && !/^\+?[\d\s-()]{10,15}$/.test(formData.profile.phone)) {
      newErrors['profile.phone'] = 'Please enter a valid phone number';
    }
    
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    setLoading(true);
    setErrors({});
    
    try {
      // Prepare user data
      const userData = {
        name: formData.name.trim(),
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
        role: formData.role,
        profile: {
          phone: formData.profile.phone || undefined,
          department: formData.profile.department || undefined,
          designation: formData.profile.designation || undefined
        }
      };
      
      // Add conditional fields based on role
      if (['faculty', 'sub_district', 'district'].includes(formData.role)) {
        userData.district = formData.district;
      }
      
      if (['faculty', 'sub_district', 'district', 'state'].includes(formData.role)) {
        userData.state = formData.state;
      }
      
      if (['faculty', 'sub_district'].includes(formData.role)) {
        userData.subDistrict = formData.subDistrict;
      }
      
      if (formData.role === 'faculty' && formData.facilityId) {
        userData.facilityId = formData.facilityId;
      }
      
      // Remove undefined values
      Object.keys(userData).forEach(key => {
        if (userData[key] === undefined || userData[key] === '') {
          delete userData[key];
        }
      });
      
      const response = await usersService.createUser(userData);
      
      if (response.success) {
        onSuccess(response.data, response.message || 'User created successfully!');
        onClose();
      } else {
        console.error('User creation error:', response.error);
        console.error('User creation error details:', JSON.stringify(response.error, null, 2));
        // Handle specific error messages
        if (typeof response.error === 'string') {
          setErrors({ submit: response.error });
        } else if (response.error && response.error.message) {
          setErrors({ submit: response.error.message });
        } else {
          setErrors({ submit: 'Failed to create user' });
        }
      }
    } catch (error) {
      console.error('Error creating user:', error);
      setErrors({ submit: 'An unexpected error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const getRoleDescription = (role) => {
    const descriptions = {
      faculty: 'Can view and manage only their assigned facility',
      sub_district: 'Can view and manage facilities within their sub-district',
      district: 'Can view and manage facilities within their district',
      state: 'Can view and manage facilities within their state',
      admin: 'Can manage users and facilities with elevated permissions',
      superadmin: 'Full system access and management capabilities'
    };
    return descriptions[role] || '';
  };

  const showLocationFields = () => {
    return ['faculty', 'sub_district', 'district', 'state'].includes(formData.role);
  };

  const showFacilityField = () => {
    return formData.role === 'faculty';
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center">
          <User className="h-6 w-6 mr-2 text-primary-600" />
          Add New User
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
          </div>
          <div className="card-body space-y-4">
            <div>
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter full name"
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>
            
            <div>
              <label className="form-label">Email Address *</label>
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="form-input pl-10"
                  placeholder="user@example.com"
                />
                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Password *</label>
                <div className="relative">
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="form-input pl-10"
                    placeholder="Enter password"
                  />
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                </div>
                <p className="text-xs text-gray-500 mt-1">Minimum 8 characters</p>
                {errors.password && <p className="form-error">{errors.password}</p>}
              </div>
              
              <div>
                <label className="form-label">Confirm Password *</label>
                <div className="relative">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className="form-input pl-10"
                    placeholder="Confirm password"
                  />
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                </div>
                {errors.confirmPassword && <p className="form-error">{errors.confirmPassword}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Role & Permissions */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Shield className="h-5 w-5 mr-2 text-primary-600" />
              Role & Permissions
            </h3>
          </div>
          <div className="card-body">
            <div>
              <label className="form-label">User Role *</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                className="form-input"
              >
                <option value="">Select role</option>
                {roles.map(role => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              {formData.role && (
                <p className="text-sm text-gray-600 mt-2">
                  {getRoleDescription(formData.role)}
                </p>
              )}
              {errors.role && <p className="form-error">{errors.role}</p>}
            </div>
          </div>
        </div>

        {/* Location Information */}
        {showLocationFields() && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-primary-600" />
                Location Information
              </h3>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">State *</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter state"
                  />
                  {errors.state && <p className="form-error">{errors.state}</p>}
                </div>
                
                {['faculty', 'sub_district', 'district'].includes(formData.role) && (
                  <div>
                    <label className="form-label">District *</label>
                    <input
                      type="text"
                      name="district"
                      value={formData.district}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Enter district"
                    />
                    {errors.district && <p className="form-error">{errors.district}</p>}
                  </div>
                )}
                
                {['faculty', 'sub_district'].includes(formData.role) && (
                  <div className="md:col-span-2">
                    <label className="form-label">Sub District *</label>
                    <input
                      type="text"
                      name="subDistrict"
                      value={formData.subDistrict}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Enter sub district"
                    />
                    {errors.subDistrict && <p className="form-error">{errors.subDistrict}</p>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Facility Assignment */}
        {showFacilityField() && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">Facility Assignment</h3>
            </div>
            <div className="card-body">
              <div>
                <label className="form-label">Assigned Facility *</label>
                <select
                  name="facilityId"
                  value={formData.facilityId}
                  onChange={handleInputChange}
                  className="form-input"
                  disabled={facilitiesLoading}
                >
                  <option value="">
                    {facilitiesLoading ? 'Loading facilities...' : 'Select facility'}
                  </option>
                  {facilities.map(facility => (
                    <option key={facility._id} value={facility._id}>
                      {facility.name} ({facility.code}) - {facility.type}
                    </option>
                  ))}
                </select>
                {errors.facilityId && <p className="form-error">{errors.facilityId}</p>}
              </div>
            </div>
          </div>
        )}

        {/* Profile Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Profile Information</h3>
            <p className="text-sm text-gray-600">Additional information (optional)</p>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Phone</label>
                <div className="relative">
                  <input
                    type="tel"
                    name="profile.phone"
                    value={formData.profile.phone}
                    onChange={handleInputChange}
                    className="form-input pl-10"
                    placeholder="e.g., +91-9876543210"
                  />
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                </div>
                {errors['profile.phone'] && <p className="form-error">{errors['profile.phone']}</p>}
              </div>
              
              <div>
                <label className="form-label">Department</label>
                <input
                  type="text"
                  name="profile.department"
                  value={formData.profile.department}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., Pediatrics, Administration"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="form-label">Designation</label>
                <input
                  type="text"
                  name="profile.designation"
                  value={formData.profile.designation}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., Senior Doctor, Medical Officer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        {errors.submit && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-red-800">{errors.submit}</p>
          </div>
        )}

        <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddUserForm;