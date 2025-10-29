// Set provider name in navbar if available
document.addEventListener('DOMContentLoaded', () => {
    const providerNameSpan = document.getElementById('providerNameNavbar');
    if (providerNameSpan) {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (user && user.firstName) {
                providerNameSpan.textContent = user.firstName + (user.lastName ? ' ' + user.lastName : '');
            }
        } catch (e) {}
    }
});
// Global logout function for sidebar/logout button
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}
// Main JavaScript functionality for FixItNow
class FixItNow {
    constructor() {
        this.baseURL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('token');
        this.user = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadUserData();
        this.initAnimations();
    }

    // Authentication
    async login(email, password, role) {
        try {
            this.showLoading('login-btn');
            const response = await fetch(`${this.baseURL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password, role })
            });

            const data = await response.json();
            this.hideLoading('login-btn');

            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                this.token = data.token;
                this.user = data.user;
                
                this.showAlert('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    this.redirectToDashboard(data.user.role);
                }, 1500);
            } else {
                this.showAlert(data.message || 'Login failed', 'error');
            }
        } catch (error) {
            this.hideLoading('login-btn');
            this.showAlert('Network error. Please try again.', 'error');
            console.error('Login error:', error);
        }
    }

    async register(userData) {
        try {
            this.showLoading('register-btn');
            const response = await fetch(`${this.baseURL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();
            this.hideLoading('register-btn');

            if (response.ok) {
                this.showAlert('Registration successful! Redirecting...', 'success');
                setTimeout(() => {
                    // Redirect to dashboard based on role
                    if (userData.role === 'provider') {
                        window.location.href = '/provider/dashboard';
                    } else if (userData.role === 'admin') {
                        window.location.href = '/admin/dashboard';
                    } else {
                        window.location.href = '/user/dashboard';
                    }
                }, 2000);
            } else {
                this.showAlert(data.message || 'Registration failed', 'error');
            }
        } catch (error) {
            this.hideLoading('register-btn');
            this.showAlert('Network error. Please try again.', 'error');
            console.error('Registration error:', error);
        }
    }

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.token = null;
        this.user = null;
        window.location.href = '/';
    }

    redirectToDashboard(role) {
        const dashboards = {
            'user': '/user/dashboard',
            'provider': '/provider/dashboard', 
            'admin': '/admin/dashboard'
        };
        window.location.href = dashboards[role] || '/';
    }

    // API calls with authentication
    async apiCall(endpoint, options = {}) {
        // Always use the latest token from localStorage
        this.token = localStorage.getItem('token');
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, config);
            if (response.status === 401) {
                // Token expired or invalid, force logout
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
                return { ok: false, status: 401, message: 'Unauthorized' };
            }
            const data = await response.json();
            return { ok: response.ok, data, status: response.status };
        } catch (error) {
            console.error('API call error:', error);
            return { ok: false, error: error.message };
        }
    }

    // User data management
    async loadUserData() {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                this.user = JSON.parse(storedUser);
            } catch (e) {
                console.error('Invalid user data in localStorage:', e);
                localStorage.removeItem('user');
                this.user = null;
            }
        }

        if (this.token && this.user) {
            try {
                // Refresh user data from server
                const response = await this.apiCall('/auth/me');
                if (response.ok && response.data) {
                    this.user = response.data.user || response.data;
                    localStorage.setItem('user', JSON.stringify(this.user));
                } else {
                    // Don't clear auth immediately, use stored data
                    console.log('Token validation issue, using stored data');
                }
            } catch (error) {
                console.error('Error validating token:', error);
                // Don't clear auth on network error, just use stored data
            }
        }
    }

    clearAuth() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }

    // UI Helpers
    showLoading(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.classList.add('loading');
            element.disabled = true;
        }
    }

    hideLoading(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.classList.remove('loading');
            element.disabled = false;
        }
    }

    showAlert(message, type = 'info', duration = 5000) {
        // Remove existing alerts
        const existingAlerts = document.querySelectorAll('.alert-custom, .alert-success-custom');
        existingAlerts.forEach(alert => alert.remove());

        const alertClass = type === 'success' ? 'alert-success-custom' : 'alert-custom';
        const alertHTML = `
            <div class="${alertClass} fade-in" style="position: fixed; top: 20px; right: 20px; z-index: 9999; max-width: 400px;">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                ${message}
                <button type="button" class="btn-close" onclick="this.parentElement.remove()">×</button>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', alertHTML);

        if (duration > 0) {
            setTimeout(() => {
                const alert = document.querySelector(`.${alertClass}`);
                if (alert) alert.remove();
            }, duration);
        }
    }

    // Form validation
    validateForm(formData, rules) {
        const errors = [];

        for (const [field, value] of Object.entries(formData)) {
            const rule = rules[field];
            if (!rule) continue;

            if (rule.required && (!value || value.trim() === '')) {
                errors.push(`${field} is required`);
                continue;
            }

            if (rule.minLength && value.length < rule.minLength) {
                errors.push(`${field} must be at least ${rule.minLength} characters`);
            }

            if (rule.email && value && !this.isValidEmail(value)) {
                errors.push(`${field} must be a valid email address`);
            }

            if (rule.phone && value && !this.isValidPhone(value)) {
                errors.push(`${field} must be a valid phone number`);
            }
        }

        return errors;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhone(phone) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
    }

    // Event listeners
    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Register form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', this.handleRegister.bind(this));
        }

        // Logout buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('logout-btn')) {
                e.preventDefault();
                this.logout();
            }
        });

        // Password toggle
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('password-toggle')) {
                this.togglePassword(e.target);
            }
        });

        // Role selection
        document.addEventListener('click', (e) => {
            if (e.target.closest('.role-option')) {
                this.selectRole(e.target.closest('.role-option'));
            }
        });
    }

    handleLogin(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const email = formData.get('email');
        const password = formData.get('password');
        const role = formData.get('role') || document.querySelector('.role-option.selected')?.dataset.role;

        if (!role) {
            this.showAlert('Please select a role', 'error');
            return;
        }

        this.login(email, password, role);
    }

    handleRegister(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const userData = {
            name: formData.get('name'),
            email: formData.get('email'),
            password: formData.get('password'),
            phone: formData.get('phone'),
            role: formData.get('role') || document.querySelector('.role-option.selected')?.dataset.role
        };

        // Validation rules
        const rules = {
            name: { required: true, minLength: 2 },
            email: { required: true, email: true },
            password: { required: true, minLength: 6 },
            phone: { required: true, phone: true },
            role: { required: true }
        };

        const errors = this.validateForm(userData, rules);
        if (errors.length > 0) {
            this.showAlert(errors.join('<br>'), 'error');
            return;
        }

        // Check password confirmation
        const confirmPassword = formData.get('confirmPassword');
        if (userData.password !== confirmPassword) {
            this.showAlert('Passwords do not match', 'error');
            return;
        }

        this.register(userData);
    }

    togglePassword(button) {
        const input = button.previousElementSibling;
        const icon = button.querySelector('i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }

    selectRole(roleElement) {
        // Remove active class from all role options
        document.querySelectorAll('.role-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        // Add active class to selected role
        roleElement.classList.add('selected');
        
        // Update hidden input if exists
        const roleInput = document.querySelector('input[name="role"]');
        if (roleInput) {
            roleInput.value = roleElement.dataset.role;
        }
    }

    // Animations
    initAnimations() {
        // Intersection Observer for scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                }
            });
        }, observerOptions);

        // Observe elements for animation
        document.querySelectorAll('.service-card, .feature-card, .stat-card').forEach(el => {
            observer.observe(el);
        });
    }

    // Utility functions
    formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Check authentication status
    isAuthenticated() {
        return this.token && this.user;
    }

    hasRole(role) {
        return this.user && this.user.role === role;
    }
}

// Initialize the app
const app = new FixItNow();

// Homepage Interactive Features
document.addEventListener('DOMContentLoaded', function() {
    // Animate elements on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);

    // Observe service cards
    document.querySelectorAll('.service-card').forEach(card => {
        observer.observe(card);
        
        // Add stagger delay
        const index = Array.from(card.parentNode.children).indexOf(card);
        card.style.animationDelay = `${index * 0.1}s`;
    });

    // Observe testimonials
    document.querySelectorAll('.testimonial-card').forEach(card => {
        observer.observe(card);
    });

    // Observe how-it-works steps
    document.querySelectorAll('.step-icon').forEach(step => {
        observer.observe(step);
    });

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Counter animation for stats
    function animateCounters() {
        const counters = document.querySelectorAll('.stat-number');
        counters.forEach(counter => {
            const target = parseInt(counter.textContent.replace(/\D/g, ''));
            const increment = target / 100;
            let current = 0;
            const suffix = counter.textContent.replace(/[0-9]/g, '');
            
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                counter.textContent = Math.floor(current) + suffix;
            }, 20);
        });
    }

    // Trigger counter animation when hero section is visible
    const heroSection = document.querySelector('.hero');
    if (heroSection) {
        const heroObserver = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(animateCounters, 500);
                    heroObserver.disconnect();
                }
            });
        }, { threshold: 0.5 });
        
        heroObserver.observe(heroSection);
    }

    // Interactive service card effects
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });

    // Add parallax effect to hero background
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const heroBg = document.querySelector('.hero-bg-animation');
        if (heroBg) {
            heroBg.style.transform = `translateY(${scrolled * 0.5}px)`;
        }
    });

    // Add typing effect to hero title
    function typeWriter(element, text, speed = 100) {
        let i = 0;
        element.innerHTML = '';
        function type() {
            if (i < text.length) {
                element.innerHTML += text.charAt(i);
                i++;
                setTimeout(type, speed);
            }
        }
        type();
    }

    // Optional: Add typing effect to hero title on load
    // const heroTitle = document.querySelector('.hero-title');
    // if (heroTitle) {
    //     const originalText = heroTitle.textContent;
    //     setTimeout(() => typeWriter(heroTitle, originalText, 50), 1000);
    // }
});

// Add CSS classes for scroll animations
const style = document.createElement('style');
style.textContent = `
    .service-card,
    .testimonial-card,
    .step-icon {
        opacity: 0;
        transform: translateY(30px);
        transition: all 0.6s ease;
    }
    
    .service-card.animate-in,
    .testimonial-card.animate-in,
    .step-icon.animate-in {
        opacity: 1;
        transform: translateY(0);
    }
    
    @media (prefers-reduced-motion: reduce) {
        .service-card,
        .testimonial-card,
        .step-icon {
            opacity: 1;
            transform: none;
        }
    }
`;
document.head.appendChild(style);

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FixItNow;
}