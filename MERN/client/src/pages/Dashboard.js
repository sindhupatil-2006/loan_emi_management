import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const [loans, setLoans] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchLoans = async () => {
      try {
        const res = await api.get('/loans');
        setLoans(res.data);
      } catch (err) {
        setError('Failed to fetch loans');
      }
    };
    fetchLoans();
  }, []);

  const handlePay = async (id) => {
    try {
      await api.put(`/loans/${id}/pay`);
      setLoans(loans.map(loan => loan._id === id ? { ...loan, status: 'paid' } : loan));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark as paid');
    }
  };

  const totalLoans = loans.length;
  const paidLoans = loans.filter(loan => loan.status === 'paid').length;
  const unpaidLoans = totalLoans - paidLoans;

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero card-glow">
        <div>
          <h2>Loan Dashboard</h2>
          <p>Track EMI status, review paid and unpaid loans, and manage your money with ease.</p>
        </div>
        <img src="/loan-hero.svg" alt="Loan hero" className="dashboard-hero-image" />
      </section>
      <div className="stats-grid">
        <article className="stat-card">
          <span>Total Loans</span>
          <strong>{totalLoans}</strong>
        </article>
        <article className="stat-card stat-paid">
          <span>Paid Loans</span>
          <strong>{paidLoans}</strong>
        </article>
        <article className="stat-card stat-unpaid">
          <span>Unpaid Loans</span>
          <strong>{unpaidLoans}</strong>
        </article>
      </div>
      <div className="dashboard-actions">
        <Link to="/add-loan" className="btn btn-primary">Add New Loan</Link>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-card">
        <table className="table">
        <thead>
          <tr>
            <th>Amount</th>
            <th>Interest (%)</th>
            <th>Tenure (months)</th>
            <th>EMI</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {loans.map(loan => (
            <tr key={loan._id}>
              <td>{loan.amount}</td>
              <td>{loan.interest}</td>
              <td>{loan.tenure}</td>
              <td>{loan.emi}</td>
              <td>{loan.status}</td>
              <td>
                {loan.status === 'active' && (
                  <button onClick={() => handlePay(loan._id)} className="btn">Pay</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
};

export default Dashboard;