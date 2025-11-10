import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

// Company Components
import CompanyProfile from '../components/company/CompanyProfile';
import PostJob from '../components/company/PostJob';
import JobManagement from '../components/company/JobManagement';
import ApplicantManagement from '../components/company/ApplicantManagement';

const CompanyDashboard = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplicants: 0,
    qualifiedApplicants: 0,
    interviewsScheduled: 0,
    offersSent: 0
  });
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { 
    fetchCompanyProfile, 
    fetchCompanyJobs,
    fetchNotifications,
    markNotificationAsRead,
    logout,
    user 
  } = useAuth();

  useEffect(() => {
    loadCompanyData();
    loadNotifications();
  }, []);

  const loadCompanyData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading company data...');
      
      const [profileResult, jobsResult] = await Promise.all([
        fetchCompanyProfile(),
        fetchCompanyJobs()
      ]);

      console.log('🏢 Company profile result:', profileResult);
      console.log('💼 Company jobs result:', jobsResult);

      if (profileResult.success) {
        setCompany(profileResult.company);
      } else {
        console.error('❌ Failed to fetch company profile:', profileResult.message);
        toast.error('Failed to load company profile');
      }

      if (jobsResult.success) {
        const jobs = jobsResult.jobs || [];
        console.log(`📊 Found ${jobs.length} jobs for company`);
        
        const totalApplicants = jobs.reduce((total, job) => total + (job.applications?.length || 0), 0);
        const qualifiedApplicants = jobs.reduce((total, job) => {
          const qualified = job.applications?.filter(app => app.matchScore >= 70).length || 0;
          return total + qualified;
        }, 0);

        const interviewsScheduled = jobs.reduce((total, job) => {
          const interviews = job.applications?.filter(app => app.status === 'interview').length || 0;
          return total + interviews;
        }, 0);

        const offersSent = jobs.reduce((total, job) => {
          const offers = job.applications?.filter(app => app.status === 'offer').length || 0;
          return total + offers;
        }, 0);

        setStats({
          totalJobs: jobs.length,
          activeJobs: jobs.filter(job => job.status === 'active').length,
          totalApplicants,
          qualifiedApplicants,
          interviewsScheduled,
          offersSent
        });

        // Generate notifications
        generateNotifications(jobs);
      } else {
        console.error('❌ Failed to fetch company jobs:', jobsResult.message);
      }
      
    } catch (error) {
      console.error('❌ Failed to load company data:', error);
      toast.error('Failed to load company data');
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const result = await fetchNotifications();
      if (result.success) {
        setNotifications(result.notifications);
        setUnreadNotifications(result.notifications.filter(n => !n.isRead).length);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const handleMarkNotificationAsRead = async (notificationId) => {
    try {
      const result = await markNotificationAsRead(notificationId);
      if (result.success) {
        setNotifications(prev => 
          prev.map(notif => 
            notif.id === notificationId ? { ...notif, isRead: true } : notif
          )
        );
        setUnreadNotifications(prev => prev - 1);
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const generateNotifications = (jobs = []) => {
    const newNotifications = [];

    jobs.forEach(job => {
      const recentApplicants = job.applications?.filter(app => {
        const appliedDate = new Date(app.appliedAt);
        const today = new Date();
        const diffTime = Math.abs(today - appliedDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 1; // Notifications for applications from last 24 hours
      });

      recentApplicants?.forEach(applicant => {
        if (applicant.matchScore >= 80) {
          newNotifications.push({
            id: `high-match-${applicant.id}`,
            type: 'success',
            title: 'High Match Applicant!',
            message: `${applicant.studentName} has ${applicant.matchScore}% match for ${job.title}`,
            timestamp: new Date(),
            read: false,
            link: '/company/applicants'
          });
        }
      });

      // Notification for jobs with many applicants
      if (job.applications?.length >= 10) {
        newNotifications.push({
          id: `popular-job-${job.id}`,
          type: 'info',
          title: 'Popular Job Posting',
          message: `${job.title} has received ${job.applications.length} applications`,
          timestamp: new Date(),
          read: false,
          link: '/company/jobs'
        });
      }
    });

    setNotifications(prev => [...newNotifications, ...prev].slice(0, 10));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navigation = [
    { name: 'Dashboard', href: '/company', current: location.pathname === '/company' },
    { name: 'Post Job', href: '/company/post-job', current: location.pathname === '/company/post-job' },
    { name: 'Job Management', href: '/company/jobs', current: location.pathname === '/company/jobs' },
    { name: 'Applicants', href: '/company/applicants', current: location.pathname === '/company/applicants' },
    { name: 'Company Profile', href: '/company/profile', current: location.pathname === '/company/profile' },
  ];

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
                  <h1 className="text-xl font-semibold text-gray-900 ml-2">Company Portal</h1>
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
                                className={`p-3 rounded-lg border cursor-pointer hover:bg-gray-50 ${
                                  notification.read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
                                }`}
                                onClick={() => handleMarkNotificationAsRead(notification.id)}
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-semibold text-sm">{notification.title}</p>
                                    <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                                  </div>
                                  {!notification.read && (
                                    <span className="badge badge-primary badge-xs"></span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500 mt-2">
                                  {new Date(notification.timestamp).toLocaleDateString()}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                        <div className="card-actions justify-end mt-4">
                          <Link to="/company/applicants" className="btn btn-primary btn-sm">
                            View All
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  <span className="text-sm text-gray-700">Welcome, {company?.name || user?.companyName || 'Company'}</span>
                  <div className="dropdown dropdown-end">
                    <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
                      <div className="w-8 rounded-full bg-primary text-white flex items-center justify-center">
                        {company?.name?.charAt(0) || user?.companyName?.charAt(0) || 'C'}
                      </div>
                    </div>
                    <ul tabIndex={0} className="mt-3 z-[1] p-2 shadow menu menu-sm dropdown-content bg-base-100 rounded-box w-52">
                      <li><Link to="/company/profile">Profile</Link></li>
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
              <Route path="/" element={<CompanyHome company={company} stats={stats} onUpdate={loadCompanyData} />} />
              <Route path="/profile" element={<CompanyProfile company={company} onUpdate={loadCompanyData} />} />
              <Route path="/post-job" element={<PostJob onJobPosted={loadCompanyData} />} />
              <Route path="/jobs" element={<JobManagement onUpdate={loadCompanyData} />} />
              <Route path="/applicants" element={<ApplicantManagement onUpdate={loadCompanyData} />} />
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
              <p className="text-sm text-gray-600 mt-1">Company Portal</p>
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
                  <span className="text-gray-600">Active Jobs</span>
                  <span className="font-semibold">{stats.activeJobs}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Applicants</span>
                  <span className="font-semibold text-blue-600">{stats.totalApplicants}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Qualified</span>
                  <span className="font-semibold text-green-600">{stats.qualifiedApplicants}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Interviews</span>
                  <span className="font-semibold text-yellow-600">{stats.interviewsScheduled}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Offers Sent</span>
                  <span className="font-semibold text-purple-600">{stats.offersSent}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Match Rate</span>
                  <span className="font-semibold text-teal-600">
                    {stats.totalApplicants > 0 ? Math.round((stats.qualifiedApplicants / stats.totalApplicants) * 100) : 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CompanyHome = ({ company, stats, onUpdate }) => {
  const { fetchCompanyJobs } = useAuth();
  const [recentJobs, setRecentJobs] = useState([]);
  const [topApplicants, setTopApplicants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const jobsResult = await fetchCompanyJobs();

      if (jobsResult.success) {
        const jobs = jobsResult.jobs || [];
        setRecentJobs(jobs.slice(0, 5));

        // Get top applicants across all jobs
        const allApplicants = jobs.flatMap(job => 
          (job.applications || []).map(app => ({
            ...app,
            jobTitle: job.title,
            jobId: job.id
          }))
        );

        const sortedApplicants = allApplicants
          .filter(app => app.matchScore >= 70)
          .sort((a, b) => b.matchScore - a.matchScore)
          .slice(0, 5);

        setTopApplicants(sortedApplicants);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {company?.name || 'Company'}!</h1>
        <p className="text-gray-600 mt-2">Here's your recruitment overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Jobs</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeJobs}</p>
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
              <p className="text-sm font-medium text-gray-600">Qualified Applicants</p>
              <p className="text-2xl font-bold text-gray-900">{stats.qualifiedApplicants}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Applicants</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalApplicants}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-orange-100 text-orange-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Match Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalApplicants > 0 ? Math.round((stats.qualifiedApplicants / stats.totalApplicants) * 100) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-4">
            <Link to="/company/post-job" className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200 text-center">
              <p className="font-medium text-gray-900">Post New Job</p>
              <p className="text-sm text-gray-600 mt-1">Create job opportunity</p>
            </Link>
            
            <Link to="/company/jobs" className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200 text-center">
              <p className="font-medium text-gray-900">Manage Jobs</p>
              <p className="text-sm text-gray-600 mt-1">View all job postings</p>
            </Link>
            
            <Link to="/company/applicants" className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200 text-center">
              <p className="font-medium text-gray-900">Review Applicants</p>
              <p className="text-sm text-gray-600 mt-1">Qualified candidates</p>
            </Link>
            
            <Link to="/company/profile" className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary hover:bg-blue-50 transition-all duration-200 text-center">
              <p className="font-medium text-gray-900">Update Profile</p>
              <p className="text-sm text-gray-600 mt-1">Company information</p>
            </Link>
          </div>
        </div>

        {/* Recent Job Postings */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Job Postings</h3>
            <Link to="/company/jobs" className="text-primary hover:text-primary-focus text-sm font-medium">
              View All
            </Link>
          </div>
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
          ) : recentJobs.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No job postings yet</p>
              <Link to="/company/post-job" className="btn btn-primary btn-sm mt-3">
                Post Your First Job
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {recentJobs.map((job, index) => (
                <div key={index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      job.status === 'active' ? 'bg-green-500' : 'bg-yellow-500'
                    }`}></div>
                    <div>
                      <p className="font-medium text-gray-900">{job.title}</p>
                      <p className="text-sm text-gray-600">{job.applications?.length || 0} applicants</p>
                    </div>
                  </div>
                  <span className={`badge badge-sm ${
                    job.status === 'active' ? 'badge-success' : 'badge-warning'
                  }`}>
                    {job.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Qualified Applicants */}
        {topApplicants.length > 0 && (
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Top Qualified Applicants</h3>
              <Link to="/company/applicants" className="text-primary hover:text-primary-focus text-sm font-medium">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topApplicants.map((applicant, index) => (
                <div key={index} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold text-gray-900">{applicant.studentName}</h4>
                    <span className="badge badge-success badge-sm">{applicant.matchScore}% Match</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{applicant.jobTitle}</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Education</span>
                      <span className="font-medium">
                        {applicant.studentProfile?.academicHistory?.[0]?.qualification || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Experience</span>
                      <span className="font-medium">
                        {applicant.studentProfile?.workExperience?.length || 0} positions
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Skills</span>
                      <span className="font-medium">
                        {applicant.studentProfile?.skills?.length || 0}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-xs text-gray-500">
                      Applied {new Date(applicant.appliedAt).toLocaleDateString()}
                    </span>
                    <Link to={`/company/applicants?job=${applicant.jobId}`} className="btn btn-primary btn-sm">
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyDashboard;