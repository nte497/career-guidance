import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const StudentProfile = ({ student, onUpdate }) => {
  const [profile, setProfile] = useState({
    personalInfo: {},
    academicHistory: [],
    workExperience: [],
    skills: []
  });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const { updateStudentProfile, uploadTranscript, uploadCertificate } = useAuth();

  useEffect(() => {
    if (student) {
      setProfile({
        personalInfo: student.personalInfo || {},
        academicHistory: student.academicHistory || [],
        workExperience: student.workExperience || [],
        skills: student.skills || []
      });
    }
  }, [student]);

  const handleInputChange = (section, field, value) => {
    setProfile(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleArrayChange = (section, index, field, value) => {
    setProfile(prev => ({
      ...prev,
      [section]: prev[section].map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const addArrayItem = (section, template) => {
    setProfile(prev => ({
      ...prev,
      [section]: [...prev[section], template]
    }));
  };

  const removeArrayItem = (section, index) => {
    setProfile(prev => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      const result = await updateStudentProfile(profile);
      
      if (result.success) {
        toast.success('Profile updated successfully!');
        setEditing(false);
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !profile.skills.includes(newSkill.trim())) {
      setProfile(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const handleFileUpload = async (file, type) => {
    try {
      const fileData = {
        url: URL.createObjectURL(file),
        name: file.name,
        uploadedAt: new Date().toISOString(),
        size: file.size,
        type: file.type
      };

      let result;
      if (type === 'transcript') {
        result = await uploadTranscript(fileData);
      } else {
        result = await uploadCertificate({
          ...fileData,
          issuingOrganization: 'Unknown Organization',
          issueDate: new Date().toISOString().split('T')[0]
        });
      }

      if (result.success) {
        toast.success(`${type === 'transcript' ? 'Transcript' : 'Certificate'} uploaded successfully!`);
        if (onUpdate) onUpdate();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(`Failed to upload ${type}`);
    }
  };

  if (!student) {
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
          <h2 className="text-3xl font-bold text-gray-900">Student Profile</h2>
          <p className="text-gray-600 mt-2">Manage your personal and academic information</p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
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
            </>
          ) : (
            <button 
              className="btn btn-outline btn-primary"
              onClick={() => setEditing(!editing)}
            >
              Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Main Content - 3 columns */}
        <div className="xl:col-span-3 space-y-6">
          {/* Personal Information */}
          <div className="card">
            <div className="card-body">
              <h3 className="card-title text-lg">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Full Name</span>
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={profile.personalInfo.name || student.name || ''}
                      onChange={(e) => handleInputChange('personalInfo', 'name', e.target.value)}
                      className="input input-bordered"
                      placeholder="Enter your full name"
                    />
                  ) : (
                    <p className="text-lg font-medium">{profile.personalInfo.name || student.name || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Email</span>
                  </label>
                  <p className="text-lg text-gray-700">{student.email}</p>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Phone Number</span>
                  </label>
                  {editing ? (
                    <input
                      type="tel"
                      value={profile.personalInfo.phone || ''}
                      onChange={(e) => handleInputChange('personalInfo', 'phone', e.target.value)}
                      className="input input-bordered"
                      placeholder="Enter phone number"
                    />
                  ) : (
                    <p className="text-lg">{profile.personalInfo.phone || 'Not provided'}</p>
                  )}
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Location</span>
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={profile.personalInfo.location || ''}
                      onChange={(e) => handleInputChange('personalInfo', 'location', e.target.value)}
                      className="input input-bordered"
                      placeholder="Enter your location"
                    />
                  ) : (
                    <p className="text-lg">{profile.personalInfo.location || 'Not provided'}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Academic History & Work Experience Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Academic History */}
            <div className="card">
              <div className="card-body">
                <div className="flex justify-between items-center">
                  <h3 className="card-title text-lg">Academic History</h3>
                  {editing && (
                    <button 
                      className="btn btn-sm btn-primary"
                      onClick={() => addArrayItem('academicHistory', {
                        institution: '',
                        qualification: '',
                        fieldOfStudy: '',
                        startDate: '',
                        endDate: '',
                        grade: '',
                        description: ''
                      })}
                    >
                      Add Education
                    </button>
                  )}
                </div>
                
                <div className="space-y-4 mt-4">
                  {profile.academicHistory.map((edu, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      {editing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3">
                            <input
                              type="text"
                              placeholder="Institution Name"
                              value={edu.institution}
                              onChange={(e) => handleArrayChange('academicHistory', index, 'institution', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                            <input
                              type="text"
                              placeholder="Qualification/Degree"
                              value={edu.qualification}
                              onChange={(e) => handleArrayChange('academicHistory', index, 'qualification', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                            <input
                              type="text"
                              placeholder="Field of Study"
                              value={edu.fieldOfStudy}
                              onChange={(e) => handleArrayChange('academicHistory', index, 'fieldOfStudy', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                type="text"
                                placeholder="Grade/GPA"
                                value={edu.grade}
                                onChange={(e) => handleArrayChange('academicHistory', index, 'grade', e.target.value)}
                                className="input input-bordered input-sm"
                              />
                              <input
                                type="month"
                                placeholder="Start Date"
                                value={edu.startDate}
                                onChange={(e) => handleArrayChange('academicHistory', index, 'startDate', e.target.value)}
                                className="input input-bordered input-sm"
                              />
                            </div>
                            <input
                              type="month"
                              placeholder="End Date"
                              value={edu.endDate}
                              onChange={(e) => handleArrayChange('academicHistory', index, 'endDate', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                          </div>
                          <textarea
                            placeholder="Description (optional)"
                            value={edu.description}
                            onChange={(e) => handleArrayChange('academicHistory', index, 'description', e.target.value)}
                            className="textarea textarea-bordered w-full textarea-sm"
                            rows="2"
                          />
                          <button 
                            className="btn btn-error btn-sm"
                            onClick={() => removeArrayItem('academicHistory', index)}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-lg">{edu.qualification}</h4>
                            <p className="text-gray-600">{edu.institution}</p>
                            {edu.fieldOfStudy && (
                              <p className="text-sm text-gray-500">Field: {edu.fieldOfStudy}</p>
                            )}
                            {edu.description && (
                              <p className="text-sm text-gray-700 mt-2">{edu.description}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-500">
                              {edu.startDate} - {edu.endDate || 'Present'}
                            </p>
                            {edu.grade && (
                              <span className="badge badge-primary badge-lg mt-1">{edu.grade}</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {profile.academicHistory.length === 0 && !editing && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="text-gray-500">No academic history added</p>
                      <p className="text-sm text-gray-400 mt-1">Add your educational background</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Work Experience */}
            <div className="card">
              <div className="card-body">
                <div className="flex justify-between items-center">
                  <h3 className="card-title text-lg">Work Experience</h3>
                  {editing && (
                    <button 
                      className="btn btn-sm btn-primary"
                      onClick={() => addArrayItem('workExperience', {
                        company: '',
                        position: '',
                        employmentType: 'full-time',
                        startDate: '',
                        endDate: '',
                        description: '',
                        currentlyWorking: false
                      })}
                    >
                      Add Experience
                    </button>
                  )}
                </div>
                
                <div className="space-y-4 mt-4">
                  {profile.workExperience.map((exp, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      {editing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3">
                            <input
                              type="text"
                              placeholder="Company Name"
                              value={exp.company}
                              onChange={(e) => handleArrayChange('workExperience', index, 'company', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                            <input
                              type="text"
                              placeholder="Position"
                              value={exp.position}
                              onChange={(e) => handleArrayChange('workExperience', index, 'position', e.target.value)}
                              className="input input-bordered input-sm"
                            />
                            <select
                              value={exp.employmentType}
                              onChange={(e) => handleArrayChange('workExperience', index, 'employmentType', e.target.value)}
                              className="select select-bordered select-sm"
                            >
                              <option value="full-time">Full Time</option>
                              <option value="part-time">Part Time</option>
                              <option value="contract">Contract</option>
                              <option value="internship">Internship</option>
                              <option value="freelance">Freelance</option>
                            </select>
                            <div className="form-control">
                              <label className="label cursor-pointer justify-start gap-2">
                                <input
                                  type="checkbox"
                                  checked={exp.currentlyWorking}
                                  onChange={(e) => handleArrayChange('workExperience', index, 'currentlyWorking', e.target.checked)}
                                  className="checkbox checkbox-sm"
                                />
                                <span className="label-text">Currently working here</span>
                              </label>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                type="month"
                                placeholder="Start Date"
                                value={exp.startDate}
                                onChange={(e) => handleArrayChange('workExperience', index, 'startDate', e.target.value)}
                                className="input input-bordered input-sm"
                              />
                              <input
                                type="month"
                                placeholder="End Date"
                                value={exp.endDate}
                                onChange={(e) => handleArrayChange('workExperience', index, 'endDate', e.target.value)}
                                className="input input-bordered input-sm"
                                disabled={exp.currentlyWorking}
                              />
                            </div>
                          </div>
                          <textarea
                            placeholder="Description of responsibilities and achievements"
                            value={exp.description}
                            onChange={(e) => handleArrayChange('workExperience', index, 'description', e.target.value)}
                            className="textarea textarea-bordered w-full textarea-sm"
                            rows="3"
                          />
                          <button 
                            className="btn btn-error btn-sm"
                            onClick={() => removeArrayItem('workExperience', index)}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold text-lg">{exp.position}</h4>
                              <p className="text-gray-600">{exp.company}</p>
                              <span className="badge badge-outline badge-sm mt-1 capitalize">
                                {exp.employmentType}
                              </span>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-500">
                                {exp.startDate} - {exp.currentlyWorking ? 'Present' : exp.endDate}
                              </p>
                            </div>
                          </div>
                          {exp.description && (
                            <p className="text-sm text-gray-700 mt-2">{exp.description}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {profile.workExperience.length === 0 && !editing && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="text-gray-500">No work experience added</p>
                      <p className="text-sm text-gray-400 mt-1">Add your professional experience</p>
                    </div>
                  )}
                </div>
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
                    {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className="badge badge-success">Active</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Applications</span>
                  <span className="font-medium">{student.applications?.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Documents</span>
                  <span className="font-medium">
                    {(student.transcripts?.length || 0) + (student.certificates?.length || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="card">
            <div className="card-body">
              <h3 className="card-title text-lg">Skills</h3>
              {editing ? (
                <div className="mt-4">
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      placeholder="Add a skill"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      className="input input-bordered input-sm flex-1"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSkill();
                        }
                      }}
                    />
                    <button 
                      className="btn btn-primary btn-sm"
                      onClick={handleAddSkill}
                      disabled={!newSkill.trim()}
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, index) => (
                      <div key={index} className="badge badge-primary badge-lg gap-2">
                        {skill}
                        <button 
                          onClick={() => removeArrayItem('skills', index)}
                          className="btn btn-xs btn-circle btn-ghost text-white hover:bg-red-500"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {profile.skills.length === 0 && (
                      <p className="text-gray-500 text-sm">No skills added yet</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 mt-4">
                  {profile.skills.map((skill, index) => (
                    <span key={index} className="badge badge-primary badge-lg">
                      {skill}
                    </span>
                  ))}
                  {profile.skills.length === 0 && (
                    <p className="text-gray-500 text-sm">No skills added</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Document Upload */}
          {editing && (
            <div className="card">
              <div className="card-body">
                <h3 className="card-title text-lg">Upload Documents</h3>
                <div className="space-y-4 mt-4">
                  <div>
                    <label className="label">
                      <span className="label-text">Academic Transcript</span>
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.png"
                      onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], 'transcript')}
                      className="file-input file-input-bordered file-input-sm w-full"
                    />
                    <p className="text-xs text-gray-500 mt-1">Upload your academic transcripts</p>
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Certificates</span>
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.png"
                      onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], 'certificate')}
                      className="file-input file-input-bordered file-input-sm w-full"
                    />
                    <p className="text-xs text-gray-500 mt-1">Upload certificates and achievements</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Current Documents */}
          {(student.transcripts?.length > 0 || student.certificates?.length > 0) && (
            <div className="card">
              <div className="card-body">
                <h3 className="card-title text-lg">Your Documents</h3>
                <div className="space-y-3 mt-4">
                  {student.transcripts?.map((transcript, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <p className="font-medium text-sm">{transcript.name}</p>
                        <p className="text-xs text-gray-500">Transcript • {new Date(transcript.uploadedAt).toLocaleDateString()}</p>
                      </div>
                      <a 
                        href={transcript.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        View
                      </a>
                    </div>
                  ))}
                  {student.certificates?.map((certificate, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <p className="font-medium text-sm">{certificate.name}</p>
                        <p className="text-xs text-gray-500">Certificate • {new Date(certificate.uploadedAt).toLocaleDateString()}</p>
                      </div>
                      <a 
                        href={certificate.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        View
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;