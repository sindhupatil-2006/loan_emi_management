/**
 * Loans List Page JavaScript
 * Displays user's loans, handles payment updates, and loan deletion
 */

let allLoans = [];
let selectedLoanId = null;

document.addEventListener('DOMContentLoaded', function() {
    loadLoans();

    // Setup payment form
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', handlePaymentSubmit);
    }
});

/**
 * Load all loans for the user
 */
async function loadLoans() {
    try {
        const response = await fetch(`${API_BASE_URL}/get-loans`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            allLoans = data.loans;
            displayLoans();
        } else {
            showAlert('Error loading loans', 'error');
        }
    } catch (error) {
        console.error('Error fetching loans:', error);
        showAlert('Error loading loans', 'error');
    }
}

/**
 * Display loans on the page
 */
function displayLoans() {
    const container = document.getElementById('loansContainer');
    const emptyState = document.getElementById('emptyState');

    if (!container) return;

    if (allLoans.length === 0) {
        container.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    container.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';

    // Clear existing loans
    container.innerHTML = '';

    // Display each loan
    allLoans.forEach(loan => {
        const loanCard = createLoanCard(loan);
        container.appendChild(loanCard);
    });
}

/**
 * Create a loan card element
 * @param {Object} loan - Loan object
 * @returns {HTMLElement} - Loan card element
 */
function createLoanCard(loan) {
    const card = document.createElement('div');
    card.className = `loan-card ${loan.status.toLowerCase()}`;

    // Calculate progress
    const progress = calculateProgress(loan.months_paid, loan.months);
    const progressPercentage = progress;

    // Create card HTML
    card.innerHTML = `
        <div class="loan-header">
            <div class="loan-name">${loan.loan_name}</div>
            <span class="loan-status ${loan.status.toLowerCase() === 'active' ? 'active' : 'completed'}">
                ${loan.status}
            </span>
        </div>

        <div class="loan-details">
            <div class="detail-item">
                <div class="detail-label">Principal</div>
                <div class="detail-value amount">${formatCurrency(loan.principal)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Monthly EMI</div>
                <div class="detail-value amount">${formatCurrency(loan.emi)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Monthly Rate</div>
                <div class="detail-value">${loan.monthly_rate.toFixed(4)}%</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Total Months</div>
                <div class="detail-value">${loan.months}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Months Paid</div>
                <div class="detail-value">${loan.months_paid}/${loan.months}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Amount Paid</div>
                <div class="detail-value amount">${formatCurrency(loan.amount_paid)}</div>
            </div>
        </div>

        <div class="progress-bar-container">
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progressPercentage}%"></div>
            </div>
            <p class="progress-text">${progressPercentage}% Completed</p>
        </div>

        <div class="loan-footer">
            <button type="button" class="btn btn-secondary" onclick="viewLoanDetails('${loan._id}')">
                👁️ View Details
            </button>
            ${loan.status.toLowerCase() === 'active' ? `
                <button type="button" class="btn btn-success" onclick="openPaymentModal('${loan._id}', ${loan.months_paid})">
                    💳 Mark EMI Paid
                </button>
            ` : ''}
            <button type="button" class="btn btn-danger" onclick="deleteLoan('${loan._id}')">
                🗑️ Delete
            </button>
        </div>
    `;

    return card;
}

/**
 * View detailed loan information
 */
async function viewLoanDetails(loanId) {
    const loan = allLoans.find(l => l._id === loanId);

    if (!loan) {
        showAlert('Loan not found', 'error');
        return;
    }

    const modal = document.getElementById('loanModal');
    const content = document.getElementById('loanModalContent');

    if (!modal || !content) return;

    const progress = calculateProgress(loan.months_paid, loan.months);

    content.innerHTML = `
        <h2>${loan.loan_name}</h2>
        <div class="loan-details">
            <div class="detail-item">
                <div class="detail-label">Principal Amount</div>
                <div class="detail-value amount">${formatCurrency(loan.principal)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Annual Interest Rate</div>
                <div class="detail-value">${loan.annual_rate}%</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Monthly Interest Rate</div>
                <div class="detail-value">${loan.monthly_rate.toFixed(4)}%</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Loan Tenure</div>
                <div class="detail-value">${loan.months} Months</div>
            </div>
        </div>

        <div class="financial-stats">
            <h3>Financial Summary</h3>
            <div class="stats-container">
                <div class="financial-stat">
                    <label>Monthly EMI</label>
                    <div class="amount">${formatCurrency(loan.emi)}</div>
                </div>
                <div class="financial-stat">
                    <label>Total Interest</label>
                    <div class="amount">${formatCurrency(loan.total_interest)}</div>
                </div>
                <div class="financial-stat">
                    <label>Total Amount to Pay</label>
                    <div class="amount">${formatCurrency(loan.total_amount)}</div>
                </div>
            </div>
        </div>

        <div class="financial-stats">
            <h3>Payment Status</h3>
            <div class="stats-container">
                <div class="financial-stat">
                    <label>EMIs Paid</label>
                    <div class="amount success">${loan.months_paid}/${loan.months}</div>
                </div>
                <div class="financial-stat">
                    <label>Amount Paid</label>
                    <div class="amount success">${formatCurrency(loan.amount_paid)}</div>
                </div>
                <div class="financial-stat">
                    <label>Amount Remaining</label>
                    <div class="amount pending">${formatCurrency(loan.total_amount - loan.amount_paid)}</div>
                </div>
            </div>
        </div>

        <div class="progress-bar-container">
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progress}%"></div>
            </div>
            <p class="progress-text">${progress}% Completed</p>
        </div>

        <div class="info-box">
            <h4>Loan Information</h4>
            <ul>
                <li><strong>Created:</strong> ${formatDate(loan.created_at)}</li>
                <li><strong>Status:</strong> ${loan.status}</li>
                <li><strong>EMI Formula:</strong> EMI = [P × R × (1+R)^N] / [(1+R)^N – 1]</li>
            </ul>
        </div>
    `;

    modal.style.display = 'block';
}

/**
 * Open payment modal for marking EMI as paid
 */
function openPaymentModal(loanId, monthsPaid) {
    selectedLoanId = loanId;
    const modal = document.getElementById('paymentModal');
    const currentEmiCount = document.getElementById('currentEmiCount');

    if (modal && currentEmiCount) {
        currentEmiCount.textContent = monthsPaid;
        modal.style.display = 'block';
    }
}

/**
 * Handle payment form submission
 */
async function handlePaymentSubmit(e) {
    e.preventDefault();

    if (!selectedLoanId) {
        showAlert('No loan selected', 'error');
        return;
    }

    const emiCount = parseInt(document.getElementById('emiCount').value);

    if (emiCount <= 0) {
        showAlert('Please enter a valid number of EMIs', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/update-payment/${selectedLoanId}`, {
            method: 'PUT',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ emi_count: emiCount })
        });

        const data = await response.json();

        if (data.success) {
            showAlert(`${emiCount} EMI(s) marked as paid successfully!`, 'success');
            closePaymentModal();
            // Reload loans
            setTimeout(() => {
                loadLoans();
            }, 1000);
        } else {
            showAlert(data.message || 'Error updating payment', 'error');
        }
    } catch (error) {
        console.error('Error updating payment:', error);
        showAlert('Error updating payment', 'error');
    }
}

/**
 * Delete a loan
 */
async function deleteLoan(loanId) {
    if (!confirm('Are you sure you want to delete this loan? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/delete-loan/${loanId}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Loan deleted successfully', 'success');
            // Reload loans
            setTimeout(() => {
                loadLoans();
            }, 1000);
        } else {
            showAlert(data.message || 'Error deleting loan', 'error');
        }
    } catch (error) {
        console.error('Error deleting loan:', error);
        showAlert('Error deleting loan', 'error');
    }
}

// Add this CSS for the progress bar in the HTML head or style.css
const progressBarStyle = document.createElement('style');
progressBarStyle.textContent = `
    .progress-bar-container {
        margin: 15px 0;
        padding: 10px 0;
    }

    .progress-bar {
        width: 100%;
        height: 8px;
        background-color: #e0e0e0;
        border-radius: 4px;
        overflow: hidden;
    }

    .progress-fill {
        height: 100%;
        background-color: #4CAF50;
        transition: width 0.3s ease;
    }

    .progress-text {
        text-align: center;
        font-size: 0.85em;
        color: #666;
        margin-top: 5px;
    }
`;
document.head.appendChild(progressBarStyle);

console.log('✓ Loans.js loaded successfully');
