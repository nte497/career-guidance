import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const JobManagement = ({ onUpdate }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const { fetchCompanyJobs, fetchJobApplicants } = useAuth();

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const result = await fetchCompanyJobs();
      
      if (result.success) {
        setJobs(result.jobs || []);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleViewApplicants = async (jobId) => {
    try {
      const result = await fetchJobApplicants(jobId);
      if (result.success) {
        setSelectedJob({
          id: jobId,
          applicants: result.applicants || []
        });
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to fetch applicants');
    }
  };

  const updateJobStatus = async (jobId, status) => {
    try {
      // This would call an API to update job status
      toast.info('Job status update feature would be implemented with backend API');
    } catch (error) {
      toast.error('Failed to update job status');
    }
  };

  const stats = {
    total: jobs.length,
    active: jobs.filter(job => job.status === 'active').length,
    closed: jobs.filter(job => job.status === 'closed').length,
    totalApplicants: jobs.reduce((total, job) => total + (job.applications?.length || 0), 0)
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Job Management</h2>
        <p className="text-gray-600">Manage your job postings and view applicants</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          <div className="text-sm text-gray-600">Total Jobs</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          <div className="text-sm text-gray-600">Active Jobs</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-gray-600">{stats.closed}</div>
          <div className="text-sm text-gray-600">Closed Jobs</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-purple-600">{stats.totalApplicants}</div>
          <div className="text-sm text-gray-600">Total Applicants</div>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Job Postings</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Location</th>
                <th>Type</th>
                <th>Applicants</th>
                <th>Posted Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>
                    <div>
                      <div className="font-bold">{job.title}</div>
                      <div className="text-sm text-gray-500">{job.salary}</div>
                    </div>
                  </td>
                  <td>{job.location}</td>
                  <td>
                    <span className="badge badge-outline">{job.type}</span>
                  </td>
                  <td>
                    <span className="badge badge-info">
                      {job.applications?.length || 0}
                    </span>
                  </td>
                  <td>
                    {job.postedAt ? new Date(job.postedAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td>
                    <span className={`badge ${
                      job.status === 'active' ? 'badge-success' : 'badge-warning'
                    }`}>
                      {job.status}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button 
                        className="btn btn-sm btn-outline"
                        onClick={() => handleViewApplicants(job.id)}
                      >
                        View Applicants
                      </button>
                      <button 
                        className="btn btn-sm btn-ghost"
                        onClick={() => updateJobStatus(job.id, job.status === 'active' ? 'closed' : 'active')}
                      >
                        {job.status === 'active' ? 'Close' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {jobs.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg mb-2">No jobs posted yet</p>
              <p className="text-gray-400 text-sm mb-4">Start by posting your first job opportunity</p>
              <button className="btn btn-primary">
                Post Your First Job
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Applicant Modal */}
      {selectedJob && (
        <div className="modal modal-open">
          <div className="modal-box max-w-4xl">
            <h3 className="font-bold text-lg mb-4">
              Applicants for {jobs.find(j => j.id === selectedJob.id)?.title}
            </h3>
            
            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Match Score</th>
                    <th>Education</th>
                    <th>Experience</th>
                    <th>Applied Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedJob.applicants.map((applicant, index) => (
                    <tr key={index}>
                      <td>
                        <div>
                          <div className="font-bold">{applicant.studentName}</div>
                          <div className="text-sm text-gray-500">{applicant.studentEmail}</div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          applicant.matchScore >= 80 ? 'badge-success' :
                          applicant.matchScore >= 60 ? 'badge-warning' : 'badge-error'
                        }`}>
                          {applicant.matchScore || 'N/A'}%
                        </span>
                      </td>
                      <td>
                        {applicant.studentProfile?.academicHistory?.[0]?.qualification || 'N/A'}
                      </td>
                      <td>
                        {applicant.studentProfile?.workExperience?.length || 0} positions
                      </td>
                      <td>
                        {applicant.appliedAt ? new Date(applicant.appliedAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td>
                        <span className="badge badge-warning">Pending</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {selectedJob.applicants.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">No applicants yet</p>
                </div>
              )}
            </div>
            
            <div className="modal-action">
              <button className="btn" onClick={() => setSelectedJob(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobManagement;