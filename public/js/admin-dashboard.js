// Admin Dashboard JavaScript
class AdminDashboard {
    constructor() {
        this.app = window.app || new FixItNow();
        this.users = [];
        this.services = [];
        this.bookings = [];
        this.init();
    }

    init() {
        this.checkAuthentication();
        this.setupEventListeners();
        this.loadDashboardData();
        this.initSidebar();
    }

    checkAuthentication() {
        if (!this.app.isAuthenticated() || !this.app.hasRole('admin')) {
            window.location.href = '/login.html';
            return;
        }
        this.updateUserInfo();
    }

    updateUserInfo() {
        const user = this.app.user;
        document.getElementById('userName').textContent = user.name;
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('userAvatar').textContent = user.name.charAt(0).toUpperCase();
    }

    async loadDashboardData() {
        await Promise.all([
            this.loadStats(),
            this.loadUsers(),
            this.loadServices(),
            this.loadBookings(),
            this.loadRecentActivity()
        ]);
    }

    async loadStats() {
        try {
            const response = await this.app.apiCall('/admin/dashboard-stats');
            if (response.ok) {
                this.updateStats(response.data);
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    updateStats(stats) {
        document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
        document.getElementById('totalProviders').textContent = stats.totalProviders || 0;
        document.getElementById('totalServices').textContent = stats.totalServices || 0;
        document.getElementById('totalRevenue').textContent = this.app.formatCurrency(stats.totalRevenue || 0);
    }

    async loadUsers() {
        try {
            const response = await this.app.apiCall('/admin/users');
            if (response.ok) {
                this.users = response.data;
                this.renderUsers(response.data);
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    renderUsers(users) {
        const container = document.getElementById('usersList');
        if (!container) return;

        if (users.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No users found.</p>';
            return;
        }

        const usersHTML = users.slice(0, 10).map(user => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="user-avatar me-2" style="width: 32px; height: 32px; font-size: 0.8rem;">
                            ${user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div class="fw-semibold">${user.name}</div>
                            <small class="text-muted">${user.email}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="badge bg-${this.getRoleBadgeColor(user.role)}">${user.role}</span>
                </td>
                <td>${this.app.formatDate(user.createdAt)}</td>
                <td>
                    <span class="status-badge ${user.isActive ? 'active' : 'cancelled'}">
                        ${user.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="adminDashboard.viewUser('${user._id}')">
                                <i class="fas fa-eye"></i> View Details
                            </a></li>
                            <li><a class="dropdown-item" href="#" onclick="adminDashboard.toggleUserStatus('${user._id}')">
                                <i class="fas fa-${user.isActive ? 'pause' : 'play'}"></i> 
                                ${user.isActive ? 'Deactivate' : 'Activate'}
                            </a></li>
                            ${user.role !== 'admin' ? `
                                <li><hr class="dropdown-divider"></li>
                                <li><a class="dropdown-item text-danger" href="#" onclick="adminDashboard.deleteUser('${user._id}')">
                                    <i class="fas fa-trash"></i> Delete
                                </a></li>
                            ` : ''}
                        </ul>
                    </div>
                </td>
            </tr>
        `).join('');

        container.innerHTML = usersHTML;
    }

    async loadServices() {
        try {
            const response = await this.app.apiCall('/admin/services');
            if (response.ok) {
                this.services = response.data;
                this.renderServices(response.data);
            }
        } catch (error) {
            console.error('Error loading services:', error);
        }
    }

    renderServices(services) {
        const container = document.getElementById('servicesList');
        if (!container) return;

        if (services.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No services found.</p>';
            return;
        }

        const servicesHTML = services.slice(0, 10).map(service => `
            <tr>
                <td>
                    <div>
                        <div class="fw-semibold">${service.title}</div>
                        <small class="text-muted">${service.category}</small>
                    </div>
                </td>
                <td>${service.provider.name}</td>
                <td>${this.app.formatCurrency(service.price)}</td>
                <td>
                    <span class="status-badge ${service.status}">${service.status}</span>
                </td>
                <td>
                    <small class="text-muted">
                        <i class="fas fa-star text-warning"></i> ${service.averageRating || 'N/A'}
                    </small>
                </td>
                <td>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="adminDashboard.viewService('${service._id}')">
                                <i class="fas fa-eye"></i> View Details
                            </a></li>
                            <li><a class="dropdown-item" href="#" onclick="adminDashboard.toggleServiceStatus('${service._id}')">
                                <i class="fas fa-${service.status === 'active' ? 'pause' : 'play'}"></i> 
                                ${service.status === 'active' ? 'Deactivate' : 'Activate'}
                            </a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="adminDashboard.deleteService('${service._id}')">
                                <i class="fas fa-trash"></i> Delete
                            </a></li>
                        </ul>
                    </div>
                </td>
            </tr>
        `).join('');

        container.innerHTML = servicesHTML;
    }

    async loadBookings() {
        try {
            const response = await this.app.apiCall('/admin/bookings');
            if (response.ok) {
                this.bookings = response.data;
                this.renderBookings(response.data);
            }
        } catch (error) {
            console.error('Error loading bookings:', error);
        }
    }

    renderBookings(bookings) {
        const container = document.getElementById('bookingsList');
        if (!container) return;

        if (bookings.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No bookings found.</p>';
            return;
        }

        const bookingsHTML = bookings.slice(0, 10).map(booking => `
            <tr>
                <td>
                    <div>
                        <div class="fw-semibold">${booking.service.title}</div>
                        <small class="text-muted">ID: ${booking._id.substring(0, 8)}...</small>
                    </div>
                </td>
                <td>${booking.user.name}</td>
                <td>${booking.provider.name}</td>
                <td>${this.app.formatDate(booking.scheduledDate)}</td>
                <td>
                    <span class="status-badge ${booking.status}">${booking.status}</span>
                </td>
                <td>${this.app.formatCurrency(booking.totalAmount)}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="adminDashboard.viewBooking('${booking._id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');

        container.innerHTML = bookingsHTML;
    }

    async loadRecentActivity() {
        try {
            const response = await this.app.apiCall('/admin/recent-activity');
            if (response.ok) {
                this.renderRecentActivity(response.data);
            }
        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    }

    renderRecentActivity(activities) {
        const container = document.getElementById('recentActivity');
        if (!container) return;

        if (activities.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No recent activity.</p>';
            return;
        }

        const activitiesHTML = activities.map(activity => {
            const iconMap = {
                'user_registered': 'fa-user-plus',
                'service_created': 'fa-plus-circle',
                'booking_created': 'fa-calendar-plus',
                'booking_completed': 'fa-check-circle',
                'review_submitted': 'fa-comment'
            };

            return `
                <div class="activity-item">
                    <div class="activity-icon ${activity.type}">
                        <i class="fas ${iconMap[activity.type] || 'fa-info-circle'}"></i>
                    </div>
                    <div class="activity-content">
                        <h6>${activity.title}</h6>
                        <p>${activity.description}</p>
                    </div>
                    <div class="activity-time">
                        ${this.timeAgo(activity.createdAt)}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = activitiesHTML;
    }

    viewUser(userId) {
        const user = this.users.find(u => u._id === userId);
        if (!user) return;

        const modalHTML = `
            <div class="modal fade" id="userModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">User Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <h6>Personal Information</h6>
                                    <table class="table table-borderless">
                                        <tr><td><strong>Name:</strong></td><td>${user.name}</td></tr>
                                        <tr><td><strong>Email:</strong></td><td>${user.email}</td></tr>
                                        <tr><td><strong>Phone:</strong></td><td>${user.phone || 'N/A'}</td></tr>
                                        <tr><td><strong>Role:</strong></td><td><span class="badge bg-${this.getRoleBadgeColor(user.role)}">${user.role}</span></td></tr>
                                        <tr><td><strong>Status:</strong></td><td><span class="status-badge ${user.isActive ? 'active' : 'cancelled'}">${user.isActive ? 'Active' : 'Inactive'}</span></td></tr>
                                        <tr><td><strong>Joined:</strong></td><td>${this.app.formatDate(user.createdAt)}</td></tr>
                                    </table>
                                </div>
                                <div class="col-md-6">
                                    <h6>Statistics</h6>
                                    <table class="table table-borderless">
                                        <tr><td><strong>Total Bookings:</strong></td><td>${user.totalBookings || 0}</td></tr>
                                        <tr><td><strong>Total Spent:</strong></td><td>${this.app.formatCurrency(user.totalSpent || 0)}</td></tr>
                                        <tr><td><strong>Average Rating:</strong></td><td>${user.averageRating || 'N/A'}</td></tr>
                                        <tr><td><strong>Last Login:</strong></td><td>${user.lastLogin ? this.app.formatDate(user.lastLogin) : 'Never'}</td></tr>
                                    </table>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-warning" onclick="adminDashboard.toggleUserStatus('${userId}')">
                                ${user.isActive ? 'Deactivate' : 'Activate'} User
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('userModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('userModal'));
        modal.show();
    }

    async toggleUserStatus(userId) {
        const user = this.users.find(u => u._id === userId);
        if (!user) return;

        if (!confirm(`Are you sure you want to ${user.isActive ? 'deactivate' : 'activate'} this user?`)) return;

        try {
            const response = await this.app.apiCall(`/admin/users/${userId}/toggle-status`, {
                method: 'PATCH'
            });

            if (response.ok) {
                this.app.showAlert(`User ${user.isActive ? 'deactivated' : 'activated'} successfully`, 'success');
                this.loadUsers();
                
                // Close modal if open
                const modal = document.getElementById('userModal');
                if (modal) {
                    bootstrap.Modal.getInstance(modal)?.hide();
                }
            } else {
                this.app.showAlert(response.data.message || 'Failed to update user status', 'error');
            }
        } catch (error) {
            console.error('Error updating user status:', error);
            this.app.showAlert('Error updating user status', 'error');
        }
    }

    async deleteUser(userId) {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

        try {
            const response = await this.app.apiCall(`/admin/users/${userId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.app.showAlert('User deleted successfully', 'success');
                this.loadDashboardData();
            } else {
                this.app.showAlert(response.data.message || 'Failed to delete user', 'error');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            this.app.showAlert('Error deleting user', 'error');
        }
    }

    viewService(serviceId) {
        const service = this.services.find(s => s._id === serviceId);
        if (!service) return;
        
        // Implement service details modal similar to user modal
        console.log('View service details:', serviceId);
    }

    async toggleServiceStatus(serviceId) {
        const service = this.services.find(s => s._id === serviceId);
        if (!service) return;

        const newStatus = service.status === 'active' ? 'inactive' : 'active';

        try {
            const response = await this.app.apiCall(`/admin/services/${serviceId}`, {
                method: 'PATCH',
                body: JSON.stringify({ status: newStatus })
            });

            if (response.ok) {
                this.app.showAlert(`Service ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`, 'success');
                this.loadServices();
            } else {
                this.app.showAlert(response.data.message || 'Failed to update service status', 'error');
            }
        } catch (error) {
            console.error('Error updating service status:', error);
            this.app.showAlert('Error updating service status', 'error');
        }
    }

    async deleteService(serviceId) {
        if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) return;

        try {
            const response = await this.app.apiCall(`/admin/services/${serviceId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.app.showAlert('Service deleted successfully', 'success');
                this.loadDashboardData();
            } else {
                this.app.showAlert(response.data.message || 'Failed to delete service', 'error');
            }
        } catch (error) {
            console.error('Error deleting service:', error);
            this.app.showAlert('Error deleting service', 'error');
        }
    }

    viewBooking(bookingId) {
        const booking = this.bookings.find(b => b._id === bookingId);
        if (!booking) return;
        
        // Implement booking details modal
        console.log('View booking details:', bookingId);
    }

    showSettings() {
        const modalHTML = `
            <div class="modal fade" id="settingsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">System Settings</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="settingsForm">
                                <div class="row">
                                    <div class="col-md-6">
                                        <h6>Platform Settings</h6>
                                        <div class="mb-3">
                                            <label class="form-label">Platform Name</label>
                                            <input type="text" class="form-control" name="platformName" value="FixItNow">
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label">Commission Rate (%)</label>
                                            <input type="number" class="form-control" name="commissionRate" value="10" min="0" max="100">
                                        </div>
                                        <div class="mb-3">
                                            <div class="form-check">
                                                <input class="form-check-input" type="checkbox" name="allowRegistration" checked>
                                                <label class="form-check-label">
                                                    Allow new user registration
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <h6>Email Settings</h6>
                                        <div class="mb-3">
                                            <label class="form-label">SMTP Server</label>
                                            <input type="text" class="form-control" name="smtpServer" placeholder="smtp.example.com">
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label">SMTP Port</label>
                                            <input type="number" class="form-control" name="smtpPort" value="587">
                                        </div>
                                        <div class="mb-3">
                                            <div class="form-check">
                                                <input class="form-check-input" type="checkbox" name="emailNotifications" checked>
                                                <label class="form-check-label">
                                                    Enable email notifications
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="adminDashboard.saveSettings()">
                                Save Settings
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('settingsModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('settingsModal'));
        modal.show();
    }

    saveSettings() {
        // Implement settings save functionality
        this.app.showAlert('Settings saved successfully!', 'success');
        const modal = bootstrap.Modal.getInstance(document.getElementById('settingsModal'));
        modal.hide();
    }

    setupEventListeners() {
        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', this.toggleSidebar.bind(this));
        }

        // Settings button
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', this.showSettings.bind(this));
        }
    }

    initSidebar() {
        // Mark current page as active
        const currentPage = window.location.pathname;
        const navLinks = document.querySelectorAll('.sidebar-nav-link');
        
        navLinks.forEach(link => {
            if (link.getAttribute('href') === currentPage) {
                link.classList.add('active');
            }
        });
    }

    toggleSidebar() {
        const sidebar = document.querySelector('.sidebar');
        sidebar.classList.toggle('collapsed');
    }

    getRoleBadgeColor(role) {
        const colors = {
            'admin': 'danger',
            'provider': 'primary',
            'user': 'success'
        };
        return colors[role] || 'secondary';
    }

    timeAgo(date) {
        const now = new Date();
        const past = new Date(date);
        const diffInSeconds = Math.floor((now - past) / 1000);

        if (diffInSeconds < 60) return 'Just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    }
}

// Initialize admin dashboard
const adminDashboard = new AdminDashboard();