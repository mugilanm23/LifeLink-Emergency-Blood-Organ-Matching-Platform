import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, Heart, Shield, Building, AlertCircle } from 'lucide-react';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'donor',
    blood_group: '',
    city: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Form Validation
    if (!formData.username || !formData.email || !formData.password || !formData.role) {
      setError('Please fill in all basic fields.');
      setLoading(false);
      return;
    }

    if (formData.role === 'donor' && (!formData.blood_group || !formData.city)) {
      setError('Please select your blood group and city to register as a donor.');
      setLoading(false);
      return;
    }

    if (formData.role === 'hospital' && !formData.city) {
      setError('Please enter your city to register as a hospital.');
      setLoading(false);
      return;
    }

    try {
      await register(formData);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Activity className="auth-logo-icon" size={32} />
          </div>
          <h2>Join LifeLink Network</h2>
          <p className="auth-subtitle">Create an account to start saving lives or requesting aid.</p>
        </div>

        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="username">Full Name / Hospital Name</label>
            <input
              type="text"
              id="username"
              name="username"
              className="form-control"
              placeholder="e.g. John Doe / City General Hospital"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-control"
              placeholder="name@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              className="form-control"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Select Role</label>
            <div className="role-selector">
              <label className={`role-option ${formData.role === 'donor' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="donor"
                  checked={formData.role === 'donor'}
                  onChange={handleChange}
                />
                <Heart size={20} className="role-icon" />
                <span>Donor</span>
              </label>

              <label className={`role-option ${formData.role === 'hospital' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="hospital"
                  checked={formData.role === 'hospital'}
                  onChange={handleChange}
                />
                <Building size={20} className="role-icon" />
                <span>Hospital</span>
              </label>

              <label className={`role-option ${formData.role === 'admin' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="admin"
                  checked={formData.role === 'admin'}
                  onChange={handleChange}
                />
                <Shield size={20} className="role-icon" />
                <span>Admin</span>
              </label>
            </div>
          </div>

          {/* Conditional Donor Fields */}
          {formData.role === 'donor' && (
            <div className="form-row grid-2 animate-slide">
              <div className="form-group">
                <label htmlFor="blood_group">Blood Group</label>
                <select
                  id="blood_group"
                  name="blood_group"
                  className="form-control"
                  value={formData.blood_group}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select</option>
                  {bloodGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="city">City Location</label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  className="form-control"
                  placeholder="e.g. New York"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}

          {/* Conditional Hospital Fields */}
          {formData.role === 'hospital' && (
            <div className="form-group animate-slide">
              <label htmlFor="city">City Location</label>
              <input
                type="text"
                id="city"
                name="city"
                className="form-control"
                placeholder="e.g. New York"
                value={formData.city}
                onChange={handleChange}
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account? </span>
          <Link to="/login" className="auth-link">
            Log In here
          </Link>
        </div>
      </div>

      <style>{`
        .auth-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: calc(100vh - 120px);
          padding: 2rem 1rem;
        }
        .auth-card {
          width: 100%;
          max-width: 500px;
          padding: 2.5rem;
          border-radius: 20px;
        }
        .auth-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .auth-logo {
          background: var(--primary-red-dim);
          border: 1px solid var(--primary-red-glow);
          width: 60px;
          height: 60px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1.25rem;
        }
        .auth-logo-icon {
          color: var(--primary-red);
          animation: pulse-glow-logo 2s infinite;
        }
        .auth-subtitle {
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-top: 0.5rem;
        }
        .auth-form {
          margin-top: 1.5rem;
        }
        .error-alert {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background-color: var(--color-error-dim);
          color: var(--color-error);
          border: 1px solid rgba(239, 68, 68, 0.2);
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 0.85rem;
          margin-bottom: 1.5rem;
        }
        .role-selector {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.75rem;
          margin-top: 0.25rem;
        }
        .role-option {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-light);
          padding: 1rem 0.5rem;
          border-radius: 12px;
          cursor: pointer;
          transition: var(--transition-normal);
        }
        .role-option input {
          display: none;
        }
        .role-option:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.2);
        }
        .role-option.active {
          background: var(--primary-red-dim);
          border-color: var(--primary-red-glow);
          color: #ffffff;
        }
        .role-icon {
          color: var(--text-muted);
          transition: var(--transition-fast);
        }
        .role-option.active .role-icon {
          color: var(--primary-red);
          transform: scale(1.1);
        }
        .animate-slide {
          animation: slide-down-fade 0.3s ease-out;
        }
        .btn-block {
          width: 100%;
          margin-top: 1.5rem;
          padding: 0.85rem;
        }
        .auth-footer {
          text-align: center;
          margin-top: 1.5rem;
          font-size: 0.875rem;
          color: var(--text-muted);
        }
        .auth-link {
          color: var(--primary-red);
          font-weight: 600;
        }
        .auth-link:hover {
          color: var(--primary-red-hover);
          text-decoration: underline;
        }
        @keyframes slide-down-fade {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse-glow-logo {
          0% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
          50% { filter: drop-shadow(0 0 8px rgba(229, 9, 20, 0.7)); }
          100% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
        }
      `}</style>
    </div>
  );
};

export default Register;
