import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const PostJob = ({ onJobPosted }) => {
  const [jobData, setJobData] = useState({
    title: '',
    description: '',
    requirements: '',
    responsibilities: '',
    location: '',
    salary: '', // Changed from salaryRange to salary
    type: 'full-time',
    category: 'general',
    applicationDeadline: '',
    requiredQualifications: [],
    requiredSkills: [],
    minExperience: 0,
    employmentType: 'Full-time'
  });
  const [newQualification, setNewQualification] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  
  const { postJob } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (field, value) => {
    setJobData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddQualification = () => {
    if (newQualification.trim() && !jobData.requiredQualifications.includes(newQualification.trim())) {
      setJobData(prev => ({
        ...prev,
        requiredQualifications: [...prev.requiredQualifications, newQualification.trim()]
      }));
      setNewQualification('');
    }
  };

  const handleRemoveQualification = (index) => {
    setJobData(prev => ({
      ...prev,
      requiredQualifications: prev.requiredQualifications.filter((_, i) => i !== index)
    }));
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !jobData.requiredSkills.includes(newSkill.trim())) {
      setJobData(prev => ({
        ...prev,
        requiredSkills: [...prev.requiredSkills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (index) => {
    setJobData(prev => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      
      // Ensure all fields have proper values (no undefined)
      const sanitizedJobData = {
        title: jobData.title || '',
        description: jobData.description || '',
        requirements: jobData.requirements || '',
        responsibilities: jobData.responsibilities || '',
        location: jobData.location || '',
        salary: jobData.salary || 'Negotiable', // Default value if empty
        type: jobData.type || 'full-time',
        category: jobData.category || 'general',
        applicationDeadline: jobData.applicationDeadline || '',
        requiredQualifications: jobData.requiredQualifications || [],
        requiredSkills: jobData.requiredSkills || [],
        minExperience: jobData.minExperience || 0,
        employmentType: jobData.employmentType || 'Full-time'
      };

      // Remove any potential undefined values
      Object.keys(sanitizedJobData).forEach(key => {
        if (sanitizedJobData[key] === undefined) {
          sanitizedJobData[key] = null;
        }
      });

      console.log('Submitting job data:', sanitizedJobData);
      
      const result = await postJob(sanitizedJobData);
      
      if (result.success) {
        toast.success('Job posted successfully!');
        // Reset form
        setJobData({
          title: '',
          description: '',
          requirements: '',
          responsibilities: '',
          location: '',
          salary: '',
          type: 'full-time',
          category: 'general',
          applicationDeadline: '',
          requiredQualifications: [],
          requiredSkills: [],
          minExperience: 0,
          employmentType: 'Full-time'
        });
        
        if (onJobPosted) onJobPosted();
        navigate('/company/jobs');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Post job error:', error);
      toast.error('Failed to post job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Post New Job Opportunity</h2>
        <p className="text-gray-600">Create a new job posting to attract qualified candidates</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-6">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Job Title *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  value={jobData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="e.g., Senior Software Engineer"
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Location *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  value={jobData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  placeholder="e.g., New York, NY or Remote"
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Employment Type *</span>
                </label>
                <select
                  className="select select-bordered"
                  value={jobData.employmentType}
                  onChange={(e) => handleInputChange('employmentType', e.target.value)}
                  required
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Salary (Optional)</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  value={jobData.salary}
                  onChange={(e) => handleInputChange('salary', e.target.value)}
                  placeholder="e.g., $80,000 - $120,000 or Negotiable"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Application Deadline *</span>
                </label>
                <input
                  type="date"
                  className="input input-bordered"
                  value={jobData.applicationDeadline}
                  onChange={(e) => handleInputChange('applicationDeadline', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Minimum Experience (years)</span>
                </label>
                <input
                  type="number"
                  className="input input-bordered"
                  value={jobData.minExperience}
                  onChange={(e) => handleInputChange('minExperience', parseInt(e.target.value) || 0)}
                  min="0"
                  max="50"
                />
              </div>
            </div>

            {/* Job Details */}
            <div className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Job Description *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-32"
                  value={jobData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Describe the role, company culture, and what makes this position unique..."
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Requirements *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-32"
                  value={jobData.requirements}
                  onChange={(e) => handleInputChange('requirements', e.target.value)}
                  placeholder="List the essential requirements and qualifications..."
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Responsibilities</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-32"
                  value={jobData.responsibilities}
                  onChange={(e) => handleInputChange('responsibilities', e.target.value)}
                  placeholder="Outline the key responsibilities and daily tasks..."
                />
              </div>
            </div>
          </div>

          {/* Required Qualifications */}
          <div className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Required Qualifications</h3>
            </div>
            <div className="space-y-2">
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Add a qualification (e.g., Bachelor's Degree in Computer Science)"
                  value={newQualification}
                  onChange={(e) => setNewQualification(e.target.value)}
                  className="input input-bordered flex-1"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddQualification();
                    }
                  }}
                />
                <button 
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddQualification}
                  disabled={!newQualification.trim()}
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {jobData.requiredQualifications.map((qual, index) => (
                  <div key={index} className="badge badge-primary badge-lg gap-2">
                    {qual}
                    <button 
                      type="button"
                      onClick={() => handleRemoveQualification(index)}
                      className="btn btn-xs btn-circle btn-ghost text-white hover:bg-red-500"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {jobData.requiredQualifications.length === 0 && (
                  <p className="text-gray-500 text-sm">No qualifications added yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Required Skills */}
          <div className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Required Skills</h3>
            </div>
            <div className="space-y-2">
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Add a skill (e.g., JavaScript, React, Project Management)"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  className="input input-bordered flex-1"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                />
                <button 
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddSkill}
                  disabled={!newSkill.trim()}
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {jobData.requiredSkills.map((skill, index) => (
                  <div key={index} className="badge badge-primary badge-lg gap-2">
                    {skill}
                    <button 
                      type="button"
                      onClick={() => handleRemoveSkill(index)}
                      className="btn btn-xs btn-circle btn-ghost text-white hover:bg-red-500"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {jobData.requiredSkills.length === 0 && (
                  <p className="text-gray-500 text-sm">No skills added yet</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-8">
            <button 
              type="submit" 
              className="btn btn-primary flex-1"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Posting Job...
                </>
              ) : (
                'Post Job Opportunity'
              )}
            </button>
            <button 
              type="button" 
              className="btn btn-ghost"
              onClick={() => navigate('/company')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostJob;