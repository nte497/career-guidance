import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [notifications, setNotifications] = useState([]);

  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    initializeAxios();
    checkBackendConnection();
    checkExistingAuth();
  }, []);

  const initializeAxios = () => {
    axios.defaults.baseURL = API_BASE;
    axios.defaults.timeout = 10000;
    
    axios.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          logout();
        }
        return Promise.reject(error);
      }
    );
  };

  const checkBackendConnection = async () => {
    try {
      const response = await axios.get('/api/health', { timeout: 5000 });
      setBackendStatus(response.data.success ? 'connected' : 'error');
    } catch (error) {
      setBackendStatus('error');
      console.error('Backend connection failed:', error);
    }
  };

  const checkExistingAuth = async () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        await loadNotifications();
      } catch (error) {
        console.error('Token validation failed:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      }
    }
    setLoading(false);
  };

  // Enhanced Auth functions
  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      
      if (response.data.success) {
        const { token, user: userData } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        await loadNotifications();
        return { success: true, user: userData };
      } else {
        return { success: false, message: response.data.message };
      }
    } catch (error) {
      const message = error.response?.data?.message || 
                     'Login failed. Please check your credentials.';
      
      return { success: false, message };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post('/api/auth/register', userData);
      
      if (response.data.success) {
        const { token, user: newUser } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(newUser));
        setUser(newUser);
        return { success: true, user: newUser };
      } else {
        return { success: false, message: response.data.message };
      }
    } catch (error) {
      const message = error.response?.data?.message || 
                     'Registration failed. Please try again.';
      
      return { success: false, message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setNotifications([]);
    window.location.href = '/login';
  };

  // Enhanced error handling wrapper
  const apiCall = async (apiFunction, ...args) => {
    try {
      return await apiFunction(...args);
    } catch (error) {
      console.error('API call failed:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Network error. Please try again.' 
      };
    }
  };

  // Notification functions
  const sendNotification = async (notificationData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/notifications', notificationData);
      return response.data;
    });
  };

  const loadNotifications = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/notifications');
      if (response.data.success) {
        setNotifications(response.data.notifications);
      }
      return response.data;
    });
  };

  const markNotificationAsRead = async (notificationId) => {
    return apiCall(async () => {
      const response = await axios.put(`/api/notifications/${notificationId}/read`);
      if (response.data.success) {
        // Update local state
        setNotifications(prev => 
          prev.map(notif => 
            notif.id === notificationId ? { ...notif, isRead: true } : notif
          )
        );
      }
      return response.data;
    });
  };

  // Student API functions
  const fetchStudentProfile = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/students/profile');
      return response.data;
    });
  };

  const updateStudentProfile = async (profileData) => {
    return apiCall(async () => {
      const response = await axios.put('/api/students/profile', profileData);
      return response.data;
    });
  };

  const uploadTranscript = async (fileData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/students/transcripts', fileData);
      return response.data;
    });
  };

  const uploadCertificate = async (certificateData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/students/certificates', certificateData);
      return response.data;
    });
  };

  const fetchCourses = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/courses');
      return response.data;
    });
  };

  const submitApplication = async (applicationData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/applications', applicationData);
      return response.data;
    });
  };

  const fetchMyApplications = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/students/applications');
      return response.data;
    });
  };

  const fetchMyAdmissions = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/students/admissions');
      return response.data;
    });
  };

  const acceptAdmission = async (courseId) => {
    return apiCall(async () => {
      const response = await axios.post('/api/students/accept-admission', { courseId });
      return response.data;
    });
  };

  // Job functions
  const fetchJobs = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/jobs');
      return response.data;
    });
  };

  const applyForJob = async (jobId, coverLetter = '') => {
    return apiCall(async () => {
      const response = await axios.post(`/api/jobs/${jobId}/apply`, { coverLetter });
      if (response.data.success) {
        await loadNotifications(); // Reload notifications after applying
      }
      return response.data;
    });
  };

  // Company functions - ENHANCED WITH BETTER ERROR HANDLING
  const fetchCompanyProfile = async () => {
    return apiCall(async () => {
      console.log('🔄 Fetching company profile...');
      const response = await axios.get('/api/companies/profile');
      console.log('🏢 Company profile response:', response.data);
      return response.data;
    });
  };

  const updateCompanyProfile = async (profileData) => {
    return apiCall(async () => {
      const response = await axios.put('/api/companies/profile', profileData);
      return response.data;
    });
  };

  const postJob = async (jobData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/companies/jobs', jobData);
      return response.data;
    });
  };

  const fetchCompanyJobs = async () => {
    return apiCall(async () => {
      console.log('🔄 Fetching company jobs...');
      const response = await axios.get('/api/companies/jobs');
      console.log('💼 Company jobs response:', response.data);
      return response.data;
    });
  };

  const fetchCompanyApplicants = async (jobId = null) => {
    return apiCall(async () => {
      const url = jobId 
        ? `/api/companies/applicants?jobId=${jobId}`
        : '/api/companies/applicants';
      const response = await axios.get(url);
      return response.data;
    });
  };

  const fetchJobApplicants = async (jobId) => {
    return apiCall(async () => {
      const response = await axios.get(`/api/jobs/${jobId}/applicants`);
      return response.data;
    });
  };

  const updateJobStatus = async (jobId, status) => {
    return apiCall(async () => {
      const response = await axios.put(`/api/jobs/${jobId}/status`, { status });
      return response.data;
    });
  };

  const updateApplicantStatus = async (applicationId, status, interviewDate = null, interviewLocation = null, notes = '') => {
    return apiCall(async () => {
      const response = await axios.put(`/api/job-applications/${applicationId}/status`, { 
        status, 
        interviewDate, 
        interviewLocation, 
        notes 
      });
      return response.data;
    });
  };

  // Institution functions
  const fetchInstitutionProfile = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/institutions/profile');
      return response.data;
    });
  };

  const updateInstitutionProfile = async (profileData) => {
    return apiCall(async () => {
      const response = await axios.put('/api/institutions/profile', profileData);
      return response.data;
    });
  };

  const fetchInstitutionApplications = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/institutions/applications');
      return response.data;
    });
  };

  const processAdmissions = async (admissionData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/institutions/admissions', admissionData);
      return response.data;
    });
  };

  const addInstitutionCourse = async (courseData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/institutions/courses', courseData);
      return response.data;
    });
  };

  const fetchInstitutionCourses = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/institutions/courses');
      return response.data;
    });
  };

  // Admin functions
  const fetchAdminDashboard = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/admin/dashboard');
      console.log('📊 Admin dashboard response:', response.data);
      return response.data;
    });
  };

  const fetchInstitutions = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/admin/institutions');
      return response.data;
    });
  };

  const fetchCompanies = async () => {
    return apiCall(async () => {
      const response = await axios.get('/api/admin/companies');
      return response.data;
    });
  };

  const addInstitution = async (institutionData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/admin/institutions', institutionData);
      return response.data;
    });
  };

  const addCourse = async (courseData) => {
    return apiCall(async () => {
      const response = await axios.post('/api/admin/courses', courseData);
      return response.data;
    });
  };

  const updateInstitutionStatus = async (institutionId, status) => {
    return apiCall(async () => {
      const response = await axios.put(`/api/admin/institutions/${institutionId}/status`, { status });
      return response.data;
    });
  };

  const updateCompanyStatus = async (companyEmail, status) => {
    return apiCall(async () => {
      const response = await axios.put(`/api/admin/companies/${companyEmail}/status`, { status });
      return response.data;
    });
  };

  const refreshUserData = async () => {
    if (!user) return;
    
    try {
      let response;
      switch (user.role) {
        case 'student':
          response = await fetchStudentProfile();
          if (response.success) {
            const updatedUser = { ...user, ...response.student };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
          }
          break;
        case 'company':
          response = await fetchCompanyProfile();
          if (response.success) {
            const updatedUser = { ...user, ...response.company };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
          }
          break;
        case 'institute':
          response = await fetchInstitutionProfile();
          if (response.success) {
            const updatedUser = { ...user, ...response.institution };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
          }
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    }
  };

  const isAuthenticated = () => {
    return !!user && !!localStorage.getItem('token');
  };

  const hasRole = (role) => {
    return user?.role === role;
  };

  const value = {
    // State
    user,
    loading,
    backendStatus,
    notifications,
    
    // Auth functions
    login,
    register,
    logout,
    isAuthenticated,
    hasRole,
    refreshUserData,
    
    // Notification functions
    sendNotification,
    loadNotifications,
    markNotificationAsRead,
    
    // Student functions
    fetchStudentProfile,
    updateStudentProfile,
    uploadTranscript,
    uploadCertificate,
    fetchCourses,
    submitApplication,
    fetchMyApplications,
    fetchMyAdmissions,
    acceptAdmission,
    
    // Job functions
    fetchJobs,
    applyForJob,
    
    // Company functions
    fetchCompanyProfile,
    updateCompanyProfile,
    postJob,
    fetchCompanyJobs,
    fetchCompanyApplicants,
    fetchJobApplicants,
    updateJobStatus,
    updateApplicantStatus,
    
    // Institution functions
    fetchInstitutionProfile,
    updateInstitutionProfile,
    fetchInstitutionApplications,
    fetchInstitutionCourses,
    processAdmissions,
    addInstitutionCourse,
    
    // Admin functions
    fetchAdminDashboard,
    fetchInstitutions,
    fetchCompanies,
    addInstitution,
    addCourse,
    updateInstitutionStatus,
    updateCompanyStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};