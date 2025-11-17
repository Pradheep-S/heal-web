import { api } from './authService';

// Users Service
export const usersService = {
  async getUsers(params = {}) {
    try {
      const response = await api.get('/users', { params });
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch users',
      };
    }
  },

  async getUser(id) {
    try {
      const response = await api.get(`/users/${id}`);
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch user',
      };
    }
  },

  async createUser(userData) {
    try {
      const response = await api.post('/users', userData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      console.error('Create user API error:', error.response?.data);
      console.error('Full error structure:', JSON.stringify(error.response?.data, null, 2));
      return {
        success: false,
        error: error.response?.data || error.message || 'Failed to create user',
      };
    }
  },

  async updateUser(id, userData) {
    try {
      const response = await api.put(`/users/${id}`, userData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update user',
      };
    }
  },

  async deleteUser(id) {
    try {
      const response = await api.delete(`/users/${id}`);
      return {
        success: true,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete user',
      };
    }
  },

  async toggleUserStatus(id) {
    try {
      const response = await api.patch(`/users/${id}/toggle-status`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to toggle user status',
      };
    }
  },
};

// Facilities Service
export const facilitiesService = {
  async getFacilities(params = {}) {
    try {
      const response = await api.get('/facilities', { params });
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch facilities',
      };
    }
  },

  async getFacility(id) {
    try {
      const response = await api.get(`/facilities/${id}`);
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch facility',
      };
    }
  },

  async createFacility(facilityData) {
    try {
      const response = await api.post('/facilities', facilityData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      console.error('Create facility API error:', error.response?.data);
      return {
        success: false,
        error: error.response?.data || error.message || 'Failed to create facility',
      };
    }
  },

  async updateFacility(id, facilityData) {
    try {
      const response = await api.put(`/facilities/${id}`, facilityData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update facility',
      };
    }
  },

  async deleteFacility(id) {
    try {
      const response = await api.delete(`/facilities/${id}`);
      return {
        success: true,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete facility',
      };
    }
  },

  async addPerformanceEntry(facilityId, entryData) {
    try {
      const response = await api.post(`/facilities/${facilityId}/performance`, entryData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to add performance entry',
      };
    }
  },

  async updatePerformanceEntry(facilityId, entryId, entryData) {
    try {
      const response = await api.put(`/facilities/${facilityId}/performance/${entryId}`, entryData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update performance entry',
      };
    }
  },

  async deletePerformanceEntry(facilityId, entryId) {
    try {
      const response = await api.delete(`/facilities/${facilityId}/performance/${entryId}`);
      return {
        success: true,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete performance entry',
      };
    }
  },
};

// Reports Service
export const reportsService = {
  async getMonthlyReport(params = {}) {
    try {
      const queryParams = { ...params, reportType: 'monthly' };
      const response = await api.get('/reports', { params: queryParams });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch monthly report',
      };
    }
  },

  async getQuarterlyReport(params = {}) {
    try {
      const queryParams = { ...params, reportType: 'quarterly' };
      const response = await api.get('/reports', { params: queryParams });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch quarterly report',
      };
    }
  },

  async getAnnualReport(params = {}) {
    try {
      const queryParams = { ...params, reportType: 'annual' };
      const response = await api.get('/reports', { params: queryParams });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch annual report',
      };
    }
  },

  async getKPIReport(params = {}) {
    try {
      const queryParams = { ...params, reportType: 'kpi' };
      const response = await api.get('/reports', { params: queryParams });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch KPI report',
      };
    }
  },

  async getComparativeReport(params = {}) {
    try {
      const queryParams = { ...params, reportType: 'comparative' };
      const response = await api.get('/reports', { params: queryParams });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch comparative report',
      };
    }
  },

  async exportReport(type, format, params = {}) {
    try {
      const response = await api.get(`/reports/export/${type}/${format}`, { 
        params,
        responseType: format === 'pdf' ? 'blob' : 'text'
      });
      
      return {
        success: true,
        data: response.data,
        headers: response.headers,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to export report',
      };
    }
  },
};

// Chat Service
export const chatService = {
  async sendMessage(message) {
    try {
      const response = await api.post('/chat/message', { message });
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to send message',
      };
    }
  },

  async getChatHistory() {
    try {
      const response = await api.get('/chat/history');
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch chat history',
      };
    }
  },

  async uploadDocument(file) {
    try {
      const formData = new FormData();
      formData.append('document', file);

      const response = await api.post('/chat/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to upload document',
      };
    }
  },

  async getDocuments() {
    try {
      const response = await api.get('/chat/documents');
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch documents',
      };
    }
  },

  async deleteDocument(id) {
    try {
      const response = await api.delete(`/chat/documents/${id}`);
      return {
        success: true,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete document',
      };
    }
  },
};