/**
 * Dashboard Page JavaScript
 * Displays loan statistics and financial overview
 */

document.addEventListener('DOMContentLoaded', function() {
    loadDashboardData();
});

/**
 * Load and display dashboard statistics
 */
async function loadDashboardData() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            displayDashboardStats(data.stats);
        } else {
            showAlert('Error loading dashboard data', 'error');
        }
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        showAlert('Error loading dashboard data', 'error');
    }
}

/**
 * Display dashboard statistics on the page
 * @param {Object} stats - Statistics object containing loan data
 */
function displayDashboardStats(stats) {
    // Update loan counts
    document.getElementById('totalLoans').textContent = stats.total_loans;
    document.getElementById('activeLoans').textContent = stats.active_loans;
    document.getElementById('completedLoans').textContent = stats.completed_loans;

    // Update financial statistics
    document.getElementById('totalPrincipal').textContent = formatCurrency(stats.total_principal);
    document.getElementById('amountPaid').textContent = formatCurrency(stats.total_paid);
    document.getElementById('amountPending').textContent = formatCurrency(stats.total_pending);
}

console.log('✓ Dashboard.js loaded successfully');
