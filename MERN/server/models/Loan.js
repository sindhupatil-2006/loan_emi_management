const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
  },
  interest: {
    type: Number,
    required: true, // annual interest rate in %
  },
  tenure: {
    type: Number,
    required: true, // in months
  },
  emi: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'paid'],
    default: 'active',
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Loan', loanSchema);