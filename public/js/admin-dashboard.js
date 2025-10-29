// Admin Dashboard JavaScript
class AdminDashboard {
    // Fetch all users from the backend and populate this.users
    async loadUsers() {
        try {
            console.log('🔄 Fetching users from /api/admin/users ...');
            const response = await this.app.apiCall('/admin/users?limit=1000&page=1&role=all');
            console.log('🟡 API response for users:', response);
            if (response.ok && response.data && Array.isArray(response.data.users)) {
                this.users = response.data.users;
                console.log('✅ Users loaded:', this.users.length, this.users);
                this.updateDashboardStats();
            } else {
                this.users = [];
                console.error('❌ Failed to load users:', response);
                this.showUsersLoadError(response);
                this.updateDashboardStats();
            }
        } catch (error) {
            this.users = [];
            console.error('❌ Error loading users:', error);
            this.showUsersLoadError(error);
            this.updateDashboardStats();
        }
    }

    showUsersLoadError(error) {
        const usersContainer = document.getElementById('usersSummary');
        const providersContainer = document.getElementById('serviceProviders');
        let msg = 'Failed to load users. '; 
        if (error && error.message) msg += error.message;
        else if (error && error.status) msg += 'Status: ' + error.status;
        else msg += JSON.stringify(error);
        if (usersContainer) usersContainer.innerHTML = '<div class="alert alert-danger">' + msg + '</div>';
        if (providersContainer) providersContainer.innerHTML = '<div class="alert alert-danger">' + msg + '</div>';
    }
    constructor() {
        this.app = window.app || new FixItNow();
        this.users = [];
        this.services = [];
        this.bookings = [];
        // Always refresh token and user from localStorage before API calls
        this.app.token = localStorage.getItem('token');
        try {
            this.app.user = JSON.parse(localStorage.getItem('user'));
        } catch (e) {
            this.app.user = null;
        }
        // Load users/providers instantly for UI responsiveness
        setTimeout(() => {
            this.loadUsers().then(() => {
                if (!this.users || this.users.length === 0) {
                    this.showUsersLoadError({ message: 'loadUsers() ran but users array is empty after fetch.' });
                } else {
                    this.loadUsersSummary();
                    this.loadServiceProvidersSummary();
                }
            });
        }, 200);

        // Then load full dashboard data (bookings, revenue, etc.)
        setTimeout(() => {
            this.checkAuthentication();
        }, 800);

        // Add click handlers for cards
        setTimeout(() => {
            const usersCard = document.getElementById('usersCard');
            if (usersCard) usersCard.onclick = () => this.showUsersModal && this.showUsersModal();
            const providersCard = document.getElementById('providersCard');
            if (providersCard) providersCard.onclick = () => this.showProvidersModal && this.showProvidersModal();
            const servicesCard = document.getElementById('servicesCard');
            if (servicesCard) servicesCard.onclick = () => this.showServicesModal && this.showServicesModal();
            const revenueCard = document.getElementById('revenueCard');
            if (revenueCard) revenueCard.onclick = () => this.showRevenueModal && this.showRevenueModal();

            // Sidebar navigation click handlers
            const usersNav = document.querySelector('a.nav-link[href="#"]:has(i.fa-users)');
            if (usersNav) usersNav.onclick = (e) => { e.preventDefault(); this.showUsersSection && this.showUsersSection(); };
            const providersNav = document.querySelector('a.nav-link[href="#"]:has(i.fa-user-tie)');
            if (providersNav) providersNav.onclick = (e) => { e.preventDefault(); this.showProvidersSection && this.showProvidersSection(); };
        }, 1000);
    }

    checkAuthentication() {
        // Always get the latest token from localStorage
        this.app.token = localStorage.getItem('token');
        this.app.user = null;
        try {
            this.app.user = JSON.parse(localStorage.getItem('user'));
        } catch (e) {
            this.app.user = null;
        }

        const token = this.app.token;
        const user = this.app.user;

        if (!token || !user) {
            // No token or user, force logout and redirect
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login.html';
            return;
        }
        // Check if role is exactly 'admin'
        if (user.role !== 'admin') {
            // Not an admin, redirect to correct dashboard
            if (user.role === 'provider') {
                window.location.href = '/provider/dashboard';
            } else {
                window.location.href = '/user/dashboard';
            }
            return;
        }
        // Optionally, check token expiry here if you store exp in JWT payload
        // If you want to force re-login on expiry, decode and check expiry
        // Otherwise, backend will return 401 and the code will handle it
        console.log('✅ Admin authenticated successfully');
        this.updateUserInfo();
        this.loadDashboardData();
    }



    updateUserInfo() {
        const user = this.app.user;
        console.log('Updating user info for:', user);
        
        const userNameEl = document.getElementById('userName');
        const userEmailEl = document.getElementById('userEmail');
        const userAvatarEl = document.getElementById('userAvatar');
        
        if (userNameEl) {
            userNameEl.textContent = 'Admin';
        }
        
        if (userEmailEl) {
            userEmailEl.textContent = user.email || 'admin@fixitnow.com';
        }
        
        if (userAvatarEl) {
            const name = user.name || user.firstName || 'Admin';
            userAvatarEl.textContent = name.charAt(0).toUpperCase();
        }
        
        console.log('User info updated successfully');
    }

    async loadDashboardData() {
        console.log('Starting to load dashboard data...');
        
        // Load base data first
        await Promise.all([
            this.loadStats(),
            this.loadUsers(),
            this.loadServices(),
            this.loadBookings()
        ]);
        
        console.log('Base data loaded, users array length:', this.users.length);
        
        // Then load summaries that depend on the base data
        await Promise.all([
            this.loadUsersSummary(),
            this.loadServiceProvidersSummary()
        ]);
        
        // If still no data, show an error (do not create test data)
        // ...existing code...
    }

    updateDashboardStats() {
        // Platform Stats Card
        // Active Today: users with lastLogin today
        if (document.getElementById('activeToday')) {
            const today = new Date();
            const activeToday = Array.isArray(this.users) ? this.users.filter(u => {
                if (!u.lastLogin) return false;
                const loginDate = new Date(u.lastLogin);
                return loginDate.toDateString() === today.toDateString();
            }).length : 0;
            document.getElementById('activeToday').textContent = activeToday;
        }
        // New Users This Week: users created in last 7 days
        if (document.getElementById('newUsersWeek')) {
            const now = new Date();
            const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
            const newUsersWeek = Array.isArray(this.users) ? this.users.filter(u => {
                if (!u.createdAt) return false;
                const created = new Date(u.createdAt);
                return created >= weekAgo && created <= now;
            }).length : 0;
            document.getElementById('newUsersWeek').textContent = newUsersWeek;
        }
        // Completed Bookings This Month (use backend stats)
        if (document.getElementById('completedBookingsMonth')) {
            const completedBookingsMonth = this.stats?.data?.overview?.completedBookingsMonth ?? 0;
            document.getElementById('completedBookingsMonth').textContent = completedBookingsMonth;
        }
        // Users: show all users
        if (document.getElementById('totalUsers')) {
            document.getElementById('totalUsers').textContent = Array.isArray(this.users) ? this.users.length : 0;
        }
        // Providers
        if (document.getElementById('totalProviders')) {
            document.getElementById('totalProviders').textContent = Array.isArray(this.users) ? this.users.filter(u => u.role === 'provider').length : 0;
        }
        // Bookings (use backend stats)
        if (document.getElementById('totalBookings')) {
            const totalBookings = this.stats?.data?.overview?.totalBookings ?? 0;
            document.getElementById('totalBookings').textContent = totalBookings;
        }
        // Revenue (use backend stats)
        if (document.getElementById('totalRevenue')) {
            let totalRevenue = this.stats?.data?.overview?.totalRevenue ?? 0;
            if (this.app && this.app.formatCurrency) {
                document.getElementById('totalRevenue').textContent = this.app.formatCurrency(totalRevenue);
            } else {
                document.getElementById('totalRevenue').textContent = '$' + totalRevenue;
            }
        }
        // Debug logs
        console.log('Dashboard Stats Updated:', {
            totalUsers: Array.isArray(this.users) ? this.users.length : 0,
            totalProviders: Array.isArray(this.users) ? this.users.filter(u => u.role === 'provider').length : 0,
            totalBookings: Array.isArray(this.bookings) ? this.bookings.length : 0,
            totalRevenue: Array.isArray(this.bookings) ? this.bookings.filter(b => b.status === 'completed' && b.pricing && typeof b.pricing.totalAmount === 'number').reduce((sum, b) => sum + b.pricing.totalAmount, 0) : 0
        });
    }

    async loadStats() {
        try {
            const response = await this.app.apiCall('/admin/dashboard');
            if (response.ok && response.data) {
                this.stats = response.data;
                console.log('✅ Stats loaded:', this.stats);
                this.updateDashboardStats();
            } else {
                this.stats = {};
                console.error('❌ Failed to load stats:', response);
                this.updateDashboardStats();
            }
        } catch (error) {
            this.stats = {};
            console.error('❌ Error loading stats:', error);
            this.updateDashboardStats();
        }
    }

    showProvidersModal() {
        const totalProviders = this.stats?.totalProviders || 0;
        const activeProviders = this.users?.filter(u => u.role === 'provider' && u.isActive).length || 0;
        
        var modalContent = '';
        modalContent += '<div class="modal fade" id="providersStatsModal" tabindex="-1">';
        modalContent +=   '<div class="modal-dialog modal-lg">';
        modalContent +=     '<div class="modal-content">';
        modalContent +=       '<div class="modal-header bg-warning text-dark">';
        modalContent +=         '<h5 class="modal-title">';
        modalContent +=           '<i class="fas fa-briefcase me-2"></i>Service Providers Statistics';
        modalContent +=         '</h5>';
        modalContent +=         '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>';
        modalContent +=       '</div>';
        modalContent +=       '<div class="modal-body">';
        modalContent +=         '<div class="row">';
        modalContent +=           '<div class="col-md-6 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-warning">' + totalProviders + '</h3>';
        modalContent +=               '<p class="mb-0">Total Providers</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=           '<div class="col-md-6 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-success">' + activeProviders + '</h3>';
        modalContent +=               '<p class="mb-0">Active Providers</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=         '</div>';
        modalContent +=         '<hr>';
        modalContent +=         '<h6>Recent Providers</h6>';
        modalContent +=         '<div class="table-responsive">';
        modalContent +=           '<table class="table table-sm">';
        modalContent +=             '<thead>';
        modalContent +=               '<tr>';
        modalContent +=                 '<th>Name</th>';
        modalContent +=                 '<th>Email</th>';
        modalContent +=                 '<th>Status</th>';
        modalContent +=                 '<th>Joined</th>';
        modalContent +=               '</tr>';
        modalContent +=             '</thead>';
        modalContent +=             '<tbody>';
        var providers = (this.users && this.users.filter ? this.users.filter(function(u){return u.role === 'provider';}) : []);
        if (providers.length > 0) {
            for (var i = 0; i < Math.min(providers.length, 5); i++) {
                var provider = providers[i];
                modalContent += '<tr>';
                modalContent +=   '<td>' + provider.firstName + ' ' + provider.lastName + '</td>';
                modalContent +=   '<td>' + provider.email + '</td>';
                modalContent +=   '<td><span class="badge bg-' + (provider.isActive ? 'success' : 'danger') + '">' + (provider.isActive ? 'Active' : 'Inactive') + '</span></td>';
                modalContent +=   '<td>' + (this.app && this.app.formatDate ? this.app.formatDate(provider.createdAt) : '') + '</td>';
                modalContent += '</tr>';
            }
        } else {
            modalContent += '<tr><td colspan="4">No providers found</td></tr>';
        }
        modalContent +=             '</tbody>';
        modalContent +=           '</table>';
        modalContent +=         '</div>';
        modalContent +=       '</div>';
        modalContent +=       '<div class="modal-footer">';
        modalContent +=         '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>';
        modalContent +=         '<button type="button" class="btn btn-warning" onclick="document.querySelector(\'#serviceProviders\').closest(\'.dashboard-card\').scrollIntoView({behavior: \'smooth\'})">View All Providers</button>';
        modalContent +=       '</div>';
        modalContent +=     '</div>';
        modalContent +=   '</div>';
        modalContent += '</div>';
        
        this.showModal(modalContent, 'providersStatsModal');
    }

    showServicesModal() {
        const totalServices = this.stats?.totalServices || 0;
        const activeServices = this.services?.filter(s => s.isActive).length || 0;
        
        var modalContent = '';
        modalContent += '<div class="modal fade" id="servicesStatsModal" tabindex="-1">';
        modalContent +=   '<div class="modal-dialog modal-lg">';
        modalContent +=     '<div class="modal-content">';
        modalContent +=       '<div class="modal-header bg-success text-white">';
        modalContent +=         '<h5 class="modal-title">';
        modalContent +=           '<i class="fas fa-concierge-bell me-2"></i>Services Statistics';
        modalContent +=         '</h5>';
        modalContent +=         '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>';
        modalContent +=       '</div>';
        modalContent +=       '<div class="modal-body">';
        modalContent +=         '<div class="row">';
        modalContent +=           '<div class="col-md-6 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-success">' + totalServices + '</h3>';
        modalContent +=               '<p class="mb-0">Total Services</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=           '<div class="col-md-6 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-primary">' + activeServices + '</h3>';
        modalContent +=               '<p class="mb-0">Active Services</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=         '</div>';
        modalContent +=         '<hr>';
        modalContent +=         '<h6>Recent Services</h6>';
        modalContent +=         '<div class="table-responsive">';
        modalContent +=           '<table class="table table-sm">';
        modalContent +=             '<thead>';
        modalContent +=               '<tr>';
        modalContent +=                 '<th>Service</th>';
        modalContent +=                 '<th>Category</th>';
        modalContent +=                 '<th>Provider</th>';
        modalContent +=                 '<th>Price</th>';
        modalContent +=               '</tr>';
        modalContent +=             '</thead>';
        modalContent +=             '<tbody>';
        var services = (this.services && this.services.slice ? this.services.slice(0, 5) : []);
        if (services.length > 0) {
            for (var i = 0; i < services.length; i++) {
                var service = services[i];
                modalContent += '<tr>';
                modalContent +=   '<td>' + (service.name || service.title) + '</td>';
                modalContent +=   '<td><span class="badge bg-info">' + service.category + '</span></td>';
                modalContent +=   '<td>' + (service.provider && service.provider.firstName ? service.provider.firstName : '') + ' ' + (service.provider && service.provider.lastName ? service.provider.lastName : '') + '</td>';
                modalContent +=   '<td>' + (this.app && this.app.formatCurrency ? this.app.formatCurrency(service.pricing && service.pricing.basePrice ? service.pricing.basePrice : 0) : '') + '</td>';
                modalContent += '</tr>';
            }
        } else {
            modalContent += '<tr><td colspan="4">No services found</td></tr>';
        }
        modalContent +=             '</tbody>';
        modalContent +=           '</table>';
        modalContent +=         '</div>';
        modalContent +=       '</div>';
        modalContent +=       '<div class="modal-footer">';
        modalContent +=         '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>';
        modalContent +=         '<button type="button" class="btn btn-success" onclick="document.querySelector(\'#servicesList\').closest(\'.data-table\').scrollIntoView({behavior: \'smooth\'})">View All Services</button>';
        modalContent +=       '</div>';
        modalContent +=     '</div>';
        modalContent +=   '</div>';
        modalContent += '</div>';
        
        this.showModal(modalContent, 'servicesStatsModal');
    }

    showRevenueModal() {
        const totalRevenue = this.stats?.totalRevenue || 0;
        const totalBookings = this.stats?.totalBookings || 0;
        const avgBookingValue = totalBookings > 0 ? totalRevenue / totalBookings : 0;
        
        var modalContent = '';
        modalContent += '<div class="modal fade" id="revenueStatsModal" tabindex="-1">';
        modalContent +=   '<div class="modal-dialog modal-lg">';
        modalContent +=     '<div class="modal-content">';
        modalContent +=       '<div class="modal-header bg-danger text-white">';
        modalContent +=         '<h5 class="modal-title">';
        modalContent +=           '<i class="fas fa-dollar-sign me-2"></i>Revenue Analytics';
        modalContent +=         '</h5>';
        modalContent +=         '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>';
        modalContent +=       '</div>';
        modalContent +=       '<div class="modal-body">';
        modalContent +=         '<div class="row">';
        modalContent +=           '<div class="col-md-4 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-danger">' + (this.app && this.app.formatCurrency ? this.app.formatCurrency(totalRevenue) : totalRevenue) + '</h3>';
        modalContent +=               '<p class="mb-0">Total Revenue</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=           '<div class="col-md-4 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-primary">' + totalBookings + '</h3>';
        modalContent +=               '<p class="mb-0">Total Bookings</p>';
        modalContent +=             '</div>';
        modalContent +=           '</div>';
        modalContent +=           '<div class="col-md-4 text-center">';
        modalContent +=             '<div class="stat-item">';
        modalContent +=               '<h3 class="text-success">' + (this.app && this.app.formatCurrency ? this.app.formatCurrency(avgBookingValue) : avgBookingValue) + '</h3>';
// (Stray code removed. All logic should be inside class methods.)
    }

    renderUsers(users) {
        const container = document.getElementById('usersList');
        if (!container) return;

        if (users.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No users found.</p>';
            return;
        }

        // ...existing code for usersHTML and bookingsHTML should be inside their respective methods, not at class scope...
    }

    async loadUsersSummary() {
        console.log('Loading users summary, total users:', this.users?.length || 'undefined');
        console.log('Users array type:', typeof this.users, 'Is array:', Array.isArray(this.users));
        
        // Ensure users is an array
        if (!Array.isArray(this.users)) {
            console.log('Users is not an array, initializing...');
            this.users = [];
        }
        
    // Show all users (no role filter)
    this.renderUsersSummary(this.users);
    }

    renderUsersSummary(users) {
        const container = document.getElementById('usersSummary');
        console.log('Rendering users summary, container found:', !!container);
        console.log('Users to render:', users);
        console.log('Sample user data structure:', users[0]);
        
        if (!container) {
            console.error('usersSummary container not found');
            return;
        }

        if (users.length === 0) {
            console.log('No users to display, showing empty state');
            container.innerHTML = '<div class="text-center py-4"><i class="fas fa-users fa-3x text-muted mb-3"></i><p class="text-muted">No users registered yet.</p></div>';
            return;
        }

        let usersHTML = '';
        if (Array.isArray(users)) {
            users.forEach(user => {
                let fullName = '';
                if (user.fullName) fullName = user.fullName;
                else if (user.name) fullName = user.name;
                else if (user.firstName && user.lastName) fullName = user.firstName + ' ' + user.lastName;
                else if (user.firstName) fullName = user.firstName;
                else if (user.lastName) fullName = user.lastName;
                else fullName = 'Unknown User';
                const firstLetter = fullName.charAt(0).toUpperCase();
                usersHTML += '<div class="user-item d-flex align-items-center mb-3 p-2 border-bottom">' +
                    '<div class="user-avatar-small me-3">' + firstLetter + '</div>' +
                    '<div class="user-info flex-grow-1">' +
                        '<h6 class="mb-1">' + fullName + '</h6>' +
                        '<small class="text-muted">' + (user.email || 'No email') + '</small>' +
                        '<br />' +
                        '<small class="text-muted">Joined ' + (user.createdAt ? this.app.formatDate(user.createdAt) : 'Unknown') + '</small>' +
                    '</div>' +
                    '<div class="user-actions">' +
                        '<button class="btn btn-sm btn-outline-primary user-details-btn" data-user-id="' + user._id + '" data-user-name="' + fullName + '" data-user-type="user">' +
                            '<i class="fas fa-eye me-1"></i>Details' +
                        '</button>' +
                    '</div>' +
                '</div>';
            });
        }

        container.innerHTML =
            '<div class="d-flex justify-content-between align-items-center mb-3">' +
                '<h6 class="mb-0">All Registered Users (' + users.length + ')</h6>' +
            '</div>' +
            '<div style="max-height: 400px; overflow-y: auto;">' +
                usersHTML +
            '</div>';
        
        console.log('Users summary rendered successfully');
    }

    async loadServiceProvidersSummary() {
        console.log('Loading providers summary, total users:', this.users?.length || 'undefined');
        console.log('Users array type for providers:', typeof this.users, 'Is array:', Array.isArray(this.users));
        
        // Ensure users is an array
        if (!Array.isArray(this.users)) {
            console.log('Users is not an array for providers, initializing...');
            this.users = [];
        }
        
    // Show all users with role 'provider'
    const providers = this.users.filter(function(user) { return user.role === 'provider'; });
    this.renderServiceProvidersSummary(providers);
    }

    renderServiceProvidersSummary(providers) {
        const container = document.getElementById('serviceProviders');
        console.log('Rendering providers summary, container found:', !!container);
        console.log('Providers to render:', providers);
        
        if (!container) {
            console.error('serviceProviders container not found');
            return;
        }

        if (providers.length === 0) {
            console.log('No providers to display, showing empty state');
            container.innerHTML = '<div class="text-center py-4"><i class="fas fa-user-tie fa-3x text-muted mb-3"></i><p class="text-muted">No service providers registered yet.</p></div>';
            return;
        }

        let providersHTML = '';
        if (Array.isArray(providers)) {
            providers.forEach(provider => {
                let fullName = '';
                if (provider.fullName) fullName = provider.fullName;
                else if (provider.name) fullName = provider.name;
                else if (provider.firstName && provider.lastName) fullName = provider.firstName + ' ' + provider.lastName;
                else if (provider.firstName) fullName = provider.firstName;
                else if (provider.lastName) fullName = provider.lastName;
                else fullName = 'Unknown Provider';
                const firstLetter = fullName.charAt(0).toUpperCase();
                providersHTML += '<div class="provider-item d-flex align-items-center mb-3 p-2 border-bottom">' +
                    '<div class="provider-avatar-small me-3">' + firstLetter + '</div>' +
                    '<div class="provider-info flex-grow-1">' +
                        '<h6 class="mb-1">' + fullName + '</h6>' +
                        '<small class="text-muted">' + (provider.email || 'No email') + '</small>' +
                        '<br />' +
                        '<small class="text-muted">Joined ' + (provider.createdAt ? this.app.formatDate(provider.createdAt) : 'Unknown') + '</small>' +
                    '</div>' +
                    '<div class="provider-actions">' +
                        '<button class="btn btn-sm btn-outline-success provider-details-btn" data-user-id="' + provider._id + '" data-user-name="' + fullName + '" data-user-type="provider">' +
                            '<i class="fas fa-eye me-1"></i>Details' +
                        '</button>' +
                    '</div>' +
                '</div>';
            });
        }

        container.innerHTML =
            '<div class="d-flex justify-content-between align-items-center mb-3">' +
                '<h6 class="mb-0">All Service Providers (' + providers.length + ')</h6>' +
            '</div>' +
            '<div style="max-height: 400px; overflow-y: auto;">' +
                providersHTML +
            '</div>';
        
        console.log('Providers summary rendered successfully');
    }

    viewUser(userId) {
        const user = this.users.find(u => u._id === userId);
        if (!user) return;

        var modalHTML = '';
        modalHTML += '<div class="modal fade" id="userModal" tabindex="-1">';
        modalHTML +=   '<div class="modal-dialog modal-lg">';
        modalHTML +=     '<div class="modal-content">';
        modalHTML +=       '<div class="modal-header">';
        modalHTML +=         '<h5 class="modal-title">User Details</h5>';
        modalHTML +=         '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>';
        modalHTML +=       '</div>';
        modalHTML +=       '<div class="modal-body">';
        modalHTML +=         '<div class="row">';
        modalHTML +=           '<div class="col-md-6">';
        modalHTML +=             '<h6>Personal Information</h6>';
        modalHTML +=             '<table class="table table-borderless">';
        modalHTML +=               '<tr><td><strong>Name:</strong></td><td>' + (user.name || '') + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Email:</strong></td><td>' + (user.email || '') + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Phone:</strong></td><td>' + (user.phone || 'N/A') + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Role:</strong></td><td><span class="badge bg-' + this.getRoleBadgeColor(user.role) + '">' + user.role + '</span></td></tr>';
        modalHTML +=               '<tr><td><strong>Status:</strong></td><td><span class="status-badge ' + (user.isActive ? 'active' : 'cancelled') + '">' + (user.isActive ? 'Active' : 'Inactive') + '</span></td></tr>';
        modalHTML +=               '<tr><td><strong>Joined:</strong></td><td>' + this.app.formatDate(user.createdAt) + '</td></tr>';
        modalHTML +=             '</table>';
        modalHTML +=           '</div>';
        modalHTML +=           '<div class="col-md-6">';
        modalHTML +=             '<h6>Statistics</h6>';
        modalHTML +=             '<table class="table table-borderless">';
        modalHTML +=               '<tr><td><strong>Total Bookings:</strong></td><td>' + (user.totalBookings || 0) + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Total Spent:</strong></td><td>' + this.app.formatCurrency(user.totalSpent || 0) + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Average Rating:</strong></td><td>' + (user.averageRating || 'N/A') + '</td></tr>';
        modalHTML +=               '<tr><td><strong>Last Login:</strong></td><td>' + (user.lastLogin ? this.app.formatDate(user.lastLogin) : 'Never') + '</td></tr>';
        modalHTML +=             '</table>';
        modalHTML +=           '</div>';
        modalHTML +=         '</div>';
        modalHTML +=       '</div>';
        modalHTML +=       '<div class="modal-footer">';
        modalHTML +=         '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>';
        modalHTML +=         '<button type="button" class="btn btn-warning" onclick="adminDashboard.toggleUserStatus(\'' + userId + '\')">' + (user.isActive ? 'Deactivate' : 'Activate') + ' User</button>';
        modalHTML +=       '</div>';
        modalHTML +=     '</div>';
        modalHTML +=   '</div>';
        modalHTML += '</div>';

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

        if (!confirm('Are you sure you want to ' + (user.isActive ? 'deactivate' : 'activate') + ' this user?')) return;

        try {
            const response = await this.app.apiCall('admin/users/' + userId + '/toggle-status', {
                method: 'PATCH'
            });

            if (response.ok) {
                this.app.showAlert('User ' + (user.isActive ? 'deactivated' : 'activated') + ' successfully', 'success');
                this.loadUsers();
                // Close modal if open
                const modal = document.getElementById('userModal');
                if (modal) {
                    bootstrap.Modal.getInstance(modal)?.hide();
                }
            } else {
                this.app.showAlert((response.data && response.data.message) || 'Failed to update user status', 'error');
            }
        } catch (error) {
            console.error('Error updating user status:', error);
            this.app.showAlert('Error updating user status', 'error');
        }
    }

    async deleteUser(userId) {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

        try {
            const response = await this.app.apiCall('admin/users/' + userId, {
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
            const response = await this.app.apiCall('/api/admin/services/' + serviceId, {
                method: 'PATCH',
                body: JSON.stringify({ status: newStatus })
            });

            if (response.ok) {
                this.app.showAlert('Service ' + (newStatus === 'active' ? 'activated' : 'deactivated') + ' successfully', 'success');
                this.loadServices();
            } else {
                this.app.showAlert((response.data && response.data.message) || 'Failed to update service status', 'error');
            }
        } catch (error) {
            console.error('Error updating service status:', error);
            this.app.showAlert('Error updating service status', 'error');
        }
    }

    async deleteService(serviceId) {
        if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) return;

        try {
            const response = await this.app.apiCall('/api/admin/services/' + serviceId, {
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
        var modalHTML = '';
        modalHTML += '<div class="modal fade" id="settingsModal" tabindex="-1">';
        modalHTML +=   '<div class="modal-dialog modal-lg">';
        modalHTML +=     '<div class="modal-content">';
        modalHTML +=       '<div class="modal-header">';
        modalHTML +=         '<h5 class="modal-title">System Settings</h5>';
        modalHTML +=         '<button type="button" class="btn-close" data-bs-dismiss="modal"></button>';
        modalHTML +=       '</div>';
        modalHTML +=       '<div class="modal-body">';
        modalHTML +=         '<form id="settingsForm">';
        modalHTML +=           '<div class="row">';
        modalHTML +=             '<div class="col-md-6">';
        modalHTML +=               '<h6>Platform Settings</h6>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<label class="form-label">Platform Name</label>';
        modalHTML +=                 '<input type="text" class="form-control" name="platformName" value="FixItNow" />';
        modalHTML +=               '</div>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<label class="form-label">Commission Rate (%)</label>';
        modalHTML +=                 '<input type="number" class="form-control" name="commissionRate" value="10" min="0" max="100" />';
        modalHTML +=               '</div>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<div class="form-check">';
        modalHTML +=                   '<input class="form-check-input" type="checkbox" name="allowRegistration" checked />';
        modalHTML +=                   '<label class="form-check-label">Allow new user registration</label>';
        modalHTML +=                 '</div>';
        modalHTML +=               '</div>';
        modalHTML +=             '</div>';
        modalHTML +=             '<div class="col-md-6">';
        modalHTML +=               '<h6>Email Settings</h6>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<label class="form-label">SMTP Server</label>';
        modalHTML +=                 '<input type="text" class="form-control" name="smtpServer" placeholder="smtp.example.com" />';
        modalHTML +=               '</div>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<label class="form-label">SMTP Port</label>';
        modalHTML +=                 '<input type="number" class="form-control" name="smtpPort" value="587" />';
        modalHTML +=               '</div>';
        modalHTML +=               '<div class="mb-3">';
        modalHTML +=                 '<div class="form-check">';
        modalHTML +=                   '<input class="form-check-input" type="checkbox" name="emailNotifications" checked />';
        modalHTML +=                   '<label class="form-check-label">Enable email notifications</label>';
        modalHTML +=                 '</div>';
        modalHTML +=               '</div>';
        modalHTML +=             '</div>';
        modalHTML +=           '</div>';
        modalHTML +=         '</form>';
        modalHTML +=       '</div>';
        modalHTML +=       '<div class="modal-footer">';
        modalHTML +=         '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>';
        modalHTML +=         '<button type="button" class="btn btn-primary" onclick="adminDashboard.saveSettings()">Save Settings</button>';
        modalHTML +=       '</div>';
        modalHTML +=     '</div>';
        modalHTML +=   '</div>';
        modalHTML += '</div>';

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

    async viewUserDetails(userId, userName, userType) {
        try {
            console.log('Loading details for ' + userType + ':', userId, userName);
            console.log('🔍 User ID type:', typeof userId, 'Value:', userId);
            
            // First, try to get basic user data from our existing users array
            const basicUserData = this.users.find(u => u._id === userId);
            if (basicUserData) {
                console.log('Basic user data found: id=' + basicUserData._id + ', name=' + (basicUserData.firstName || '') + ' ' + (basicUserData.lastName || '') + ', email=' + (basicUserData.email || ''));
            } else {
                console.log('Basic user data not found');
            }
            
            if (basicUserData) {
                // Show modal with basic data immediately
                this.showUserDetailsModal(userId, userName, userType, { 
                    user: basicUserData, 
                    bookings: [], 
                    services: [],
                    reviews: []
                });
                
                // Then try to load detailed data in the background
                try {
                    console.log('Making API call to: /api/admin/users/' + userId);
                    const response = await this.app.apiCall('admin/users/' + userId);
                    console.log('API response received:', response);
                    
                    if (response.ok && response.data) {
                        console.log('Detailed user data loaded successfully:', response.data);
                        console.log('Bookings found:', (response.data.bookings && response.data.bookings.length) || 0);
                        console.log('Services found:', (response.data.services && response.data.services.length) || 0);
                        
                        // Update the modal with detailed data
                        this.showUserDetailsModal(userId, userName, userType, response.data);
                    } else {
                        console.log('API failed or no data. Status:', response.status, 'Data:', response.data);
                        // Try to load bookings separately
                        await this.loadUserBookingsDirectly(userId, userName, userType, basicUserData);
                    }
                } catch (apiError) {
                    console.log('API call failed, trying direct booking load:', apiError.message);
                    // Try to load bookings separately
                    await this.loadUserBookingsDirectly(userId, userName, userType, basicUserData);
                }
            } else {
                // Show loading modal and try API call
                this.showUserDetailsModal(userId, userName, userType, null);
                
                console.log('Making API call to: /api/admin/users/' + userId);
                const response = await this.app.apiCall('admin/users/' + userId);
                console.log('API response received:', response);
                
                if (response.ok) {
                    console.log('User details loaded successfully:', response.data);
                    console.log('Response data structure:', Object.keys(response.data));
                    console.log('Raw bookings data:', response.data.bookings);
                    
                    // Enhanced debugging for booking data
                    if (response.data.bookings && response.data.bookings.length > 0) {
                        console.log('Booking details found!');
                        console.log('Number of bookings:', response.data.bookings.length);
                        console.log('First booking structure:', response.data.bookings[0]);
                        console.log('First booking service name:', response.data.bookings[0].service && response.data.bookings[0].service.name);
                        console.log('First booking status:', response.data.bookings[0].status);
                    } else {
                        console.log('No bookings found in response');
                        console.log('Response structure:', JSON.stringify(response.data, null, 2));
                    }
                    
                    // Debug logging (no alert popup)
                    console.log('DEBUG: Bookings data received successfully');
                    // Always update modal with the API response
                    console.log('Updating modal with API response (regardless of booking count)');
                    this.showUserDetailsModal(userId, userName, userType, response.data);
                } else {
                    console.error('Failed to load user details. Response:', response);
                    const modal = document.getElementById('userDetailsModal');
                    if (modal) {
                        bootstrap.Modal.getInstance(modal)?.hide();
                    }
                    alert('Failed to load user details: ' + (response.message || 'User not found'));
                }
            }
        } catch (error) {
            console.error('Error loading user details:', error);
            
            // Close any modal and show error
            const modal = document.getElementById('userDetailsModal');
            if (modal) {
                bootstrap.Modal.getInstance(modal)?.hide();
            }
            alert('Error loading user details: ' + (error.message || 'Network error'));
        }
    }

    showUserDetailsModal(userId, userName, userType, userData) {
        console.log('🔥 showUserDetailsModal called with:');
        console.log('  userId:', userId);
        console.log('  userName:', userName); 
        console.log('  userType:', userType);
        console.log('  userData:', userData);
        if (userData && userData.bookings) {
            console.log('  📋 Bookings data:', (userData.bookings || []).length, 'bookings');
            console.log('  📋 First booking:', userData.bookings[0]);
        }
        
        const modalId = 'userDetailsModal';
        
        // Check if modal already exists and just update content
        const existingModal = document.getElementById(modalId);
        if (existingModal && userData) {
            console.log('🔄 Updating existing modal content');
            const modalBody = existingModal.querySelector('.modal-body');
            if (modalBody) {
                modalBody.innerHTML = this.generateUserDetailsContent(userData, userType);
                return; // Just update content, don't recreate modal
            }
        }

        // Create new modal only if it doesn't exist
        if (existingModal) {
            const existingBootstrapModal = bootstrap.Modal.getInstance(existingModal);
            if (existingBootstrapModal) {
                existingBootstrapModal.dispose();
            }
            existingModal.remove();
        }

        // Create new modal
        setTimeout(() => {
            // Create modal HTML
            var modalHTML = '';
            modalHTML += '<div class="modal fade" id="' + modalId + '" tabindex="-1" aria-labelledby="userDetailsModalLabel" aria-hidden="true">';
            modalHTML +=   '<div class="modal-dialog modal-lg modal-dialog-scrollable">';
            modalHTML +=     '<div class="modal-content">';
            modalHTML +=       '<div class="modal-header bg-' + (userType === 'provider' ? 'success' : 'primary') + ' text-white">';
            modalHTML +=         '<h5 class="modal-title" id="userDetailsModalLabel">';
            modalHTML +=           '<i class="fas fa-' + (userType === 'provider' ? 'user-tie' : 'user') + ' me-2"></i>';
            modalHTML +=           userName + ' - ' + (userType === 'provider' ? 'Service Provider' : 'User') + ' Details';
            modalHTML +=         '</h5>';
            modalHTML +=         '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>';
            modalHTML +=       '</div>';
            modalHTML +=       '<div class="modal-body">';
            modalHTML +=         this.generateUserDetailsContent(userData, userType);
            modalHTML +=       '</div>';
            modalHTML +=       '<div class="modal-footer">';
            modalHTML +=         '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>';
            modalHTML +=         '<button type="button" class="btn btn-' + (userType === 'provider' ? 'success' : 'primary') + '" onclick="window.adminDashboard.editUser(\'' + userId + '\')">';
            modalHTML +=           '<i class="fas fa-edit me-1"></i>Edit ' + (userType === 'provider' ? 'Provider' : 'User');
            modalHTML +=         '</button>';
            modalHTML +=       '</div>';
            modalHTML +=     '</div>';
            modalHTML +=   '</div>';
            modalHTML += '</div>';

            // Add modal to page
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // Initialize and show modal
            const modalElement = document.getElementById(modalId);
            const modal = new bootstrap.Modal(modalElement, {
                backdrop: 'static', // Prevent accidental closing
                keyboard: true
            });
            
            modal.show();
            
            // Clean up when modal is hidden
            modalElement.addEventListener('hidden.bs.modal', function(e) {
                // Ensure we only remove this specific modal
                if (e.target.id === modalId) {
                    modal.dispose();
                    modalElement.remove();
                }
            }, { once: true }); // Use once: true to prevent multiple event listeners
            
        }, 100); // Small delay to ensure proper cleanup
    }

    generateUserDetailsContent(userData, userType) {
        if (!userData) {
            return '<div class="text-center py-4">' +
                '<div class="spinner-border text-primary" role="status">' +
                    '<span class="visually-hidden">Loading...</span>' +
                '</div>' +
                '<p class="mt-3">Loading ' + userType + ' details...</p>' +
            '</div>';
        }

        const user = userData.user || userData;
        const bookings = userData.bookings || [];
        const services = userData.services || [];
        const reviews = userData.reviews || [];
        
        console.log('generateUserDetailsContent called with:');
        console.log('  userData keys:', Object.keys(userData || {}));
        console.log('  user:', user ? 'found' : 'not found');
        console.log('  bookings count:', bookings.length);
        console.log('  services count:', services.length);
        if (bookings.length > 0) {
            console.log('  first booking:', bookings[0]);
        }

        var html = '';
        html += '<div class="row">';
        // User Information
        html += '<div class="col-md-6">';
        html +=   '<div class="card mb-4">';
        html +=     '<div class="card-header">';
        html +=       '<h6 class="mb-0"><i class="fas fa-info-circle me-2"></i>Personal Information</h6>';
        html +=     '</div>';
        html +=     '<div class="card-body">';
        html +=       '<table class="table table-borderless table-sm">';
        html +=         '<tr><td><strong>Full Name:</strong></td><td>' + (user.fullName || (user.firstName ? user.firstName : '') + ' ' + (user.lastName ? user.lastName : '')) + '</td></tr>';
        html +=         '<tr><td><strong>Email:</strong></td><td>' + (user.email || '') + '</td></tr>';
        html +=         '<tr><td><strong>Phone:</strong></td><td>' + (user.phone || 'Not provided') + '</td></tr>';
        html +=         '<tr><td><strong>Role:</strong></td><td><span class="badge bg-' + (userType === 'provider' ? 'success' : 'primary') + '">' + user.role + '</span></td></tr>';
        html +=         '<tr><td><strong>Status:</strong></td><td><span class="badge bg-' + (user.isActive ? 'success' : 'danger') + '">' + (user.isActive ? 'Active' : 'Inactive') + '</span></td></tr>';
        html +=         '<tr><td><strong>Joined:</strong></td><td>' + this.app.formatDate(user.createdAt) + '</td></tr>';
        html +=         '<tr><td><strong>Last Updated:</strong></td><td>' + this.app.formatDate(user.updatedAt) + '</td></tr>';
        html +=       '</table>';
        html +=     '</div>';
        html +=   '</div>';
        if (user.address) {
            html += '<div class="card mb-4">';
            html +=   '<div class="card-header">';
            html +=     '<h6 class="mb-0"><i class="fas fa-map-marker-alt me-2"></i>Address</h6>';
            html +=   '</div>';
            html +=   '<div class="card-body">';
            html +=     '<p class="mb-1">' + (user.address.street || '') + '</p>';
            html +=     '<p class="mb-1">' + (user.address.city || '') + ', ' + (user.address.state || '') + ' ' + (user.address.zipCode || '') + '</p>';
            html +=   '</div>';
            html += '</div>';
        }
        html += '</div>';
        // Activity History
        html += '<div class="col-md-6">';
        if (userType === 'provider' && services.length > 0) {
            html += '<div class="card mb-4">';
            html +=   '<div class="card-header">';
            html +=     '<h6 class="mb-0"><i class="fas fa-tools me-2"></i>Services Offered (' + services.length + ')</h6>';
            html +=   '</div>';
            html +=   '<div class="card-body" style="max-height: 200px; overflow-y: auto;">';
            services.forEach(service => {
                html += '<div class="border-bottom pb-2 mb-2">';
                html +=   '<strong>' + (service.title || '') + '</strong>';
                html +=   '<small class="text-muted d-block">' + (service.category || '') + ' - ' + this.app.formatCurrency((service.pricing && service.pricing.basePrice) || 0) + '</small>';
                html += '</div>';
            });
            html +=   '</div>';
            html += '</div>';
        }
        html += '<div class="card mb-4">';
        html +=   '<div class="card-header">';
        html +=     '<h6 class="mb-0"><i class="fas fa-calendar-alt me-2"></i>Booking History (' + bookings.length + ')</h6>';
        html +=   '</div>';
        html +=   '<div class="card-body" style="max-height: 300px; overflow-y: auto;">';
        html +=     this.generateBookingsList(bookings);
        html +=   '</div>';
        html += '</div>';
        if (reviews.length > 0) {
            html += '<div class="card mb-4">';
            html +=   '<div class="card-header">';
            html +=     '<h6 class="mb-0"><i class="fas fa-star me-2"></i>Reviews (' + reviews.length + ')</h6>';
            html +=   '</div>';
            html +=   '<div class="card-body" style="max-height: 200px; overflow-y: auto;">';
            reviews.forEach(review => {
                html += '<div class="border-bottom pb-2 mb-2">';
                html +=   '<div class="d-flex align-items-center mb-1">';
                for (var star = 1; star <= 5; star++) {
                    html += '<i class="fas fa-star ' + (star <= review.rating ? 'text-warning' : 'text-muted') + '"></i>';
                }
                html +=   '<small class="text-muted ms-2">' + this.app.formatDate(review.createdAt) + '</small>';
                html +=   '</div>';
                html +=   '<p class="mb-0 small">' + (review.comment || 'No comment') + '</p>';
                html += '</div>';
            });
            html +=   '</div>';
            html += '</div>';
        }
        html += '</div>';
        html += '</div>';
        return html;
    }

    generateBookingsList(bookings) {
        console.log('generateBookingsList called with:', (bookings && bookings.length) || 0, 'bookings');
        if (!bookings || !Array.isArray(bookings) || bookings.length === 0) {
            console.log('No bookings to render (empty or invalid array)');
            return '<p class="text-muted">No bookings yet</p>';
        }
        console.log('Rendering', bookings.length, 'bookings');
        if (bookings.length > 0) {
            console.log('First booking structure:', {
                id: bookings[0]._id,
                service: bookings[0].service,
                status: bookings[0].status,
                date: bookings[0].scheduledDate || bookings[0].createdAt
            });
        }
        try {
            var html = '';
            bookings.forEach((booking, index) => {
                if (!booking) {
                    console.warn('Booking ' + (index + 1) + ' is null or undefined');
                    return;
                }
                var serviceName = (booking.service && (booking.service.name || booking.service.title)) || 'Unknown Service';
                var bookingDate = booking.scheduledDate || booking.createdAt || new Date();
                var amount = booking.totalAmount || (booking.pricing && booking.pricing.totalAmount) || 0;
                var status = booking.status || 'pending';
                console.log('Rendering booking ' + (index + 1) + ':', {
                    service: serviceName,
                    status: status,
                    date: bookingDate,
                    amount: amount
                });
                html += '<div class="border-bottom pb-2 mb-2">';
                html +=   '<strong>' + serviceName + '</strong>';
                html +=   '<small class="text-muted d-block">' + this.app.formatDate(bookingDate) + ' - <span class="badge badge-sm bg-' + this.getStatusColor(status) + '">' + status + '</span></small>';
                html +=   '<small class="text-muted">' + this.app.formatCurrency(amount) + '</small>';
                html += '</div>';
            });
            return html;
        } catch (error) {
            console.error('Error rendering bookings:', error);
            return '<p class="text-danger">Error loading bookings</p>';
        }
    }

    getStatusColor(status) {
        const colors = {
            'pending': 'warning',
            'confirmed': 'info', 
            'in-progress': 'primary',
            'completed': 'success',
            'cancelled': 'danger'
        };
        return colors[status] || 'secondary';
    }

    async loadUserBookingsDirectly(userId, userName, userType, userData) {
        console.log('🚀 STARTING loadUserBookingsDirectly function!');
        try {
            console.log('🔍 Loading bookings directly from bookings API...');
            console.log('🎯 Looking for bookings for:', { userId, userName, userType });
            
            // Load all bookings and filter for this user
            const bookingsResponse = await this.app.apiCall('/api/admin/bookings?limit=1000');
            console.log('📊 Bookings API response:', bookingsResponse);
            
            if (bookingsResponse.ok && bookingsResponse.data && bookingsResponse.data.bookings) {
                console.log('📋 Total bookings returned:', bookingsResponse.data.bookings.length);
                
                // Log some sample bookings to see the structure
                console.log('🔍 First 3 bookings structure:', bookingsResponse.data.bookings.slice(0, 3).map(b => ({
                    id: b._id,
                    customer: b.customer ? {
                        id: b.customer._id,
                        name: (b.customer.firstName || '') + ' ' + (b.customer.lastName || '')
                    } : 'No customer',
                    provider: b.provider ? {
                        id: b.provider._id,
                        name: (b.provider.firstName || '') + ' ' + (b.provider.lastName || '')
                    } : 'No provider',
                    service: b.service?.name || 'Unknown Service'
                })));
                
                // Filter bookings for this specific user
                let userBookings = [];
                if (userType === 'user') {
                    // For users, find bookings where they are the customer
                    userBookings = bookingsResponse.data.bookings.filter(booking => {
                        const match = booking.customer && booking.customer._id === userId;
                        if (match) {
                            console.log('✅ Found matching booking for user:', {
                                bookingId: booking._id,
                                customerId: booking.customer._id,
                                targetUserId: userId,
                                service: booking.service?.name
                            });
                        }
                        return match;
                    });
                } else if (userType === 'provider') {
                    // For providers, find bookings where they are the provider
                    userBookings = bookingsResponse.data.bookings.filter(booking => {
                        const match = booking.provider && booking.provider._id === userId;
                        if (match) {
                            console.log('✅ Found matching booking for provider:', {
                                bookingId: booking._id,
                                providerId: booking.provider._id,
                                targetUserId: userId,
                                service: booking.service?.name
                            });
                        }
                        return match;
                    });
                }
                
                console.log('Found ' + userBookings.length + ' bookings for ' + userType + ' ' + userName + ' (' + userId + ')');
                
                if (userBookings.length > 0) {
                    console.log('📋 User bookings:', userBookings.map(b => ({
                        id: b._id,
                        service: b.service?.name,
                        status: b.status,
                        amount: b.totalAmount
                    })));
                }
                
                // Update modal with booking data
                this.showUserDetailsModal(userId, userName, userType, {
                    user: userData,
                    bookings: userBookings,
                    services: [],
                    reviews: []
                });
            } else {
                console.log('❌ No bookings found or API failed:', bookingsResponse);
            }
        } catch (error) {
            console.error('❌ Error loading bookings directly:', error);
        }
    }

    editUser(userId) {
        // Placeholder for edit user functionality
        console.log('Edit user:', userId);
        alert('Edit user functionality coming soon!');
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

        // Details buttons (using event delegation for dynamically created buttons)
        const self = this; // Capture the correct 'this' context
        document.addEventListener('click', (e) => {
            if (e.target.closest('.user-details-btn') || e.target.closest('.provider-details-btn')) {
                console.log('🎯 DETAILS BUTTON CLICKED!');
                const button = e.target.closest('button');
                console.log('📊 Button found:', !!button);
                
                if (button && !button.disabled) {
                    const userId = button.dataset.userId;
                    const userName = button.dataset.userName;
                    const userType = button.dataset.userType;
                    
                    console.log('📋 Button data:', { userId, userName, userType });
                    
                    if (userId && userName && userType) {
                        console.log('✅ Calling viewUserDetails...');
                        self.viewUserDetails(userId, userName, userType);
                    } else {
                        console.log('❌ Missing data on button');
                    }
                }
                e.preventDefault();
                e.stopPropagation();
            }
        });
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
    if (diffInSeconds < 3600) return Math.floor(diffInSeconds / 60) + 'm ago';
    if (diffInSeconds < 86400) return Math.floor(diffInSeconds / 3600) + 'h ago';
    return Math.floor(diffInSeconds / 86400) + 'd ago';
    }

    async loadBookings() {
        console.log('🔄 Fetching bookings from /api/admin/bookings ...');
        try {
            const response = await this.app.apiCall('/api/admin/bookings?limit=1000');
            console.log('Bookings API response:', response);
            if (response.ok && response.data && Array.isArray(response.data.bookings)) {
                this.bookings = response.data.bookings;
                console.log('✅ Bookings loaded:', this.bookings.length, this.bookings);
                // Debug: Show all booking statuses and amounts
                this.bookings.forEach((b, i) => {
                    console.log(`Booking #${i+1}: status=${b.status}, totalAmount=${b.pricing && b.pricing.totalAmount}, provider=${b.provider ? b.provider._id : 'none'}`);
                });
            } else {
                this.bookings = [];
                console.error('❌ Failed to load bookings:', response);
            }
        } catch (error) {
            this.bookings = [];
            console.error('❌ Error loading bookings:', error);
        }
        this.updateDashboardStats();
        // Debug: Show what is being used for dashboard stats
        setTimeout(() => {
            console.log('DEBUG: Dashboard Stats Calculation');
            if (Array.isArray(this.bookings)) {
                const completed = this.bookings.filter(b => b.status === 'completed');
                console.log('Completed bookings:', completed.length, completed);
                const revenue = completed.reduce((sum, b) => sum + (b.pricing && typeof b.pricing.totalAmount === 'number' ? b.pricing.totalAmount : 0), 0);
                console.log('Calculated revenue:', revenue);
            }
        }, 1000);
    }
}


// Initialize admin dashboard
const adminDashboard = new AdminDashboard();
window.adminDashboard = adminDashboard;

// Global helper function for testing user details
window.testSarahDetails = async function() {
    console.log('🧪 Testing Sarah Johnson details...');
    const sarahId = '68d4147e91c32f0b68cf71fa';
    const sarahName = 'Sarah Johnson';
    
    if (window.adminDashboard || adminDashboard) {
        const dashboard = window.adminDashboard || adminDashboard;
        await dashboard.viewUserDetails(sarahId, sarahName, 'user');
    } else {
        console.error('Admin dashboard not initialized');
    }
};

// Global helper to refresh and test
window.refreshAndTestSarah = async function() {
    const dashboard = window.adminDashboard || adminDashboard;
    if (dashboard) {
        await dashboard.loadUsers();
        setTimeout(() => {
            window.testSarahDetails();
        }, 1000);
    }
};

// System Health Functions
window.showSystemHealth = async function() {
    console.log('🏥 Opening system health modal...');
    
    try {
        const modal = new bootstrap.Modal(document.getElementById('systemHealthModal'));
        modal.show();
        
        // Start loading health data immediately
        console.log('🔄 Starting health data load...');
        await refreshSystemHealth();
    } catch (error) {
        console.error('❌ Error opening system health modal:', error);
        alert('Error opening system health modal: ' + error.message);
    }
};

window.refreshSystemHealth = async function() {
    console.log('🔄 Refreshing system health data...');
    
    const refreshBtn = document.getElementById('healthRefreshBtn');
    const loadingSpinner = document.getElementById('healthLoading');
    const healthContent = document.getElementById('healthContent');
    const errorAlert = document.getElementById('healthError');
    
    console.log('🔍 Modal elements found:', {
        refreshBtn: !!refreshBtn,
        loadingSpinner: !!loadingSpinner,
        healthContent: !!healthContent,
        errorAlert: !!errorAlert
    });
    
    try {
        // Show loading state
        if (refreshBtn) {
                refreshBtn.disabled = true;
                refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        }
        if (loadingSpinner) loadingSpinner.style.display = 'block';
        if (healthContent) healthContent.style.display = 'none';
        if (errorAlert) errorAlert.style.display = 'none';
        
        console.log('🌐 Making API call to /api/admin/system-health...');
        
        // Try direct fetch if adminDashboard is not available
        let response;
        if (window.adminDashboard && window.adminDashboard.app) {
                response = await window.adminDashboard.app.apiCall('/api/admin/system-health');
        } else {
            // Fallback to direct fetch
            console.log('⚠️ Admin dashboard not available, trying direct fetch...');
                var token = localStorage.getItem('token');
                var fetchResponse = await fetch('/api/admin/system-health', {
                    method: 'GET',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });
                var data = await fetchResponse.json();
                response = {
                    ok: fetchResponse.ok,
                    data: data.data ? data.data : data,
                    status: fetchResponse.status,
                    message: data.message
                };
        }
        
        console.log('🏥 System health response:', response);
        
        if (response.ok && response.data) {
            console.log('✅ Health data received, displaying...');
            displayHealthData(response.data);
        } else {
            console.error('❌ API call failed:', response);
                var errMsg = response.message ? response.message : (response.data && response.data.message ? response.data.message : 'Failed to load system health data');
                throw new Error(errMsg);
        }
        
    } catch (error) {
            console.error('❌ Error loading system health: ' + error);
            showHealthError(error.message);
    } finally {
        // Restore button state
        if (refreshBtn) {
                refreshBtn.disabled = false;
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
        }
        if (loadingSpinner) loadingSpinner.style.display = 'none';
    }
};

function displayHealthData(healthData) {
    console.log('📊 Displaying health data:', healthData);
    
    const healthContent = document.getElementById('healthContent');
    const errorAlert = document.getElementById('healthError');
    
    if (errorAlert) errorAlert.style.display = 'none';
    if (!healthContent) return;
    
    // Update database status
    updateHealthMetric('dbStatus', healthData.database && healthData.database.status ? healthData.database.status : '', getStatusColor(healthData.database && healthData.database.status ? healthData.database.status : ''));
    updateHealthMetric('dbResponseTime', (healthData.database && healthData.database.responseTime ? healthData.database.responseTime : 0) + 'ms');
    updateHealthMetric('totalUsers', healthData.database && healthData.database.totalUsers ? healthData.database.totalUsers : 0);
    updateHealthMetric('totalBookings', healthData.database && healthData.database.totalBookings ? healthData.database.totalBookings : 0);
    updateHealthMetric('totalServices', healthData.database && healthData.database.totalServices ? healthData.database.totalServices : 0);
    // Update server metrics
    updateHealthMetric('serverUptime', formatUptime(healthData.server && healthData.server.uptime ? healthData.server.uptime : 0));
    updateHealthMetric('memoryUsage', (healthData.server && healthData.server.memoryUsage ? healthData.server.memoryUsage : 0) + '%', getUsageColor(healthData.server && healthData.server.memoryUsage ? healthData.server.memoryUsage : 0));
    updateHealthMetric('cpuUsage', (healthData.server && healthData.server.cpuUsage ? healthData.server.cpuUsage : 0) + '%', getUsageColor(healthData.server && healthData.server.cpuUsage ? healthData.server.cpuUsage : 0));
    // Update recent activity
    updateHealthMetric('newUsers24h', healthData.activity && healthData.activity.newUsers24h ? healthData.activity.newUsers24h : 0);
    updateHealthMetric('newBookings24h', healthData.activity && healthData.activity.newBookings24h ? healthData.activity.newBookings24h : 0);
    updateHealthMetric('lastActivity', healthData.activity && healthData.activity.lastActivity ? healthData.activity.lastActivity : 'N/A');
    
    healthContent.style.display = 'block';
    console.log('✅ Health data displayed successfully');
}

function updateHealthMetric(elementId, value, colorClass = '') {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
        
        // Remove existing color classes
        element.classList.remove('text-success', 'text-warning', 'text-danger', 'text-info');
        
        // Add new color class if provided
        if (colorClass) {
            element.classList.add(colorClass);
        }
    }
}

function getStatusColor(status) {
    switch (status) {
        case 'Connected':
        case 'Healthy':
            return 'text-success';
        case 'Warning':
            return 'text-warning';
        case 'Error':
        case 'Disconnected':
            return 'text-danger';
        default:
            return 'text-info';
    }
}

function getUsageColor(usage) {
    if (!usage) return 'text-info';
    
    const usageNum = parseInt(usage);
    if (usageNum < 50) return 'text-success';
    if (usageNum < 80) return 'text-warning';
    return 'text-danger';
}

function formatUptime(uptimeMs) {
    if (!uptimeMs) return '0 seconds';
    var seconds = Math.floor(uptimeMs / 1000);
    var minutes = Math.floor(seconds / 60);
    var hours = Math.floor(minutes / 60);
    var days = Math.floor(hours / 24);
    if (days > 0) {
        return days + 'd ' + (hours % 24) + 'h';
    } else if (hours > 0) {
        return hours + 'h ' + (minutes % 60) + 'm';
    } else if (minutes > 0) {
        return minutes + 'm ' + (seconds % 60) + 's';
    } else {
        return seconds + 's';
    }
}

function showHealthError(errorMessage) {
    const healthContent = document.getElementById('healthContent');
    const errorAlert = document.getElementById('healthError');
    
    if (healthContent) healthContent.style.display = 'none';
    
    if (errorAlert) {
        const errorText = errorAlert.querySelector('.error-text');
        if (errorText) {
            errorText.textContent = errorMessage;
        }
        errorAlert.style.display = 'block';
    }
    
    console.log('❌ Health error displayed:', errorMessage);
}
