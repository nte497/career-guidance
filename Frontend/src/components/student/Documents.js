import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const Documents = ({ onUpdate }) => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('transcripts');
  const { fetchStudentProfile, uploadTranscript, uploadCertificate } = useAuth();

  useEffect(() => {
    loadStudentData();
  }, []);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      const result = await fetchStudentProfile();
      
      if (result.success) {
        setStudent(result.student);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file, type) => {
    if (!file) return;

    try {
      setUploading(true);
      
      // Simulate file upload - in real app, you would upload to cloud storage first
      const fileData = {
        url: URL.createObjectURL(file), // Temporary URL for demo
        name: file.name,
        uploadedAt: new Date().toISOString()
      };

      if (type === 'transcript') {
        const result = await uploadTranscript(fileData);
        if (result.success) {
          toast.success('Transcript uploaded successfully!');
        } else {
          toast.error(result.message);
        }
      } else {
        const certificateData = {
          ...fileData,
          issuingOrganization: 'Unknown Organization', // You can add an input for this
          issueDate: new Date().toISOString()
        };
        const result = await uploadCertificate(certificateData);
        if (result.success) {
          toast.success('Certificate uploaded successfully!');
        } else {
          toast.error(result.message);
        }
      }

      if (onUpdate) onUpdate();
      loadStudentData();
    } catch (error) {
      toast.error(`Failed to upload ${type}`);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      // Check file type
      const validTypes = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!validTypes.includes(fileExtension)) {
        toast.error('Please upload a PDF, Word document, or image file');
        return;
      }

      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }

      handleFileUpload(file, type);
    }
  };

  const getFileIcon = (fileName) => {
    if (fileName.includes('.pdf')) return '📄';
    if (fileName.includes('.doc')) return '📝';
    if (fileName.includes('.jpg') || fileName.includes('.png') || fileName.includes('.jpeg')) return '🖼️';
    return '📎';
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Documents</h2>
        <p className="text-gray-600">Manage your academic transcripts and certificates</p>
      </div>

      {/* Upload Section */}
      <div className="card bg-white shadow-sm border mb-6">
        <div className="card-body">
          <h3 className="card-title">Upload New Document</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
              <div className="text-4xl mb-3">📄</div>
              <h4 className="font-semibold mb-2">Upload Transcript</h4>
              <p className="text-sm text-gray-600 mb-3">
                Upload your academic transcripts (PDF, Word, or image files)
              </p>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(e) => handleFileInput(e, 'transcript')}
                className="file-input file-input-bordered file-input-sm w-full max-w-xs"
                disabled={uploading}
              />
              <p className="text-xs text-gray-500 mt-2">Max file size: 5MB</p>
            </div>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
              <div className="text-4xl mb-3">🏆</div>
              <h4 className="font-semibold mb-2">Upload Certificate</h4>
              <p className="text-sm text-gray-600 mb-3">
                Upload your certificates and achievements
              </p>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(e) => handleFileInput(e, 'certificate')}
                className="file-input file-input-bordered file-input-sm w-full max-w-xs"
                disabled={uploading}
              />
              <p className="text-xs text-gray-500 mt-2">Max file size: 5MB</p>
            </div>
          </div>

          {uploading && (
            <div className="mt-4 text-center">
              <div className="loading loading-spinner loading-sm text-primary"></div>
              <span className="text-sm text-gray-600 ml-2">Uploading document...</span>
            </div>
          )}
        </div>
      </div>

      {/* Documents Tabs */}
      <div className="tabs tabs-boxed bg-white p-1 rounded-lg mb-6">
        <button 
          className={`tab tab-lg ${activeTab === 'transcripts' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('transcripts')}
        >
          📄 Transcripts ({student?.transcripts?.length || 0})
        </button>
        <button 
          className={`tab tab-lg ${activeTab === 'certificates' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('certificates')}
        >
          🏆 Certificates ({student?.certificates?.length || 0})
        </button>
      </div>

      {/* Documents List */}
      <div className="card bg-white shadow-sm border">
        <div className="card-body">
          {activeTab === 'transcripts' ? (
            <div>
              <h3 className="card-title mb-4">Academic Transcripts</h3>
              {student?.transcripts?.length > 0 ? (
                <div className="space-y-4">
                  {student.transcripts.map((transcript, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="text-3xl">{getFileIcon(transcript.name)}</div>
                        <div>
                          <h4 className="font-semibold">{transcript.name}</h4>
                          <p className="text-sm text-gray-600">
                            Uploaded {new Date(transcript.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <a 
                          href={transcript.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline"
                        >
                          View
                        </a>
                        <button className="btn btn-sm btn-ghost text-error">
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">📄</div>
                  <h4 className="text-lg font-semibold mb-2">No Transcripts Uploaded</h4>
                  <p className="text-gray-600">
                    Upload your academic transcripts to enhance your profile and job applications.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <h3 className="card-title mb-4">Certificates & Achievements</h3>
              {student?.certificates?.length > 0 ? (
                <div className="space-y-4">
                  {student.certificates.map((certificate, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="text-3xl">{getFileIcon(certificate.name)}</div>
                        <div>
                          <h4 className="font-semibold">{certificate.name}</h4>
                          <p className="text-sm text-gray-600">
                            {certificate.issuingOrganization} • 
                            Issued {new Date(certificate.issueDate).toLocaleDateString()} • 
                            Uploaded {new Date(certificate.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <a 
                          href={certificate.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline"
                        >
                          View
                        </a>
                        <button className="btn btn-sm btn-ghost text-error">
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🏆</div>
                  <h4 className="text-lg font-semibold mb-2">No Certificates Uploaded</h4>
                  <p className="text-gray-600">
                    Upload your certificates and achievements to showcase your skills and qualifications.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Document Tips */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="card bg-blue-50 border-blue-200">
          <div className="card-body">
            <h4 className="font-semibold text-blue-900 mb-2">💡 Tips for Transcripts</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Upload your most recent academic transcripts</li>
              <li>• Ensure documents are clear and readable</li>
              <li>• Include all relevant academic records</li>
              <li>• Keep file sizes under 5MB for faster uploads</li>
            </ul>
          </div>
        </div>

        <div className="card bg-green-50 border-green-200">
          <div className="card-body">
            <h4 className="font-semibold text-green-900 mb-2">💡 Tips for Certificates</h4>
            <ul className="text-sm text-green-800 space-y-1">
              <li>• Upload professional certifications</li>
              <li>• Include workshop and training certificates</li>
              <li>• Add awards and achievement certificates</li>
              <li>• Ensure certificates are valid and up-to-date</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Document Statistics */}
      <div className="card bg-base-200 mt-6">
        <div className="card-body">
          <h4 className="card-title">Document Statistics</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {student?.transcripts?.length || 0}
              </div>
              <div className="text-sm text-gray-600">Transcripts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success">
                {student?.certificates?.length || 0}
              </div>
              <div className="text-sm text-gray-600">Certificates</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-info">
                {(student?.transcripts?.length || 0) + (student?.certificates?.length || 0)}
              </div>
              <div className="text-sm text-gray-600">Total Documents</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning">
                {student?.transcripts?.length > 0 && student?.certificates?.length > 0 ? 'Complete' : 'Incomplete'}
              </div>
              <div className="text-sm text-gray-600">Profile Status</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Documents;