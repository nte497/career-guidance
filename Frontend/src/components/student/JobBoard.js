import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const JobBoard = ({ onUpdate }) => {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    location: '',
    type: '',
    category: ''
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const { fetchJobs, applyForJob, fetchStudentProfile } = useAuth();

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    filterJobs();
  }, [jobs, filters]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const result = await fetchJobs();
      
      if (result.success) {
        const jobsWithMatch = await calculateMatchScores(result.jobs || []);
        setJobs(jobsWithMatch);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Failed to load jobs:', error);
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const calculateMatchScores = async (jobs) => {
    try {
      const profileResult = await fetchStudentProfile();
      const studentProfile = profileResult.success ? profileResult.student : {};
      const studentSkills = studentProfile.skills || [];

      return jobs.map(job => {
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
      });
    } catch (error) {
      console.error('Error calculating match scores:', error);
      return jobs;
    }
  };

  const filterJobs = () => {
    let filtered = jobs;

    if (filters.search) {
      filtered = filtered.filter(job => 
        job.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        job.companyName.toLowerCase().includes(filters.search.toLowerCase()) ||
        job.description.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    if (filters.location) {
      filtered = filtered.filter(job => 
        job.location.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    if (filters.type) {
      filtered = filtered.filter(job => job.type === filters.type);
    }

    if (filters.category) {
      filtered = filtered.filter(job => job.category === filters.category);
    }

    setFilteredJobs(filtered);
  };

  const handleApply = async (job) => {
    try {
      const result = await applyForJob(job.id, coverLetter);
      
      if (result.success) {
        toast.success('Application submitted successfully!');
        setShowApplicationModal(false);
        setCoverLetter('');
        setSelectedJob(null);
        await loadJobs();
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to submit application');
    }
  };

  const getEmploymentTypes = () => {
    const types = [...new Set(jobs.map(job => job.employmentType || job.type))];
    return types.filter(type => type);
  };

  const getCategories = () => {
    const categories = [...new Set(jobs.map(job => job.category))];
    return categories.filter(category => category);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
        <span className="ml-2">Loading jobs...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Job Board</h2>
        <p className="text-gray-600">Find and apply to exciting career opportunities</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Search Jobs</span>
            </label>
            <input
              type="text"
              placeholder="Job title, company, or keywords"
              value={filters.search}
              onChange={(e) => setFilters(prev => ({...prev, search: e.target.value}))}
              className="input input-bordered"
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Location</span>
            </label>
            <input
              type="text"
              placeholder="City or remote"
              value={filters.location}
              onChange={(e) => setFilters(prev => ({...prev, location: e.target.value}))}
              className="input input-bordered"
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Job Type</span>
            </label>
            <select
              className="select select-bordered"
              value={filters.type}
              onChange={(e) => setFilters(prev => ({...prev, type: e.target.value}))}
            >
              <option value="">All Types</option>
              {getEmploymentTypes().map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Category</span>
            </label>
            <select
              className="select select-bordered"
              value={filters.category}
              onChange={(e) => setFilters(prev => ({...prev, category: e.target.value}))}
            >
              <option value="">All Categories</option>
              {getCategories().map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Actions</span>
            </label>
            <button 
              className="btn btn-outline"
              onClick={() => setFilters({ search: '', location: '', type: '', category: '' })}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredJobs.map((job, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-shadow">
            <div className="p-6">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{job.title}</h3>
                  <p className="text-gray-600">{job.companyName}</p>
                </div>
                <span className={`badge ${
                  job.matchScore >= 80 ? 'badge-success' :
                  job.matchScore >= 60 ? 'badge-warning' : 'badge-error'
                }`}>
                  {job.matchScore}% Match
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {job.location}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {job.employmentType || job.type}
                </div>
                {job.salary && (
                  <div className="flex items-center text-sm text-gray-600">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                    {job.salary}
                  </div>
                )}
              </div>

              <p className="text-sm text-gray-700 mb-4 line-clamp-3">
                {job.description}
              </p>

              <div className="flex flex-wrap gap-1 mb-4">
                {job.requiredSkills?.slice(0, 4).map((skill, idx) => (
                  <span key={idx} className="badge badge-outline badge-sm">
                    {skill}
                  </span>
                ))}
                {job.requiredSkills?.length > 4 && (
                  <span className="badge badge-ghost badge-sm">
                    +{job.requiredSkills.length - 4}
                  </span>
                )}
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">
                  Posted {new Date(job.postedAt?.toDate?.() || job.postedAt).toLocaleDateString()}
                </span>
                <div className="flex gap-2">
                  <button 
                    className="btn btn-sm btn-outline"
                    onClick={() => setSelectedJob(job)}
                  >
                    View Details
                  </button>
                  <button 
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      setSelectedJob(job);
                      setShowApplicationModal(true);
                    }}
                    disabled={job.status === 'closed'}
                  >
                    {job.status === 'closed' ? 'Closed' : 'Apply'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredJobs.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-gray-500 text-lg mb-2">No jobs found</p>
          <p className="text-gray-400 text-sm">
            {jobs.length === 0 
              ? "No jobs are currently available. Please check back later." 
              : "Try adjusting your filters to see more jobs."}
          </p>
        </div>
      )}

      {/* Job Detail Modal */}
      {selectedJob && (
        <div className="modal modal-open">
          <div className="modal-box max-w-4xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg mb-4">{selectedJob.title}</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="font-semibold text-lg mb-2">Job Details</h4>
                <div className="space-y-2">
                  <p><strong>Company:</strong> {selectedJob.companyName}</p>
                  <p><strong>Location:</strong> {selectedJob.location}</p>
                  <p><strong>Type:</strong> {selectedJob.employmentType || selectedJob.type}</p>
                  <p><strong>Salary:</strong> {selectedJob.salary || 'Not specified'}</p>
                  <p><strong>Posted:</strong> {new Date(selectedJob.postedAt?.toDate?.() || selectedJob.postedAt).toLocaleDateString()}</p>
                  <p><strong>Match Score:</strong> 
                    <span className={`badge ml-2 ${
                      selectedJob.matchScore >= 80 ? 'badge-success' :
                      selectedJob.matchScore >= 60 ? 'badge-warning' : 'badge-error'
                    }`}>
                      {selectedJob.matchScore}%
                    </span>
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-lg mb-2">Required Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedJob.requiredSkills?.map((skill, index) => (
                    <span key={index} className="badge badge-primary">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-lg mb-2">Job Description</h4>
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.description}</p>
              </div>
            </div>

            {selectedJob.requirements && (
              <div className="mb-6">
                <h4 className="font-semibold text-lg mb-2">Requirements</h4>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.requirements}</p>
                </div>
              </div>
            )}

            {selectedJob.responsibilities && (
              <div className="mb-6">
                <h4 className="font-semibold text-lg mb-2">Responsibilities</h4>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.responsibilities}</p>
                </div>
              </div>
            )}

            <div className="modal-action">
              <button 
                className="btn btn-primary"
                onClick={() => setShowApplicationModal(true)}
                disabled={selectedJob.status === 'closed'}
              >
                {selectedJob.status === 'closed' ? 'Applications Closed' : 'Apply Now'}
              </button>
              <button className="btn" onClick={() => setSelectedJob(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Application Modal */}
      {showApplicationModal && selectedJob && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">
              Apply for {selectedJob.title}
            </h3>
            
            <div className="form-control mb-4">
              <label className="label">
                <span className="label-text">Cover Letter (Optional)</span>
              </label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="textarea textarea-bordered"
                placeholder="Tell the employer why you're interested in this position and why you'd be a good fit..."
                rows="6"
              />
            </div>

            <div className="alert alert-info mb-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm">Your profile information and skills will be shared with the employer.</p>
                <p className="text-xs mt-1">Match Score: <strong>{selectedJob.matchScore}%</strong></p>
              </div>
            </div>

            <div className="modal-action">
              <button 
                className="btn btn-primary"
                onClick={() => handleApply(selectedJob)}
              >
                Submit Application
              </button>
              <button 
                className="btn"
                onClick={() => {
                  setShowApplicationModal(false);
                  setCoverLetter('');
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

export default JobBoard;