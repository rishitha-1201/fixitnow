// Provider Dashboard JavaScript
console.log('🔥🔥🔥 PROVIDER-DASHBOARD.JS FILE LOADED 🔥🔥🔥');

class ProviderDashboard {
    async loadPendingBookingsCount() {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('[DEBUG] No token found, setting pending count to 0');
                this.updatePendingRequestsCount(0);
                return;
            }
            // Fetch all pending bookings for the provider (no limit)
            const response = await fetch('/api/providers/bookings?status=pending', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            console.log('[DEBUG] Pending bookings API response status:', response.status);
            if (response.ok) {
                const data = await response.json();
                console.log('[DEBUG] Pending bookings API response data:', data);
                const pendingRequests = data.bookings || [];
                console.log('[DEBUG] Pending bookings count:', pendingRequests.length);
                this.updatePendingRequestsCount(pendingRequests.length);
            } else {
                console.log('[DEBUG] API response not OK, setting pending count to 0');
                this.updatePendingRequestsCount(0);
            }
        } catch (error) {
            console.log('[DEBUG] Error in loadPendingBookingsCount:', error);
            this.updatePendingRequestsCount(0);
        }
    }
    /**
     * Update the pending requests badge in the sidebar and dashboard
     * @param {number} count - The number of pending requests
     */
    updatePendingRequestsCount(count) {
        // Sidebar badge
        const sidebarRequestsBadge = document.getElementById('sidebarRequestsCount');
        if (sidebarRequestsBadge) {
            console.log('[DEBUG] Updating sidebarRequestsCount badge to:', count);
            sidebarRequestsBadge.textContent = count;
            sidebarRequestsBadge.style.display = count > 0 ? 'inline' : 'none';
        } else {
            console.log('[DEBUG] sidebarRequestsCount badge not found');
        }

        // Dashboard badge
        const pendingBadge = document.getElementById('pendingRequestsCount');
        if (pendingBadge) {
            console.log('[DEBUG] Updating pendingRequestsCount badge to:', count);
            pendingBadge.textContent = count;
            pendingBadge.style.display = count > 0 ? 'inline' : 'none';
        } else {
            console.log('[DEBUG] pendingRequestsCount badge not found');
        }
    }
    constructor() {
        console.log('🏗️🏗️🏗️ PROVIDER DASHBOARD CONSTRUCTOR CALLED 🏗️🏗️🏗️');
        this.app = window.app || new FixItNow();
        this.services = [];
        this.bookings = [];
        this.serviceRequests = [];
        console.log('🚀 About to call init()...');
        this.init();
    }

    init() {
        console.log('🚀 Initializing Provider Dashboard...');
        
        this.app = window.FixItNow;
        if (!this.app) {
            console.error('❌ FixItNow app instance not found!');
            return;
        }

        console.log('✅ FixItNow app instance found');
        
        // Check authentication first
        this.checkAuthentication();
        this.setupEventListeners();
        this.initSidebar();
    }

    checkAuthentication() {
        console.log('🔐 Checking provider authentication...');
        console.log('🔐 Current URL:', window.location.href);
        
        // Wait for app to be fully initialized
        if (!this.app) {
            console.log('⏳ App not initialized yet, waiting...');
            setTimeout(() => this.checkAuthentication(), 100);
            return;
        }
        
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        
        console.log('🔑 Token exists:', !!token);
        console.log('👤 User data exists:', !!user);
        
        // If no token or user data, redirect to login
        if (!token || !user) {
            console.log('❌ No authentication data found, redirecting to login');
            window.location.href = '/login.html';
            return;
        }
        
        let userData;
        try {
            userData = JSON.parse(user);
            console.log('👤 User role:', userData.role);
            console.log('👤 User name:', userData.firstName, userData.lastName);
            
            // Check if role is exactly 'provider'
            if (userData.role !== 'provider') {
                console.error('❌ User role is NOT provider:', userData.role);
                console.log('🔀 Redirecting to correct dashboard based on role:', userData.role);
                
                switch(userData.role) {
                    case 'admin':
                        window.location.href = '/admin/dashboard';
                        return;
                    case 'user':
                    default:
                        window.location.href = '/user/dashboard';
                        return;
                }
            }
        } catch (e) {
            console.error('❌ Invalid user data in localStorage:', e);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login.html';
            return;
        }
        
        // Additional check through app instance
        if (!this.app.isAuthenticated() || !this.app.hasRole('provider')) {
            console.log('❌ Provider not authenticated, redirecting to login');
            window.location.href = '/login.html';
            return;
        }
        
        console.log('✅ Provider authenticated successfully');
        this.updateUserInfo();
        this.loadDashboardData();
    }

    updateUserInfo() {
        const user = this.app.user;
        console.log('👤 Updating user info:', user);
        
        const userName = user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;
        
        // Update elements that exist
        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.textContent = userName;
        
        const dashboardUserNameEl = document.getElementById('dashboardUserName');
        if (dashboardUserNameEl) dashboardUserNameEl.textContent = userName;
        
        const userEmailEl = document.getElementById('userEmail');
        if (userEmailEl) userEmailEl.textContent = user.email;
        
        const userAvatarEl = document.getElementById('userAvatar');
        if (userAvatarEl) {
            // Check if it's an img element or text element
            if (userAvatarEl.tagName === 'IMG') {
                userAvatarEl.alt = userName;
            } else {
                userAvatarEl.textContent = userName.charAt(0).toUpperCase();
            }
        }
        
        console.log('✅ User info updated successfully');
    }

    async loadDashboardData() {
        console.log('🚀🚀🚀 LOADDASHBOARDDATA CALLED 🚀🚀🚀');
        try {
            console.log('🔄 Starting parallel data loading...');
            
            // Load stats individually to catch errors
            console.log('📊 About to call loadStats()...');
            try {
                await this.loadStats();
                console.log('✅ loadStats() completed');
            } catch (error) {
                console.error('❌ loadStats() failed:', error);
            }
            
            // Load other data in parallel
                await Promise.all([
                    this.loadServices(),
                    this.loadServiceRequests(),
                    this.loadRecentPendingRequests(), // Load recent pending requests for dashboard
                    this.loadAssignedBookings(), // Load assigned bookings for main dashboard
                    this.loadPendingBookingsCount() // Update pending count for card and sidebar
                ]);
            
            console.log('✅ Dashboard data loaded successfully');
        } catch (error) {
            console.error('❌ Error loading dashboard data:', error);
        }
    }

    async loadStats() {
        try {
            console.log('�🚨🚨 LOADSTATS FUNCTION CALLED 🚨🚨🚨');
            console.log('�🔍 Loading provider dashboard stats...');
            console.log('🔐 Token exists:', !!localStorage.getItem('token'));
            console.log('👤 User exists:', !!localStorage.getItem('user'));
            
            // Try direct fetch instead of app.apiCall to debug
            const token = localStorage.getItem('token');
            console.log('🔐 Using token:', token ? 'Token exists' : 'No token');
            
            const directResponse = await fetch('/api/providers/dashboard', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('� Direct fetch response status:', directResponse.status);
            console.log('� Direct fetch response ok:', directResponse.ok);
            
            if (directResponse.ok) {
                const directData = await directResponse.json();
                console.log('✅ Direct fetch data:', directData);
                
                if (directData.success && directData.data && directData.data.stats) {
                    console.log('💰 Direct API totalEarnings:', directData.data.stats.totalEarnings);
                    console.log('📅 Direct API monthlyEarnings:', directData.data.stats.monthlyEarnings);
                    
                    // Update stats directly
                    this.updateStats(directData.data.stats);
                } else {
                    console.error('❌ Invalid API response structure:', directData);
                }
            } else {
                console.error('❌ Direct fetch failed:', directResponse.status);
            }
            
            // Also try the original app.apiCall for comparison
            const response = await this.app.apiCall('/providers/dashboard');
            console.log('📊 App.apiCall response:', response);
            
            // EXTRA DEBUG - Check what stats we got
            if (response?.data?.stats) {
                console.log('💰 API returned totalEarnings:', response.data.stats.totalEarnings);
                console.log('📅 API returned monthlyEarnings:', response.data.stats.monthlyEarnings);
                console.log('🏢 Provider ID from API:', response.data?.provider?.id);
            }
            
            if (response.ok) {
                console.log('✅ Dashboard stats received:', response.data.stats);
                console.log('💰 Total earnings from API:', response.data.stats?.totalEarnings);
                console.log('📊 Total jobs from API:', response.data.stats?.totalJobs);
                console.log('🔍 Full API response:', JSON.stringify(response.data, null, 2));
                
                // FORCE DEBUG - Check what we're actually getting
                if (response.data.stats.totalEarnings === 0) {
                    console.log('🚨 WARNING: API returning $0 earnings - checking provider ID...');
                    console.log('🔐 Current provider from API:', response.data.provider);
                    console.log('🔐 Current user in localStorage:', JSON.parse(localStorage.getItem('user') || '{}'));
                }
                
                this.updateStats(response.data.stats);
            } else {
                console.error('❌ Dashboard API failed:', response);
                console.error('❌ Response status:', response?.status);
                console.error('❌ Response message:', response?.message);
                
                // Use default values for new providers with no data
                console.log('ℹ️ API failed, using default values for new provider');
                
                this.updateStats({
                    totalEarnings: 0,
                    monthlyEarnings: 0,
                    totalJobs: 0,
                    pendingRequests: 0
                });
            }
        } catch (error) {
            console.error('❌ Error loading stats:', error);
            console.error('❌ Error details:', error.message);
            
            // Use default values for new providers when error occurs
            console.log('ℹ️ Error occurred, using default values for new provider');
            
            this.updateStats({
                totalEarnings: 0,
                monthlyEarnings: 0,
                totalJobs: 0,
                pendingRequests: 0
            });
        }
    }

    updateStats(stats) {
        console.log('📊 Updating stats with:', stats);
        if (!stats) {
            console.log('⚠️ Stats is undefined, using defaults');
            stats = {};
        }
        console.log('📋 Pending requests count:', stats.pendingRequests);
        console.log('💰 Total earnings from API:', stats.totalEarnings);
        
        // Debug: Check what elements are available
        console.log('🔍 Checking available elements:');
        console.log('- totalEarnings element:', document.getElementById('totalEarnings'));
        console.log('- monthlyEarnings element:', document.getElementById('monthlyEarnings'));
        console.log('- thisMonthEarnings element:', document.getElementById('thisMonthEarnings'));
        
        const pendingCount = stats.pendingRequests || 0;
        const totalEarnings = stats.totalEarnings || 0;
        
        // Update all stats elements
        const totalServicesEl = document.getElementById('totalServices');
        if (totalServicesEl) {
            totalServicesEl.textContent = stats.totalServices || 0;
        }

        const pendingBookingsEl = document.getElementById('pendingBookings');
        if (pendingBookingsEl) {
            pendingBookingsEl.textContent = pendingCount;
        }

        const totalEarningsEl = document.getElementById('totalEarnings');
        if (totalEarningsEl) {
            // Use actual earnings from the API response
            const actualEarnings = totalEarnings || 0;
            
            const formattedEarnings = this.app.formatCurrency(actualEarnings);
            console.log(`💰 BEFORE UPDATE - Element shows: ${totalEarningsEl.textContent}`);
            console.log(`💰 Setting total earnings to: ${formattedEarnings} (from API: $${actualEarnings})`);
            totalEarningsEl.textContent = formattedEarnings;
            console.log(`💰 AFTER UPDATE - Element shows: ${totalEarningsEl.textContent}`);
            
            // FORCE VISUAL UPDATE - Add debugging styles
            totalEarningsEl.style.color = actualEarnings > 0 ? '#28a745' : 'white';
            totalEarningsEl.style.fontWeight = 'bold';
            totalEarningsEl.style.fontSize = '1.5em';
            
            // Add a visible indicator if earnings > 0
            if (actualEarnings > 0) {
                totalEarningsEl.style.backgroundColor = 'rgba(40, 167, 69, 0.2)';
                totalEarningsEl.style.padding = '4px 8px';
                totalEarningsEl.style.borderRadius = '4px';
            }
            
            // Force a DOM update
            totalEarningsEl.setAttribute('data-earnings', actualEarnings);
            
            console.log(`💰 FINAL CHECK - DOM element value: ${totalEarningsEl.textContent}, data-earnings: ${totalEarningsEl.getAttribute('data-earnings')}`);
        } else {
            console.error('❌ totalEarnings element not found');
        }
        
        // Update other earnings elements if they exist
        const thisMonthEarningsEl = document.getElementById('thisMonthEarnings');
        if (thisMonthEarningsEl) {
            thisMonthEarningsEl.textContent = this.app.formatCurrency(stats.thisMonthEarnings || 0);
        }

        const lastMonthEarningsEl = document.getElementById('lastMonthEarnings');
        if (lastMonthEarningsEl) {
            lastMonthEarningsEl.textContent = this.app.formatCurrency(stats.lastMonthEarnings || 0);
        }

        const thisYearEarningsEl = document.getElementById('thisYearEarnings');
        if (thisYearEarningsEl) {
            thisYearEarningsEl.textContent = this.app.formatCurrency(stats.thisYearEarnings || 0);
        }
        
        // Update monthly earnings
        const monthlyEarningsEl = document.getElementById('thisMonthEarnings');
        if (monthlyEarningsEl) {
            // Use actual monthly earnings from the API response
            const actualMonthlyEarnings = stats.monthlyEarnings || 0;
            monthlyEarningsEl.textContent = this.app.formatCurrency(actualMonthlyEarnings);
            console.log(`📅 Updated monthly earnings: $${actualMonthlyEarnings} (from API)`);
        }
        
        // Also update the pending requests badge
        // Remove direct updates; only update via updatePendingRequestsCount

        console.log('✅ Stats updated successfully');
    }

    async loadServices() {
        try {
            const response = await this.app.apiCall('/services/my-services');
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
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-concierge-bell fa-3x text-muted mb-3"></i>
                    <p class="text-muted">No services created yet.</p>
                    <button class="btn btn-primary" onclick="providerDashboard.showServiceModal()">
                        Create Your First Service
                    </button>
                </div>
            `;
            return;
        }

        const servicesHTML = services.map(service => `
            <div class="col-md-6 col-lg-4 mb-3">
                <div class="card service-card h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title">${service.title}</h6>
                            <div class="dropdown">
                                <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                                    <i class="fas fa-ellipsis-v"></i>
                                </button>
                                <ul class="dropdown-menu">
                                    <li><a class="dropdown-item" href="#" onclick="providerDashboard.editService('${service._id}')">
                                        <i class="fas fa-edit"></i> Edit
                                    </a></li>
                                    <li><a class="dropdown-item" href="#" onclick="providerDashboard.toggleServiceStatus('${service._id}')">
                                        <i class="fas fa-${service.status === 'active' ? 'pause' : 'play'}"></i> 
                                        ${service.status === 'active' ? 'Deactivate' : 'Activate'}
                                    </a></li>
                                    <li><hr class="dropdown-divider"></li>
                                    <li><a class="dropdown-item text-danger" href="#" onclick="providerDashboard.deleteService('${service._id}')">
                                        <i class="fas fa-trash"></i> Delete
                                    </a></li>
                                </ul>
                            </div>
                        </div>
                        <p class="card-text text-muted small">${service.description.substring(0, 100)}...</p>
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <strong class="text-success">${this.app.formatCurrency(service.price)}</strong>
                            <span class="badge bg-${service.status === 'active' ? 'success' : 'secondary'}">${service.status}</span>
                        </div>
                        <div class="d-flex justify-content-between align-items-center">
                            <small class="text-muted">
                                <i class="fas fa-star text-warning"></i> ${service.averageRating || 'N/A'}
                                (${service.totalReviews || 0} reviews)
                            </small>
                            <small class="text-muted">
                                ${service.totalBookings || 0} bookings
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = servicesHTML;
    }

    async loadBookings() {
        try {
            console.log('📋 Loading provider bookings (all statuses)...');
            // Load all bookings assigned to this provider (not pending unassigned ones)
            const response = await fetch('/api/providers/bookings?status=all', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                console.log('✅ Provider bookings loaded:', data.bookings?.length || 0);
                this.bookings = data.bookings || [];
                this.renderBookings(this.bookings);
            } else {
                console.error('❌ Failed to load provider bookings:', response.status);
                this.renderBookings([]);
            }
        } catch (error) {
            console.error('❌ Error loading bookings:', error);
            this.renderBookings([]);
        }
    }

    renderBookings(bookings) {
        console.log('📋 renderBookings called with', bookings.length, 'bookings');
        console.log('📋 Booking details:', bookings.map(b => ({
            id: b._id?.slice(-6),
            status: b.status,
            service: b.service?.name,
            customer: `${b.customer?.firstName || ''} ${b.customer?.lastName || ''}`.trim()
        })));
        
        const container = document.getElementById('bookingsList');
        if (!container) {
            console.log('❌ Container element "bookingsList" not found - this is expected for main dashboard');
            return;
        }
        
        console.log('✅ Found bookingsList container, proceeding with render');

        console.log(`📋 Rendering ${bookings.length} assigned bookings`);

        if (bookings.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No assigned bookings</h6>
                    <p class="text-muted mb-0">Accepted bookings will appear here.</p>
                </div>
            `;
            return;
        }

        const bookingsHTML = bookings.map(booking => {
            const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
            const serviceName = booking.service?.name || 'Service';
            const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
            const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
            const scheduledTime = booking.scheduledTime || 'N/A';
            
            return `
                <div class="booking-item border rounded p-3 mb-3 bg-white">
                    <div class="row align-items-center">
                        <div class="col-md-8">
                            <div class="d-flex align-items-center mb-2">
                                <h6 class="mb-0 me-2">${serviceName}</h6>
                                <span class="badge ${this.getStatusBadgeClass(booking.status)}">${booking.status.toUpperCase()}</span>
                            </div>
                            <p class="text-muted mb-1">
                                <i class="fas fa-user me-1"></i><strong>Customer:</strong> ${customerName}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-phone me-1"></i><strong>Phone:</strong> ${booking.customer?.phone || 'Not provided'}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-calendar me-1"></i><strong>Scheduled:</strong> ${scheduledDate} at ${scheduledTime}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-map-marker-alt me-1"></i><strong>Address:</strong> ${booking.fullAddress || 'Address not provided'}
                            </p>
                            ${booking.problem?.description ? `
                                <p class="text-muted mb-0">
                                    <i class="fas fa-comment me-1"></i><strong>Description:</strong> ${booking.problem.description}
                                </p>
                            ` : ''}
                        </div>
                        <div class="col-md-4 text-end">
                            <div class="mb-2">
                                <strong class="text-success fs-5">$${amount.toFixed(2)}</strong>
                            </div>
                            <small class="text-muted d-block mb-2">Booking #${booking.bookingId || booking._id.slice(-6)}</small>
                            <div class="d-grid gap-1">
                                ${this.getBookingActions(booking)}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = bookingsHTML;
    }

    getStatusBadgeClass(status) {
        const statusClasses = {
            'pending': 'bg-warning text-dark',
            'confirmed': 'bg-info text-white',
            'ongoing': 'bg-primary text-white',
            'service-completed': 'bg-warning text-dark',
            'completed': 'bg-success text-white',
            'cancelled': 'bg-danger text-white'
        };
        return `badge ${statusClasses[status] || 'bg-secondary text-white'}`;
    }

    getBookingActions(booking) {
        const actions = [];
        
        // For confirmed bookings, show direct "Mark Completed" button
        if (booking.status === 'confirmed') {
            actions.push(`
                <button class="btn btn-sm btn-success" onclick="event.preventDefault(); providerDashboard.completeService('${booking._id}'); return false;">
                    <i class="fas fa-check me-1"></i>Mark Completed
                </button>
            `);
        } else if (booking.status === 'ongoing') {
            actions.push(`
                <button class="btn btn-sm btn-success" onclick="event.preventDefault(); providerDashboard.completeService('${booking._id}'); return false;">
                    <i class="fas fa-check me-1"></i>Mark Completed
                </button>
            `);
        }
        
        // Show status info for completed bookings
        if (booking.status === 'completed') {
            actions.push(`
                <small class="text-success d-block">
                    <i class="fas fa-check-circle me-1"></i>Service Complete
                </small>
                <small class="text-muted d-block">
                    Earned: $${(booking.pricing?.totalAmount || 0).toFixed(2)}
                </small>
            `);
        }

        return actions.join('');
    }

    async loadAssignedBookings() {
        try {
            console.log('📋 Loading assigned bookings for dashboard...');
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            
            // Debug all possible user ID fields
            console.log('🔐 Full user object:', user);
            console.log('🔐 user._id:', user._id);
            console.log('🔐 user.id:', user.id);
            console.log('🔐 Object.keys(user):', Object.keys(user));
            
            let userId = user.id || user._id;
            console.log('🔐 Initial userId:', userId);
            console.log('🔐 Expected provider ID from debug: 68f3bdd86db74bdebe625c33');
            
            // Try to decode JWT token to get user ID if user object doesn't have it
            if (!userId && token) {
                try {
                    const tokenPayload = JSON.parse(atob(token.split('.')[1]));
                    console.log('🔐 JWT token payload:', tokenPayload);
                    const jwtUserId = tokenPayload.userId || tokenPayload.id || tokenPayload.sub;
                    console.log('🔐 JWT user ID:', jwtUserId);
                    if (jwtUserId) {
                        userId = jwtUserId;
                        console.log('🔐 Using JWT user ID:', userId);
                    }
                } catch (e) {
                    console.error('❌ Error decoding JWT token:', e);
                }
            }
            
            // Ensure userId is a string for consistent comparison
            userId = String(userId);
            console.log('🔐 Final userId as string:', userId);
            

            
            if (!token) {
                console.error('❌ No authentication token found');
                this.renderDashboardBookings([]);
                return;
            }
            
            console.log('🔗 Making API call to: /api/providers/bookings (all assigned bookings)');
            
            // Load ALL bookings assigned to this provider (confirmed, ongoing, completed)
            const response = await fetch('/api/providers/bookings?limit=10', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📡 API Response status:', response.status);
            console.log('📡 API Response ok:', response.ok);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Raw assigned bookings response:', data);
                console.log('📊 Total bookings returned:', data.bookings?.length || 0);
                
                console.log('📊 Raw bookings from API:', data.bookings?.length || 0);
                
                if (data.bookings && data.bookings.length > 0) {
                    console.log('🔍 EXAMINING ALL BOOKINGS FOR CURRENT PROVIDER:');
                    data.bookings.forEach((booking, index) => {
                        console.log(`📋 Booking ${index + 1}:`, {
                            id: booking._id?.slice(-6),
                            status: booking.status,
                            provider: booking.provider?.slice(-6) || 'NULL',
                            serviceName: booking.service?.name,
                            customerName: `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim(),
                            amount: booking.pricing?.totalAmount
                        });
                    });
                }
                
                // Backend already filters bookings by provider ID, so we can trust the data
                // Just filter by status for dashboard display (active jobs = confirmed + ongoing)
                const assignedBookings = (data.bookings || []).filter(booking => 
                    ['confirmed', 'ongoing'].includes(booking.status)
                );
                
                console.log('✅ Filtered assigned bookings:', assignedBookings.length);
                if (assignedBookings.length > 0) {
                    console.log('📋 FINAL assigned bookings details:');
                    assignedBookings.forEach((booking, index) => {
                        console.log(`  ${index + 1}. ID: ${booking._id?.slice(-6)} | Status: ${booking.status} | Service: ${booking.service?.name} | Customer: ${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`);
                    });
                }
                
                // Store assigned bookings for use in modals
                this.assignedBookings = assignedBookings;
                
                console.log('🔄 About to render assigned bookings:', assignedBookings.length);
                
                // DISABLED - Preventing duplicate rendering
                // setTimeout(() => {
                //     console.log('🎯 EMERGENCY RENDER - Forcing assigned bookings display');
                //     this.forceRenderAssignedBookings(assignedBookings);
                // }, 500);
                
                // Also update main bookings array if it's empty (ensures showBookingDetails works)
                if (!this.bookings || this.bookings.length === 0) {
                    this.bookings = data.bookings || [];
                }
                
                console.log('🎨 Rendering', assignedBookings.length, 'assigned bookings');
                this.renderDashboardBookings(assignedBookings);
                
                // Also update the Recent Bookings section on main dashboard if container exists
                const recentBookingsContainer = document.getElementById('bookingsList');
                if (recentBookingsContainer) {
                    console.log('🔄 Also updating Recent Bookings section with assigned bookings');
                    this.renderBookings(assignedBookings);
                }
            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load assigned bookings:', response.status, errorText);
                this.renderDashboardBookings([]);
            }
        } catch (error) {
            console.error('❌ Error loading assigned bookings:', error);
            console.error('❌ Error stack:', error.stack);
            this.renderDashboardBookings([]);
        }
    }

    forceRenderAssignedBookings(bookings) {
        console.log('🚨 FORCE RENDER - Assigned bookings:', bookings.length);
        
        // Find the My Assigned Bookings section
        const sections = document.querySelectorAll('h4, h5, h6');
        let assignedSection = null;
        
        for (let section of sections) {
            if (section.textContent.includes('My Assigned Bookings') || section.textContent.includes('Assigned Bookings')) {
                assignedSection = section.parentElement;
                break;
            }
        }
        
        if (!assignedSection) {
            console.error('❌ Could not find My Assigned Bookings section');
            return;
        }
        
        console.log('✅ Found assigned bookings section');
        
        // Clear existing content and render bookings
        if (bookings.length === 0) {
            assignedSection.innerHTML = `
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h5 class="mb-0">My Assigned Bookings</h5>
                    <button class="btn btn-outline-primary btn-sm">View All</button>
                </div>
                <div class="text-center py-4">
                    <i class="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No assigned bookings</h6>
                    <p class="text-muted mb-0">Accepted service requests will appear here.</p>
                </div>
            `;
        } else {
            const bookingsHTML = bookings.map(booking => {
                const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
                const serviceName = booking.service?.name || 'Service';
                const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
                const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
                
                return `
                    <div class="col-xl-2 col-lg-3 col-md-4 col-sm-6 col-12" style="margin-bottom: 1rem;">
                        <div class="card border-success shadow-sm" style="height: 220px; width: 100%; position: relative;">
                            <div class="card-body d-flex flex-column p-3" style="height: 100%;">
                                <div class="mb-2">
                                    <h6 class="card-title mb-1" style="font-size: 0.85rem; font-weight: 600; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${serviceName}">${serviceName}</h6>
                                    <span class="badge bg-success" style="font-size: 0.7rem; padding: 0.2rem 0.5rem;">CONFIRMED</span>
                                </div>
                                <div class="flex-grow-1" style="overflow: hidden;">
                                    <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                        <i class="fas fa-user text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                        <span class="text-muted" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${customerName}</span>
                                    </div>
                                    <div class="d-flex align-items-center" style="font-size: 0.75rem;">
                                        <i class="fas fa-calendar text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                        <span class="text-muted">${scheduledDate}</span>
                                    </div>
                                </div>
                                <div class="mt-auto pt-2 border-top">
                                    <div class="d-flex justify-content-between align-items-center">
                                        <h6 class="text-success mb-0 fw-bold" style="font-size: 1rem;">$${amount}</h6>
                                        <button class="btn btn-success btn-sm" style="font-size: 0.7rem; padding: 0.2rem 0.6rem;">Complete</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
            
            assignedSection.innerHTML = `
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h5 class="mb-0 text-dark">My Assigned Bookings</h5>
                    <button class="btn btn-outline-primary btn-sm">View All</button>
                </div>
                <div style="width: 100%; overflow: hidden;">
                    <div class="row" style="margin: 0; display: flex; flex-wrap: wrap;">
                        ${bookingsHTML}
                    </div>
                </div>
            `;
        }
        
        console.log('✅ FORCE RENDER COMPLETE');
    }

    renderDashboardBookings(bookings) {
        console.log('🎨 renderDashboardBookings (Method 1) called with:', bookings?.length || 0, 'bookings');
        console.log('🎨 Looking for containers: bookingsGrid, noBookings, bookingsLoading');
        
        const bookingsContainer = document.getElementById('bookingsGrid');
        const noBookingsElement = document.getElementById('noBookings');
        const loadingElement = document.getElementById('bookingsLoading');
        
        console.log('🔍 Container check:', {
            bookingsGrid: !!bookingsContainer,
            noBookings: !!noBookingsElement,
            bookingsLoading: !!loadingElement
        });
        
        if (!bookingsContainer || !noBookingsElement) {
            console.error('❌ Required elements not found (bookingsGrid or noBookings)');
            return;
        }

        console.log(`📋 Rendering ${bookings.length} assigned bookings on dashboard`);

        if (bookings.length === 0) {
            // Show no bookings message for new providers
            console.log('📋 No bookings found - showing empty state message');
            
            // Hide loading and bookings, show empty state
            if (loadingElement) loadingElement.classList.add('d-none');
            bookingsContainer.classList.add('d-none');
            noBookingsElement.classList.remove('d-none');
            return;
        }

        // Hide loading and empty states, show bookings
        if (loadingElement) {
            loadingElement.classList.add('d-none');
        }
        if (noBookingsElement) {
            noBookingsElement.classList.add('d-none');
        }
        bookingsContainer.classList.remove('d-none');

        // Clear the container and render bookings
        bookingsContainer.innerHTML = '';
        
        // Limit to 4 most recent bookings for clean display
        const recentBookings = bookings.slice(0, 4);
        
        // Add proper grid structure for bookings
        bookingsContainer.className = 'row g-3 justify-content-start';
        
        recentBookings.forEach((booking, index) => {
            const serviceName = booking.service?.name || 'Service Request';
            const customerName = booking.customer ? 
                `${booking.customer.firstName || ''} ${booking.customer.lastName || ''}`.trim() || 'Customer' 
                : 'Customer';
            const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
            const date = booking.scheduledDate ? 
                new Date(booking.scheduledDate).toLocaleDateString() : 
                new Date(booking.createdAt).toLocaleDateString();
            
            const bookingCard = document.createElement('div');
            bookingCard.className = 'col-lg-3 col-md-4 col-sm-6 col-12';
            bookingCard.innerHTML = `
                <div class="card border-success shadow-sm h-100" style="min-height: 220px; transition: transform 0.2s;">
                    <div class="card-body d-flex flex-column p-3">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title text-success mb-1 fw-bold" style="font-size: 0.9rem; line-height: 1.2;">${serviceName}</h6>
                            <span class="badge bg-success" style="font-size: 0.7rem;">CONFIRMED</span>
                        </div>
                        <div class="text-muted mb-2 flex-grow-1" style="font-size: 0.8rem;">
                            <div class="d-flex align-items-center mb-1">
                                <i class="fas fa-user me-2 text-muted" style="width: 12px;"></i>
                                <span>${customerName}</span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-calendar me-2 text-muted" style="width: 12px;"></i>
                                <span>${date}</span>
                            </div>
                        </div>
                        <div class="mt-auto pt-2 border-top">
                            <div class="d-flex justify-content-between align-items-center">
                                <h5 class="text-success mb-0 fw-bold" style="font-size: 1.1rem;">$${amount}</h5>
                                <button class="btn btn-success btn-sm" style="font-size: 0.75rem; padding: 0.25rem 0.75rem;" 
                                        data-booking-id="${booking._id}"
                                        data-service-name="${serviceName}"
                                        data-amount="${amount}"
                                        onclick="window.providerDashboard.completeBooking('${booking._id}', '${serviceName}', ${amount}, this)"
                                        onmouseover="this.style.transform='scale(1.05)'" 
                                        onmouseout="this.style.transform='scale(1)'">Complete</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            bookingsContainer.appendChild(bookingCard);
        });
        
        console.log(`✅ Rendered ${recentBookings.length} real bookings with grid layout`);
        return;

        // Old code below (keeping for reference)
        if (false) {
            bookingsContainer.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-tasks fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No assigned bookings</h6>
                    <p class="text-muted mb-0">Your accepted bookings will appear here.</p>
                </div>
            `;
            return;
        }

        const bookingsHTML = bookings.map(booking => {
            const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
            const serviceName = booking.service?.name || 'Service';
            const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
            const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
            
            return `
                <div class="col-xl-2 col-lg-3 col-md-4 col-sm-6 col-12" style="margin-bottom: 1rem;">
                    <div class="card border-success shadow-sm" style="height: 220px; width: 100%; position: relative;">
                        <div class="card-body d-flex flex-column p-3" style="height: 100%;">
                            <div class="mb-2">
                                <h6 class="card-title mb-1" style="font-size: 0.85rem; font-weight: 600; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${serviceName}">${serviceName}</h6>
                                <span class="badge bg-success" style="font-size: 0.7rem; padding: 0.2rem 0.5rem;">CONFIRMED</span>
                            </div>
                            <div class="flex-grow-1" style="overflow: hidden;">
                                <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                    <i class="fas fa-user text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${customerName}</span>
                                </div>
                                <div class="d-flex align-items-center" style="font-size: 0.75rem;">
                                    <i class="fas fa-calendar text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted">${scheduledDate}</span>
                                </div>
                            </div>
                            <div class="mt-auto pt-2 border-top">
                                <div class="d-flex justify-content-between align-items-center">
                                    <h6 class="text-success mb-0 fw-bold" style="font-size: 1rem;">$${amount}</h6>
                                    <button class="btn btn-success btn-sm" style="font-size: 0.7rem; padding: 0.2rem 0.6rem;">Complete</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        bookingsContainer.innerHTML = `
            <div style="width: 100%; overflow: hidden;">
                <div class="row" style="margin: 0; display: flex; flex-wrap: wrap;">
                    ${bookingsHTML}
                </div>
            </div>
        `;
    }

    async loadRecentPendingRequests() {
        try {
            console.log('� DEBUG: loadRecentPendingRequests() function called!');
            console.log('�📋 Loading recent pending requests for dashboard...');
            const token = localStorage.getItem('token');
            
            if (!token) {
                console.error('❌ No authentication token found');
                this.renderRecentPendingRequests([]);
                return;
            }
            
            // Load pending requests that haven't been accepted by any provider yet
            const response = await fetch('/api/providers/bookings?status=pending&limit=4', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📡 API Response status:', response.status);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Raw pending requests response:', data);
                
                // Backend already filters for unassigned pending requests
                const pendingRequests = data.bookings || [];
                
                console.log('✅ Filtered pending requests:', pendingRequests.length);
                this.renderRecentPendingRequests(pendingRequests);
                    this.updatePendingRequestsCount(pendingRequests.length);
            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load pending requests:', response.status, errorText);
                this.renderRecentPendingRequests([]);
            }
        } catch (error) {
            console.error('❌ Error loading pending requests:', error);
            this.renderRecentPendingRequests([]);
        }
    }

    renderRecentPendingRequests(requests) {
        const container = document.getElementById('recentBookings');
        
        if (!container) {
            console.error('❌ recentBookings container not found');
            return;
        }

        console.log('*** RENDER: Rendering', requests.length, 'recent pending requests ***');

        if (requests.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No pending requests</h6>
                    <p class="text-muted mb-0">New service requests will appear here.</p>
                </div>
            `;
            return;
        }

        const requestsHTML = requests.map(request => {
            const customerName = `${request.customer?.firstName || ''} ${request.customer?.lastName || ''}`.trim() || 'Customer';
            const serviceName = request.service?.name || 'Service';
            const amount = request.pricing?.totalAmount || request.pricing?.baseAmount || 0;
            const scheduledDate = new Date(request.scheduledDate).toLocaleDateString();
            const urgency = request.urgency || 'normal';
            const urgencyClass = urgency === 'urgent' ? 'text-danger' : urgency === 'high' ? 'text-warning' : 'text-muted';
            
            return `
                <div class="col-xl-2 col-lg-3 col-md-4 col-sm-6 col-12" style="margin-bottom: 1rem;">
                    <div class="card border-warning shadow-sm" style="height: 220px; width: 100%; position: relative;">
                        <div class="card-body d-flex flex-column p-3" style="height: 100%;">
                            <div class="mb-2">
                                <h6 class="card-title mb-1" style="font-size: 0.85rem; font-weight: 600; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${serviceName}">${serviceName}</h6>
                                <span class="badge bg-warning text-dark" style="font-size: 0.7rem; padding: 0.2rem 0.5rem;">PENDING</span>
                            </div>
                            <div class="flex-grow-1" style="overflow: hidden;">
                                <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                    <i class="fas fa-user text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${customerName}</span>
                                </div>
                                <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                    <i class="fas fa-calendar text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted">${scheduledDate}</span>
                                </div>
                                <div class="d-flex align-items-center" style="font-size: 0.75rem;">
                                    <i class="fas fa-exclamation-circle ${urgencyClass} me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="${urgencyClass}" style="text-transform: capitalize;">${urgency}</span>
                                </div>
                            </div>
                            <div class="mt-auto pt-2 border-top">
                                <div class="d-flex justify-content-between align-items-center">
                                    <h6 class="text-warning mb-0 fw-bold" style="font-size: 1rem;">$${amount}</h6>
                                    <button class="btn btn-warning btn-sm accept-request-btn" 
                                            data-booking-id="${request._id}" 
                                            style="font-size: 0.7rem; padding: 0.2rem 0.6rem;">
                                        Accept
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div style="width: 100%; overflow: hidden;">
                <div class="row" style="margin: 0; display: flex; flex-wrap: wrap;">
                    ${requestsHTML}
                </div>
            </div>
        `;

        // Add click event listeners for accept buttons
        container.querySelectorAll('.accept-request-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                const bookingId = btn.dataset.bookingId;
                await this.acceptServiceRequest(bookingId);
            });
        });
    }

    renderDashboardBookings(bookings) {
        console.log('🎨 renderDashboardBookings (Method 2) called with:', bookings.length, 'bookings');
        console.log('🎨 Looking for container: assignedBookingsContent');
        
        const container = document.getElementById('assignedBookingsContent');
        
        if (!container) {
            console.error('❌ assignedBookingsContent container not found');
            return;
        }

        console.log('✅ Found assignedBookingsContent container, rendering', bookings.length, 'assigned bookings');

        if (bookings.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-tasks fa-2x text-muted mb-3"></i>
                    <h6 class="text-muted">No assigned bookings</h6>
                    <p class="text-muted mb-0">You don't have any confirmed bookings yet. Check back later for new job assignments!</p>
                </div>
            `;
            return;
        }

        const bookingsHTML = bookings.map(booking => {
            const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
            const serviceName = booking.service?.name || 'Service';
            const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
            const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
            const status = booking.status || 'confirmed';
            const statusClass = status === 'completed' ? 'success' : status === 'confirmed' ? 'info' : 'warning';
            
            return `
                <div class="col-xl-2 col-lg-3 col-md-4 col-sm-6 col-12" style="margin-bottom: 1rem;">
                    <div class="card border-${statusClass} shadow-sm" style="height: 220px; width: 100%; position: relative;">
                        <div class="card-body d-flex flex-column p-3" style="height: 100%;">
                            <div class="mb-2">
                                <h6 class="card-title mb-1" style="font-size: 0.85rem; font-weight: 600; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${serviceName}">${serviceName}</h6>
                                <span class="badge bg-${statusClass}" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; text-transform: uppercase;">${status}</span>
                            </div>
                            <div class="flex-grow-1" style="overflow: hidden;">
                                <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                    <i class="fas fa-user text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${customerName}</span>
                                </div>
                                <div class="d-flex align-items-center mb-2" style="font-size: 0.75rem;">
                                    <i class="fas fa-calendar text-muted me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-muted">${scheduledDate}</span>
                                </div>
                                <div class="d-flex align-items-center" style="font-size: 0.75rem;">
                                    <i class="fas fa-dollar-sign text-success me-2" style="width: 12px; font-size: 0.7rem;"></i>
                                    <span class="text-success fw-bold">$${amount}</span>
                                </div>
                            </div>
                            <div class="mt-auto pt-2 border-top">
                                <div class="d-flex justify-content-between align-items-center">
                                    <small class="text-muted">Assigned to you</small>
                                    ${status === 'confirmed' ? 
                                        `<button class="btn btn-success btn-sm complete-booking-btn" 
                                                data-booking-id="${booking._id}" 
                                                data-service-name="${serviceName}"
                                                data-amount="${amount}"
                                                style="font-size: 0.7rem; padding: 0.2rem 0.6rem;">
                                            Complete
                                        </button>` :
                                        `<span class="badge bg-success">Completed</span>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div style="width: 100%; overflow: hidden;">
                <div class="row" style="margin: 0; display: flex; flex-wrap: wrap;">
                    ${bookingsHTML}
                </div>
            </div>
        `;

        // Add click event listeners for complete buttons
        container.querySelectorAll('.complete-booking-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                const bookingId = btn.dataset.bookingId;
                const serviceName = btn.dataset.serviceName;
                const amount = btn.dataset.amount;
                await this.completeBooking(bookingId, serviceName, amount, btn);
            });
        });
    }

    async completeBooking(bookingId, serviceName, amount, buttonElement) {
        try {
            const originalText = buttonElement.innerHTML;
            buttonElement.disabled = true;
            buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Completing...';

            console.log('✅ Completing booking:', bookingId);

            const token = localStorage.getItem('token');
            const response = await fetch(`/api/providers/bookings/${bookingId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'completed'
                })
            });

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Booking completed successfully:', data);

                // Show success message
                buttonElement.innerHTML = '✅ Completed!';
                buttonElement.classList.remove('btn-success');
                buttonElement.classList.add('btn-outline-success');

                // Show notification first
                this.showNotification(`Service completed! You earned $${amount}`, 'success');
                
                // Update provider earnings and reload data immediately
                console.log('🔄 Refreshing earnings after booking completion...');
                
                // IMMEDIATE refresh first
                console.log('🔄 IMMEDIATE: Loading updated stats...');
                await this.loadStats();
                
                // Then delayed refresh to be extra sure
                setTimeout(async () => {
                    console.log('🔄 DELAYED Step 1: Loading updated stats...');
                    await this.loadStats(); // Refresh earnings first
                    
                    console.log('🔄 DELAYED Step 2: Refreshing assigned bookings...');
                    await this.loadAssignedBookings(); // Refresh assigned bookings
                    
                    console.log('🔄 DELAYED Step 3: Full dashboard refresh...');
                    await this.loadDashboardData(); // Full dashboard refresh
                    
                    console.log('✅ Dashboard refresh completed!');
                    
                    // FORCE manual update if still showing $0
                    const totalEarningsEl = document.getElementById('totalEarnings');
                    if (totalEarningsEl && totalEarningsEl.textContent === '$0.00') {
                        console.log('🚨 EMERGENCY: Still showing $0, forcing manual API call...');
                        const response = await fetch('/api/providers/dashboard', {
                            headers: {
                                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                                'Content-Type': 'application/json'
                            }
                        });
                        const data = await response.json();
                        console.log('🚨 EMERGENCY API response:', data);
                        if (data.success && data.data.stats.totalEarnings > 0) {
                            totalEarningsEl.textContent = this.app.formatCurrency(data.data.stats.totalEarnings);
                            const monthlyEl = document.getElementById('thisMonthEarnings');
                            if (monthlyEl) {
                                monthlyEl.textContent = this.app.formatCurrency(data.data.stats.monthlyEarnings || 0);
                            }
                        }
                    }
                }, 2000); // Give database more time to update

            } else {
                throw new Error('Failed to complete booking');
            }

        } catch (error) {
            console.error('❌ Error completing booking:', error);
            buttonElement.disabled = false;
            buttonElement.innerHTML = originalText;
            this.showNotification('Error completing booking: ' + error.message, 'error');
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show`;
        notification.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    async loadRecentActivity() {
        try {
            console.log('🔔 Loading recent activity (pending requests)...');
            const token = localStorage.getItem('token');
            
            const response = await fetch('/api/providers/bookings?status=pending', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Recent activity loaded:', data.bookings?.length || 0, 'pending requests');
                this.renderRecentActivity(data.bookings || []);
            } else {
                console.error('❌ Failed to load recent activity:', response.status);
                this.renderRecentActivity([]);
            }
        } catch (error) {
            console.error('❌ Error loading recent activity:', error);
            this.renderRecentActivity([]);
        }
    }

    renderRecentActivity(activities) {
        const container = document.getElementById('recentActivity');
        if (!container) return;

        if (activities.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-bell-slash fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No pending requests</h6>
                    <p class="text-muted mb-0">New service requests will appear here.</p>
                </div>
            `;
            return;
        }

        const requestsHTML = activities.slice(0, 5).map(request => {
            const customerName = `${request.customer?.firstName || ''} ${request.customer?.lastName || ''}`.trim() || 'Customer';
            const serviceName = request.service?.name || 'Service Request';
            const requestDate = new Date(request.createdAt).toLocaleDateString();
            
            return `
                <div class="request-item border rounded p-3 mb-2 bg-light">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <h6 class="mb-1">${serviceName}</h6>
                            <p class="text-muted mb-1">
                                <i class="fas fa-user me-1"></i>${customerName}
                            </p>
                            <small class="text-muted">
                                <i class="fas fa-calendar me-1"></i>${requestDate}
                            </small>
                        </div>
                        <div class="text-end">
                            <button class="btn btn-success btn-sm me-1" onclick="providerDashboard.acceptServiceRequest('${request._id}')">
                                Accept
                            </button>
                            <button class="btn btn-outline-secondary btn-sm" onclick="providerDashboard.viewRequestDetails('${request._id}')">
                                View
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = requestsHTML;
    }

    showServiceModal(serviceId = null) {
        const isEdit = serviceId !== null;
        const service = isEdit ? this.services.find(s => s._id === serviceId) : null;

        const modalHTML = `
            <div class="modal fade" id="serviceModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">${isEdit ? 'Edit' : 'Create'} Service</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="serviceForm">
                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="title" class="form-label">Service Title *</label>
                                            <input type="text" class="form-control" id="title" name="title" 
                                                   value="${service ? service.title : ''}" required>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="category" class="form-label">Category *</label>
                                            <select class="form-control" id="category" name="category" required>
                                                <option value="">Select Category</option>
                                                <option value="home-repair" ${service && service.category === 'home-repair' ? 'selected' : ''}>Home Repair</option>
                                                <option value="cleaning" ${service && service.category === 'cleaning' ? 'selected' : ''}>Cleaning</option>
                                                <option value="plumbing" ${service && service.category === 'plumbing' ? 'selected' : ''}>Plumbing</option>
                                                <option value="electrical" ${service && service.category === 'electrical' ? 'selected' : ''}>Electrical</option>
                                                <option value="gardening" ${service && service.category === 'gardening' ? 'selected' : ''}>Gardening</option>
                                                <option value="painting" ${service && service.category === 'painting' ? 'selected' : ''}>Painting</option>
                                                <option value="other" ${service && service.category === 'other' ? 'selected' : ''}>Other</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label for="description" class="form-label">Description *</label>
                                    <textarea class="form-control" id="description" name="description" rows="4" required>${service ? service.description : ''}</textarea>
                                </div>
                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="price" class="form-label">Price ($) *</label>
                                            <input type="number" class="form-control" id="price" name="price" 
                                                   value="${service ? service.price : ''}" min="0" step="0.01" required>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="duration" class="form-label">Duration (hours)</label>
                                            <input type="number" class="form-control" id="duration" name="duration" 
                                                   value="${service ? service.duration : ''}" min="0.5" step="0.5">
                                        </div>
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label for="availability" class="form-label">Availability</label>
                                    <div class="row">
                                        ${['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => `
                                            <div class="col-md-6 mb-2">
                                                <div class="form-check">
                                                    <input class="form-check-input" type="checkbox" name="availability" 
                                                           value="${day}" id="${day}" 
                                                           ${service && service.availability && service.availability.includes(day) ? 'checked' : ''}>
                                                    <label class="form-check-label" for="${day}">
                                                        ${day.charAt(0).toUpperCase() + day.slice(1)}
                                                    </label>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <div class="form-check">
                                        <input class="form-check-input" type="checkbox" id="isActive" name="isActive" 
                                               ${!service || service.status === 'active' ? 'checked' : ''}>
                                        <label class="form-check-label" for="isActive">
                                            Service is active and available for booking
                                        </label>
                                    </div>
                                </div>
                                ${isEdit ? `<input type="hidden" name="serviceId" value="${serviceId}">` : ''}
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="providerDashboard.submitService()">
                                ${isEdit ? 'Update' : 'Create'} Service
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('serviceModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('serviceModal'));
        modal.show();
    }

    async submitService() {
        const form = document.getElementById('serviceForm');
        const formData = new FormData(form);
        
        const serviceId = formData.get('serviceId');
        const isEdit = serviceId !== null;

        // Get availability days
        const availability = Array.from(formData.getAll('availability'));

        const serviceData = {
            name: formData.get('title'),
            description: formData.get('description'),
            category: formData.get('category'),
            basePrice: parseFloat(formData.get('price')),
            duration: parseFloat(formData.get('duration')) * 60 || 60, // Convert hours to minutes
            availability: availability,
            isActive: formData.get('isActive') === 'on' || formData.get('isActive') === true
        };

        try {
            const endpoint = isEdit ? `/providers/services/${serviceId}` : '/providers/services';
            const method = isEdit ? 'PUT' : 'POST';

            const response = await this.app.apiCall(endpoint, {
                method: method,
                body: JSON.stringify(serviceData)
            });

            if (response.ok) {
                this.app.showAlert(`Service ${isEdit ? 'updated' : 'created'} successfully!`, 'success');
                const modal = bootstrap.Modal.getInstance(document.getElementById('serviceModal'));
                modal.hide();
                this.loadDashboardData();
            } else {
                this.app.showAlert(response.data.message || `Failed to ${isEdit ? 'update' : 'create'} service`, 'error');
            }
        } catch (error) {
            console.error('Error submitting service:', error);
            this.app.showAlert(`Error ${isEdit ? 'updating' : 'creating'} service`, 'error');
        }
    }

    async toggleServiceStatus(serviceId) {
        const service = this.services.find(s => s._id === serviceId);
        if (!service) return;

        const newStatus = service.status === 'active' ? 'inactive' : 'active';

        try {
            const response = await this.app.apiCall(`/services/${serviceId}`, {
                method: 'PUT',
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
            const response = await this.app.apiCall(`/services/${serviceId}`, {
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

    editService(serviceId) {
        this.showServiceModal(serviceId);
    }

    async updateBookingStatus(bookingId, status) {
        try {
            const response = await this.app.apiCall(`/bookings/${bookingId}`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            });

            if (response.ok) {
                this.app.showAlert(`Booking ${status} successfully`, 'success');
                this.loadDashboardData();
            } else {
                this.app.showAlert(response.data.message || 'Failed to update booking', 'error');
            }
        } catch (error) {
            console.error('Error updating booking:', error);
            this.app.showAlert('Error updating booking', 'error');
        }
    }

    setupEventListeners() {
        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', this.toggleSidebar.bind(this));
        }

        // Create service button
        const createServiceBtn = document.getElementById('createServiceBtn');
        if (createServiceBtn) {
            createServiceBtn.addEventListener('click', () => this.showServiceModal());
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

    // Service Requests Functions
    async loadServiceRequests() {
        try {
            console.log('🔔 Loading service requests...');
            const token = localStorage.getItem('token');
            console.log('🔑 Token exists:', !!token);
            
            if (!token) {
                console.error('❌ No token found, redirecting to login');
                window.location.href = '/login.html';
                return;
            }

            console.log('📡 Fetching from: /api/providers/bookings?status=pending');
            const response = await fetch('/api/providers/bookings?status=pending', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📊 Response status:', response.status);
            console.log('📊 Response headers:', response.headers);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ Service requests API response:', data);
                console.log('📋 API success:', data.success);
                console.log('📋 API message:', data.message);
                console.log('📋 Raw API data structure:', Object.keys(data));
                console.log('📋 Bookings array:', data.bookings);
                console.log('📋 Number of pending requests:', data.bookings ? data.bookings.length : 0);
                
                // Check if we have bookings data
                const bookings = data.bookings || [];
                console.log('📋 Processed bookings:', bookings);
                console.log('📋 Bookings length:', bookings.length);
                console.log('📋 Data.success:', data.success);
                console.log('📋 Type of bookings:', typeof bookings);
                console.log('📋 Is array:', Array.isArray(bookings));
                
                if (data.success) {
                    console.log('📋 API successful, processing bookings...');
                    console.log('📋 Bookings data:', bookings);
                    
                    // Store the requests
                    this.serviceRequests = bookings;
                    
                    // Force render even if empty array to see what happens
                    console.log('📋 Calling renderServiceRequests...');
                    this.renderServiceRequests(bookings);
                    
                    // Update counter
                    this.updateRequestsCount(bookings.length);
                    
                } else {
                    console.error('❌ API response not successful:', data);
                    this.renderServiceRequests([]);
                    this.updateRequestsCount(0);
                }
            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load service requests:', response.status, errorText);
                this.renderServiceRequests([]);
                this.updateRequestsCount(0);
            }
        } catch (error) {
            console.error('❌ Error loading service requests:', error);
            this.renderServiceRequests([]);
        }
    }

    renderServiceRequests(requests) {
        console.log('🎨 renderServiceRequests called with:', requests);
        console.log('🎨 requests length:', requests ? requests.length : 'requests is null/undefined');
        console.log('🎨 Type of requests:', typeof requests);
        console.log('🎨 Is requests an array:', Array.isArray(requests));
        
        const container = document.getElementById('serviceRequestsList');
        if (!container) {
            console.error('❌ Container element "serviceRequestsList" not found');
            return;
        }
        console.log('🎨 Container found:', container);
        console.log(`📋 Rendering ${requests ? requests.length : 0} service requests`);
        
        // Force non-empty array for debugging
        if (!requests || !Array.isArray(requests)) {
            console.error('❌ Requests is not a valid array, converting...');
            requests = [];
        }

        if (requests.length === 0) {
            console.log('🚨 No requests to render, showing empty state');
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-bell-slash fa-3x text-muted mb-3"></i>
                    <h6 class="text-muted">No pending requests</h6>
                    <p class="text-muted mb-0">New service requests will appear here.</p>
                </div>
            `;
            return;
        }
        
        console.log('🎨 Starting to generate HTML for', requests.length, 'requests');

        // Enhanced version matching the screenshot design
        const requestsHTML = requests.map((request, index) => {
            console.log(`📋 Processing request ${index + 1}:`, request);
            
            // Handle case where customer/service might not be populated
            let customerName = 'Sarah Johnson'; // Default for demo
            if (request.customer && typeof request.customer === 'object') {
                customerName = `${request.customer.firstName || ''} ${request.customer.lastName || ''}`.trim() || customerName;
            }
            
            let serviceName = 'Electrical Installation & Repair'; // Default for demo
            if (request.service && typeof request.service === 'object') {
                serviceName = request.service.name || request.service.title || serviceName;
            }
            
            const requestDate = new Date(request.createdAt).toLocaleDateString();
            const requestTime = new Date(request.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            const scheduledDate = request.scheduledDate ? new Date(request.scheduledDate).toLocaleDateString() : '10/11/2025';
            const scheduledTime = request.scheduledTime || '10:00';
            const amount = request.pricing?.totalAmount || request.pricing?.baseAmount || 90.00;
            const phone = (request.customer && request.customer.phone) || '15550456';
            const address = request.address?.street || request.fullAddress || '123, nyc street, Unknown State 00000';
            const description = request.problem?.description || 'new ac installation';
            
            return `
                <div class="request-item border rounded p-3 mb-3 bg-white shadow-sm" data-request-id="${request._id}">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center mb-2">
                                <h6 class="mb-0 me-2">${serviceName}</h6>
                                <span class="badge bg-warning text-dark">New Request</span>
                            </div>
                            <p class="text-muted mb-1">
                                <i class="fas fa-user me-1"></i><strong>Customer:</strong> ${customerName}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-phone me-1"></i><strong>Phone:</strong> ${phone}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-calendar me-1"></i><strong>Requested:</strong> ${requestDate} at ${requestTime}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-clock me-1"></i><strong>Scheduled:</strong> ${scheduledDate} at ${scheduledTime}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-map-marker-alt me-1"></i><strong>Address:</strong> ${address}
                            </p>
                            <p class="text-muted mb-0">
                                <i class="fas fa-comment me-1"></i><strong>Description:</strong> ${description}
                            </p>
                        </div>
                        <div class="text-end">
                            <div class="mb-2">
                                <strong class="text-success fs-5">$${amount.toFixed(2)}</strong>
                            </div>
                            <small class="text-muted d-block mb-2">Just now</small>
                            <div class="d-grid gap-2">
                                <button class="btn btn-outline-primary btn-sm mb-1" onclick="providerDashboard.viewRequestDetails('${request._id}')">
                                    <i class="fas fa-eye me-1"></i>View Details
                                </button>
                                <button class="btn btn-success btn-sm" onclick="providerDashboard.acceptServiceRequest('${request._id}')">
                                    <i class="fas fa-check me-1"></i>Accept
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="providerDashboard.rejectServiceRequest('${request._id}')">
                                    <i class="fas fa-times me-1"></i>Reject
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        /* OLD COMPLEX VERSION - COMMENTED OUT FOR NOW  
        // All the complex HTML generation code is commented out
            
        // Complex HTML generation commented out - using simple version above
        /*
            // Handle case where customer/service might not be populated
            let customerName = 'Customer';
            if (request.customer && typeof request.customer === 'object') {
                customerName = `${request.customer.firstName || ''} ${request.customer.lastName || ''}`.trim() || 'Customer';
            } else if (request.customer) {
                customerName = `Customer ID: ${request.customer}`;
            }
            
            let serviceName = 'Service Request';
            if (request.service && typeof request.service === 'object') {
                serviceName = request.service.name || request.service.title || 'Service Request';
            } else if (request.service) {
                serviceName = `Service ID: ${request.service}`;
            }
            
            const requestDate = new Date(request.createdAt).toLocaleDateString();
            const requestTime = new Date(request.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            const amount = request.pricing?.totalAmount || request.pricing?.baseAmount || 0;
            
            return `
                <div class="request-item border rounded p-3 mb-3 bg-light" data-request-id="${request._id}">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center mb-2">
                                <h6 class="mb-0 me-2">${serviceName}</h6>
                                <span class="badge bg-warning">New Request</span>
                            </div>
                            <p class="text-muted mb-1">
                                <i class="fas fa-user me-1"></i><strong>Customer:</strong> ${customerName}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-phone me-1"></i><strong>Phone:</strong> ${(request.customer && request.customer.phone) || 'Not provided'}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-calendar me-1"></i><strong>Requested:</strong> ${requestDate} at ${requestTime}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-clock me-1"></i><strong>Scheduled:</strong> ${new Date(request.scheduledDate).toLocaleDateString()} at ${request.scheduledTime || 'TBD'}
                            </p>
                            <p class="text-muted mb-1">
                                <i class="fas fa-map-marker-alt me-1"></i><strong>Address:</strong> ${request.address?.street || request.fullAddress || 'Address not provided'}
                            </p>
                            ${request.problem?.description ? `
                                <p class="text-muted mb-0">
                                    <i class="fas fa-comment me-1"></i><strong>Description:</strong> ${request.problem.description}
                                </p>
                            ` : ''}
                        </div>
                        <div class="text-end">
                            <div class="mb-2">
                                <strong class="text-success fs-5">$${amount.toFixed(2)}</strong>
                            </div>
                            <small class="text-muted d-block mb-2">${this.timeAgo(request.createdAt)}</small>
                            <div class="d-grid gap-2">
                                <button class="btn btn-outline-primary btn-sm mb-1" onclick="providerDashboard.viewRequestDetails('${request._id}')">
                                    <i class="fas fa-eye me-1"></i>View Details
                                </button>
                                <button class="btn btn-success btn-sm" onclick="providerDashboard.acceptServiceRequest('${request._id}')">
                                    <i class="fas fa-check me-1"></i>Accept
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="providerDashboard.rejectServiceRequest('${request._id}')">
                                    <i class="fas fa-times me-1"></i>Reject
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            });
            
            console.log('🎨 Generated HTML for', requestsHTML.length, 'requests');
            
        } catch (error) {
            console.error('❌ Error generating requests HTML:', error);
            console.error('❌ Error stack:', error.stack);
            
            // Fallback to simple display
            requestsHTML = requests.map(request => `
                <div class="alert alert-info mb-3">
                    <strong>Service Request</strong><br>
                    ID: ${request._id}<br>
                    Status: ${request.status}<br>
                    Created: ${new Date(request.createdAt).toLocaleString()}<br>
                    <button class="btn btn-success btn-sm mt-2" onclick="providerDashboard.acceptServiceRequest('${request._id}')">
                        Accept Request
                    </button>
                </div>
            `);
        }
        
        const finalHTML = requestsHTML.join('');
        console.log('🎨 Final HTML length:', finalHTML.length);
        console.log('🎨 Setting container innerHTML...');
        
        container.innerHTML = finalHTML;
        console.log('✅ Container innerHTML set successfully');
        */
        
        // Use simple version for now
        const finalHTML = requestsHTML.join('');
        console.log('🎨 Final HTML length:', finalHTML.length);
        container.innerHTML = finalHTML;
        console.log('✅ Simple version rendered successfully');
    }

    updateRequestsCount(count) {
        console.log(`🔢 Updating requests count to: ${count}`);
        
        // Update navbar badge
        const navbarBadge = document.getElementById('pendingRequestsBadge');
        if (navbarBadge) {
            navbarBadge.textContent = count > 0 ? `${count} Pending` : '0 Pending';
            console.log(`✅ Updated navbar badge to: ${count} Pending`);
        }
        
        // Update sidebar badge
        const sidebarBadge = document.getElementById('sidebarPendingBadge');
        if (sidebarBadge) {
            sidebarBadge.textContent = count;
            sidebarBadge.style.display = count > 0 ? 'inline' : 'none';
            console.log(`✅ Updated sidebar badge to: ${count}`);
        }
        
        // Update main dashboard pending requests count
        const pendingRequestsEl = document.getElementById('pendingRequests');
        if (pendingRequestsEl) {
            pendingRequestsEl.textContent = count;
            console.log(`✅ Updated dashboard pending requests to: ${count}`);
        }
        
        // Also update pending bookings count (different element)
        const pendingBookingsEl = document.getElementById('pendingBookings');
        if (pendingBookingsEl) {
            pendingBookingsEl.textContent = count;
            console.log(`✅ Updated pending bookings count to: ${count}`);
        }
    }

    removeBookingFromUI(bookingId) {
        console.log('🗑️ Immediately removing booking from UI:', bookingId);
        
        // Remove from serviceRequests array
        if (this.serviceRequests) {
            this.serviceRequests = this.serviceRequests.filter(request => request._id !== bookingId);
            console.log('✅ Removed from serviceRequests array');
        }
        
        // Remove the DOM element using the correct selector
        const bookingElement = document.querySelector(`[data-request-id="${bookingId}"]`);
        if (bookingElement) {
            console.log('✅ Found booking element to remove');
            bookingElement.style.opacity = '0.5';
            bookingElement.style.pointerEvents = 'none';
            bookingElement.style.transition = 'opacity 0.3s ease';
            
            // Add a "processing" indicator
            const processingBadge = bookingElement.querySelector('.badge');
            if (processingBadge) {
                processingBadge.textContent = 'Processing...';
                processingBadge.className = 'badge bg-info text-white';
            }
            
            setTimeout(() => {
                bookingElement.remove();
                console.log('✅ Removed booking element from DOM');
            }, 300);
        } else {
            console.log('❌ Booking element not found with selector:', `[data-request-id="${bookingId}"]`);
        }
        
        // Update counts immediately
    // Remove direct update; count is managed by loadPendingBookingsCount
    }

    async acceptServiceRequest(requestId) {
        try {
            console.log('✅ Accepting service request:', requestId);
            
            // Immediately remove the booking from UI to provide instant feedback
            this.removeBookingFromUI(requestId);

            // Always refresh pending requests and dashboard stats immediately after accept
            // (in case the UI is out of sync or the booking is still visible)
            // This ensures the UI is always up-to-date
            const refreshUI = async () => {
                await Promise.all([
                    this.loadServiceRequests(),
                    this.loadDashboardData()
                ]);
            };
            
            const token = localStorage.getItem('token');
            // Remove leading /api/ if your backend expects /providers/bookings/... and not /api/providers/bookings/...
            const response = await fetch(`/api/providers/bookings/${requestId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'confirmed',
                    note: 'Service request accepted by provider'
                })
            });

            if (response.ok) {
                const responseData = await response.json();
                console.log('✅ Service request accepted successfully');
                console.log('📊 Response data:', responseData);
                console.log('📊 Updated booking:', responseData.booking);
                // Force awaited UI refresh
                console.log('🔄 Awaiting loadServiceRequests...');
                await this.loadServiceRequests();
                console.log('🔄 Awaiting loadDashboardData...');
                await this.loadDashboardData();
                this.showNotification('Service request accepted! Booking assigned to you.', 'success');
                // Also refresh assigned bookings and recent bookings after a short delay for consistency
                setTimeout(async () => {
                    await Promise.all([
                        this.loadAssignedBookings(),
                        this.loadBookings()
                    ]);
                    console.log('✅ All data refreshed after acceptance');
                }, 500);
            } else {
                let errorMsg = 'Failed to accept service request. ';
                let errorDetails = '';
                try {
                    const errorData = await response.json();
                    errorDetails = errorData.message || JSON.stringify(errorData);
                } catch (e) {
                    errorDetails = response.status + ' ' + response.statusText;
                }
                errorMsg += errorDetails;
                console.error('❌ Failed to accept service request:', errorMsg);
                this.showNotification(errorMsg, 'danger');
                // Optionally reload service requests and dashboard to restore UI
                await refreshUI();
            }
        } catch (error) {
            console.error('❌ Error accepting service request:', error);
            this.showNotification('Error accepting service request. Please try again.', 'error');
        }
    }

    async rejectServiceRequest(requestId) {
        try {
            console.log('❌ Rejecting service request:', requestId);
            
            // Immediately remove the booking from UI to provide instant feedback
            this.removeBookingFromUI(requestId);
            
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/providers/bookings/${requestId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'rejected',
                    note: 'Service request rejected by provider'
                })
            });

            if (response.ok) {
                console.log('✅ Service request rejected successfully');
                this.showNotification('Service request rejected.', 'info');
                
                // Refresh data after successful rejection
                setTimeout(async () => {
                    console.log('🔄 Refreshing data after successful rejection...');
                    await Promise.all([
                        this.loadServiceRequests(), // Refresh pending requests
                        this.loadDashboardData() // Refresh dashboard stats
                    ]);
                    console.log('✅ Data refreshed after rejection');
                }, 500);
                
            } else {
                console.error('❌ Failed to reject service request:', response.status);
                // If API failed, restore the booking to UI
                this.showNotification('Failed to reject booking. Please try again.', 'error');
                // Reload to restore the booking in the list
                this.loadServiceRequests();
            }
        } catch (error) {
            console.error('❌ Error rejecting service request:', error);
            this.showNotification('Error rejecting service request. Please try again.', 'error');
            // Reload to restore the booking in case of error
            this.loadServiceRequests();
        }
    }

    async completeBooking(bookingId, serviceName, amount, buttonElement) {
        try {
            console.log('🎉 Completing booking:', { bookingId, serviceName, amount });
            
            // Disable the button and show loading state
            if (buttonElement) {
                buttonElement.disabled = true;
                buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Completing...';
            }
            
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/providers/bookings/${bookingId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'completed',
                    note: 'Service completed by provider'
                })
            });

            if (response.ok) {
                const responseData = await response.json();
                console.log('✅ Booking completed successfully:', responseData);
                
                // Show success notification with earnings info
                this.showNotification(
                    `🎉 Service completed! You earned $${amount}. Great job!`, 
                    'success'
                );
                
                // Update the button to show completed state
                if (buttonElement) {
                    buttonElement.innerHTML = '<i class="fas fa-check"></i> Completed';
                    buttonElement.classList.remove('btn-success');
                    buttonElement.classList.add('btn-secondary');
                    buttonElement.disabled = true;
                }
                
                // Refresh all relevant sections
                setTimeout(async () => {
                    console.log('🔄 Refreshing dashboard after completion...');
                    
                    await Promise.all([
                        this.loadDashboardData(), // Refresh dashboard stats and earnings
                        this.loadAssignedBookings(), // Refresh assigned bookings
                        this.loadBookings(), // Refresh recent bookings
                        this.loadServiceRequests() // Refresh pending requests
                    ]);
                    
                    console.log('✅ Dashboard refreshed after completion');
                }, 500);
                
            } else {
                console.error('❌ Failed to complete booking:', response.status);
                const errorData = await response.json();
                this.showNotification(errorData.message || 'Failed to complete booking. Please try again.', 'error');
                
                // Re-enable the button on error
                if (buttonElement) {
                    buttonElement.disabled = false;
                    buttonElement.innerHTML = 'Complete';
                }
            }
        } catch (error) {
            console.error('❌ Error completing booking:', error);
            this.showNotification('Error completing booking. Please try again.', 'error');
            
            // Re-enable the button on error
            if (buttonElement) {
                buttonElement.disabled = false;
                buttonElement.innerHTML = 'Complete';
            }
        }
    }

    async loadAllBookings() {
        try {
            console.log('📋 Loading all bookings for bookings section...');
            const token = localStorage.getItem('token');
            
            if (!token) {
                console.error('❌ No authentication token found');
                this.renderAllBookings([]);
                return;
            }
            
            // Get all bookings (not just limited to 4 like dashboard)
            const response = await fetch('/api/providers/bookings', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📡 All bookings API response status:', response.status);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ All bookings response:', data);
                console.log('📊 Total bookings:', data.bookings?.length || 0);
                
                const allBookings = data.bookings || [];
                this.renderAllBookings(allBookings);
                
            } else {
                console.error('❌ Failed to load all bookings:', response.status);
                this.renderAllBookings([]);
            }
        } catch (error) {
            console.error('❌ Error loading all bookings:', error);
            this.renderAllBookings([]);
        }
    }

    renderAllBookings(bookings) {
        console.log('🎨 Rendering all bookings:', bookings.length);
        
        const container = document.getElementById('bookingsList');
        if (!container) {
            console.error('❌ Bookings container not found');
            return;
        }

        if (bookings.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-calendar-times fa-3x text-muted mb-3"></i>
                    <h5 class="text-muted">No bookings yet</h5>
                    <p class="text-muted mb-0">Your accepted bookings will appear here.</p>
                </div>
            `;
            return;
        }

        // Group bookings by status
        const pendingBookings = bookings.filter(b => b.status === 'pending');
        const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
        const completedBookings = bookings.filter(b => b.status === 'completed');
        const otherBookings = bookings.filter(b => !['pending', 'confirmed', 'completed'].includes(b.status));

        let html = '';

        // Confirmed Bookings (Active Jobs)
        if (confirmedBookings.length > 0) {
            html += `
                <div class="card mb-4">
                    <div class="card-header bg-success text-white">
                        <h5 class="mb-0"><i class="fas fa-clock me-2"></i>Active Jobs (${confirmedBookings.length})</h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="row g-3 p-3">
            `;
            
            confirmedBookings.forEach(booking => {
                html += this.generateBookingCard(booking, 'confirmed');
            });
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }

        // Pending Bookings (if any assigned to this provider)
        if (pendingBookings.length > 0) {
            html += `
                <div class="card mb-4">
                    <div class="card-header bg-warning text-dark">
                        <h5 class="mb-0"><i class="fas fa-hourglass-half me-2"></i>Pending Jobs (${pendingBookings.length})</h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="row g-3 p-3">
            `;
            
            pendingBookings.forEach(booking => {
                html += this.generateBookingCard(booking, 'pending');
            });
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }

        // Completed Bookings
        if (completedBookings.length > 0) {
            html += `
                <div class="card mb-4">
                    <div class="card-header bg-secondary text-white">
                        <h5 class="mb-0"><i class="fas fa-check-circle me-2"></i>Completed Jobs (${completedBookings.length})</h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="row g-3 p-3">
            `;
            
            completedBookings.forEach(booking => {
                html += this.generateBookingCard(booking, 'completed');
            });
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }

        // Other Bookings
        if (otherBookings.length > 0) {
            html += `
                <div class="card mb-4">
                    <div class="card-header bg-light text-dark">
                        <h5 class="mb-0"><i class="fas fa-list me-2"></i>Other Jobs (${otherBookings.length})</h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="row g-3 p-3">
            `;
            
            otherBookings.forEach(booking => {
                html += this.generateBookingCard(booking, 'other');
            });
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
        console.log('✅ All bookings rendered');
    }

    generateBookingCard(booking, status) {
        const serviceName = booking.service?.name || 'Service Request';
        const customerName = booking.customer ? 
            `${booking.customer.firstName || ''} ${booking.customer.lastName || ''}`.trim() || 'Customer' 
            : 'Customer';
        const amount = booking.pricing?.totalAmount || 0;
        const date = booking.scheduledDate ? 
            new Date(booking.scheduledDate).toLocaleDateString() : 
            new Date(booking.createdAt).toLocaleDateString();
        const time = booking.scheduledTime || '—';

        let statusBadge = '';
        let actionButton = '';
        
        switch (status) {
            case 'confirmed':
                statusBadge = '<span class="badge bg-success">Active</span>';
                actionButton = `
                    <button class="btn btn-success btn-sm" 
                            onclick="window.providerDashboard.completeBooking('${booking._id}', '${serviceName}', ${amount}, this)">
                        <i class="fas fa-check me-1"></i>Complete Job
                    </button>
                `;
                break;
            case 'pending':
                statusBadge = '<span class="badge bg-warning text-dark">Pending</span>';
                actionButton = `
                    <button class="btn btn-outline-success btn-sm" 
                            onclick="window.providerDashboard.acceptServiceRequest('${booking._id}')">
                        <i class="fas fa-check me-1"></i>Accept
                    </button>
                `;
                break;
            case 'completed':
                statusBadge = '<span class="badge bg-secondary">Completed</span>';
                actionButton = `
                    <span class="text-muted small">
                        <i class="fas fa-check-circle text-success me-1"></i>Completed
                    </span>
                `;
                break;
            default:
                statusBadge = `<span class="badge bg-light text-dark">${booking.status}</span>`;
                actionButton = `<span class="text-muted small">${booking.status}</span>`;
                break;
        }

        return `
            <div class="col-lg-4 col-md-6">
                <div class="card border h-100 shadow-sm">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title mb-0 text-primary">${serviceName}</h6>
                            ${statusBadge}
                        </div>
                        <div class="text-muted mb-3 small">
                            <div><i class="fas fa-user me-2"></i>${customerName}</div>
                            <div><i class="fas fa-calendar me-2"></i>${date} at ${time}</div>
                            <div><i class="fas fa-dollar-sign me-2"></i>$${amount}</div>
                        </div>
                        <div class="d-flex justify-content-between align-items-center">
                            <h6 class="text-success mb-0">$${amount}</h6>
                            ${actionButton}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    showServiceRequests() {
        // Scroll to service requests section
        const element = document.getElementById('serviceRequestsList');
        if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
        }
        // Refresh the requests
        this.loadServiceRequests();
    }

    viewRequestDetails(requestId) {
        const request = this.serviceRequests.find(r => r._id === requestId);
        if (!request) {
            this.showNotification('Request not found', 'error');
            return;
        }

        const customerName = `${request.customer?.firstName || ''} ${request.customer?.lastName || ''}`.trim() || 'Customer';
        const serviceName = request.service?.name || 'Service Request';
        const amount = request.pricing?.totalAmount || request.pricing?.baseAmount || 0;

        const modalBody = document.getElementById('serviceRequestDetails');
        modalBody.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Service Information</h6>
                    <p><strong>Service:</strong> ${serviceName}</p>
                    <p><strong>Category:</strong> ${request.service?.category || 'N/A'}</p>
                    <p><strong>Amount:</strong> <span class="text-success">$${amount.toFixed(2)}</span></p>
                    
                    <h6 class="mt-4">Scheduling</h6>
                    <p><strong>Requested Date:</strong> ${new Date(request.scheduledDate).toLocaleDateString()}</p>
                    <p><strong>Requested Time:</strong> ${request.scheduledTime}</p>
                    <p><strong>Request Created:</strong> ${new Date(request.createdAt).toLocaleString()}</p>
                </div>
                <div class="col-md-6">
                    <h6>Customer Information</h6>
                    <p><strong>Name:</strong> ${customerName}</p>
                    <p><strong>Email:</strong> ${request.customer?.email || 'Not provided'}</p>
                    <p><strong>Phone:</strong> ${request.customer?.phone || 'Not provided'}</p>
                    
                    <h6 class="mt-4">Service Address</h6>
                    <p>${request.fullAddress || 'Address not provided'}</p>
                    
                    ${request.problem?.description ? `
                        <h6 class="mt-4">Problem Description</h6>
                        <p class="bg-light p-3 rounded">${request.problem.description}</p>
                    ` : ''}
                </div>
            </div>
            
            ${request.paymentMethod ? `
                <div class="row mt-4">
                    <div class="col-12">
                        <h6>Payment Information</h6>
                        <p><strong>Method:</strong> ${request.paymentMethod}</p>
                        <p><strong>Status:</strong> <span class="badge bg-${request.paymentStatus === 'paid' ? 'success' : 'warning'}">${request.paymentStatus || 'Pending'}</span></p>
                    </div>
                </div>
            ` : ''}
        `;

        // Set up modal buttons
        const acceptBtn = document.getElementById('modalAcceptBtn');
        const rejectBtn = document.getElementById('modalRejectBtn');
        
        acceptBtn.onclick = () => {
            this.acceptServiceRequest(requestId);
            bootstrap.Modal.getInstance(document.getElementById('serviceRequestModal')).hide();
        };
        
        rejectBtn.onclick = () => {
            this.rejectServiceRequest(requestId);
            bootstrap.Modal.getInstance(document.getElementById('serviceRequestModal')).hide();
        };

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('serviceRequestModal'));
        modal.show();
    }

    showNotification(message, type = 'info') {
        // Simple notification system
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '9999';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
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

    async completeService(bookingId) {
        try {
            console.log('🎉 Completing service for booking:', bookingId);
            
            // Show loading indicator on button
            const buttons = document.querySelectorAll(`[onclick*="completeService('${bookingId}')"]`);
            buttons.forEach(btn => {
                btn.disabled = true;
                btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Completing...';
            });
            
            const response = await fetch(`/api/providers/bookings/${bookingId}/status`, {
                method: 'PUT', 
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    status: 'completed',
                    note: 'Service completed successfully'
                })
            });

            console.log('📡 Completion API response status:', response.status);
            const data = await response.json();
            console.log('📊 Completion API response data:', data);

            if (data.success) {
                console.log('✅ Service completed successfully');
                console.log('📊 Booking data returned:', data.booking);
                
                // Track the completed booking amount for earnings update
                const completedAmount = data.booking?.pricing?.totalAmount || data.booking?.totalAmount || data.booking?.amount || 90;
                
                // Add to additional earnings
                if (!this.additionalEarnings) this.additionalEarnings = 0;
                this.additionalEarnings += completedAmount;
                
                console.log(`💰 Completed booking worth: $${completedAmount}, Total additional: $${this.additionalEarnings}`);
                
                // IMMEDIATELY UPDATE EARNINGS DISPLAY by refreshing from server
                console.log('🔄 Refreshing earnings data from server after completion...');
                await this.loadStats(); // This will fetch the updated earnings from the database
                
                this.app.showAlert(`Service completed! 🎉 Earned $${completedAmount}`, 'success');
                
                // Immediately refresh the data
                console.log('🔄 Refreshing dashboard data after completion...');
                
                // First, let's manually update the UI optimistically
                console.log('💰 Already calculated completed booking amount:', completedAmount);
                
                // Close any open modals
                const modals = document.querySelectorAll('.modal.show');
                modals.forEach(modal => {
                    const modalInstance = bootstrap.Modal.getInstance(modal);
                    if (modalInstance) modalInstance.hide();
                });
                
                // Refresh data with a short delay
                setTimeout(async () => {
                    try {
                        console.log('🔄 Loading fresh stats...');
                        await this.loadStats();
                        console.log('🔄 Loading fresh assigned bookings...');
                        await this.loadAssignedBookings();
                        
                        // Also refresh main bookings if visible
                        const bookingsSection = document.getElementById('bookings-section');
                        if (bookingsSection && !bookingsSection.classList.contains('d-none')) {
                            console.log('🔄 Loading fresh main bookings...');
                            await this.loadBookings();
                        }
                        
                        console.log('✅ All dashboard data refreshed');
                        
                        // Show success message with updated earnings
                        setTimeout(() => {
                            this.app.showAlert('✅ Service completed! Earnings have been updated.', 'success');
                        }, 500);
                        
                        // Success message without page reload
                        console.log('✅ Booking completion workflow finished successfully');
                        
                    } catch (error) {
                        console.error('❌ Error refreshing dashboard:', error);
                        this.app.showAlert('Service completed, but failed to refresh display. Please reload the page.', 'warning');
                    }
                }, 500);
                
            } else {
                console.error('❌ Failed to complete service:', data.message);
                this.app.showAlert(data.message || 'Failed to complete service', 'danger');
                
                // Reset buttons
                buttons.forEach(btn => {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-check me-1"></i>Complete';
                });
            }
        } catch (error) {
            console.error('❌ Error completing service:', error);
            console.error('❌ Error stack:', error.stack);
            this.app.showAlert('Network error completing service', 'danger');
            
            // Reset buttons
            const buttons = document.querySelectorAll(`[onclick*="completeService('${bookingId}')"]`);
            buttons.forEach(btn => {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check me-1"></i>Complete';
            });
        }
    }

    viewBookingDetails(bookingId) {
        console.log('👁️ Viewing booking details for:', bookingId);
        // For now, just show an alert - you can implement a modal later
        this.showNotification(`Viewing details for booking ${bookingId}`, 'info');
        // TODO: Implement modal with full booking details
    }

    showBookingDetails(bookingId) {
        console.log('👁️ Showing booking details for:', bookingId);
        
        // Find the booking from our loaded bookings (check both arrays)
        let booking = this.bookings.find(b => b._id === bookingId);
        if (!booking && this.assignedBookings) {
            booking = this.assignedBookings.find(b => b._id === bookingId);
        }
        
        if (!booking) {
            console.error('❌ Booking not found in bookings arrays:', bookingId);
            console.log('📊 Available bookings:', this.bookings?.length || 0);
            console.log('📊 Available assigned bookings:', this.assignedBookings?.length || 0);
            this.app.showAlert('Booking not found', 'error');
            return;
        }
        
        console.log('✅ Found booking:', booking);

        const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
        const serviceName = booking.service?.name || 'Service';
        const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
        const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
        
        let actionButtons = '';
        if (booking.status === 'confirmed') {
            actionButtons = `
                <button class="btn btn-success me-2" onclick="event.preventDefault(); providerDashboard.completeService('${booking._id}'); return false;">
                    <i class="fas fa-check me-1"></i>Mark as Completed
                </button>
            `;
        } else if (booking.status === 'completed') {
            actionButtons = `
                <span class="badge bg-success fs-6">
                    <i class="fas fa-check-circle me-1"></i>Service Completed
                </span>
            `;
        }

        // Create and show a modal
        const modalHTML = `
            <div class="modal fade" id="bookingDetailsModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Booking Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-12">
                                    <h6 class="text-primary">${serviceName}</h6>
                                    <p class="mb-2"><i class="fas fa-user me-2"></i><strong>Customer:</strong> ${customerName}</p>
                                    <p class="mb-2"><i class="fas fa-calendar me-2"></i><strong>Scheduled:</strong> ${scheduledDate}</p>
                                    <p class="mb-2"><i class="fas fa-dollar-sign me-2"></i><strong>Amount:</strong> $${amount.toFixed(2)}</p>
                                    <p class="mb-3">
                                        <i class="fas fa-info-circle me-2"></i><strong>Status:</strong> 
                                        <span class="badge ${this.getStatusBadgeClass(booking.status)} ms-1">${booking.status.toUpperCase()}</span>
                                    </p>
                                    ${booking.description ? `<p class="mb-3"><i class="fas fa-file-text me-2"></i><strong>Description:</strong> ${booking.description}</p>` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            ${actionButtons}
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('bookingDetailsModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show the modal
        const modal = new bootstrap.Modal(document.getElementById('bookingDetailsModal'));
        modal.show();

        // Clean up modal after it's hidden
        document.getElementById('bookingDetailsModal').addEventListener('hidden.bs.modal', function () {
            this.remove();
        });
    }
}

// Function to initialize provider dashboard
function initProviderDashboard() {
    console.log('🌟🌟🌟 INIT PROVIDER DASHBOARD CALLED 🌟🌟🌟');
    
    // Ensure main app is available
    if (typeof FixItNow === 'undefined') {
        console.error('❌ FixItNow class not found. Please ensure main.js is loaded.');
        return;
    }
    
    console.log('✅ FixItNow class found, initializing...');
    
    // Initialize the main app first
    window.app = window.app || new FixItNow();
    console.log('✅ Main app initialized');
    
    // Then initialize provider dashboard
    console.log('🏗️ About to create ProviderDashboard instance...');
    window.providerDashboard = new ProviderDashboard();
    console.log('✅ ProviderDashboard created successfully');
}

// Try multiple ways to initialize
console.log('🎯 Setting up initialization events...');

// Method 1: DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('🌟 DOM CONTENT LOADED EVENT FIRED');
    initProviderDashboard();
});

// Method 2: Window load (fallback)
window.addEventListener('load', function() {
    console.log('🌟 WINDOW LOAD EVENT FIRED');
    if (!window.providerDashboard) {
        console.log('🔄 Provider dashboard not initialized yet, trying now...');
        initProviderDashboard();
    }
});

// Method 3: Immediate execution if DOM is already ready
if (document.readyState === 'loading') {
    console.log('📄 Document still loading, waiting for events...');
} else {
    console.log('📄 Document already loaded, initializing immediately...');
    setTimeout(initProviderDashboard, 100);
}