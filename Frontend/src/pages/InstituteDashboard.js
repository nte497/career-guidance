import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const InstituteDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [applications, setApplications] = useState([]);
  const [institution, setInstitution] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [admissionData, setAdmissionData] = useState({
    courseId: '',
    admittedStudents: [],
    waitlistedStudents: []
  });
  const [newCourse, setNewCourse] = useState({
    name: '',
    faculty: '',
    duration: '',
    requirements: '',
    description: '',
    capacity: '',
    requiredSubjects: []
  });
  const [stats, setStats] = useState({
    totalApplications: 0,
    pendingApplications: 0,
    admittedStudents: 0,
    totalCourses: 0
  });

  const { user, fetchInstitutionApplications, processAdmissions, fetchInstitutionProfile, addInstitutionCourse } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [appsResult, profileResult] = await Promise.all([
        fetchInstitutionApplications(),
        fetchInstitutionProfile()
      ]);

      if (appsResult.success) {
        setApplications(appsResult.applications);
        calculateStats(appsResult.applications);
      }

      if (profileResult.success) {
        setInstitution(profileResult.institution);
      }
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const calculateStats = (apps) => {
    const totalApplications = apps.length;
    const pendingApplications = apps.filter(app => app.status === 'pending').length;
    const admittedStudents = apps.filter(app => app.status === 'admitted' || app.status === 'accepted').length;
    
    const uniqueCourses = [...new Set(apps.map(app => app.courseId))];
    
    setStats({
      totalApplications,
      pendingApplications,
      admittedStudents,
      totalCourses: uniqueCourses.length
    });
  };

  const handleAdmissionSelect = (studentEmail, listType) => {
    setAdmissionData(prev => {
      const newData = { ...prev };
      
      if (listType === 'admitted') {
        if (newData.admittedStudents.includes(studentEmail)) {
          newData.admittedStudents = newData.admittedStudents.filter(email => email !== studentEmail);
        } else {
          newData.admittedStudents = [...newData.admittedStudents, studentEmail];
          newData.waitlistedStudents = newData.waitlistedStudents.filter(email => email !== studentEmail);
        }
      } else {
        if (newData.waitlistedStudents.includes(studentEmail)) {
          newData.waitlistedStudents = newData.waitlistedStudents.filter(email => email !== studentEmail);
        } else {
          newData.waitlistedStudents = [...newData.waitlistedStudents, studentEmail];
          newData.admittedStudents = newData.admittedStudents.filter(email => email !== studentEmail);
        }
      }
      
      return newData;
    });
  };

  const handleProcessAdmissions = async () => {
    if (!admissionData.courseId) {
      toast.error('Please select a course');
      return;
    }

    try {
      const result = await processAdmissions(admissionData);
      if (result.success) {
        toast.success('Admissions processed successfully!');
        setAdmissionData({
          courseId: '',
          admittedStudents: [],
          waitlistedStudents: []
        });
        loadData();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to process admissions');
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    try {
      const result = await addInstitutionCourse(newCourse);
      if (result.success) {
        toast.success('Course added successfully!');
        setNewCourse({
          name: '',
          faculty: '',
          duration: '',
          requirements: '',
          description: '',
          capacity: '',
          requiredSubjects: []
        });
        setActiveTab('courses');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to add course');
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

  const courseApplications = applications.filter(app => 
    !selectedCourse || app.courseId === selectedCourse
  );

  const availableCourses = [...new Set(applications.map(app => app.courseId))];

  const subjects = [
    'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
    'History', 'Geography', 'Accounting', 'Economics', 'Business Studies',
    'Computer Studies', 'Agriculture', 'Sesotho', 'French', 'Religious Education'
  ];

  const grades = ['A*', 'A', 'B', 'C', 'D', 'E'];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Institution Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Welcome back, {institution?.name || user?.institutionName}
          </p>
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
                <p className="text-sm font-medium text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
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
                <p className="text-sm font-medium text-gray-600">Pending Review</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingApplications}</p>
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
                <p className="text-sm font-medium text-gray-600">Admitted Students</p>
                <p className="text-2xl font-bold text-gray-900">{stats.admittedStudents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Courses</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalCourses}</p>
              </div>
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
            className={`tab tab-lg ${activeTab === 'applications' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('applications')}
          >
            Applications
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'admissions' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('admissions')}
          >
            Process Admissions
          </button>
          <button 
            className={`tab tab-lg ${activeTab === 'courses' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            Manage Courses
          </button>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Applications</h3>
              <div className="space-y-3">
                {applications.slice(0, 5).map((app, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{app.studentName}</p>
                      <p className="text-sm text-gray-600">{app.courseName}</p>
                    </div>
                    <span className={`badge ${
                      app.status === 'admitted' ? 'badge-success' :
                      app.status === 'pending' ? 'badge-warning' :
                      'badge-error'
                    }`}>
                      {app.status}
                    </span>
                  </div>
                ))}
                {applications.length === 0 && (
                  <p className="text-gray-500 text-center py-4">No applications yet</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button 
                  className="btn btn-primary w-full justify-start"
                  onClick={() => setActiveTab('applications')}
                >
                  View All Applications
                </button>
                <button 
                  className="btn btn-outline w-full justify-start"
                  onClick={() => setActiveTab('admissions')}
                >
                  Process Admissions
                </button>
                <button 
                  className="btn btn-outline w-full justify-start"
                  onClick={() => setActiveTab('courses')}
                >
                  Manage Courses
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <div className="bg-white rounded-xl shadow-sm border">
            <div className="p-6 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Student Applications</h2>
                <select 
                  className="select select-bordered"
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                >
                  <option value="">All Courses</option>
                  {availableCourses.map(courseId => {
                    const course = applications.find(app => app.courseId === courseId);
                    return (
                      <option key={courseId} value={courseId}>
                        {course?.courseName} ({applications.filter(app => app.courseId === courseId).length})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Application Score</th>
                    <th>Academic Results</th>
                    <th>Status</th>
                    <th>Applied Date</th>
                  </tr>
                </thead>
                <tbody>
                  {courseApplications.map((app, index) => (
                    <tr key={app.id || index}>
                      <td>
                        <div>
                          <div className="font-bold">{app.studentName}</div>
                          <div className="text-sm text-gray-500">{app.studentEmail}</div>
                        </div>
                      </td>
                      <td>{app.courseName}</td>
                      <td>
                        <span className="badge badge-info">{app.score || 'N/A'}</span>
                      </td>
                      <td>
                        <div className="max-w-xs">
                          {app.academicResults?.slice(0, 3).map((result, idx) => (
                            <div key={idx} className="text-sm">
                              {result.subject}: <span className="font-bold">{result.grade}</span>
                            </div>
                          ))}
                          {app.academicResults?.length > 3 && (
                            <div className="text-sm text-gray-500">
                              +{app.academicResults.length - 3} more subjects
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          app.status === 'admitted' ? 'badge-success' :
                          app.status === 'waitlisted' ? 'badge-warning' :
                          'badge-info'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {courseApplications.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">No applications found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Admissions Tab */}
        {activeTab === 'admissions' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-2xl font-bold mb-6">Process Admissions</h2>
            
            <div className="card bg-base-100 shadow-lg mb-6">
              <div className="card-body">
                <h3 className="card-title">Select Course and Students</h3>
                
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text">Select Course</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={admissionData.courseId}
                    onChange={(e) => setAdmissionData(prev => ({...prev, courseId: e.target.value}))}
                  >
                    <option value="">Choose a course</option>
                    {availableCourses.map(courseId => {
                      const course = applications.find(app => app.courseId === courseId);
                      return (
                        <option key={courseId} value={courseId}>
                          {course?.courseName}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {admissionData.courseId && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-bold mb-3">Admitted Students</h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {applications
                            .filter(app => app.courseId === admissionData.courseId)
                            .sort((a, b) => (b.score || 0) - (a.score || 0))
                            .map((app, index) => (
                              <div key={app.id} className="flex items-center gap-3 p-2 border rounded">
                                <input
                                  type="checkbox"
                                  checked={admissionData.admittedStudents.includes(app.studentEmail)}
                                  onChange={() => handleAdmissionSelect(app.studentEmail, 'admitted')}
                                  className="checkbox checkbox-primary"
                                />
                                <div className="flex-1">
                                  <div className="font-medium">{app.studentName}</div>
                                  <div className="text-sm text-gray-500">Score: {app.score || 'N/A'}</div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold mb-3">Waitlisted Students</h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {applications
                            .filter(app => app.courseId === admissionData.courseId)
                            .sort((a, b) => (b.score || 0) - (a.score || 0))
                            .map((app, index) => (
                              <div key={app.id} className="flex items-center gap-3 p-2 border rounded">
                                <input
                                  type="checkbox"
                                  checked={admissionData.waitlistedStudents.includes(app.studentEmail)}
                                  onChange={() => handleAdmissionSelect(app.studentEmail, 'waitlisted')}
                                  className="checkbox checkbox-warning"
                                />
                                <div className="flex-1">
                                  <div className="font-medium">{app.studentName}</div>
                                  <div className="text-sm text-gray-500">Score: {app.score || 'N/A'}</div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>

                    <div className="stats shadow">
                      <div className="stat">
                        <div className="stat-title">Total Applications</div>
                        <div className="stat-value">
                          {applications.filter(app => app.courseId === admissionData.courseId).length}
                        </div>
                      </div>
                      <div className="stat">
                        <div className="stat-title">Admitted</div>
                        <div className="stat-value text-success">{admissionData.admittedStudents.length}</div>
                      </div>
                      <div className="stat">
                        <div className="stat-title">Waitlisted</div>
                        <div className="stat-value text-warning">{admissionData.waitlistedStudents.length}</div>
                      </div>
                    </div>

                    <button 
                      className="btn btn-primary w-full mt-4"
                      onClick={handleProcessAdmissions}
                      disabled={admissionData.admittedStudents.length === 0}
                    >
                      Process Admissions
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Courses Tab */}
        {activeTab === 'courses' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-2xl font-bold mb-6">Manage Courses</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Add New Course Form */}
              <div className="card bg-base-100 shadow">
                <div className="card-body">
                  <h3 className="card-title">Add New Course</h3>
                  <form onSubmit={handleAddCourse}>
                    <div className="space-y-4">
                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Course Name</span>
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
                          <span className="label-text">Faculty</span>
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
                          <span className="label-text">Duration</span>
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
                          <span className="label-text">Capacity</span>
                        </label>
                        <input
                          type="number"
                          className="input input-bordered"
                          value={newCourse.capacity}
                          onChange={(e) => setNewCourse(prev => ({...prev, capacity: e.target.value}))}
                          required
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Requirements</span>
                        </label>
                        <textarea
                          className="textarea textarea-bordered"
                          value={newCourse.requirements}
                          onChange={(e) => setNewCourse(prev => ({...prev, requirements: e.target.value}))}
                          required
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Description</span>
                        </label>
                        <textarea
                          className="textarea textarea-bordered"
                          value={newCourse.description}
                          onChange={(e) => setNewCourse(prev => ({...prev, description: e.target.value}))}
                          required
                        />
                      </div>

                      {/* Required Subjects */}
                      <div className="form-control">
                        <div className="flex justify-between items-center mb-4">
                          <label className="label">
                            <span className="label-text">Required Subjects</span>
                          </label>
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

                      <button type="submit" className="btn btn-primary w-full">
                        Add Course
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Course List */}
              <div className="card bg-base-100 shadow">
                <div className="card-body">
                  <h3 className="card-title">Existing Courses</h3>
                  <div className="space-y-4">
                    {availableCourses.map((courseId) => {
                      const courseApps = applications.filter(app => app.courseId === courseId);
                      const course = courseApps[0];
                      return (
                        <div key={courseId} className="border rounded-lg p-4">
                          <h4 className="font-bold text-lg">{course?.courseName}</h4>
                          <p className="text-sm text-gray-600">{course?.faculty}</p>
                          <div className="mt-2 flex justify-between items-center">
                            <span className="text-sm">
                              {courseApps.length} applications
                            </span>
                            <span className={`badge ${
                              courseApps.filter(app => app.status === 'admitted').length > 0 ? 'badge-success' : 'badge-warning'
                            }`}>
                              {courseApps.filter(app => app.status === 'admitted').length} admitted
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {availableCourses.length === 0 && (
                      <p className="text-gray-500 text-center py-4">No courses with applications yet</p>
                    )}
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

export default InstituteDashboard;