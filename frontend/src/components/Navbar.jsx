import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, LogOut, User, MapPin } from 'lucide-react';

const Navbar = () => {
  const { user, token, logout, updateUserState, API_URL } = useAuth();
  const navigate = useNavigate();

  const handleToggleAvailability = async () => {
    if (!user || user.role !== 'donor') return;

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
      } else {
        console.error('Failed to toggle availability on backend');
      }
    } catch (err) {
      console.error('Error toggling availability status:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <div className="brand-logo-container">
            <Activity className="brand-icon" />
          </div>
          <span>LifeLink <span className="brand-network">Network</span></span>
        </Link>

        {user ? (
          <div className="navbar-menu">
            <div className="user-profile-badge">
              <User className="badge-icon" size={16} />
              <div className="profile-details">
                <span className="profile-name">{user.username}</span>
                <span className="profile-role">{user.role}</span>
              </div>
            </div>

            {user.role === 'donor' && (
              <div className="navbar-action-item">
                <div className="switch-container">
                  <span className={`availability-text ${user.availability ? 'status-online' : 'status-offline'}`}>
                    {user.availability ? 'Active Donor' : 'Invisible'}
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
            )}

            {user.city && (
              <div className="navbar-info-item">
                <MapPin size={16} className="text-muted" />
                <span>{user.city}</span>
              </div>
            )}

            {user.blood_group && (
              <div className="navbar-info-item">
                <span className="blood-badge">{user.blood_group}</span>
              </div>
            )}

            <button onClick={handleLogout} className="btn btn-secondary btn-sm navbar-logout">
              <LogOut size={16} />
              <span>Log out</span>
            </button>
          </div>
        ) : (
          <div className="navbar-menu font-display">
            <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
          </div>
        )}
      </div>

      <style>{`
        .navbar {
          background: var(--glass-bg);
          backdrop-filter: var(--glass-blur);
          -webkit-backdrop-filter: var(--glass-blur);
          border-bottom: 1px solid var(--glass-border);
          position: sticky;
          top: 0;
          z-index: 100;
          padding: 0.75rem 1.5rem;
        }
        .navbar-container {
          display: flex;
          align-items: center;
          justify-content: space-between;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
        }
        .navbar-brand {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 1.35rem;
          color: #ffffff;
        }
        .brand-logo-container {
          background: var(--primary-red-dim);
          border: 1px solid var(--primary-red-glow);
          padding: 0.4rem;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .brand-icon {
          color: var(--primary-red);
          animation: pulse-glow-brand 2s infinite;
        }
        .brand-network {
          color: var(--primary-red);
        }
        .navbar-menu {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }
        .user-profile-badge {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: rgba(255, 255, 255, 0.04);
          padding: 0.35rem 0.75rem;
          border-radius: 30px;
          border: 1px solid var(--border-light);
        }
        .badge-icon {
          color: var(--text-muted);
        }
        .profile-details {
          display: flex;
          flex-direction: column;
          line-height: 1.1;
        }
        .profile-name {
          font-size: 0.85rem;
          font-weight: 600;
        }
        .profile-role {
          font-size: 0.65rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .navbar-action-item {
          display: flex;
          align-items: center;
        }
        .availability-text {
          font-size: 0.825rem;
          font-weight: 600;
          transition: var(--transition-fast);
        }
        .status-online {
          color: var(--color-success);
        }
        .status-offline {
          color: var(--text-muted);
        }
        .navbar-info-item {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        .blood-badge {
          background: var(--primary-red-dim);
          color: var(--primary-red);
          border: 1px solid var(--primary-red-glow);
          padding: 0.15rem 0.6rem;
          border-radius: 6px;
          font-weight: 700;
          font-size: 0.85rem;
        }
        .btn-sm {
          padding: 0.45rem 1rem;
          font-size: 0.85rem;
        }
        .navbar-logout {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }
        @keyframes pulse-glow-brand {
          0% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
          50% { filter: drop-shadow(0 0 6px rgba(229, 9, 20, 0.6)); }
          100% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
        }
        @media (max-width: 768px) {
          .navbar-container {
            flex-direction: column;
            gap: 0.75rem;
          }
          .navbar-menu {
            flex-wrap: wrap;
            justify-content: center;
            gap: 0.75rem;
          }
        }
      `}</style>
    </nav>
  );
};

export default Navbar;
