import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Heart, MapPin, CheckCircle, XCircle, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';

const DashboardDonor = () => {
  const { user, token, socket, updateUserState, API_URL } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Editing profile fields
  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({
    blood_group: user?.blood_group || '',
    city: user?.city || '',
  });

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

  const fetchMatches = async () => {
    try {
      const response = await fetch(`${API_URL}/requests/donor`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMatches(data.matches);
      } else {
        setError('Failed to fetch request history.');
      }
    } catch (err) {
      console.error('Error fetching matches:', err);
      setError('Network error loading requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMatches();
    }
  }, [token]);

  // Handle Socket events
  useEffect(() => {
    if (socket) {
      const handleNewRequest = (data) => {
        // Show success alert and refresh matches
        setSuccessMsg(`URGENT: New ${data.urgency.toUpperCase()} blood request for ${data.blood_group} in ${data.city}!`);
        fetchMatches();
        
        // Auto clear toast after 8 seconds
        setTimeout(() => setSuccessMsg(''), 8000);
      };

      socket.on('new_emergency_request', handleNewRequest);

      return () => {
        socket.off('new_emergency_request', handleNewRequest);
      };
    }
  }, [socket]);

  const handleToggleAvailability = async () => {
    const newAvailability = !user.availability;
    try {
      const response = await fetch(`${API_URL}/donors/availability`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ availability: newAvailability })
      });

      if (response.ok) {
        updateUserState({ availability: newAvailability });
        setSuccessMsg(`Status updated: ${newAvailability ? 'You are now active' : 'You are now hidden'}`);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      const response = await fetch(`${API_URL}/donors/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profileForm)
      });

      if (response.ok) {
        updateUserState(profileForm);
        setEditMode(false);
        setSuccessMsg('Profile updated successfully.');
        setTimeout(() => setSuccessMsg(''), 4000);
        fetchMatches(); // Refetch matches in case city/blood changed compatibility
      } else {
        setError('Failed to update profile.');
      }
    } catch (err) {
      setError('Network error updating profile.');
    }
  };

  const handleResponse = async (matchId, status) => {
    setError('');
    try {
      const response = await fetch(`${API_URL}/requests/match/${matchId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        // Update local state directly
        setMatches((prev) =>
          prev.map((m) =>
            m.match_id === matchId ? { ...m, match_status: status } : m
          )
        );
        setSuccessMsg(`You have successfully ${status} the emergency request.`);
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to submit response.');
      }
    } catch (err) {
      setError('Network error submitting response.');
    }
  };

  // Filter pending vs historical matches
  const pendingMatches = matches.filter(
    (m) => m.match_status === 'pending' && m.request_status === 'active'
  );
  
  const historyMatches = matches.filter(
    (m) => m.match_status !== 'pending' || m.request_status === 'resolved'
  );

  return (
    <div className="donor-dashboard">
      {successMsg && (
        <div className="toast-notification animate-slide">
          <ShieldAlert size={20} className="toast-icon text-error pulse-glow" />
          <div className="toast-content">
            <span className="toast-title">Real-time Emergency Alert</span>
            <p className="toast-text">{successMsg}</p>
          </div>
          <button className="toast-close" onClick={() => setSuccessMsg('')}>×</button>
        </div>
      )}

      <div className="dashboard-grid grid-3">
        {/* Profile Card */}
        <div className="glass-card donor-profile-card">
          <div className="card-header-icon red-dim-bg">
            <Heart className="heart-icon text-error" size={28} />
          </div>
          <h3>Donor Settings</h3>
          
          {!editMode ? (
            <div className="profile-display">
              <div className="profile-stat-group">
                <span className="stat-label">Blood Group</span>
                <span className="stat-value blood-value">{user.blood_group}</span>
              </div>
              <div className="profile-stat-group">
                <span className="stat-label">City Location</span>
                <span className="stat-value"><MapPin size={16} /> {user.city}</span>
              </div>
              
              <div className="status-toggler-box">
                <span className="toggler-label">Availability Status</span>
                <div className="switch-container">
                  <span className={user.availability ? 'status-online' : 'status-offline'}>
                    {user.availability ? 'Active (Visible)' : 'Inactive (Hidden)'}
                  </span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={!!user.availability}
                      onChange={handleToggleAvailability}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>

              <button className="btn btn-secondary btn-block mt-4" onClick={() => setEditMode(true)}>
                Edit Profile
              </button>
            </div>
          ) : (
            <form onSubmit={handleProfileSubmit} className="profile-edit-form">
              <div className="form-group">
                <label>Blood Group</label>
                <select
                  className="form-control"
                  value={profileForm.blood_group}
                  onChange={(e) => setProfileForm({ ...profileForm, blood_group: e.target.value })}
                  required
                >
                  {bloodGroups.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>City Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  required
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditMode(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Requests & matches lists */}
        <div className="donor-requests-container glass-card grid-span-2">
          <h3>Active Emergency Matches</h3>
          <p className="section-subtitle">
            Hospitals in your city requiring your compatible blood type in real-time.
          </p>

          {error && <div className="error-alert mt-4">{error}</div>}

          {loading ? (
            <div className="loading-box">Checking emergency matches...</div>
          ) : pendingMatches.length === 0 ? (
            <div className="empty-state">
              <CheckCircle className="empty-icon text-success" size={48} />
              <h4>All Clear</h4>
              <p>There are no active emergency blood requests matches for your type in {user.city} right now.</p>
            </div>
          ) : (
            <div className="requests-list">
              {pendingMatches.map((match) => (
                <div key={match.match_id} className="request-alert-card glass-card">
                  <div className="alert-badge-row">
                    <span className={`badge badge-${match.urgency}`}>
                      {match.urgency} Urgency
                    </span>
                    <span className="time-badge">
                      <Clock size={12} /> {new Date(match.requested_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>

                  <div className="request-body">
                    <h4>{match.hospital_name}</h4>
                    <p className="request-detail">
                      Requires <strong>{match.requested_blood}</strong> blood in <strong>{match.requested_city}</strong>.
                    </p>
                    <span className="contact-muted">Contact: {match.hospital_email}</span>
                  </div>

                  <div className="request-actions">
                    <button
                      className="btn btn-success"
                      onClick={() => handleResponse(match.match_id, 'accepted')}
                    >
                      <CheckCircle size={18} />
                      <span>Accept request</span>
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleResponse(match.match_id, 'rejected')}
                    >
                      <XCircle size={18} />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History table */}
      <div className="glass-card mt-6">
        <h3>Match Response History</h3>
        <p className="section-subtitle">Historical records of matches sent to you.</p>

        {historyMatches.length === 0 ? (
          <p className="no-history-text">No matching records found.</p>
        ) : (
          <div className="table-container mt-4">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Hospital</th>
                  <th>Required Blood</th>
                  <th>Urgency</th>
                  <th>Request Status</th>
                  <th>Your Response</th>
                </tr>
              </thead>
              <tbody>
                {historyMatches.map((m) => (
                  <tr key={m.match_id}>
                    <td>{new Date(m.matched_at).toLocaleDateString()}</td>
                    <td>{m.hospital_name}</td>
                    <td><span className="blood-badge-sm">{m.requested_blood}</span></td>
                    <td>
                      <span className={`badge badge-${m.urgency}`}>
                        {m.urgency}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${m.request_status === 'active' ? 'status-pending' : 'status-accepted'}`}>
                        {m.request_status === 'active' ? 'Active' : 'Resolved'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge status-${m.match_status}`}>
                        {m.match_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        .donor-dashboard {
          animation: fadeIn 0.4s ease-out;
        }
        .grid-span-2 {
          grid-column: span 2;
        }
        .section-subtitle {
          color: var(--text-muted);
          font-size: 0.875rem;
          margin-top: 0.25rem;
          margin-bottom: 1rem;
        }
        .mt-4 { margin-top: 1rem; }
        .mt-6 { margin-top: 2rem; }
        .red-dim-bg {
          background-color: var(--primary-red-dim);
          border: 1px solid var(--primary-red-glow);
          border-radius: 12px;
          width: 50px;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
        }
        .text-error { color: var(--primary-red); }
        .profile-display {
          margin-top: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .profile-stat-group {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-light);
          padding-bottom: 0.5rem;
        }
        .stat-label {
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        .stat-value {
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        .blood-value {
          font-family: var(--font-display);
          background: var(--primary-red-dim);
          color: var(--primary-red);
          border: 1px solid var(--primary-red-glow);
          padding: 0.1rem 0.5rem;
          border-radius: 6px;
        }
        .status-toggler-box {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-light);
          border-radius: 12px;
          padding: 0.75rem 1rem;
        }
        .toggler-label {
          display: block;
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          margin-bottom: 0.5rem;
          font-weight: 600;
        }
        .profile-edit-form {
          margin-top: 1.5rem;
        }
        .btn-group {
          display: flex;
          gap: 0.75rem;
          margin-top: 1.5rem;
        }
        .btn-group .btn {
          flex: 1;
        }
        .loading-box, .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 3rem 1.5rem;
          background: rgba(255, 255, 255, 0.01);
          border-radius: 12px;
          border: 1px dashed var(--border-light);
        }
        .empty-icon {
          margin-bottom: 1rem;
        }
        .empty-state h4 {
          margin-bottom: 0.25rem;
        }
        .empty-state p {
          color: var(--text-muted);
          font-size: 0.875rem;
          max-width: 350px;
        }
        .requests-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-top: 1.5rem;
        }
        .request-alert-card {
          border-left: 4px solid var(--primary-red);
        }
        .request-alert-card:hover {
          transform: none;
        }
        .alert-badge-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }
        .time-badge {
          font-size: 0.75rem;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        .request-body h4 {
          margin-bottom: 0.25rem;
        }
        .request-detail {
          font-size: 0.95rem;
        }
        .contact-muted {
          display: block;
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 0.25rem;
        }
        .request-actions {
          display: flex;
          gap: 0.75rem;
          margin-top: 1.25rem;
          border-top: 1px solid var(--border-light);
          padding-top: 1rem;
        }
        .toast-notification {
          position: fixed;
          bottom: 2rem;
          right: 2rem;
          background: var(--glass-bg);
          border: 1px solid var(--border-active);
          box-shadow: var(--shadow-lg), 0 0 24px var(--primary-red-glow);
          border-radius: 12px;
          padding: 1rem 1.25rem;
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
          z-index: 1000;
          max-width: 400px;
          backdrop-filter: var(--glass-blur);
          animation: slide-in 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .toast-icon {
          flex-shrink: 0;
          margin-top: 0.25rem;
        }
        .toast-content {
          flex: 1;
        }
        .toast-title {
          font-weight: 700;
          font-size: 0.9rem;
          color: var(--primary-red-hover);
        }
        .toast-text {
          font-size: 0.85rem;
          color: var(--text-main);
          margin-top: 0.15rem;
        }
        .toast-close {
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 1.25rem;
          cursor: pointer;
          line-height: 1;
        }
        .toast-close:hover {
          color: #ffffff;
        }
        .blood-badge-sm {
          background: var(--primary-red-dim);
          color: var(--primary-red);
          border: 1px solid var(--primary-red-glow);
          padding: 0.1rem 0.4rem;
          border-radius: 4px;
          font-weight: 700;
          font-size: 0.75rem;
        }
        .no-history-text {
          color: var(--text-muted);
          font-size: 0.875rem;
          margin-top: 1rem;
        }
        @media (max-width: 768px) {
          .toast-notification {
            bottom: 1rem;
            right: 1rem;
            left: 1rem;
            max-width: none;
          }
          .grid-span-2 {
            grid-column: span 1;
          }
          .request-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardDonor;
