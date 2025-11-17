import React, { useState } from 'react';
import { Building2, MapPin, Phone, Mail, Users, Bed, X } from 'lucide-react';
import { facilitiesService } from '../services/apiService';

const AddFacilityForm = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    code: '',
    type: '',
    category: '',
    
    // Address
    address: {
      street: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      subDistrict: ''
    },
    
    // Contact Information
    contact: {
      phone: '',
      email: '',
      website: ''
    },
    
    // Capacity
    capacity: {
      totalBeds: '',
      opdCapacity: '',
      ipdCapacity: '',
      emergencyBeds: '',
      icuBeds: ''
    },
    
    // Staff
    staff: {
      doctors: '',
      nurses: '',
      paramedics: '',
      support: ''
    },
    
    // Services (checkboxes)
    services: {
      maternity: false,
      pediatrics: false,
      emergency: false,
      surgery: false,
      laboratory: false,
      radiology: false,
      pharmacy: false,
      bloodBank: false,
      ambulance: false,
      telemedicine: false
    },
    
    // Schemes (checkboxes)
    schemes: {
      ayushman: false,
      jssk: false,
      rbsk: false,
      ncd: false,
      pmjay: false,
      immunization: false
    },
    
    // Metadata
    metadata: {
      establishmentYear: '',
      accreditation: '',
      nhm: false,
      notes: ''
    },
    
    // Location
    geoLocation: {
      latitude: '',
      longitude: ''
    }
  });

  const facilityTypes = [
    'Primary Health Centre',
    'Community Health Centre',
    'Sub District Hospital',
    'District Hospital',
    'Medical College Hospital',
    'Specialty Hospital',
    'Private Hospital',
    'Nursing Home',
    'Dispensary',
    'Clinic'
  ];

  const categories = ['Government', 'Private', 'NGO', 'Trust'];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.includes('.')) {
      const [section, field] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: type === 'checkbox' ? checked : (type === 'number' ? value : value)
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : (type === 'number' ? value : value)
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
    if (!formData.name?.trim()) newErrors.name = 'Facility name is required';
    if (!formData.code?.trim()) newErrors.code = 'Facility code is required';
    if (!formData.type) newErrors.type = 'Facility type is required';
    if (!formData.category) newErrors.category = 'Category is required';
    if (!formData.address?.district?.trim()) newErrors['address.district'] = 'District is required';
    if (!formData.address?.state?.trim()) newErrors['address.state'] = 'State is required';
    
    // Validate facility code format (6-20 uppercase alphanumeric)
    if (formData.code && !/^[A-Z0-9]{6,20}$/.test(formData.code)) {
      newErrors.code = 'Code must be 6-20 uppercase alphanumeric characters';
    }
    
    // Validate pincode
    if (formData.address?.pincode && !/^\d{6}$/.test(formData.address.pincode)) {
      newErrors['address.pincode'] = 'Pincode must be 6 digits';
    }
    
    // Validate email
    if (formData.contact?.email && !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(formData.contact.email)) {
      newErrors['contact.email'] = 'Please enter a valid email';
    }
    
    // Validate phone
    if (formData.contact?.phone && !/^\+?[\d\s-()]{10,15}$/.test(formData.contact.phone)) {
      newErrors['contact.phone'] = 'Please enter a valid phone number';
    }
    
    // Validate establishment year
    const currentYear = new Date().getFullYear();
    if (formData.metadata?.establishmentYear) {
      const year = parseInt(formData.metadata.establishmentYear);
      if (year < 1800 || year > currentYear) {
        newErrors['metadata.establishmentYear'] = `Year must be between 1800 and ${currentYear}`;
      }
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
      // Convert empty strings to appropriate values and ensure structure matches backend validation
      const cleanedData = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        type: formData.type,
        category: formData.category,
        address: {
          street: formData.address.street.trim() || undefined,
          city: formData.address.city.trim() || undefined,
          district: formData.address.district.trim(),
          state: formData.address.state.trim(),
          pincode: formData.address.pincode.trim() || undefined,
          subDistrict: formData.address.subDistrict.trim() || undefined
        },
        contact: {
          phone: formData.contact.phone.trim() || undefined,
          email: formData.contact.email.trim() || undefined,
          website: formData.contact.website.trim() || undefined
        },
        capacity: {
          totalBeds: parseInt(formData.capacity.totalBeds) || 0,
          opdCapacity: parseInt(formData.capacity.opdCapacity) || 0,
          ipdCapacity: parseInt(formData.capacity.ipdCapacity) || 0,
          emergencyBeds: parseInt(formData.capacity.emergencyBeds) || 0,
          icuBeds: parseInt(formData.capacity.icuBeds) || 0
        },
        staff: {
          doctors: parseInt(formData.staff.doctors) || 0,
          nurses: parseInt(formData.staff.nurses) || 0,
          paramedics: parseInt(formData.staff.paramedics) || 0,
          support: parseInt(formData.staff.support) || 0
        },
        metadata: {
          establishmentYear: formData.metadata.establishmentYear ? parseInt(formData.metadata.establishmentYear) : undefined,
          accreditation: formData.metadata.accreditation.trim() || undefined,
          nhm: formData.metadata.nhm,
          notes: formData.metadata.notes.trim() || undefined
        }
      };
      
      // Only include geoLocation if both latitude and longitude are provided
      if (formData.geoLocation.latitude && formData.geoLocation.longitude) {
        cleanedData.geoLocation = {
          latitude: parseFloat(formData.geoLocation.latitude),
          longitude: parseFloat(formData.geoLocation.longitude)
        };
      }

      // Remove undefined values from nested objects to avoid sending empty fields
      Object.keys(cleanedData.address).forEach(key => 
        cleanedData.address[key] === undefined && delete cleanedData.address[key]
      );
      Object.keys(cleanedData.contact).forEach(key => 
        cleanedData.contact[key] === undefined && delete cleanedData.contact[key]
      );
      Object.keys(cleanedData.metadata).forEach(key => 
        cleanedData.metadata[key] === undefined && delete cleanedData.metadata[key]
      );

      console.log('Sending facility data:', cleanedData);
      
      const response = await facilitiesService.createFacility(cleanedData);
      console.log('API response:', response);
      
      if (response.success) {
        onSuccess(response.data, response.message || 'Facility created successfully!');
        onClose();
      } else {
        console.error('API error response:', response);
        console.error('Full error structure:', JSON.stringify(response.error, null, 2));
        // Handle validation errors from backend
        if (response.error && response.error.errors && Array.isArray(response.error.errors)) {
          console.error('Processing field validation errors:', response.error.errors);
          const backendErrors = {};
          response.error.errors.forEach(err => {
            backendErrors[err.field] = err.message;
          });
          setErrors(backendErrors);
        } else if (response.error && response.error.message) {
          console.error('Setting general error message:', response.error.message);
          setErrors({ submit: response.error.message });
        } else {
          console.error('Setting fallback error message');
          setErrors({ submit: typeof response.error === 'string' ? response.error : 'Failed to create facility' });
        }
      }
    } catch (error) {
      console.error('Error creating facility:', error);
      setErrors({ submit: 'An unexpected error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center">
          <Building2 className="h-6 w-6 mr-2 text-primary-600" />
          Add New Facility
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="form-label">Facility Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter facility name"
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>
              
              <div>
                <label className="form-label">Facility Code *</label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  className="form-input uppercase"
                  placeholder="e.g., CDH001"
                  style={{ textTransform: 'uppercase' }}
                />
                <p className="text-xs text-gray-500 mt-1">6-20 uppercase alphanumeric characters</p>
                {errors.code && <p className="form-error">{errors.code}</p>}
              </div>
              
              <div>
                <label className="form-label">Type *</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="form-input"
                >
                  <option value="">Select facility type</option>
                  {facilityTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                {errors.type && <p className="form-error">{errors.type}</p>}
              </div>
              
              <div>
                <label className="form-label">Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="form-input"
                >
                  <option value="">Select category</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                {errors.category && <p className="form-error">{errors.category}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Address Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <MapPin className="h-5 w-5 mr-2 text-primary-600" />
              Address Information
            </h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="form-label">Street Address</label>
                <input
                  type="text"
                  name="address.street"
                  value={formData.address.street}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter street address"
                />
              </div>
              
              <div>
                <label className="form-label">City</label>
                <input
                  type="text"
                  name="address.city"
                  value={formData.address.city}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter city"
                />
              </div>
              
              <div>
                <label className="form-label">District *</label>
                <input
                  type="text"
                  name="address.district"
                  value={formData.address.district}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter district"
                />
                {errors['address.district'] && <p className="form-error">{errors['address.district']}</p>}
              </div>
              
              <div>
                <label className="form-label">State *</label>
                <input
                  type="text"
                  name="address.state"
                  value={formData.address.state}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter state"
                />
                {errors['address.state'] && <p className="form-error">{errors['address.state']}</p>}
              </div>
              
              <div>
                <label className="form-label">Sub District</label>
                <input
                  type="text"
                  name="address.subDistrict"
                  value={formData.address.subDistrict}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter sub district"
                />
              </div>
              
              <div>
                <label className="form-label">Pincode</label>
                <input
                  type="text"
                  name="address.pincode"
                  value={formData.address.pincode}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., 123456"
                  maxLength="6"
                />
                {errors['address.pincode'] && <p className="form-error">{errors['address.pincode']}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Phone className="h-5 w-5 mr-2 text-primary-600" />
              Contact Information
            </h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  name="contact.phone"
                  value={formData.contact.phone}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., +91-9876543210"
                />
                {errors['contact.phone'] && <p className="form-error">{errors['contact.phone']}</p>}
              </div>
              
              <div>
                <label className="form-label">Email</label>
                <input
                  type="email"
                  name="contact.email"
                  value={formData.contact.email}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="facility@example.com"
                />
                {errors['contact.email'] && <p className="form-error">{errors['contact.email']}</p>}
              </div>
              
              <div>
                <label className="form-label">Website</label>
                <input
                  type="url"
                  name="contact.website"
                  value={formData.contact.website}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="https://example.com"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Capacity & Staff */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Capacity */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Bed className="h-5 w-5 mr-2 text-primary-600" />
                Capacity
              </h3>
            </div>
            <div className="card-body space-y-4">
              <div>
                <label className="form-label">Total Beds</label>
                <input
                  type="number"
                  name="capacity.totalBeds"
                  value={formData.capacity.totalBeds}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">OPD Capacity</label>
                <input
                  type="number"
                  name="capacity.opdCapacity"
                  value={formData.capacity.opdCapacity}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">IPD Capacity</label>
                <input
                  type="number"
                  name="capacity.ipdCapacity"
                  value={formData.capacity.ipdCapacity}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">Emergency Beds</label>
                <input
                  type="number"
                  name="capacity.emergencyBeds"
                  value={formData.capacity.emergencyBeds}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">ICU Beds</label>
                <input
                  type="number"
                  name="capacity.icuBeds"
                  value={formData.capacity.icuBeds}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
            </div>
          </div>

          {/* Staff */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Users className="h-5 w-5 mr-2 text-primary-600" />
                Staff
              </h3>
            </div>
            <div className="card-body space-y-4">
              <div>
                <label className="form-label">Doctors</label>
                <input
                  type="number"
                  name="staff.doctors"
                  value={formData.staff.doctors}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">Nurses</label>
                <input
                  type="number"
                  name="staff.nurses"
                  value={formData.staff.nurses}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">Paramedics</label>
                <input
                  type="number"
                  name="staff.paramedics"
                  value={formData.staff.paramedics}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
              
              <div>
                <label className="form-label">Support Staff</label>
                <input
                  type="number"
                  name="staff.support"
                  value={formData.staff.support}
                  onChange={handleInputChange}
                  className="form-input"
                  min="0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Services */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Available Services</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {Object.keys(formData.services).map(service => (
                <label key={service} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name={`services.${service}`}
                    checked={formData.services[service]}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 capitalize">
                    {service.replace(/([A-Z])/g, ' $1').toLowerCase()}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Schemes */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Government Schemes</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {Object.keys(formData.schemes).map(scheme => (
                <label key={scheme} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name={`schemes.${scheme}`}
                    checked={formData.schemes[scheme]}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 uppercase">
                    {scheme}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Additional Information</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="form-label">Establishment Year</label>
                <input
                  type="number"
                  name="metadata.establishmentYear"
                  value={formData.metadata.establishmentYear}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., 1995"
                  min="1800"
                  max={new Date().getFullYear()}
                />
                {errors['metadata.establishmentYear'] && <p className="form-error">{errors['metadata.establishmentYear']}</p>}
              </div>
              
              <div>
                <label className="form-label">Accreditation</label>
                <input
                  type="text"
                  name="metadata.accreditation"
                  value={formData.metadata.accreditation}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., NABH, NABL"
                />
              </div>
              
              <div>
                <label className="form-label">Latitude</label>
                <input
                  type="number"
                  step="any"
                  name="geoLocation.latitude"
                  value={formData.geoLocation.latitude}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., 28.6139"
                />
              </div>
              
              <div>
                <label className="form-label">Longitude</label>
                <input
                  type="number"
                  step="any"
                  name="geoLocation.longitude"
                  value={formData.geoLocation.longitude}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., 77.2090"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="metadata.nhm"
                    checked={formData.metadata.nhm}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">National Health Mission (NHM)</span>
                </label>
              </div>
              
              <div className="md:col-span-2">
                <label className="form-label">Notes</label>
                <textarea
                  name="metadata.notes"
                  value={formData.metadata.notes}
                  onChange={handleInputChange}
                  className="form-input"
                  rows="3"
                  placeholder="Any additional notes about the facility..."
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
            {loading ? 'Creating...' : 'Create Facility'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddFacilityForm;