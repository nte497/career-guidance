import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const Admissions = ({ onUpdate }) => {
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const { fetchMyAdmissions, acceptAdmission } = useAuth();

  useEffect(() => {
    loadAdmissions();
  }, []);

  const loadAdmissions = async () => {
    try {
      setLoading(true);
      const result = await fetchMyAdmissions();
      
      if (result.success) {
        setAdmissions(result.admissions);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to load admissions');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptAdmission = async (courseId) => {
    try {
      const result = await acceptAdmission(courseId);
      if (result.success) {
        toast.success('Admission accepted successfully!');
        setSelectedAdmission(null);
        if (onUpdate) onUpdate();
        loadAdmissions();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to accept admission');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'admitted':
        return 'text-green-600 bg-green-100 border-green-200';
      case 'waitlisted':
        return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'accepted':
        return 'text-blue-600 bg-blue-100 border-blue-200';
      case 'rejected':
        return 'text-red-600 bg-red-100 border-red-200';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'admitted':
        return '🎓';
      case 'waitlisted':
        return '⏳';
      case 'accepted':
        return '✅';
      case 'rejected':
        return '❌';
      default:
        return '📋';
    }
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
        <h2 className="text-2xl font-bold text-gray-900">My Admissions</h2>
        <p className="text-gray-600">View and manage your course admissions</p>
      </div>

      {admissions.length === 0 ? (
        <div className="card bg-white shadow-sm border">
          <div className="card-body text-center py-12">
            <div className="text-6xl mb-4">🎓</div>
            <h3 className="text-xl font-semibold mb-2">No Admissions Yet</h3>
            <p className="text-gray-600 mb-4">
              You haven't received any admissions yet. Keep checking back for updates on your applications.
            </p>
            <a href="/student/applications" className="btn btn-primary">
              View Applications
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Admission Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card bg-white shadow-sm border">
              <div className="card-body text-center">
                <div className="text-2xl font-bold text-green-600">
                  {admissions.filter(a => a.status === 'admitted').length}
                </div>
                <div className="text-sm text-gray-600">Admitted</div>
              </div>
            </div>
            <div className="card bg-white shadow-sm border">
              <div className="card-body text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {admissions.filter(a => a.status === 'waitlisted').length}
                </div>
                <div className="text-sm text-gray-600">Waitlisted</div>
              </div>
            </div>
            <div className="card bg-white shadow-sm border">
              <div className="card-body text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {admissions.filter(a => a.status === 'accepted').length}
                </div>
                <div className="text-sm text-gray-600">Accepted</div>
              </div>
            </div>
          </div>

          {/* Admissions List */}
          <div className="space-y-4">
            {admissions.map((admission, index) => (
              <div key={admission.id || index} className="card bg-white shadow-sm border hover:shadow-md transition-shadow">
                <div className="card-body">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{getStatusIcon(admission.status)}</span>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{admission.courseName}</h3>
                          <p className="text-gray-600">{admission.institutionName}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <span className="font-medium">Application Score:</span>
                          <span className="badge badge-info">{admission.score || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-medium">Applied:</span>
                          <span>{new Date(admission.appliedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 mt-4 lg:mt-0">
                      <div className="text-right">
                        <div className={`badge badge-lg ${getStatusColor(admission.status)}`}>
                          {admission.status.charAt(0).toUpperCase() + admission.status.slice(1)}
                        </div>
                        {admission.status === 'admitted' && (
                          <button 
                            className="btn btn-success btn-sm mt-2"
                            onClick={() => setSelectedAdmission(admission)}
                          >
                            Accept Offer
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Academic Results Preview */}
                  {admission.academicResults && (
                    <div className="mt-4 pt-4 border-t">
                      <h4 className="font-semibold mb-2">Academic Results:</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {admission.academicResults.slice(0, 4).map((result, idx) => (
                          <div key={idx} className="text-sm">
                            <span className="font-medium">{result.subject}:</span>{' '}
                            <span className="badge badge-sm">{result.grade}</span>
                          </div>
                        ))}
                        {admission.academicResults.length > 4 && (
                          <div className="text-sm text-gray-500">
                            +{admission.academicResults.length - 4} more subjects
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accept Admission Modal */}
      {selectedAdmission && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Accept Admission Offer</h3>
            
            <div className="space-y-4">
              <div className="alert alert-success">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Congratulations on your admission!</span>
              </div>

              <div className="card bg-base-200">
                <div className="card-body">
                  <h4 className="card-title">{selectedAdmission.courseName}</h4>
                  <p className="text-sm text-gray-600">{selectedAdmission.institutionName}</p>
                  <div className="mt-2 space-y-1 text-sm">
                    <p><strong>Application Score:</strong> {selectedAdmission.score || 'N/A'}</p>
                    <p><strong>Applied Date:</strong> {new Date(selectedAdmission.appliedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              <div className="alert alert-warning">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <p className="font-semibold">Important Notice</p>
                  <p className="text-sm">
                    Accepting this admission will automatically decline any other admission offers you may have received.
                    This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-action">
              <button 
                className="btn btn-success"
                onClick={() => handleAcceptAdmission(selectedAdmission.courseId)}
              >
                Confirm Acceptance
              </button>
              <button 
                className="btn btn-ghost"
                onClick={() => setSelectedAdmission(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Section */}
      {admissions.length > 0 && (
        <div className="card bg-blue-50 border-blue-200 mt-6">
          <div className="card-body">
            <h4 className="font-semibold text-blue-900 mb-2">Admission Process Guide</h4>
            <div className="space-y-2 text-sm text-blue-800">
              <p>• <strong>Admitted:</strong> You've been offered a place in the program</p>
              <p>• <strong>Waitlisted:</strong> You're on the waiting list and may be admitted if spots open up</p>
              <p>• <strong>Accepted:</strong> You've confirmed your admission to this program</p>
              <p>• You can only accept one admission offer at a time</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admissions;