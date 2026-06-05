import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Users, Activity, CheckCircle, Percent, AlertCircle } from 'lucide-react';

const DashboardAdmin = () => {
  const { token, API_URL } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const statsData = await response.json();
        setData(statsData);
      } else {
        setError('Unauthorized or failed to retrieve system metrics.');
      }
    } catch (err) {
      console.error(err);
      setError('Network error fetching administrator metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token]);

  if (loading) {
    return <div className="loading-box">Initializing Admin Console...</div>;
  }

  if (error) {
    return (
      <div className="error-alert mt-4">
        <AlertCircle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  const { stats, activities } = data;
  const matchRate = stats.matches.total > 0 
    ? Math.round((stats.matches.accepted / stats.matches.total) * 100)
    : 0;

  return (
    <div className="admin-dashboard">
      <div className="admin-header glass-card mb-6">
        <div className="admin-title-row">
          <div className="card-header-icon admin-bg">
            <Shield className="admin-icon" size={24} />
          </div>
          <div>
            <h2>Central Security & Operations Control</h2>
            <p className="section-subtitle">Real-time supervision of the LifeLink emergency matching network.</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-grid grid-3 mb-6">
        <div className="glass-card stat-card">
          <div className="stat-header">
            <Users className="text-info" size={20} />
            <span className="stat-label">Platform Engagement</span>
          </div>
          <div className="stat-value-large">{stats.total_users}</div>
          <div className="stat-sub">
            <span>Donors: {stats.donors} | Hospitals: {stats.hospitals}</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-header">
            <Activity className="text-error" size={20} />
            <span className="stat-label">Emergency Broadcasts</span>
          </div>
          <div className="stat-value-large">{stats.total_requests}</div>
          <div className="stat-sub">
            <span className="text-warning">Active: {stats.active_requests}</span>
            <span className="mx-2">|</span>
            <span className="text-success">Resolved: {stats.resolved_requests}</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-header">
            <Percent className="text-success" size={20} />
            <span className="stat-label">Donor Acceptance Rate</span>
          </div>
          <div className="stat-value-large">{matchRate}%</div>
          <div className="stat-sub">
            <span>Accepted: {stats.matches.accepted} / Total: {stats.matches.total}</span>
          </div>
        </div>
      </div>

      {/* Match metrics detailed */}
      <div className="glass-card mb-6">
        <h3>Platform Match Breakdown</h3>
        <div className="match-breakdown-row mt-4">
          <div className="breakdown-item">
            <span className="breakdown-label">Pending Response</span>
            <span className="breakdown-value text-warning">{stats.matches.pending}</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">Accepted Matches</span>
            <span className="breakdown-value text-success">{stats.matches.accepted}</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">Declined Matches</span>
            <span className="breakdown-value text-danger">{stats.matches.rejected}</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">Total Matches Scored</span>
            <span className="breakdown-value text-white">{stats.matches.total}</span>
          </div>
        </div>
      </div>

      {/* Recent System Activity */}
      <div className="glass-card">
        <h3>Recent Platform Activities</h3>
        <p className="section-subtitle">Real-time audit log of system-generated donor matches.</p>

        {activities.length === 0 ? (
          <p className="no-history-text mt-4">No recent activities found.</p>
        ) : (
          <div className="table-container mt-4">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Hospital</th>
                  <th>Required Blood</th>
                  <th>City</th>
                  <th>Urgency</th>
                  <th>Matched Donor</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((act) => (
                  <tr key={act.match_id}>
                    <td>{new Date(act.updated_at).toLocaleString()}</td>
                    <td>{act.hospital_name}</td>
                    <td><span className="blood-badge-sm">{act.blood_group}</span></td>
                    <td>{act.city}</td>
                    <td>
                      <span className={`badge badge-${act.urgency}`}>
                        {act.urgency}
                      </span>
                    </td>
                    <td>{act.donor_name}</td>
                    <td>
                      <span className={`badge status-${act.match_status}`}>
                        {act.match_status}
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
        .admin-dashboard {
          animation: fadeIn 0.4s ease-out;
        }
        .admin-title-row {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .admin-bg {
          background-color: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          border-radius: 12px;
          width: 50px;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .admin-icon {
          color: var(--color-success);
        }
        .mb-6 { margin-bottom: 1.5rem; }
        .mx-2 { margin-left: 0.5rem; margin-right: 0.5rem; }
        .stat-card {
          padding: 1.5rem;
        }
        .stat-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.75rem;
        }
        .stat-label {
          font-size: 0.85rem;
          color: var(--text-muted);
          font-weight: 600;
        }
        .stat-value-large {
          font-family: var(--font-display);
          font-size: 2.25rem;
          font-weight: 800;
          color: #ffffff;
          line-height: 1.1;
          margin-bottom: 0.5rem;
        }
        .stat-sub {
          font-size: 0.75rem;
          color: var(--text-muted);
          display: flex;
          align-items: center;
        }
        .text-info { color: var(--color-info); }
        .text-error { color: var(--primary-red); }
        .text-warning { color: var(--color-warning); }
        .text-success { color: var(--color-success); }
        .text-danger { color: var(--color-error); }
        .text-white { color: #ffffff; }
        
        .match-breakdown-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
          background-color: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-light);
          padding: 1.25rem;
          border-radius: 12px;
        }
        .breakdown-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        .breakdown-label {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-bottom: 0.25rem;
        }
        .breakdown-value {
          font-family: var(--font-display);
          font-size: 1.5rem;
          font-weight: 700;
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
        @media (max-width: 768px) {
          .match-breakdown-row {
            grid-template-columns: repeat(2, 1fr);
            gap: 1.25rem;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardAdmin;
