import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const { name, email, password } = formData;

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/register', formData);
      localStorage.setItem('token', res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-card">
        <div className="auth-hero">
          <img src="/loan-hero.svg" alt="Loan hero" className="hero-image" />
        </div>
        <div className="auth-body">
          <h2>Register</h2>
          <p className="subtitle">Create your account and start managing loans instantly.</p>
          {error && <p className="error">{error}</p>}
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                name="name"
                value={name}
                onChange={onChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={email}
                onChange={onChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                name="password"
                value={password}
                onChange={onChange}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">Register</button>
          </form>
          <p className="helper-text">Already have an account? <Link to="/login">Login</Link></p>
        </div>
      </section>
    </div>
  );
};

export default Register;