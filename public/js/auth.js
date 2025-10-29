// Authentication JavaScript for FixItNow

document.addEventListener('DOMContentLoaded', function() {
    // Get form elements
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    
    // Demo login buttons
    const demoUserBtn = document.getElementById('demoUserBtn');
    const demoProviderBtn = document.getElementById('demoProviderBtn');
    const demoAdminBtn = document.getElementById('demoAdminBtn');

    // Handle login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleLogin(e);
        });
    }

    // Handle register form submission
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleRegister(e);
        });
    }

    // Demo login handlers - populate form fields
    if (demoUserBtn) {
        demoUserBtn.addEventListener('click', function() {
            console.log('Demo user button clicked - filling form');
            populateLoginForm('sarah.user@fixitnow.com', 'password123');
        });
    }

    if (demoProviderBtn) {
        demoProviderBtn.addEventListener('click', function() {
            console.log('Demo provider button clicked - filling form');
            populateLoginForm('john.provider@fixitnow.com', 'password123');
        });
    }

    if (demoAdminBtn) {
        demoAdminBtn.addEventListener('click', function() {
            console.log('Demo admin button clicked - filling form');
            populateLoginForm('admin@fixitnow.com', 'admin123');
        });
    }

    // Password visibility toggle
    const togglePassword = document.getElementById('togglePassword');
    if (togglePassword) {
        togglePassword.addEventListener('click', function() {
            const passwordInput = document.getElementById('password');
            const icon = this.querySelector('i');
            
            if (passwordInput && passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else if (passwordInput) {
                passwordInput.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    }
});



// Populate login form with demo credentials
function populateLoginForm(email, password) {
    const emailInput = document.getElementById('email') || document.querySelector('input[name="email"]');
    const passwordInput = document.getElementById('password') || document.querySelector('input[name="password"]');
    
    if (emailInput) {
        emailInput.value = email;
        emailInput.focus();
    }
    
    if (passwordInput) {
        passwordInput.value = password;
    }
    
    console.log('Form populated with demo credentials for:', email);
}

// Handle login
async function handleLogin(e) {
    const form = e.target;
    const formData = new FormData(form);
    const loginBtn = document.getElementById('loginBtn');
    const originalText = loginBtn.innerHTML;
    
    try {
        // Show loading state
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Signing In...';
        loginBtn.disabled = true;
        
        console.log('Attempting login with:', {
            email: formData.get('email'),
            password: formData.get('password') ? '[HIDDEN]' : 'EMPTY'
        });

        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: formData.get('email'),
                password: formData.get('password')
            })
        });

        console.log('Login response status:', response.status);
        const data = await response.json();
        console.log('Login response data:', data);

        if (response.ok) {
            // Store token
            localStorage.setItem('token', data.token);
            let userObj = data.user || {};
            // Ensure _id property exists
            if (!userObj._id && userObj.id) {
                userObj._id = userObj.id;
            }
            localStorage.setItem('user', JSON.stringify(userObj));
            // Show success message
            showAlert('Login successful! Redirecting...', 'success');
            // Redirect based on user role
            console.log('🔀 Redirecting user with role:', userObj.role);
            switch(userObj.role) {
                case 'admin':
                    console.log('🔀 Redirecting to admin dashboard');
                    window.location.href = '/admin/dashboard';
                    break;
                case 'provider':
                    console.log('🔀 Redirecting to provider dashboard');
                    window.location.href = '/provider/dashboard';
                    break;
                case 'user':
                default:
                    console.log('🔀 Redirecting to user dashboard');
                    window.location.href = '/user/dashboard';
                    break;
            }
        } else {
            showAlert(data.message || 'Login failed. Please try again.', 'danger');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('Network error. Please check your connection and try again.', 'danger');
    } finally {
        // Restore button state
        loginBtn.innerHTML = originalText;
        loginBtn.disabled = false;
    }
}

// Handle registration
async function handleRegister(e) {
    const form = e.target;
    const formData = new FormData(form);
    const registerBtn = document.getElementById('registerBtn');
    const originalText = registerBtn.innerHTML;
    
    // Validate passwords match
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');
    
    if (password !== confirmPassword) {
        showAlert('Passwords do not match!', 'danger');
        return;
    }
    
    try {
        // Show loading state
        registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Creating Account...';
        registerBtn.disabled = true;
        
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                email: formData.get('email'),
                password: password,
                role: formData.get('role') || 'user',
                phone: formData.get('phone'),
                address: {
                    street: formData.get('address.street') || formData.get('street') || '',
                    city: formData.get('address.city') || formData.get('city') || '',
                    state: formData.get('address.state') || formData.get('state') || '',
                    zipCode: formData.get('address.zipCode') || formData.get('zipCode') || ''
                }
            })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert('Registration successful! Please login with your credentials.', 'success');
            // Redirect to login page after 2 seconds
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
        } else {
            showAlert(data.message || 'Registration failed. Please try again.', 'danger');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAlert('Network error. Please check your connection and try again.', 'danger');
    } finally {
        // Restore button state
        registerBtn.innerHTML = originalText;
        registerBtn.disabled = false;
    }
}

// Show alert messages
function showAlert(message, type) {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    // Create new alert
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Insert alert at the top of the form container
    const container = document.querySelector('.card-body') || document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        
        // Auto-remove success alerts after 3 seconds
        if (type === 'success') {
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.remove();
                }
            }, 3000);
        }
    }
}

// Check if user is already logged in (commented out to prevent redirect flashing)
// function checkAuthStatus() {
//     const token = localStorage.getItem('token');
//     const user = localStorage.getItem('user');
//     
//     if (token && user) {
//         try {
//             const userData = JSON.parse(user);
//             // If user is logged in and on auth pages, redirect to dashboard
//             if (window.location.pathname === '/login' || window.location.pathname === '/register') {
//                 switch(userData.role) {
//                     case 'admin':
//                         window.location.href = '/admin/dashboard';
//                         break;
//                     case 'provider':
//                         window.location.href = '/provider/dashboard';
//                         break;
//                     case 'user':
//                     default:
//                         window.location.href = '/user/dashboard';
//                         break;
//                 }
//             }
//         } catch (error) {
//             // Invalid stored data, clear it
//             localStorage.removeItem('token');
//             localStorage.removeUser('user');
//         }
//     }
// }

// Uncomment if you want to auto-redirect logged-in users
// document.addEventListener('DOMContentLoaded', function() {
//     setTimeout(checkAuthStatus, 500);
// });