import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const CompanyProfile = ({ company, onUpdate }) => {
  const [profile, setProfile] = useState({
    name: '',
    contact: '',
    location: '',
    description: '',
    industry: '',
    website: '',
    size: '',
    founded: ''
  });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const { updateCompanyProfile } = useAuth();

  useEffect(() => {
    if (company) {
      setProfile({
        name: company.name || '',
        contact: company.contact || '',
        location: company.location || '',
        description: company.description || '',
        industry: company.industry || '',
        website: company.website || '',
        size: company.size || '',
        founded: company.founded || ''
      });
    }
  }, [company]);

  const handleInputChange = (field, value) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      const result = await updateCompanyProfile(profile);
      
      if (result.success) {
        toast.success('Company profile updated successfully!');
        setEditing(false);
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to update company profile');
    } finally {
      setSaving(false);
    }
  };

  if (!company) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Company Profile</h2>
          <p className="text-gray-600 mt-2">Manage your company information and branding</p>
        </div>
        <button 
          className="btn btn-outline btn-primary"
          onClick={() => setEditing(!editing)}
        >
          {editing ? 'Cancel Editing' : 'Edit Profile'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Main Profile Info - 3 columns */}
        <div className="xl:col-span-3 space-y-6">
          <div className="card">
            <div className="card-body">
              <h3 className="card-title text-lg">Company Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Company Name</span>
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className="input input-bordered"
                      required
                    />
                  ) : (
                    <p className="text-lg font-medium">{profile.name}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Email</span>
                  </label>
                  <p className="text-lg text-gray-700">{company.email}</p>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Contact Number</span>
                  </label>
                  {editing ? (
                    <input
                      type="tel"
                      value={profile.contact}
                      onChange={(e) => handleInputChange('contact', e.target.value)}
                      className="input input-bordered"
                    />
                  ) : (
                    <p className="text-lg">{profile.contact || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Location</span>
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={profile.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                      className="input input-bordered"
                    />
                  ) : (
                    <p className="text-lg">{profile.location || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Industry</span>
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={profile.industry}
                      onChange={(e) => handleInputChange('industry', e.target.value)}
                      className="input input-bordered"
                      placeholder="e.g., Technology, Healthcare, Finance"
                    />
                  ) : (
                    <p className="text-lg">{profile.industry || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Company Size</span>
                  </label>
                  {editing ? (
                    <select
                      value={profile.size}
                      onChange={(e) => handleInputChange('size', e.target.value)}
                      className="select select-bordered"
                    >
                      <option value="">Select Size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="501-1000">501-1000 employees</option>
                      <option value="1000+">1000+ employees</option>
                    </select>
                  ) : (
                    <p className="text-lg">{profile.size || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Website</span>
                  </label>
                  {editing ? (
                    <input
                      type="url"
                      value={profile.website}
                      onChange={(e) => handleInputChange('website', e.target.value)}
                      className="input input-bordered"
                      placeholder="https://example.com"
                    />
                  ) : (
                    <p className="text-lg">
                      {profile.website ? (
                        <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          {profile.website}
                        </a>
                      ) : 'Not provided'}
                    </p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Year Founded</span>
                  </label>
                  {editing ? (
                    <input
                      type="number"
                      value={profile.founded}
                      onChange={(e) => handleInputChange('founded', e.target.value)}
                      className="input input-bordered"
                      min="1900"
                      max={new Date().getFullYear()}
                    />
                  ) : (
                    <p className="text-lg">{profile.founded || 'Not provided'}</p>
                  )}
                </div>
              </div>

              <div className="form-control mt-4">
                <label className="label">
                  <span className="label-text">Company Description</span>
                </label>
                {editing ? (
                  <textarea
                    value={profile.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className="textarea textarea-bordered"
                    rows="4"
                    placeholder="Describe your company, mission, values, and culture..."
                  />
                ) : (
                  <p className="text-gray-700 whitespace-pre-wrap">
                    {profile.description || 'No description provided'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar - 1 column */}
        <div className="space-y-6">
          {/* Account Summary */}
          <div className="card">
            <div className="card-body">
              <h3 className="card-title text-lg">Account Summary</h3>
              <div className="space-y-3 mt-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Member Since</span>
                  <span className="font-medium">
                    {company.createdAt ? new Date(company.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className="badge badge-success">Active</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Jobs Posted</span>
                  <span className="font-medium">{company.jobs?.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Applicants</span>
                  <span className="font-medium">
                    {company.jobs?.reduce((total, job) => total + (job.applications?.length || 0), 0) || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-body">
              <h3 className="card-title text-lg">Quick Actions</h3>
              <div className="space-y-2 mt-4">
                <button className="btn btn-primary btn-sm w-full justify-start">
                  Post New Job
                </button>
                <button className="btn btn-outline btn-sm w-full justify-start">
                  View Applicants
                </button>
                <button className="btn btn-outline btn-sm w-full justify-start">
                  Manage Jobs
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <div className="fixed bottom-6 right-6 bg-white shadow-lg rounded-lg p-4 border">
          <div className="flex gap-3">
            <button 
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
            <button 
              className="btn btn-ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyProfile;