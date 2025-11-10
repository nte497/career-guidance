import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalInstitutions: 0,
    totalCompanies: 0,
    totalApplications: 0,
    totalJobs: 0,
    pendingInstitutions: 0,
    pendingCompanies: 0
  });
  const [institutions, setInstitutions] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [newInstitution, setNewInstitution] = useState({
    name: '',
    email: '',
    location: '',
    description: '',
    contact: ''
  });
  const [newCourse, setNewCourse] = useState({
    name: '',
    faculty: '',
    duration: '',
    requirements: '',
    description: '',
    capacity: '',
    institutionId: '',
    requiredSubjects: [{ subject: '', minGrade: 'C' }]
  });
  const [loading, setLoading] = useState(true);

  const { 
    user,
    fetchAdminDashboard, 
    fetchInstitutions, 
    fetchCompanies, 
    addInstitution, 
    addCourse, 
    updateInstitutionStatus,
    updateCompanyStatus
  } = useAuth();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading admin dashboard data...');
      
      const [dashboardResult, institutionsResult, companiesResult] = await Promise.all([
        fetchAdminDashboard(),
        fetchInstitutions(),
        fetchCompanies()
      ]);

      console.log('📊 Dashboard result:', dashboardResult);
      console.log('🏫 Institutions result:', institutionsResult);
      console.log('🏢 Companies result:', companiesResult);

      if (dashboardResult.success) {
        setStats(dashboardResult.stats);
      } else {
        toast.error(dashboardResult.message || 'Failed to load dashboard stats');
      }

      if (institutionsResult.success) {
        setInstitutions(institutionsResult.institutions);
      } else {
        toast.error(institutionsResult.message || 'Failed to load institutions');
      }

      if (companiesResult.success) {
        setCompanies(companiesResult.companies);
      } else {
        toast.error(companiesResult.message || 'Failed to load companies');
      }
    } catch (error) {
      console.error('❌ Dashboard loading error:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddInstitution = async (e) => {
    e.preventDefault();
    try {
      const result = await addInstitution(newInstitution);
      if (result.success) {
        toast.success('Institution added successfully!');
        setNewInstitution({
          name: '',
          email: '',
          location: '',
          description: '',
          contact: ''
        });
        loadDashboardData();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to add institution');
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    try {
      const result = await addCourse(newCourse);
      if (result.success) {
        toast.success('Course added successfully!');
        setNewCourse({
          name: '',
          faculty: '',
          duration: '',
          requirements: '',
          description: '',
          capacity: '',
          institutionId: '',
          requiredSubjects: [{ subject: '', minGrade: 'C' }]
        });
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to add course');
    }
  };

  const handleInstitutionStatus = async (institutionId, status) => {
    try {
      const result = await updateInstitutionStatus(institutionId, status);
      if (result.success) {
        toast.success(`Institution ${status} successfully!`);
        loadDashboardData();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to update institution status');
    }
  };

  const handleCompanyStatus = async (companyEmail, status) => {
    try {
      const result = await updateCompanyStatus(companyEmail, status);
      if (result.success) {
        toast.success(`Company ${status} successfully!`);
        loadDashboardData();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to update company status');
    }
  };

  const addRequiredSubject = () => {
    setNewCourse(prev => ({
      ...prev,
      requiredSubjects: [...prev.requiredSubjects, { subject: '', minGrade: 'C' }]
    }));
  };

  const removeRequiredSubject = (index) => {
    setNewCourse(prev => ({
      ...prev,
      requiredSubjects: prev.requiredSubjects.filter((_, i) => i !== index)
    }));
  };

  const updateRequiredSubject = (index, field, value) => {
    setNewCourse(prev => ({
      ...prev,
      requiredSubjects: prev.requiredSubjects.map((subject, i) => 
        i === index ? { ...subject, [field]: value } : subject
      )
    }));
  };

  const subjects = [
    'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
    'History', 'Geography', 'Accounting', 'Economics', 'Business Studies',
    'Computer Studies', 'Agriculture', 'Sesotho', 'French', 'Religious Education'
  ];

  const grades = ['A*', 'A', 'B', 'C', 'D', 'E'];

  // Debug logs
  console.log('🔍 Admin Dashboard Debug:');
  console.log('📊 Stats:', stats);
  console.log('🏫 Institutions:', institutions);
  console.log('🏢 Companies:', companies);
  console.log('👤 Current User:', user);
  console.log('🔄 Loading:', loading);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage the entire Career Guidance Platform</p>
          <div className="mt-2 text-sm text-blue-600">
            Logged in as: {user?.email} | Role: {user?.role}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.totalUsers}</div>
              <div className="text-sm text-gray-600">Total Users</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.totalInstitutions}</div>
              <div className="text-sm text-gray-600">Institutions</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.totalCompanies}</div>
              <div className="text-sm text-gray-600">Companies</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">{stats.totalApplications}</div>
              <div className="text-sm text-gray-600">Applications</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-indigo-600">{stats.totalJobs}</div>
              <div className="text-sm text-gray-600">Jobs Posted</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingInstitutions}</div>
              <div className="text-sm text-gray-600">Pending Institutions</div>
            </div>
          </div>
          <div className="card bg-white shadow-sm border">
            <div className="card-body p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{stats.pendingCompanies}</div>
              <div className="text-sm text-gray-600">Pending Companies</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs tabs-boxed bg-white p-1 rounded-lg mb-6">
          <button 
            className={`tab tab-lg ${activeTab === 'dashboard' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'institutions' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('institutions')}
          >
            Institutions
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'companies' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('companies')}
          >
            Companies
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'courses' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            Courses
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'users' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Stats */}
            <div className="card bg-white shadow-sm border">
              <div className="card-body">
                <h3 className="card-title">Platform Overview</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="font-medium">Total Students</span>
                    <span className="badge badge-primary">{Math.floor(stats.totalUsers * 0.6)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <span className="font-medium">Active Institutions</span>
                    <span className="badge badge-success">{institutions.filter(i => i.status === 'active').length}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                    <span className="font-medium">Verified Companies</span>
                    <span className="badge badge-primary">{companies.filter(c => c.status === 'active').length}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                    <span className="font-medium">Pending Approvals</span>
                    <span className="badge badge-warning">{stats.pendingInstitutions + stats.pendingCompanies}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card bg-white shadow-sm border">
              <div className="card-body">
                <h3 className="card-title">Recent Activity</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>New institution registered</span>
                    </div>
                    <span className="text-sm text-gray-500">2 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span>Company approval required</span>
                    </div>
                    <span className="text-sm text-gray-500">5 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <span>New course added</span>
                    </div>
                    <span className="text-sm text-gray-500">10 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span>System backup completed</span>
                    </div>
                    <span className="text-sm text-gray-500">1 hour ago</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card bg-white shadow-sm border lg:col-span-2">
              <div className="card-body">
                <h3 className="card-title">Quick Actions</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <button 
                    className="btn btn-outline flex flex-col h-20"
                    onClick={() => setActiveTab('institutions')}
                  >
                    <span className="text-sm">Manage Institutions</span>
                  </button>
                  <button 
                    className="btn btn-outline flex flex-col h-20"
                    onClick={() => setActiveTab('companies')}
                  >
                    <span className="text-sm">Approve Companies</span>
                  </button>
                  <button 
                    className="btn btn-outline flex flex-col h-20"
                    onClick={() => setActiveTab('courses')}
                  >
                    <span className="text-sm">Add Courses</span>
                  </button>
                  <button 
                    className="btn btn-outline flex flex-col h-20"
                    onClick={() => setActiveTab('users')}
                  >
                    <span className="text-sm">View Users</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Institutions Tab */}
        {activeTab === 'institutions' && (
          <div className="space-y-6">
            {/* Add Institution Form */}
            <div className="card bg-white shadow-sm border">
              <div className="card-body">
                <h3 className="card-title">Add New Institution</h3>
                <form onSubmit={handleAddInstitution}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Institution Name *</span>
                      </label>
                      <input
                        type="text"
                        className="input input-bordered"
                        value={newInstitution.name}
                        onChange={(e) => setNewInstitution(prev => ({...prev, name: e.target.value}))}
                        required
                      />
                    </div>
                    
                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Email *</span>
                      </label>
                      <input
                        type="email"
                        className="input input-bordered"
                        value={newInstitution.email}
                        onChange={(e) => setNewInstitution(prev => ({...prev, email: e.target.value}))}
                        required
                      />
                    </div>

                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Location *</span>
                      </label>
                      <input
                        type="text"
                        className="input input-bordered"
                        value={newInstitution.location}
                        onChange={(e) => setNewInstitution(prev => ({...prev, location: e.target.value}))}
                        required
                      />
                    </div>

                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Contact Information *</span>
                      </label>
                      <input
                        type="text"
                        className="input input-bordered"
                        value={newInstitution.contact}
                        onChange={(e) => setNewInstitution(prev => ({...prev, contact: e.target.value}))}
                        required
                      />
                    </div>

                    <div className="form-control md:col-span-2">
                      <label className="label">
                        <span className="label-text">Description *</span>
                      </label>
                      <textarea
                        className="textarea textarea-bordered"
                        value={newInstitution.description}
                        onChange={(e) => setNewInstitution(prev => ({...prev, description: e.target.value}))}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary mt-4">
                    Add Institution
                  </button>
                </form>
              </div>
            </div>

            {/* Institutions List */}
            <div className="card bg-white shadow-sm border">
              <div className="card-body">
                <h3 className="card-title">Manage Institutions</h3>
                <div className="overflow-x-auto">
                  <table className="table table-zebra w-full">
                    <thead>
                      <tr>
                        <th>Institution</th>
                        <th>Contact</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {institutions.map((institution) => (
                        <tr key={institution.id}>
                          <td>
                            <div>
                              <div className="font-bold">{institution.name}</div>
                              <div className="text-sm text-gray-500">{institution.email}</div>
                            </div>
                          </td>
                          <td>{institution.contact}</td>
                          <td>{institution.location}</td>
                          <td>
                            <span className={`badge ${
                              institution.status === 'active' ? 'badge-success' :
                              institution.status === 'pending' ? 'badge-warning' :
                              'badge-error'
                            }`}>
                              {institution.status}
                            </span>
                          </td>
                          <td>
                            {institution.createdAt ? new Date(institution.createdAt.toDate ? institution.createdAt.toDate() : institution.createdAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td>
                            <div className="flex space-x-2">
                              {institution.status === 'pending' && (
                                <>
                                  <button 
                                    className="btn btn-success btn-sm"
                                    onClick={() => handleInstitutionStatus(institution.id, 'active')}
                                  >
                                    Approve
                                  </button>
                                  <button 
                                    className="btn btn-error btn-sm"
                                    onClick={() => handleInstitutionStatus(institution.id, 'rejected')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {institution.status === 'active' && (
                                <button 
                                  className="btn btn-warning btn-sm"
                                  onClick={() => handleInstitutionStatus(institution.id, 'suspended')}
                                >
                                  Suspend
                                </button>
                              )}
                              {institution.status === 'suspended' && (
                                <button 
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleInstitutionStatus(institution.id, 'active')}
                                >
                                  Activate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {institutions.length === 0 && (
                    <div className="text-center py-8">
                      <p className="text-gray-500">No institutions found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Companies Tab */}
        {activeTab === 'companies' && (
          <div className="card bg-white shadow-sm border">
            <div className="card-body">
              <h3 className="card-title">Company Management</h3>
              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Contact</th>
                      <th>Location</th>
                      <th>Industry</th>
                      <th>Status</th>
                      <th>Registered</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.map((company) => (
                      <tr key={company.email}>
                        <td>
                          <div>
                            <div className="font-bold">{company.name}</div>
                            <div className="text-sm text-gray-500">{company.email}</div>
                          </div>
                        </td>
                        <td>{company.contact}</td>
                        <td>{company.location}</td>
                        <td>
                          <span className="badge badge-outline">{company.industry || 'Not specified'}</span>
                        </td>
                        <td>
                          <span className={`badge ${
                            company.status === 'active' ? 'badge-success' :
                            company.status === 'pending' ? 'badge-warning' :
                            'badge-error'
                          }`}>
                            {company.status}
                          </span>
                        </td>
                        <td>
                          {company.createdAt ? new Date(company.createdAt.toDate ? company.createdAt.toDate() : company.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td>
                          <div className="flex space-x-2">
                            {company.status === 'pending' && (
                              <>
                                <button 
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleCompanyStatus(company.email, 'active')}
                                >
                                  Approve
                                </button>
                                <button 
                                  className="btn btn-error btn-sm"
                                  onClick={() => handleCompanyStatus(company.email, 'rejected')}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {company.status === 'active' && (
                              <button 
                                className="btn btn-warning btn-sm"
                                onClick={() => handleCompanyStatus(company.email, 'suspended')}
                              >
                                Suspend
                              </button>
                            )}
                            {company.status === 'suspended' && (
                              <button 
                                className="btn btn-success btn-sm"
                                onClick={() => handleCompanyStatus(company.email, 'active')}
                              >
                                Activate
                              </button>
                            )}
                            <button className="btn btn-info btn-sm">
                              View Jobs
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {companies.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No companies found</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Courses Tab */}
        {activeTab === 'courses' && (
          <div className="card bg-white shadow-sm border">
            <div className="card-body">
              <h3 className="card-title">Add New Course</h3>
              <form onSubmit={handleAddCourse}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Course Name *</span>
                    </label>
                    <input
                      type="text"
                      className="input input-bordered"
                      value={newCourse.name}
                      onChange={(e) => setNewCourse(prev => ({...prev, name: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Faculty *</span>
                    </label>
                    <input
                      type="text"
                      className="input input-bordered"
                      value={newCourse.faculty}
                      onChange={(e) => setNewCourse(prev => ({...prev, faculty: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Duration *</span>
                    </label>
                    <input
                      type="text"
                      className="input input-bordered"
                      value={newCourse.duration}
                      onChange={(e) => setNewCourse(prev => ({...prev, duration: e.target.value}))}
                      placeholder="e.g., 4 years"
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Capacity *</span>
                    </label>
                    <input
                      type="number"
                      className="input input-bordered"
                      value={newCourse.capacity}
                      onChange={(e) => setNewCourse(prev => ({...prev, capacity: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="form-control md:col-span-2">
                    <label className="label">
                      <span className="label-text">Institution *</span>
                    </label>
                    <select
                      className="select select-bordered"
                      value={newCourse.institutionId}
                      onChange={(e) => setNewCourse(prev => ({...prev, institutionId: e.target.value}))}
                      required
                    >
                      <option value="">Select Institution</option>
                      {institutions.filter(inst => inst.status === 'active').map(institution => (
                        <option key={institution.id} value={institution.id}>
                          {institution.name} - {institution.location}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-control md:col-span-2">
                    <label className="label">
                      <span className="label-text">Requirements *</span>
                    </label>
                    <textarea
                      className="textarea textarea-bordered"
                      value={newCourse.requirements}
                      onChange={(e) => setNewCourse(prev => ({...prev, requirements: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="form-control md:col-span-2">
                    <label className="label">
                      <span className="label-text">Description *</span>
                    </label>
                    <textarea
                      className="textarea textarea-bordered"
                      value={newCourse.description}
                      onChange={(e) => setNewCourse(prev => ({...prev, description: e.target.value}))}
                      required
                    />
                  </div>
                </div>

                {/* Required Subjects */}
                <div className="mt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="font-bold">Required Subjects</h4>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline"
                      onClick={addRequiredSubject}
                    >
                      Add Subject
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {newCourse.requiredSubjects.map((subject, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <select
                          value={subject.subject}
                          onChange={(e) => updateRequiredSubject(index, 'subject', e.target.value)}
                          className="select select-bordered flex-1"
                          required
                        >
                          <option value="">Select Subject</option>
                          {subjects.map(sub => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                        
                        <select
                          value={subject.minGrade}
                          onChange={(e) => updateRequiredSubject(index, 'minGrade', e.target.value)}
                          className="select select-bordered w-32"
                          required
                        >
                          {grades.map(grade => (
                            <option key={grade} value={grade}>Min: {grade}</option>
                          ))}
                        </select>
                        
                        <button 
                          type="button"
                          onClick={() => removeRequiredSubject(index)}
                          className="btn btn-sm btn-error"
                          disabled={newCourse.requiredSubjects.length === 1}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary mt-6 w-full">
                  Add Course
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="card bg-white shadow-sm border">
            <div className="card-body">
              <h3 className="card-title">User Management</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="stat bg-blue-50 rounded-lg p-4 text-center">
                  <div className="stat-title">Students</div>
                  <div className="stat-value text-blue-600">{Math.floor(stats.totalUsers * 0.6)}</div>
                </div>
                <div className="stat bg-green-50 rounded-lg p-4 text-center">
                  <div className="stat-title">Institutions</div>
                  <div className="stat-value text-green-600">{institutions.filter(i => i.status === 'active').length}</div>
                </div>
                <div className="stat bg-purple-50 rounded-lg p-4 text-center">
                  <div className="stat-title">Companies</div>
                  <div className="stat-value text-purple-600">{companies.filter(c => c.status === 'active').length}</div>
                </div>
                <div className="stat bg-orange-50 rounded-lg p-4 text-center">
                  <div className="stat-title">Admins</div>
                  <div className="stat-value text-orange-600">1</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Registered</th>
                      <th>Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div className="flex items-center space-x-3">
                          <div className="avatar placeholder">
                            <div className="bg-blue-500 text-white rounded-full w-8">
                              <span className="text-xs">A</span>
                            </div>
                          </div>
                          <div>
                            <div className="font-bold">Admin User</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-primary">admin</span>
                      </td>
                      <td>admin@careerplatform.com</td>
                      <td>
                        <span className="badge badge-success">active</span>
                      </td>
                      <td>{new Date().toLocaleDateString()}</td>
                      <td>Now</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-6">
                <h4 className="font-bold mb-4">Platform Statistics</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="card bg-base-200">
                    <div className="card-body">
                      <h5 className="card-title">Total Applications</h5>
                      <div className="text-3xl font-bold text-primary">{stats.totalApplications}</div>
                      <p>Course and job applications</p>
                    </div>
                  </div>
                  <div className="card bg-base-200">
                    <div className="card-body">
                      <h5 className="card-title">Active Jobs</h5>
                      <div className="text-3xl font-bold text-success">{stats.totalJobs}</div>
                      <p>Currently posted jobs</p>
                    </div>
                  </div>
                  <div className="card bg-base-200">
                    <div className="card-body">
                      <h5 className="card-title">Pending Approvals</h5>
                      <div className="text-3xl font-bold text-warning">{stats.pendingInstitutions + stats.pendingCompanies}</div>
                      <p>Institutions and companies</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;