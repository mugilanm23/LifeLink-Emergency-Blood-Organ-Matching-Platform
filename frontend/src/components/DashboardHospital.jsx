import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MapPin, CheckCircle, XCircle, AlertTriangle, Users, Info, Sparkles, Volume2 } from 'lucide-react';

const DashboardHospital = () => {
  const { user, token, socket, API_URL } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Request form state
  const [form, setForm] = useState({
    blood_group: '',
    city: user?.city || '',
    urgency: 'high'
  });

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

  const fetchRequests = async () => {
    try {
      const response = await fetch(`${API_URL}/requests/hospital`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setRequests(data.requests);
      } else {
        setError('Failed to load emergency requests.');
      }
    } catch (err) {
      console.error(err);
      setError('Network error loading requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchRequests();
    }
  }, [token]);

  // Handle Socket.IO events for donor response
  useEffect(() => {
    if (socket) {
      const handleDonorResponse = (data) => {
        // Find donor and update matches list in requests
        setRequests((prevRequests) =>
          prevRequests.map((req) => {
            if (req.id === data.request_id) {
              const updatedMatches = req.matches.map((m) =>
                m.match_id === data.match_id ? { ...m, status: data.status } : m
              );
              return { ...req, matches: updatedMatches };
            }
            return req;
          })
        );

        // Visual notification
        if (data.status === 'accepted') {
          setSuccessMsg(`URGENT UPDATE: Donor ${data.donor.username} (${data.donor.blood_group}) accepted your emergency request! Contact: ${data.donor.email}`);
        } else {
          setSuccessMsg(`UPDATE: Donor ${data.donor.username} declined request.`);
        }
        
        setTimeout(() => setSuccessMsg(''), 8000);
      };

      socket.on('donor_match_response', handleDonorResponse);

      return () => {
        socket.off('donor_match_response', handleDonorResponse);
      };
    }
  }, [socket]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.blood_group || !form.city || !form.urgency) {
      setError('Please fill in all form details.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();
      
      if (response.ok) {
        // Prepend new request
        const newReq = {
          ...data.request,
          matches: data.matches || []
        };
        setRequests(prev => [newReq, ...prev]);
        setSuccessMsg(`Emergency request broadcasted! Found ${data.matched_count} matching donors nearby.`);
        
        // Reset form except city
        setForm(prev => ({ ...prev, blood_group: '' }));
        setTimeout(() => setSuccessMsg(''), 6000);
      } else {
        setError(data.message || 'Failed to dispatch request.');
      }
    } catch (err) {
      setError('Network error dispatching request.');
    }
  };

  const handleResolve = async (requestId) => {
    setError('');
    try {
      const response = await fetch(`${API_URL}/requests/${requestId}/resolve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === requestId ? { ...r, status: 'resolved' } : r
          )
        );
        setSuccessMsg('Emergency request marked as resolved.');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setError('Failed to resolve request.');
      }
    } catch (err) {
      setError('Network error updating request status.');
    }
  };

  // Split active and resolved requests
  const activeRequests = requests.filter(r => r.status === 'active');
  const resolvedRequests = requests.filter(r => r.status === 'resolved');

  return (
    <div className="hospital-dashboard">
      {successMsg && (
        <div className="toast-notification animate-slide">
          <Sparkles size={20} className="toast-icon text-success pulse-green-glow" />
          <div className="toast-content">
            <span className="toast-title text-success">Matching Engine Update</span>
            <p className="toast-text">{successMsg}</p>
          </div>
          <button className="toast-close" onClick={() => setSuccessMsg('')}>×</button>
        </div>
      )}

      <div className="dashboard-grid grid-3">
        {/* Create Request Form */}
        <div className="glass-card request-form-card">
          <div className="card-header-icon primary-bg">
            <Send className="send-icon text-white" size={24} />
          </div>
          <h3>Emergency Request</h3>
          <p className="section-subtitle">Broadcast a critical request to compatible donors in your city.</p>

          {error && <div className="error-alert">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-4">
            <div className="form-group">
              <label htmlFor="blood_group">Required Blood Group</label>
              <select
                id="blood_group"
                className="form-control"
                value={form.blood_group}
                onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                required
              >
                <option value="">Select Group</option>
                {bloodGroups.map(bg => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="city">City Location</label>
              <input
                type="text"
                id="city"
                className="form-control"
                placeholder="e.g. New York"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="urgency">Urgency Level</label>
              <select
                id="urgency"
                className="form-control"
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                required
              >
                <option value="low">Low (Standard Prep)</option>
                <option value="medium">Medium (Next 12 Hours)</option>
                <option value="high">High (Immediate Need)</option>
                <option value="critical">Critical (Life-Threatening)</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary btn-block mt-4 btn-broadcast-glow">
              <Volume2 size={18} />
              <span>Broadcast Request</span>
            </button>
          </form>
        </div>

        {/* Active Requests List */}
        <div className="glass-card active-requests-container grid-span-2">
          <h3>Active Emergency Broadcasts</h3>
          <p className="section-subtitle">Real-time alerts broadcasted. Matched donors are loaded below.</p>

          {loading ? (
            <div className="loading-box">Querying active requests...</div>
          ) : activeRequests.length === 0 ? (
            <div className="empty-state">
              <CheckCircle className="empty-icon text-success" size={48} />
              <h4>No Active Requests</h4>
              <p>You have no active emergency requests right now. Create one using the side panel.</p>
            </div>
          ) : (
            <div className="active-broadcasts-list">
              {activeRequests.map((req) => (
                <div key={req.id} className="broadcast-card glass-card">
                  <div className="broadcast-header">
                    <div className="req-main-info">
                      <span className="blood-badge">{req.blood_group}</span>
                      <h4>{req.city}</h4>
                    </div>
                    <div className="req-meta">
                      <span className={`badge badge-${req.urgency}`}>{req.urgency}</span>
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleResolve(req.id)}
                      >
                        Resolve Request
                      </button>
                    </div>
                  </div>

                  <div className="matched-donors-section">
                    <h5 className="section-title-small">
                      <Users size={14} /> 
                      <span>Matched Donors ({req.matches.length})</span>
                    </h5>

                    {req.matches.length === 0 ? (
                      <div className="no-matches-callout">
                        <AlertTriangle size={14} className="text-warning" />
                        <span>No eligible donors found online in {req.city}. System will alert matching donors as they connect.</span>
                      </div>
                    ) : (
                      <div className="donor-cards-grid">
                        {req.matches.map((match) => (
                          <div key={match.match_id} className={`donor-match-card status-border-${match.status}`}>
                            <div className="donor-match-header">
                              <span className="donor-name">{match.donor.username}</span>
                              <span className={`badge status-${match.status}`}>{match.status}</span>
                            </div>
                            <div className="donor-match-body">
                              <span className="donor-subinfo">Group: {match.donor.blood_group} | {match.donor.city}</span>
                              
                              {match.status === 'accepted' ? (
                                <div className="donor-contact-info">
                                  <Info size={12} className="text-success" />
                                  <span className="contact-text">Contact: {match.donor.email}</span>
                                </div>
                              ) : match.status === 'pending' ? (
                                <span className="donor-subinfo text-muted">Awaiting response...</span>
                              ) : (
                                <span className="donor-subinfo text-danger">Declined emergency alert</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History table */}
      <div className="glass-card mt-6">
        <h3>Resolved Request History</h3>
        <p className="section-subtitle">Archive of past resolved emergency requests.</p>

        {resolvedRequests.length === 0 ? (
          <p className="no-history-text">No historical records found.</p>
        ) : (
          <div className="table-container mt-4">
            <table>
              <thead>
                <tr>
                  <th>Requested Date</th>
                  <th>Required Blood</th>
                  <th>Location</th>
                  <th>Urgency</th>
                  <th>Matched Donors</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {resolvedRequests.map((req) => (
                  <tr key={req.id}>
                    <td>{new Date(req.created_at).toLocaleDateString()}</td>
                    <td><span className="blood-badge-sm">{req.blood_group}</span></td>
                    <td>{req.city}</td>
                    <td><span className={`badge badge-${req.urgency}`}>{req.urgency}</span></td>
                    <td>{req.matches.length} matches (Accepted: {req.matches.filter(m => m.status === 'accepted').length})</td>
                    <td><span className="badge status-accepted">Resolved</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        .hospital-dashboard {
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
        .primary-bg {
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
        .text-white { color: #ffffff; }
        .btn-block {
          width: 100%;
          padding: 0.85rem;
        }
        .btn-broadcast-glow {
          box-shadow: 0 0 10px rgba(229, 9, 20, 0.2);
          animation: btn-glow-pulse 2.5s infinite;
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
        .active-broadcasts-list {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          margin-top: 1.5rem;
        }
        .broadcast-card {
          border-left: 4px solid var(--primary-red);
          background: rgba(255, 255, 255, 0.015);
        }
        .broadcast-card:hover {
          transform: none;
        }
        .broadcast-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-light);
          padding-bottom: 0.75rem;
          margin-bottom: 1rem;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .req-main-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .req-meta {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .blood-badge {
          background: var(--primary-red-dim);
          color: var(--primary-red);
          border: 1px solid var(--primary-red-glow);
          padding: 0.2rem 0.75rem;
          border-radius: 8px;
          font-weight: 800;
          font-family: var(--font-display);
          font-size: 1.1rem;
        }
        .section-title-small {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          color: var(--text-muted);
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 0.75rem;
        }
        .no-matches-callout {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background-color: var(--color-warning-dim);
          color: var(--color-warning);
          border: 1px solid rgba(245, 158, 11, 0.15);
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 0.8rem;
        }
        .donor-cards-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0.75rem;
        }
        .donor-match-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-light);
          border-radius: 8px;
          padding: 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }
        .status-border-pending { border-left: 3px solid var(--color-warning); }
        .status-border-accepted { 
          border-left: 3px solid var(--color-success); 
          background: rgba(16, 185, 129, 0.02);
        }
        .status-border-rejected { border-left: 3px solid var(--color-error); }
        
        .donor-match-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .donor-name {
          font-weight: 600;
          font-size: 0.9rem;
        }
        .donor-subinfo {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .donor-contact-info {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.25rem;
          background: var(--color-success-dim);
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
        }
        .contact-text {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--color-success);
        }
        .text-warning { color: var(--color-warning); }
        .text-danger { color: var(--color-error); }
        .text-success { color: var(--color-success); }
        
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
          max-width: 450px;
          backdrop-filter: var(--glass-blur);
          animation: slide-in 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .toast-icon {
          flex-shrink: 0;
          margin-top: 0.25rem;
        }
        .pulse-green-glow {
          animation: green-glow 2s infinite;
        }
        .toast-content {
          flex: 1;
        }
        .toast-title {
          font-weight: 700;
          font-size: 0.9rem;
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
        @keyframes btn-glow-pulse {
          0% { box-shadow: 0 0 0 0 rgba(229, 9, 20, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(229, 9, 20, 0); }
          100% { box-shadow: 0 0 0 0 rgba(229, 9, 20, 0); }
        }
        @keyframes green-glow {
          0% { filter: drop-shadow(0 0 0 rgba(16, 185, 129, 0)); }
          50% { filter: drop-shadow(0 0 6px rgba(16, 185, 129, 0.7)); }
          100% { filter: drop-shadow(0 0 0 rgba(16, 185, 129, 0)); }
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
          .donor-cards-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardHospital;
