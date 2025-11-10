import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const Applications = ({ onUpdate }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const { fetchMyApplications } = useAuth();

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const result = await fetchMyApplications();
      
      if (result.success) {
        setApplications(result.applications || []);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Failed to load applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { class: 'badge-warning', label: 'Under Review' },
      'admitted': { class: 'badge-success', label: 'Admitted' },
      'accepted': { class: 'badge-success', label: 'Accepted' },
      'rejected': { class: 'badge-error', label: 'Rejected' },
      'waitlisted': { class: 'badge-info', label: 'Waitlisted' }
    };

    const config = statusConfig[status] || { class: 'badge-ghost', label: status };
    return <span className={`badge ${config.class}`}>{config.label}</span>;
  };

  const formatDate = (dateString) => {
    if (!dateString) return Date;
    try {
      if (dateString.toDate) {
        return dateString.toDate().toLocaleDateString();
      }
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? '' : date.toLocaleDateString();
    } catch (error) {
      return Date;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
        <span className="ml-2">Loading applications...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Applications</h2>
        <p className="text-gray-600">Track your course applications and their status</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{applications.length}</div>
          <div className="text-sm text-gray-600">Total Applications</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-yellow-600">
            {applications.filter(app => app.status === 'pending').length}
          </div>
          <div className="text-sm text-gray-600">Pending</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-green-600">
            {applications.filter(app => app.status === 'admitted' || app.status === 'accepted').length}
          </div>
          <div className="text-sm text-gray-600">Admitted</div>
        </div>
        <div className="bg-white rounded-lg border p-4 text-center">
          <div className="text-2xl font-bold text-red-600">
            {applications.filter(app => app.status === 'rejected').length}
          </div>
          <div className="text-sm text-gray-600">Rejected</div>
        </div>
      </div>

      {/* Applications List */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">
            Application History ({applications.length})
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          {applications.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg mb-2">No applications yet</p>
              <p className="text-gray-400 text-sm">
                You haven't applied to any courses yet. Start exploring courses and submit your applications.
              </p>
            </div>
          ) : (
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Course & Institution</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application, index) => (
                  <tr key={index} className="hover">
                    <td>
                      <div>
                        <div className="font-bold">{application.courseName}</div>
                        <div className="text-sm text-gray-500">{application.institutionName}</div>
                      </div>
                    </td>
                    <td>
                      {formatDate(application.appliedAt)}
                    </td>
                    <td>
                      {getStatusBadge(application.status)}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="badge badge-outline">
                          {application.score || ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <button 
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedApplication(application)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Application Detail Modal */}
      {selectedApplication && (
        <div className="modal modal-open">
          <div className="modal-box max-w-4xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg mb-4">Application Details</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="font-semibold text-lg mb-2">Course Information</h4>
                <div className="space-y-2">
                  <p><strong>Course:</strong> {selectedApplication.courseName}</p>
                  <p><strong>Institution:</strong> {selectedApplication.institutionName}</p>
                  <p><strong>Applied Date:</strong> {formatDate(selectedApplication.appliedAt)}</p>
                  <p><strong>Status:</strong> {getStatusBadge(selectedApplication.status)}</p>
                  <p><strong>Application Score:</strong> {selectedApplication.score || ''}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-lg mb-2">Academic Results</h4>
                <div className="space-y-2">
                  {selectedApplication.academicResults?.map((result, index) => (
                    <div key={index} className="flex justify-between border-b pb-1">
                      <span>{result.subject}</span>
                      <span className="font-semibold">{result.grade}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {selectedApplication.personalStatement && (
              <div className="mb-6">
                <h4 className="font-semibold mb-3">Personal Statement</h4>
                <div className="border rounded-lg p-4 bg-gray-50">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedApplication.personalStatement}</p>
                </div>
              </div>
            )}

            <div className="modal-action">
              <button className="btn" onClick={() => setSelectedApplication(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Applications;