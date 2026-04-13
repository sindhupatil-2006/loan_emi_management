const express = require('express');
const { addLoan, getLoans, payEMI } = require('../controllers/loanController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, addLoan);
router.get('/', auth, getLoans);
router.put('/:id/pay', auth, payEMI);

module.exports = router;