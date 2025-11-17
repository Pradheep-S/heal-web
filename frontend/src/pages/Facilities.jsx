import React, { useState, useEffect } from 'react';
import { Building2, Plus, Search, Filter, MapPin, Users as UsersIcon, Bed } from 'lucide-react';
import { facilitiesService } from '../services/apiService';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import AddFacilityForm from '../components/AddFacilityForm';

const Facilities = () => {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    try {
      setLoading(true);
      const response = await facilitiesService.getFacilities();
      console.log('Facilities API response:', response);
      if (response.success && Array.isArray(response.data)) {
        setFacilities(response.data);
      } else if (response.success && response.data?.facilities) {
        setFacilities(response.data.facilities);
      } else {
        console.log('Using demo data - response not successful or data not array:', response);
        // Demo data for development
        setFacilities(getDemoFacilities());
      }
    } catch (error) {
      console.error('Error fetching facilities:', error);
      setFacilities(getDemoFacilities());
    } finally {
      setLoading(false);
    }
  };

  const handleFacilityAdded = (newFacility, message) => {
    setFacilities(prev => [newFacility, ...prev]);
    setSuccessMessage(message);
    
    // Clear success message after 5 seconds
    setTimeout(() => {
      setSuccessMessage('');
    }, 5000);
    
    // Refresh facilities list from server
    fetchFacilities();
  };

  const getDemoFacilities = () => [
    {
      _id: '1',
      name: 'Central District Hospital',
      code: 'CDH001',
      type: 'District Hospital',
      category: 'Government',
      address: { district: 'Central District', state: 'Example State' },
      capacity: { totalBeds: 200, availableBeds: 45 },
      staff: { doctors: 25, nurses: 80, others: 40 },
      isActive: true,
      contact: { phone: '+91-9876543210', email: 'cdh@health.gov.in' }
    },
    {
      _id: '2',
      name: 'Community Health Center - North',
      code: 'CHC002',
      type: 'Community Health Center',
      category: 'Government',
      address: { district: 'North District', state: 'Example State' },
      capacity: { totalBeds: 30, availableBeds: 8 },
      staff: { doctors: 5, nurses: 15, others: 8 },
      isActive: true,
      contact: { phone: '+91-9876543211', email: 'chcnorth@health.gov.in' }
    },
    {
      _id: '3',
      name: 'Primary Health Center - Village A',
      code: 'PHC003',
      type: 'Primary Health Center',
      category: 'Government',
      address: { district: 'Rural District', state: 'Example State' },
      capacity: { totalBeds: 10, availableBeds: 3 },
      staff: { doctors: 2, nurses: 5, others: 3 },
      isActive: true,
      contact: { phone: '+91-9876543212', email: 'phcvillageA@health.gov.in' }
    }
  ];

  const filteredFacilities = (Array.isArray(facilities) ? facilities : []).filter(facility => {
    const facilityName = facility?.name || '';
    const facilityCode = facility?.code || '';
    const facilityType = facility?.type || '';
    
    const matchesSearch = facilityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         facilityCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !selectedType || facilityType === selectedType;
    return matchesSearch && matchesType;
  });

  const facilityTypes = ['Primary Health Center', 'Community Health Center', 'Sub-District Hospital', 'District Hospital', 'Medical College'];

  const getBedOccupancy = (facility) => {
    const total = facility.capacity?.totalBeds || 0;
    const available = facility.capacity?.availableBeds || 0;
    const occupied = total - available;
    return total > 0 ? Math.round((occupied / total) * 100) : 0;
  };

  const getOccupancyColor = (percentage) => {
    if (percentage >= 90) return 'text-red-600 bg-red-100';
    if (percentage >= 75) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-gray-900">Healthcare Facilities</h1>
          <p className="text-gray-600 mt-1">Manage and monitor healthcare facility information</p>
        </div>
        {['district', 'state', 'admin', 'superadmin'].includes(user?.role) && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-primary"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Facility
          </button>
        )}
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
                placeholder="Search facilities by name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input pl-10"
              />
            </div>
          </div>

          {/* Type Filter */}
          <div className="sm:w-64">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="form-input"
            >
              <option value="">All Types</option>
              {facilityTypes.map(type => (
                <option key={type} value={type}>{type}</option>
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
              <p className="text-sm font-medium text-gray-600">Total Facilities</p>
              <p className="text-2xl font-bold text-gray-900">{Array.isArray(facilities) ? facilities.length : 0}</p>
            </div>
            <Building2 className="w-8 h-8 text-primary-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Beds</p>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(facilities) ? facilities.reduce((sum, f) => sum + (f.capacity?.totalBeds || 0), 0) : 0}
              </p>
            </div>
            <Bed className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Available Beds</p>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(facilities) ? facilities.reduce((sum, f) => sum + (f.capacity?.availableBeds || 0), 0) : 0}
              </p>
            </div>
            <Bed className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Staff</p>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(facilities) ? facilities.reduce((sum, f) => sum + (f.staff?.doctors || 0) + (f.staff?.nurses || 0) + (f.staff?.others || 0), 0) : 0}
              </p>
            </div>
            <UsersIcon className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Facilities Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Facility</th>
                <th className="table-header-cell">Type</th>
                <th className="table-header-cell">Location</th>
                <th className="table-header-cell">Bed Occupancy</th>
                <th className="table-header-cell">Staff</th>
                <th className="table-header-cell">Contact</th>
                <th className="table-header-cell">Status</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {filteredFacilities.map((facility) => {
                const occupancy = getBedOccupancy(facility);
                return (
                  <tr key={facility._id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div>
                        <div className="font-medium text-gray-900">{facility?.name || 'Unknown Facility'}</div>
                        <div className="text-sm text-gray-500">{facility?.code || 'No Code'}</div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="badge badge-info">{facility?.type || 'Unknown Type'}</span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 text-gray-400 mr-1" />
                        <div>
                          <div className="text-sm font-medium">{facility.address?.district}</div>
                          <div className="text-xs text-gray-500">{facility.address?.state}</div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getOccupancyColor(occupancy)}`}>
                          {occupancy}%
                        </span>
                        <div className="text-xs text-gray-500">
                          {(facility.capacity?.totalBeds || 0) - (facility.capacity?.availableBeds || 0)}/{facility.capacity?.totalBeds || 0}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <div>Doctors: {facility.staff?.doctors || 0}</div>
                        <div>Nurses: {facility.staff?.nurses || 0}</div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <div>{facility.contact?.phone}</div>
                        <div className="text-gray-500">{facility.contact?.email}</div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${facility.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {facility.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Facility Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title=""
        size="full"
      >
        <AddFacilityForm 
          onClose={() => setShowAddModal(false)}
          onSuccess={handleFacilityAdded}
        />
      </Modal>
    </div>
  );
};

export default Facilities;