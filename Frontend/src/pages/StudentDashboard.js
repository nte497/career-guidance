import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

// Student Components
import StudentProfile from '../components/student/StudentProfile';
import CourseApplication from '../components/student/CourseApplication';
import JobBoard from '../components/student/JobBoard';
import Applications from '../components/student/Applications';
import Admissions from '../components/student/Admissions';
import Documents from '../components/student/Documents';

const StudentDashboard = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    applications: 0,
    admissions: 0,
    pending: 0,
    jobsApplied: 0
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { 
    fetchStudentProfile, 
    fetchMyApplications, 
    fetchMyAdmissions,
    fetchJobs,
    loadNotifications,
    markNotificationAsRead,
    notifications,
    logout,
    user 
  } = useAuth();

  useEffect(() => {
    loadStudentData();
    const interval = setInterval(() => {
      loadNotifications();
    }, 30000); // Refresh notifications every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      
      const [profileResult, applicationsResult, admissionsResult, jobsResult] = await Promise.all([
        fetchStudentProfile(),
        fetchMyApplications(),
        fetchMyAdmissions(),
        fetchJobs()
      ]);
      
      if (profileResult.success) {
        setStudent(profileResult.student);
      }

      if (applicationsResult.success) {
        const applications = applicationsResult.applications || [];
        setStats(prev => ({
          ...prev,
          applications: applications.length,
          admissions: applications.filter(app => app.status === 'admitted' || app.status === 'accepted').length,
          pending: applications.filter(app => app.status === 'pending').length
        }));
      }

      if (admissionsResult.success) {
        setStats(prev => ({
          ...prev,
          admissions: admissionsResult.admissions?.length || 0
        }));
      }

      if (profileResult.success && profileResult.student) {
        setStats(prev => ({
          ...prev,
          jobsApplied: profileResult.student.jobApplications?.length || 0
        }));
      }
      
    } catch (error) {
      console.error('Failed to load student data:', error);
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMarkNotificationAsRead = async (notificationId) => {
    await markNotificationAsRead(notificationId);
    await loadNotifications(); // Reload notifications
  };

  const navigation = [
    { name: 'Dashboard', href: '/student', current: location.pathname === '/student' },
    { name: 'Profile', href: '/student/profile', current: location.pathname === '/student/profile' },
    { name: 'Apply for Courses', href: '/student/apply', current: location.pathname === '/student/apply' },
    { name: 'My Applications', href: '/student/applications', current: location.pathname === '/student/applications' },
    { name: 'Admissions', href: '/student/admissions', current: location.pathname === '/student/admissions' },
    { name: 'Job Board', href: '/student/jobs', current: location.pathname === '/student/jobs' },
    { name: 'My Documents', href: '/student/documents', current: location.pathname === '/student/documents' },
  ];

  const unreadNotifications = notifications.filter(n => !n.isRead).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="drawer lg:drawer-open">
        <input id="my-drawer-2" type="checkbox" className="drawer-toggle" />
        <div className="drawer-content flex flex-col">
          {/* Header */}
          <header className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <label htmlFor="my-drawer-2" className="btn btn-ghost drawer-button lg:hidden">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </label>
                  <h1 className="text-xl font-semibold text-gray-900 ml-2">Student Portal</h1>
                </div>
                <div className="flex items-center space-x-4">
                  {/* Notifications */}
                  <div className="dropdown dropdown-end">
                    <div tabIndex={0} role="button" className="btn btn-ghost btn-circle">
                      <div className="indicator">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM10.24 8.56a5.97 5.97 0 01-3.78-1.53A6 6 0 018 3c1.78 0 3.44.77 4.59 2.06a6 6 0 015.85 0A6 6 0 0120 3a6 6 0 011.54 4.03 5.97 5.97 0 01-3.78 1.53M12 14l-3-3m0 0l3-3m-3 3h6" />
                        </svg>
                        {unreadNotifications > 0 && (
                          <span className="badge badge-xs badge-primary indicator-item">
                            {unreadNotifications}
                          </span>
                        )}
                      </div>
                    </div>
                    <div tabIndex={0} className="mt-3 z-[1] card card-compact dropdown-content w-96 bg-base-100 shadow">
                      <div className="card-body">
                        <span className="font-bold text-lg">Notifications</span>
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <p className="text-gray-500 text-center py-4">No new notifications</p>
                          ) : (
                            notifications.map(notification => (
                              <div 
                                key={notification.id} 
                                className={`p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition-all duration-200 ${
                                  notification.isRead ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
                                }`}
                                onClick={() => handleMarkNotificationAsRead(notification.id)}
                              >
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <p className="font-semibold text-sm text-gray-900">{notification.title}</p>
                                    <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                                    <p className="text-xs text-gray-500 mt-2">
                                      {new Date(notification.createdAt).toLocaleDateString()} at {new Date(notification.createdAt).toLocaleTimeString()}
                                    </p>
                                  </div>
                                  {!notification.isRead && (
                                    <span className="badge badge-primary badge-xs ml-2">New</span>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                        {notifications.length > 0 && (
                          <div className="card-actions justify-end mt-4">
                            <button 
                              className="btn btn-primary btn-sm"
                              onClick={loadNotifications}
                            >
                              Refresh
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-sm text-gray-700">Welcome, {student?.name}</span>
                  <div className="dropdown dropdown-end">
                    <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
                      <div className="w-8 rounded-full bg-primary text-white flex items-center justify-center">
                        {student?.name?.charAt(0) || 'S'}
                      </div>
                    </div>
                    <ul tabIndex={0} className="mt-3 z-[1] p-2 shadow menu menu-sm dropdown-content bg-base-100 rounded-box w-52">
                      <li><Link to="/student/profile">Profile</Link></li>
                      <li><button onClick={handleLogout}>Logout</button></li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6">
            <Routes>
              <Route path="/" element={<StudentHome student={student} stats={stats} onUpdate={loadStudentData} />} />
              <Route path="/profile" element={<StudentProfile student={student} onUpdate={loadStudentData} />} />
              <Route path="/apply" element={<CourseApplication onApplicationSubmit={loadStudentData} />} />
              <Route path="/applications" element={<Applications onUpdate={loadStudentData} />} />
              <Route path="/admissions" element={<Admissions onUpdate={loadStudentData} />} />
              <Route path="/jobs" element={<JobBoard onUpdate={loadStudentData} />} />
              <Route path="/documents" element={<Documents onUpdate={loadStudentData} />} />
            </Routes>
          </main>
        </div> 
        
        {/* Sidebar */}
        <div className="drawer-side">
          <label htmlFor="my-drawer-2" className="drawer-overlay"></label> 
          <div className="menu p-4 w-80 h-full bg-white border-r">
            {/* Logo */}
            <div className="px-4 py-6 border-b">
              <h2 className="text-2xl font-bold text-gradient bg-gradient-to-r from-primary to-blue-600">
                CareerGuide
              </h2>
              <p className="text-sm text-gray-600 mt-1">Student Portal</p>
            </div>

            {/* Navigation */}
            <ul className="mt-6 space-y-2">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link 
                    to={item.href}
                    className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                      item.current 
                        ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                        : 'text-gray-700 hover:bg-gray-100 hover:text-primary'
                    }`}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Quick Stats */}
            <div className="mt-8 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border">
              <h3 className="font-semibold text-gray-900 mb-3">Quick Stats</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Applications</span>
                  <span className="font-semibold">{stats.applications}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Admissions</span>
                  <span className="font-semibold text-green-600">{stats.admissions}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Jobs Applied</span>
                  <span className="font-semibold text-blue-600">{stats.jobsApplied}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Pending</span>
                  <span className="font-semibold text-yellow-600">{stats.pending}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Unread Notifications</span>
                  <span className="font-semibold text-red-600">{unreadNotifications}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StudentHome = ({ student, stats, onUpdate }) => {
  const { fetchMyApplications, fetchJobs, notifications } = useAuth();
  const [applications, setApplications] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [appsResult, jobsResult] = await Promise.all([
        fetchMyApplications(),
        fetchJobs()
      ]);

      if (appsResult.success) {
        setApplications(appsResult.applications.slice(0, 5));
      }

      if (jobsResult.success) {
        const jobs = jobsResult.jobs || [];
        const studentSkills = student?.skills || [];
        
        const scoredJobs = jobs.map(job => {
          let matchScore = 0;
          if (studentSkills.length > 0 && job.requiredSkills) {
            const matches = studentSkills.filter(skill => 
              job.requiredSkills.some(reqSkill => 
                reqSkill.toLowerCase().includes(skill.toLowerCase()) || 
                skill.toLowerCase().includes(reqSkill.toLowerCase())
              )
            ).length;
            matchScore = Math.round((matches / job.requiredSkills.length) * 100);
          }
          return { ...job, matchScore };
        }).filter(job => job.matchScore > 30)
          .sort((a, b) => b.matchScore - a.matchScore)
          .slice(0, 3);

        setRecommendedJobs(scoredJobs);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      default:
        return '📢';
    }
  };

  const recentNotifications = notifications.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {student?.name}!</h1>
        <p className="text-gray-600 mt-2">Here's your academic and career overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Applications</p>
              <p className="text-2xl font-bold text-gray-900">{stats.applications}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-green-100 text-green-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Admissions</p>
              <p className="text-2xl font-bold text-gray-900">{stats.admissions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Jobs Applied</p>
              <p className="text-2xl font-bold text-gray-900">{stats.jobsApplied}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Actions */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-4">
            <Link to="/student/apply" className="flex items-center p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-gray-900">Apply for Courses</p>
                <p className="text-sm text-gray-600">Find and apply to programs</p>
              </div>
            </Link>
            
            <Link to="/student/jobs" className="flex items-center p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200">
              <div className="p-2 bg-green-100 rounded-lg mr-3">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-gray-900">Browse Jobs</p>
                <p className="text-sm text-gray-600">Explore career opportunities</p>
              </div>
            </Link>
            
            <Link to="/student/profile" className="flex items-center p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200">
              <div className="p-2 bg-purple-100 rounded-lg mr-3">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-gray-900">Update Profile</p>
                <p className="text-sm text-gray-600">Manage your information</p>
              </div>
            </Link>
            
            <Link to="/student/documents" className="flex items-center p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200">
              <div className="p-2 bg-orange-100 rounded-lg mr-3">
                <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-gray-900">Upload Documents</p>
                <p className="text-sm text-gray-600">Transcripts & certificates</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity & Notifications */}
        <div className="lg:col-span-2 space-y-8">
          {/* Recent Notifications */}
          {recentNotifications.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Notifications</h3>
                <span className="badge badge-primary">{notifications.filter(n => !n.isRead).length} Unread</span>
              </div>
              <div className="space-y-3">
                {recentNotifications.map((notification, index) => (
                  <div 
                    key={index} 
                    className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                      notification.isRead 
                        ? 'bg-gray-50 border-gray-200' 
                        : 'bg-blue-50 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="text-xl mt-1">{getNotificationIcon(notification.type)}</div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="font-semibold text-sm text-gray-900">{notification.title}</p>
                          {!notification.isRead && (
                            <span className="badge badge-primary badge-xs">New</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(notification.createdAt).toLocaleDateString()} at {new Date(notification.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Applications */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Applications</h3>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="animate-pulse flex space-x-3">
                    <div className="rounded-full bg-gray-200 h-10 w-10"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : applications.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No recent applications</p>
                <Link to="/student/apply" className="btn btn-primary btn-sm mt-3">
                  Start Applying
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app, index) => (
                  <div key={index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${
                        app.status === 'admitted' ? 'bg-green-500' :
                        app.status === 'pending' ? 'bg-yellow-500' :
                        app.status === 'rejected' ? 'bg-red-500' : 'bg-gray-500'
                      }`}></div>
                      <div>
                        <p className="font-medium text-gray-900">{app.courseName}</p>
                        <p className="text-sm text-gray-600">{app.institutionName}</p>
                      </div>
                    </div>
                    <span className={`badge badge-sm ${
                      app.status === 'admitted' ? 'badge-success' :
                      app.status === 'pending' ? 'badge-warning' :
                      app.status === 'rejected' ? 'badge-error' : 'badge-info'
                    }`}>
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Job Recommendations */}
          {recommendedJobs.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recommended Jobs</h3>
                <Link to="/student/jobs" className="text-primary hover:text-primary-focus text-sm font-medium">
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommendedJobs.map((job, index) => (
                  <div key={index} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-gray-900">{job.title}</h4>
                      <span className="badge badge-success badge-sm">{job.matchScore}% Match</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{job.companyName}</p>
                    <p className="text-xs text-gray-500 mb-3">{job.location} • {job.employmentType || job.type}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-primary">{job.salary}</span>
                      <Link to={`/student/jobs`} className="btn btn-primary btn-sm">
                        Apply
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;