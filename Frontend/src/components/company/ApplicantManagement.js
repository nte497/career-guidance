import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const ApplicantManagement = ({ onUpdate }) => {
  const [applicants, setApplicants] = useState([]);
  const [filteredApplicants, setFilteredApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    minMatchScore: 70,
    job: '',
    status: 'all'
  });
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [interviewDetails, setInterviewDetails] = useState({
    date: '',
    time: '',
    location: '',
    notes: ''
  });
  const { fetchCompanyApplicants, updateApplicantStatus, updateJobStatus } = useAuth();

  useEffect(() => {
    loadApplicants();
  }, []);

  useEffect(() => {
    filterApplicants();
  }, [applicants, filters]);

  const loadApplicants = async () => {
    try {
      setLoading(true);
      console.log('Loading applicants...');
      const result = await fetchCompanyApplicants();
      
      if (result.success) {
        console.log('Applicants loaded successfully:', result.applicants);
        // Ensure all applicants have match scores
        const applicantsWithScores = result.applicants.map(applicant => ({
          ...applicant,
          matchScore: applicant.matchScore || calculateFallbackMatchScore(applicant)
        }));
        setApplicants(applicantsWithScores);
      } else {
        console.error('Failed to load applicants:', result.message);
        toast.error(result.message || 'Failed to load applicants');
      }
    } catch (error) {
      console.error('Error loading applicants:', error);
      toast.error('Failed to load applicants. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Fallback match score calculation if none exists
  const calculateFallbackMatchScore = (applicant) => {
    let score = 50; // Base score
    
    // Add points for education
    if (applicant.studentProfile?.academicHistory?.length > 0) {
      score += 20;
    }
    
    // Add points for work experience
    if (applicant.studentProfile?.workExperience?.length > 0) {
      score += 15;
    }
    
    // Add points for skills
    if (applicant.studentProfile?.skills?.length > 0) {
      score += 15;
    }
    
    return Math.min(score, 95);
  };

  const filterApplicants = () => {
    let filtered = applicants;

    // Filter by match score
    filtered = filtered.filter(app => (app.matchScore || 0) >= filters.minMatchScore);

    // Filter by job
    if (filters.job) {
      filtered = filtered.filter(app => app.jobId === filters.job);
    }

    // Filter by status
    if (filters.status !== 'all') {
      filtered = filtered.filter(app => app.status === filters.status);
    }

    setFilteredApplicants(filtered);
  };

  const handleScheduleInterview = async (applicant) => {
    if (!interviewDetails.date || !interviewDetails.time) {
      toast.error('Please provide interview date and time');
      return;
    }

    try {
      const interviewDateTime = new Date(`${interviewDetails.date}T${interviewDetails.time}`);
      
      const result = await updateApplicantStatus(
        applicant.id, 
        'interview', 
        interviewDateTime.toISOString(),
        interviewDetails.location,
        interviewDetails.notes
      );

      if (result.success) {
        toast.success('Interview scheduled successfully!');
        setShowInterviewModal(false);
        setInterviewDetails({ date: '', time: '', location: '', notes: '' });
        setSelectedApplicant(null);
        await loadApplicants();
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to schedule interview');
    }
  };

  const handleQuickAction = async (applicant, status, message) => {
    try {
      const result = await updateApplicantStatus(applicant.id, status);
      
      if (result.success) {
        toast.success(message);
        await loadApplicants();
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(`Failed to ${status} applicant`);
    }
  };

  const handleCloseJob = async (jobId) => {
    if (window.confirm('Are you sure you want to close this job? All applicants will be notified.')) {
      try {
        const result = await updateJobStatus(jobId, 'closed');
        
        if (result.success) {
          toast.success('Job closed successfully! Applicants have been notified.');
          await loadApplicants();
          if (onUpdate) onUpdate();
        } else {
          toast.error(result.message);
        }
      } catch (error) {
        toast.error('Failed to close job');
      }
    }
  };

  const getJobsList = () => {
    const jobs = applicants.reduce((unique, app) => {
      if (app.jobId && !unique.find(j => j.id === app.jobId)) {
        unique.push({
          id: app.jobId,
          title: app.jobTitle
        });
      }
      return unique;
    }, []);
    return jobs;
  };

  // Safe date formatting
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      // Handle Firestore timestamps
      if (dateString.toDate) {
        return dateString.toDate().toLocaleDateString();
      }
      // Handle string dates
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? 'Not specified' : date.toLocaleDateString();
    } catch (error) {
      return 'Not specified';
    }
  };

  const stats = {
    total: applicants.length,
    qualified: applicants.filter(app => (app.matchScore || 0) >= 70).length,
    highMatch: applicants.filter(app => (app.matchScore || 0) >= 85).length,
    pending: applicants.filter(app => app.status === 'pending').length,
    interview: applicants.filter(app => app.status === 'interview').length,
    offer: applicants.filter(app => app.status === 'offer').length,
    hired: applicants.filter(app => app.status === 'hired').length
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
        <span className="ml-2">Loading applicants...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Applicant Management</h2>
        <p className="text-gray-600">Review and manage job applicants</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          <div className="text-sm text-gray-600">Total</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{stats.qualified}</div>
          <div className="text-sm text-gray-600">Qualified</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-purple-600">{stats.highMatch}</div>
          <div className="text-sm text-gray-600">High Match</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
          <div className="text-sm text-gray-600">Pending</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-yellow-600">{stats.interview}</div>
          <div className="text-sm text-gray-600">Interview</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-teal-600">{stats.hired}</div>
          <div className="text-sm text-gray-600">Hired</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Minimum Match Score</span>
            </label>
            <select
              className="select select-bordered"
              value={filters.minMatchScore}
              onChange={(e) => setFilters(prev => ({...prev, minMatchScore: parseInt(e.target.value)}))}
            >
              <option value={60}>60%+</option>
              <option value={70}>70%+</option>
              <option value={80}>80%+</option>
              <option value={90}>90%+</option>
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Job Position</span>
            </label>
            <select
              className="select select-bordered"
              value={filters.job}
              onChange={(e) => setFilters(prev => ({...prev, job: e.target.value}))}
            >
              <option value="">All Jobs</option>
              {getJobsList().map(job => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Status</span>
            </label>
            <select
              className="select select-bordered"
              value={filters.status}
              onChange={(e) => setFilters(prev => ({...prev, status: e.target.value}))}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Actions</span>
            </label>
            <button 
              className="btn btn-outline"
              onClick={() => setFilters({
                minMatchScore: 70,
                job: '',
                status: 'all'
              })}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Applicants Table */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">
            Qualified Applicants ({filteredApplicants.length})
          </h3>
          <div className="flex gap-2">
            <button 
              className="btn btn-sm btn-outline"
              onClick={loadApplicants}
            >
              Refresh
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Job Position</th>
                <th>Match Score</th>
                <th>Education</th>
                <th>Experience</th>
                <th>Skills</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.map((applicant, index) => (
                <tr key={index} className="hover">
                  <td>
                    <div>
                      <div className="font-bold">{applicant.studentName}</div>
                      <div className="text-sm text-gray-500">{applicant.studentEmail}</div>
                    </div>
                  </td>
                  <td>
                    <div>
                      <div className="font-medium">{applicant.jobTitle}</div>
                      <div className="text-sm text-gray-500">{applicant.jobLocation || 'Remote'}</div>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className={`badge ${
                        (applicant.matchScore || 0) >= 85 ? 'badge-success' :
                        (applicant.matchScore || 0) >= 70 ? 'badge-warning' : 'badge-error'
                      }`}>
                        {applicant.matchScore || calculateFallbackMatchScore(applicant)}%
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="max-w-xs">
                      {applicant.studentProfile?.academicHistory?.slice(0, 1).map((edu, idx) => (
                        <div key={idx} className="text-sm">
                          {edu.qualification} {edu.grade && `(${edu.grade})`}
                        </div>
                      )) || 'No education info'}
                    </div>
                  </td>
                  <td>
                    <div className="text-sm">
                      {applicant.studentProfile?.workExperience?.length || 0} positions
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {applicant.studentProfile?.skills?.slice(0, 3).map((skill, idx) => (
                        <span key={idx} className="badge badge-outline badge-sm">
                          {skill}
                        </span>
                      )) || 'No skills listed'}
                      {applicant.studentProfile?.skills?.length > 3 && (
                        <span className="badge badge-ghost badge-sm">
                          +{applicant.studentProfile.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    {formatDate(applicant.appliedAt)}
                  </td>
                  <td>
                    <span className={`badge ${
                      applicant.status === 'hired' ? 'badge-success' :
                      applicant.status === 'offer' ? 'badge-primary' :
                      applicant.status === 'interview' ? 'badge-warning' :
                      applicant.status === 'rejected' ? 'badge-error' :
                      'badge-ghost'
                    }`}>
                      {applicant.status || 'pending'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button 
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedApplicant(applicant)}
                      >
                        View
                      </button>
                      <div className="dropdown dropdown-end">
                        <div tabIndex={0} role="button" className="btn btn-sm btn-primary">
                          Actions
                        </div>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                          <li>
                            <button onClick={() => {
                              setSelectedApplicant(applicant);
                              setShowInterviewModal(true);
                            }}>
                              Schedule Interview
                            </button>
                          </li>
                          <li>
                            <button onClick={() => handleQuickAction(applicant, 'offer', 'Job offer sent successfully!')}>
                              Make Offer
                            </button>
                          </li>
                          <li>
                            <button onClick={() => handleQuickAction(applicant, 'rejected', 'Applicant rejected successfully!')}>
                              Reject
                            </button>
                          </li>
                          <li>
                            <button onClick={() => handleQuickAction(applicant, 'hired', 'Applicant hired successfully!')}>
                              Hire
                            </button>
                          </li>
                          <li>
                            <button onClick={() => handleCloseJob(applicant.jobId)}>
                              Close Job
                            </button>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredApplicants.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg mb-2">No applicants found</p>
              <p className="text-gray-400 text-sm">
                {applicants.length === 0 
                  ? "No applicants have applied to your jobs yet." 
                  : "Try adjusting your filters to see more applicants."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Applicant Detail Modal */}
      {selectedApplicant && (
        <div className="modal modal-open">
          <div className="modal-box max-w-4xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg mb-4">Applicant Details</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Basic Info */}
              <div className="lg:col-span-2">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-lg mb-2">{selectedApplicant.studentName}</h4>
                  <p className="text-gray-600 mb-4">{selectedApplicant.studentEmail}</p>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Applied for:</span>
                      <p>{selectedApplicant.jobTitle}</p>
                    </div>
                    <div>
                      <span className="font-medium">Location:</span>
                      <p>{selectedApplicant.jobLocation || 'Remote'}</p>
                    </div>
                    <div>
                      <span className="font-medium">Match Score:</span>
                      <p>
                        <span className={`badge ${
                          (selectedApplicant.matchScore || 0) >= 85 ? 'badge-success' :
                          (selectedApplicant.matchScore || 0) >= 70 ? 'badge-warning' : 'badge-error'
                        }`}>
                          {selectedApplicant.matchScore || calculateFallbackMatchScore(selectedApplicant)}%
                        </span>
                      </p>
                    </div>
                    <div>
                      <span className="font-medium">Applied:</span>
                      <p>{formatDate(selectedApplicant.appliedAt)}</p>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <p>
                        <span className={`badge ${
                          selectedApplicant.status === 'hired' ? 'badge-success' :
                          selectedApplicant.status === 'offer' ? 'badge-primary' :
                          selectedApplicant.status === 'interview' ? 'badge-warning' :
                          selectedApplicant.status === 'rejected' ? 'badge-error' :
                          'badge-ghost'
                        }`}>
                          {selectedApplicant.status || 'pending'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-2">
                <button 
                  className="btn btn-primary w-full"
                  onClick={() => {
                    setShowInterviewModal(true);
                  }}
                >
                  Schedule Interview
                </button>
                <button 
                  className="btn btn-success w-full"
                  onClick={() => handleQuickAction(selectedApplicant, 'offer', 'Job offer sent successfully!')}
                >
                  Make Offer
                </button>
                <button 
                  className="btn btn-warning w-full"
                  onClick={() => {
                    // Implement request info functionality
                    toast.info('Request info feature coming soon');
                  }}
                >
                  Request Info
                </button>
                <button 
                  className="btn btn-error w-full"
                  onClick={() => handleQuickAction(selectedApplicant, 'rejected', 'Applicant rejected successfully!')}
                >
                  Reject
                </button>
                <button 
                  className="btn btn-secondary w-full"
                  onClick={() => handleCloseJob(selectedApplicant.jobId)}
                >
                  Close Job
                </button>
              </div>
            </div>

            {/* Cover Letter */}
            {selectedApplicant.coverLetter && (
              <div className="mb-6">
                <h4 className="font-semibold mb-3">Cover Letter</h4>
                <div className="border rounded-lg p-4 bg-gray-50">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedApplicant.coverLetter}</p>
                </div>
              </div>
            )}

            {/* Education */}
            <div className="mb-6">
              <h4 className="font-semibold mb-3">Education</h4>
              <div className="space-y-3">
                {selectedApplicant.studentProfile?.academicHistory?.length > 0 ? (
                  selectedApplicant.studentProfile.academicHistory.map((edu, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex justify-between">
                        <div>
                          <p className="font-medium">{edu.qualification}</p>
                          <p className="text-sm text-gray-600">{edu.institution}</p>
                          {edu.fieldOfStudy && (
                            <p className="text-sm text-gray-500">Field: {edu.fieldOfStudy}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">
                            {formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Present'}
                          </p>
                          {edu.grade && (
                            <p className="text-sm font-medium">Grade: {edu.grade}</p>
                          )}
                        </div>
                      </div>
                      {edu.description && (
                        <p className="text-sm text-gray-700 mt-2">{edu.description}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No education information provided</p>
                )}
              </div>
            </div>

            {/* Work Experience */}
            <div className="mb-6">
              <h4 className="font-semibold mb-3">Work Experience</h4>
              <div className="space-y-3">
                {selectedApplicant.studentProfile?.workExperience?.length > 0 ? (
                  selectedApplicant.studentProfile.workExperience.map((exp, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex justify-between">
                        <div>
                          <p className="font-medium">{exp.position}</p>
                          <p className="text-sm text-gray-600">{exp.company}</p>
                          <span className="badge badge-outline badge-sm capitalize">
                            {exp.employmentType || 'Full-time'}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">
                            {formatDate(exp.startDate)} - {exp.currentlyWorking ? 'Present' : formatDate(exp.endDate)}
                          </p>
                        </div>
                      </div>
                      {exp.description && (
                        <p className="text-sm text-gray-700 mt-2">{exp.description}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No work experience provided</p>
                )}
              </div>
            </div>

            {/* Skills */}
            <div className="mb-6">
              <h4 className="font-semibold mb-3">Skills</h4>
              <div className="flex flex-wrap gap-2">
                {selectedApplicant.studentProfile?.skills?.length > 0 ? (
                  selectedApplicant.studentProfile.skills.map((skill, index) => (
                    <span key={index} className="badge badge-primary badge-lg">
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500">No skills listed</p>
                )}
              </div>
            </div>

            <div className="modal-action">
              <button className="btn" onClick={() => setSelectedApplicant(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Interview Scheduling Modal */}
      {showInterviewModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">
              Schedule Interview - {selectedApplicant?.studentName}
            </h3>
            
            <div className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Interview Date</span>
                </label>
                <input
                  type="date"
                  value={interviewDetails.date}
                  onChange={(e) => setInterviewDetails(prev => ({...prev, date: e.target.value}))}
                  className="input input-bordered"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Interview Time</span>
                </label>
                <input
                  type="time"
                  value={interviewDetails.time}
                  onChange={(e) => setInterviewDetails(prev => ({...prev, time: e.target.value}))}
                  className="input input-bordered"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Location</span>
                </label>
                <input
                  type="text"
                  value={interviewDetails.location}
                  onChange={(e) => setInterviewDetails(prev => ({...prev, location: e.target.value}))}
                  className="input input-bordered"
                  placeholder="Office location or video call link"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Additional Notes</span>
                </label>
                <textarea
                  value={interviewDetails.notes}
                  onChange={(e) => setInterviewDetails(prev => ({...prev, notes: e.target.value}))}
                  className="textarea textarea-bordered"
                  placeholder="Any special instructions for the candidate..."
                  rows="3"
                />
              </div>
            </div>

            <div className="modal-action">
              <button 
                className="btn btn-primary"
                onClick={() => handleScheduleInterview(selectedApplicant)}
              >
                Schedule Interview
              </button>
              <button 
                className="btn"
                onClick={() => {
                  setShowInterviewModal(false);
                  setInterviewDetails({ date: '', time: '', location: '', notes: '' });
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicantManagement;