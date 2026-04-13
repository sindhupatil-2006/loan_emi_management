/**
 * Main JavaScript file for Loan & EMI Management System
 * Handles authentication, common utilities, and UI interactions
 */

// API Base URL - Change this if backend is on a different URL
const API_BASE_URL = 'http://localhost:5000/api';

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', function() {
    checkUserSession();
    setupEventListeners();
});

/**
 * Setup event listeners for forms and buttons
 */
function setupEventListeners() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

// ============ AUTHENTICATION FUNCTIONS ============

/**
 * Check if user is already logged in
 * If logged in, show dashboard section; otherwise show auth section
 */
async function checkUserSession() {
    try {
        const response = await fetch(`${API_BASE_URL}/check-session`, {
            method: 'GET',
            credentials: 'include', // Include cookies for session
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.logged_in) {
            // User is logged in
            showDashboard(data.username);
            updateNavbar(data.username);
        } else {
            // User is not logged in
            showAuthSection();
            updateNavbar(null);
        }
    } catch (error) {
        console.error('Error checking session:', error);
        showAuthSection();
    }
}

/**
 * Show authentication section
 */
function showAuthSection() {
    const authSection = document.getElementById('authSection');
    const dashboardSection = document.getElementById('dashboardSection');

    if (authSection) authSection.style.display = 'block';
    if (dashboardSection) dashboardSection.style.display = 'none';
}

/**
 * Show dashboard section
 */
function showDashboard(username) {
    const authSection = document.getElementById('authSection');
    const dashboardSection = document.getElementById('dashboardSection');
    const welcomeUsername = document.getElementById('welcomeUsername');

    if (authSection) authSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    if (welcomeUsername) welcomeUsername.textContent = username;
}

/**
 * Update navigation bar based on login status
 */
function updateNavbar(username) {
    const navLoans = document.getElementById('navLoans');
    const navDashboard = document.getElementById('navDashboard');
    const navLogout = document.getElementById('navLogout');

    if (username) {
        // User is logged in
        if (navLoans) navLoans.style.display = 'block';
        if (navDashboard) navDashboard.style.display = 'block';
        if (navLogout) navLogout.style.display = 'block';
    } else {
        // User is not logged in
        if (navLoans) navLoans.style.display = 'none';
        if (navDashboard) navDashboard.style.display = 'none';
        if (navLogout) navLogout.style.display = 'none';
    }
}

/**
 * Handle user login
 */
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!email || !password) {
        showAlert('Please fill all fields', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Login successful! Redirecting...', 'success');
            // Clear form
            document.getElementById('loginForm').reset();
            
            // Wait a moment then redirect
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);
        } else {
            showAlert(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Error during login:', error);
        showAlert('Error during login. Please try again.', 'error');
    }
}

/**
 * Handle user registration
 */
async function handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value.trim();

    if (!username || !email || !password) {
        showAlert('Please fill all fields', 'error');
        return;
    }

    if (password.length < 4) {
        showAlert('Password must be at least 4 characters', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Registration successful! Please login.', 'success');
            // Clear form
            document.getElementById('registerForm').reset();
            // Toggle to login form after a moment
            setTimeout(() => {
                toggleForms();
            }, 1000);
        } else {
            showAlert(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Error during registration:', error);
        showAlert('Error during registration. Please try again.', 'error');
    }
}

/**
 * Toggle between login and register forms
 */
function toggleForms() {
    const loginBox = document.getElementById('loginBox');
    const registerBox = document.getElementById('registerBox');

    if (loginBox && registerBox) {
        loginBox.style.display = loginBox.style.display === 'none' ? 'block' : 'none';
        registerBox.style.display = registerBox.style.display === 'none' ? 'block' : 'none';
    }
}

/**
 * Logout user
 */
async function logout() {
    try {
        const response = await fetch(`${API_BASE_URL}/logout`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Logged out successfully', 'success');
            // Redirect to home after a moment
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);
        }
    } catch (error) {
        console.error('Error during logout:', error);
        showAlert('Error during logout', 'error');
    }
}

// ============ UTILITY FUNCTIONS ============

/**
 * Show alert/message modal
 */
function showAlert(message, type = 'info') {
    const modal = document.getElementById('alertModal');
    const messageElement = document.getElementById('alertMessage');

    if (modal && messageElement) {
        messageElement.textContent = message;
        messageElement.className = `alert alert-${type}`;
        modal.style.display = 'block';
    }
}

/**
 * Close alert modal
 */
function closeAlert() {
    const modal = document.getElementById('alertModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Format currency in Indian Rupees
 */
function formatCurrency(amount) {
    return '₹' + parseFloat(amount).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Format date to readable format
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Calculate progress percentage
 */
function calculateProgress(paid, total) {
    return Math.round((paid / total) * 100);
}

/**
 * Close modal when clicking outside of it
 */
window.onclick = function(event) {
    const alertModal = document.getElementById('alertModal');
    const loanModal = document.getElementById('loanModal');
    const paymentModal = document.getElementById('paymentModal');

    if (event.target === alertModal) {
        closeAlert();
    }
    if (event.target === loanModal) {
        closeLoanModal();
    }
    if (event.target === paymentModal) {
        closePaymentModal();
    }
}

/**
 * Close loan details modal
 */
function closeLoanModal() {
    const modal = document.getElementById('loanModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Close payment modal
 */
function closePaymentModal() {
    const modal = document.getElementById('paymentModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// ============ CONSOLE LOG ============

console.log('✓ Main.js loaded successfully');
