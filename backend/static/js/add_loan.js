/**
 * Add Loan Page JavaScript
 * Handles loan creation and EMI calculations
 */

let currentLoanData = null;

document.addEventListener('DOMContentLoaded', function() {
    const loanForm = document.getElementById('loanForm');
    if (loanForm) {
        loanForm.addEventListener('submit', handleLoanSubmit);
    }
});

/**
 * Handle loan form submission
 * Calculates EMI and displays results
 */
function handleLoanSubmit(e) {
    e.preventDefault();

    // Get form values
    const loanName = document.getElementById('loanName').value.trim();
    const principal = parseFloat(document.getElementById('principal').value);
    const annualRate = parseFloat(document.getElementById('annualRate').value);
    const months = parseInt(document.getElementById('months').value);

    // Validation
    if (!loanName || principal <= 0 || annualRate < 0 || months <= 0) {
        showAlert('Please enter valid values', 'error');
        return;
    }

    // Calculate EMI
    calculateEMI(principal, annualRate, months);

    // Store data for later submission
    currentLoanData = {
        loan_name: loanName,
        principal: principal,
        annual_rate: annualRate,
        months: months
    };

    // Show results
    displayEMIResults();
}

/**
 * Calculate EMI using the formula:
 * EMI = [P × R × (1+R)^N] / [(1+R)^N – 1]
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (%)
 * @param {number} months - Number of months
 */
function calculateEMI(principal, annualRate, months) {
    try {
        // Convert annual rate to monthly rate (decimal)
        const monthlyRate = annualRate / 100 / 12;

        let emi, totalAmount, totalInterest;

        if (monthlyRate === 0) {
            // If rate is 0, simple division
            emi = principal / months;
            totalAmount = principal;
            totalInterest = 0;
        } else {
            // EMI formula
            const numerator = principal * monthlyRate * Math.pow(1 + monthlyRate, months);
            const denominator = Math.pow(1 + monthlyRate, months) - 1;
            emi = numerator / denominator;
            totalAmount = emi * months;
            totalInterest = totalAmount - principal;
        }

        // Round to 2 decimal places
        emi = Math.round(emi * 100) / 100;
        totalAmount = Math.round(totalAmount * 100) / 100;
        totalInterest = Math.round(totalInterest * 100) / 100;
        const monthlyRatePercent = (monthlyRate * 100).toFixed(4);

        // Display results
        document.getElementById('emiAmount').textContent = formatCurrency(emi);
        document.getElementById('totalAmount').textContent = formatCurrency(totalAmount);
        document.getElementById('totalInterest').textContent = formatCurrency(totalInterest);
        document.getElementById('monthlyRate').textContent = monthlyRatePercent + '%';

        // Store calculated values for submission
        currentLoanData.emi = emi;
        currentLoanData.total_amount = totalAmount;
        currentLoanData.total_interest = totalInterest;

    } catch (error) {
        console.error('Error calculating EMI:', error);
        showAlert('Error calculating EMI', 'error');
    }
}

/**
 * Display EMI calculation results
 */
function displayEMIResults() {
    const resultsSection = document.getElementById('emiResults');
    if (resultsSection) {
        resultsSection.style.display = 'block';
        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }
}

/**
 * Confirm and add loan to database
 */
async function confirmAddLoan() {
    if (!currentLoanData) {
        showAlert('Please calculate EMI first', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/add-loan`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(currentLoanData)
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Loan added successfully! Redirecting...', 'success');
            // Reset form after a moment
            setTimeout(() => {
                resetForm();
                window.location.href = '/loans';
            }, 1500);
        } else {
            showAlert(data.message || 'Error adding loan', 'error');
        }
    } catch (error) {
        console.error('Error adding loan:', error);
        showAlert('Error adding loan. Please try again.', 'error');
    }
}

/**
 * Reset the form
 */
function resetForm() {
    document.getElementById('loanForm').reset();
    const resultsSection = document.getElementById('emiResults');
    if (resultsSection) {
        resultsSection.style.display = 'none';
    }
    currentLoanData = null;
}

console.log('✓ Add_loan.js loaded successfully');
