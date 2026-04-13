import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { calculateEMI } from '../utils/emiCalculator';

const AddLoan = () => {
  const [formData, setFormData] = useState({
    amount: '',
    interest: '',
    tenure: '',
  });
  const [emi, setEmi] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
    }
  }, [navigate]);

  const { amount, interest, tenure } = formData;

  const onChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };
    setFormData(updated);

    const amountValue = parseFloat(updated.amount);
    const interestValue = parseFloat(updated.interest);
    const tenureValue = parseInt(updated.tenure, 10);

    if (!Number.isNaN(amountValue) && !Number.isNaN(interestValue) && !Number.isNaN(tenureValue)) {
      const calculatedEmi = calculateEMI(amountValue, interestValue, tenureValue);
      setEmi(calculatedEmi);
    } else {
      setEmi(null);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/loans', formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add loan');
    }
  };

  return (
    <div className="loan-page">
      <section className="loan-card card-glow">
        <div className="loan-card-copy">
          <h2>Add a New Loan</h2>
          <p>Enter your loan details and preview the EMI before saving.</p>
        </div>
        <img src="/loan-hero.svg" alt="Loan hero" className="loan-hero-image" />
      </section>
      <section className="loan-form-card">
        <h3>Loan details</h3>
        {error && <p className="error">{error}</p>}
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label>Loan Amount</label>
            <input
              type="number"
              name="amount"
              value={amount}
              onChange={onChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Interest Rate (% per annum)</label>
            <input
              type="number"
              step="0.01"
              name="interest"
              value={interest}
              onChange={onChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Tenure (months)</label>
            <input
              type="number"
              name="tenure"
              value={tenure}
              onChange={onChange}
              required
            />
          </div>
          {emi !== null && (
            <div className="emi-preview card-glow">
              <p>Estimated EMI</p>
              <strong>{emi}</strong>
            </div>
          )}
          <button type="submit" className="btn btn-primary">Add Loan</button>
        </form>
      </section>
    </div>
  );
};

export default AddLoan;