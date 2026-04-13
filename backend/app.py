"""
Loan & EMI Management System - Flask Backend
Main application file with all routes and database connections
"""

from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
from pymongo import MongoClient
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import os
from datetime import datetime
import math

# Initialize Flask app
app = Flask(__name__)
app.secret_key = 'your-secret-key-change-in-production'

# Enable CORS for frontend requests
CORS(app)

# MongoDB Connection
MONGO_URI = 'mongodb://localhost:27017/'
try:
    client = MongoClient(MONGO_URI)
    db = client['loan_emi_db']
    users_collection = db['users']
    loans_collection = db['loans']
    # Test connection
    client.admin.command('ismaster')
    print("✓ MongoDB connection successful")
except Exception as e:
    print(f"✗ MongoDB connection failed: {e}")

# ============ HELPER FUNCTIONS ============

def calculate_emi(principal, annual_rate, months):
    """
    Calculate EMI using the formula:
    EMI = [P × R × (1+R)^N] / [(1+R)^N – 1]
    
    Args:
        principal: Loan amount
        annual_rate: Annual interest rate (%)
        months: Number of months
    
    Returns:
        Dictionary with EMI details
    """
    try:
        # Convert annual rate to monthly rate (decimal)
        monthly_rate = annual_rate / 100 / 12
        
        if monthly_rate == 0:
            # If rate is 0, simple division
            emi = principal / months
        else:
            # EMI formula
            numerator = principal * monthly_rate * ((1 + monthly_rate) ** months)
            denominator = ((1 + monthly_rate) ** months) - 1
            emi = numerator / denominator
        
        total_amount = emi * months
        total_interest = total_amount - principal
        
        return {
            'emi': round(emi, 2),
            'total_amount': round(total_amount, 2),
            'total_interest': round(total_interest, 2),
            'monthly_rate': round(monthly_rate * 100, 4)
        }
    except Exception as e:
        return None

def login_required(f):
    """Decorator to check if user is logged in"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Please login first'}), 401
        return f(*args, **kwargs)
    return decorated_function

# ============ AUTHENTICATION ROUTES ============

@app.route('/api/register', methods=['POST'])
def register():
    """
    Register a new user
    Required fields: username, email, password
    """
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        
        # Validation
        if not username or not email or not password:
            return jsonify({'success': False, 'message': 'All fields are required'}), 400
        
        if len(password) < 4:
            return jsonify({'success': False, 'message': 'Password must be at least 4 characters'}), 400
        
        # Check if user already exists
        existing_user = users_collection.find_one({'email': email})
        if existing_user:
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        
        # Hash password and create user
        hashed_password = generate_password_hash(password)
        new_user = {
            'username': username,
            'email': email,
            'password': hashed_password,
            'created_at': datetime.now()
        }
        
        result = users_collection.insert_one(new_user)
        
        return jsonify({
            'success': True, 
            'message': 'Registration successful! Please login.',
            'user_id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/login', methods=['POST'])
def login():
    """
    Login user
    Required fields: email, password
    """
    try:
        data = request.get_json()
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        
        if not email or not password:
            return jsonify({'success': False, 'message': 'Email and password required'}), 400
        
        # Find user
        user = users_collection.find_one({'email': email})
        
        if not user or not check_password_hash(user['password'], password):
            return jsonify({'success': False, 'message': 'Invalid email or password'}), 401
        
        # Set session
        session['user_id'] = str(user['_id'])
        session['username'] = user['username']
        session['email'] = user['email']
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user_id': str(user['_id']),
            'username': user['username'],
            'email': user['email']
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/logout', methods=['POST'])
def logout():
    """Logout user"""
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'}), 200

@app.route('/api/check-session', methods=['GET'])
def check_session():
    """Check if user is logged in"""
    if 'user_id' in session:
        return jsonify({
            'success': True,
            'logged_in': True,
            'user_id': session['user_id'],
            'username': session['username'],
            'email': session['email']
        }), 200
    return jsonify({'success': True, 'logged_in': False}), 200

# ============ LOAN MANAGEMENT ROUTES ============

@app.route('/api/add-loan', methods=['POST'])
@login_required
def add_loan():
    """
    Add a new loan
    Required fields: loan_name, principal, annual_rate, months
    """
    try:
        data = request.get_json()
        user_id = session['user_id']
        
        loan_name = data.get('loan_name', '').strip()
        principal = float(data.get('principal', 0))
        annual_rate = float(data.get('annual_rate', 0))
        months = int(data.get('months', 0))
        
        # Validation
        if not loan_name or principal <= 0 or annual_rate < 0 or months <= 0:
            return jsonify({'success': False, 'message': 'Invalid input values'}), 400
        
        # Calculate EMI
        emi_details = calculate_emi(principal, annual_rate, months)
        if not emi_details:
            return jsonify({'success': False, 'message': 'Error calculating EMI'}), 400
        
        # Create loan document
        new_loan = {
            'user_id': user_id,
            'loan_name': loan_name,
            'principal': principal,
            'annual_rate': annual_rate,
            'monthly_rate': emi_details['monthly_rate'],
            'months': months,
            'emi': emi_details['emi'],
            'total_amount': emi_details['total_amount'],
            'total_interest': emi_details['total_interest'],
            'emi_paid': 0,
            'months_paid': 0,
            'amount_paid': 0,
            'created_at': datetime.now(),
            'status': 'Active'
        }
        
        result = loans_collection.insert_one(new_loan)
        
        return jsonify({
            'success': True,
            'message': 'Loan added successfully',
            'loan_id': str(result.inserted_id),
            'emi_details': emi_details
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/get-loans', methods=['GET'])
@login_required
def get_loans():
    """Get all loans for logged-in user"""
    try:
        user_id = session['user_id']
        
        loans = list(loans_collection.find({'user_id': user_id}))
        
        # Convert ObjectId to string for JSON serialization
        for loan in loans:
            loan['_id'] = str(loan['_id'])
        
        return jsonify({
            'success': True,
            'loans': loans,
            'total_loans': len(loans)
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/get-loan/<loan_id>', methods=['GET'])
@login_required
def get_loan(loan_id):
    """Get specific loan details"""
    try:
        from bson.objectid import ObjectId
        
        user_id = session['user_id']
        
        # Find loan
        loan = loans_collection.find_one({
            '_id': ObjectId(loan_id),
            'user_id': user_id
        })
        
        if not loan:
            return jsonify({'success': False, 'message': 'Loan not found'}), 404
        
        loan['_id'] = str(loan['_id'])
        
        return jsonify({
            'success': True,
            'loan': loan
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/update-payment/<loan_id>', methods=['PUT'])
@login_required
def update_payment(loan_id):
    """
    Update payment status for a loan
    Required fields: emi_count (number of EMIs paid this time)
    """
    try:
        from bson.objectid import ObjectId
        
        user_id = session['user_id']
        data = request.get_json()
        emi_count = int(data.get('emi_count', 1))
        
        if emi_count <= 0:
            return jsonify({'success': False, 'message': 'EMI count must be positive'}), 400
        
        # Find loan
        loan = loans_collection.find_one({
            '_id': ObjectId(loan_id),
            'user_id': user_id
        })
        
        if not loan:
            return jsonify({'success': False, 'message': 'Loan not found'}), 404
        
        # Check if all EMIs are already paid
        if loan['months_paid'] >= loan['months']:
            return jsonify({'success': False, 'message': 'All EMIs already paid'}), 400
        
        # Calculate new payment
        new_months_paid = min(loan['months_paid'] + emi_count, loan['months'])
        new_amount_paid = new_months_paid * loan['emi']
        
        # Update loan
        loans_collection.update_one(
            {'_id': ObjectId(loan_id)},
            {
                '$set': {
                    'months_paid': new_months_paid,
                    'emi_paid': new_months_paid,
                    'amount_paid': round(new_amount_paid, 2),
                    'status': 'Completed' if new_months_paid >= loan['months'] else 'Active'
                }
            }
        )
        
        # Get updated loan
        updated_loan = loans_collection.find_one({'_id': ObjectId(loan_id)})
        updated_loan['_id'] = str(updated_loan['_id'])
        
        return jsonify({
            'success': True,
            'message': f'{emi_count} EMI(s) marked as paid',
            'loan': updated_loan
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/delete-loan/<loan_id>', methods=['DELETE'])
@login_required
def delete_loan(loan_id):
    """Delete a loan"""
    try:
        from bson.objectid import ObjectId
        
        user_id = session['user_id']
        
        result = loans_collection.delete_one({
            '_id': ObjectId(loan_id),
            'user_id': user_id
        })
        
        if result.deleted_count == 0:
            return jsonify({'success': False, 'message': 'Loan not found'}), 404
        
        return jsonify({
            'success': True,
            'message': 'Loan deleted successfully'
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

# ============ DASHBOARD ROUTE ============

@app.route('/api/dashboard', methods=['GET'])
@login_required
def dashboard():
    """Get dashboard statistics"""
    try:
        user_id = session['user_id']
        
        loans = list(loans_collection.find({'user_id': user_id}))
        
        total_principal = sum(loan['principal'] for loan in loans)
        total_paid = sum(loan['amount_paid'] for loan in loans)
        total_pending = sum(
            (loan['total_amount'] - loan['amount_paid']) for loan in loans
        )
        active_loans = sum(1 for loan in loans if loan['status'] == 'Active')
        completed_loans = sum(1 for loan in loans if loan['status'] == 'Completed')
        
        return jsonify({
            'success': True,
            'stats': {
                'total_loans': len(loans),
                'active_loans': active_loans,
                'completed_loans': completed_loans,
                'total_principal': round(total_principal, 2),
                'total_paid': round(total_paid, 2),
                'total_pending': round(total_pending, 2)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

# ============ MAIN ROUTES ============

@app.route('/')
def index():
    """Home page"""
    return render_template('index.html')

@app.route('/dashboard')
def user_dashboard():
    """Dashboard page"""
    return render_template('dashboard.html')

@app.route('/add-loan')
def add_loan_page():
    """Add loan page"""
    return render_template('add_loan.html')

@app.route('/loans')
def loans_page():
    """View loans page"""
    return render_template('loans.html')

# ============ ERROR HANDLERS ============

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'success': False, 'message': 'Route not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({'success': False, 'message': 'Internal server error'}), 500

# ============ MAIN ============

if __name__ == '__main__':
    # Run Flask app in debug mode
    # Set debug=False in production
    app.run(debug=True, host='127.0.0.1', port=5000)
