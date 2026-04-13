const Loan = require('../models/Loan');

const calculateEMI = (amount, interest, tenure) => {
  const monthlyRate = interest / 12 / 100; // monthly interest rate
  const emi = (amount * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
              (Math.pow(1 + monthlyRate, tenure) - 1);
  return Math.round(emi * 100) / 100; // round to 2 decimal places
};

const addLoan = async (req, res) => {
  try {
    const { amount, interest, tenure } = req.body;
    const userId = req.user.id;

    const emi = calculateEMI(amount, interest, tenure);

    const loan = new Loan({
      amount,
      interest,
      tenure,
      emi,
      userId,
    });

    await loan.save();
    res.status(201).json(loan);
  } catch (error) {
    console.error('Loan add error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getLoans = async (req, res) => {
  try {
    const userId = req.user.id;
    const loans = await Loan.find({ userId });
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

const payEMI = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const loan = await Loan.findOne({ _id: id, userId });
    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    loan.status = 'paid';
    await loan.save();

    res.json(loan);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { addLoan, getLoans, payEMI };