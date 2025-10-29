console.log('Track Service JS loaded');
// User Dashboard JavaScript
class UserDashboard {
    // Logout logic
    logout() {
        localStorage.removeItem('token');
        window.location.href = '/login.html';
    }
    // Show stats card only when explicitly called
    showStatsCard() {
        const card = document.getElementById('userStatsCardContainer');
        if (card) card.style.display = '';
        this.renderUserStats();
    }

    // Calculate and display stats
    async renderUserStats() {
        let bookings = [];
        let reviews = [];
        try {
            const token = localStorage.getItem('token');
            const bookingsRes = await fetch('/api/bookings', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (bookingsRes.ok) {
                const data = await bookingsRes.json();
                bookings = data.bookings || [];
                console.log('[Stats Debug] Bookings fetched:', bookings);
            } else {
                console.warn('[Stats Debug] Bookings fetch failed:', bookingsRes.status);
            }
        } catch (e) {
            console.error('[Stats Debug] Bookings fetch error:', e);
        }
        try {
            const token = localStorage.getItem('token');
            const reviewsRes = await fetch('/api/reviews', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (reviewsRes.ok) {
                const data = await reviewsRes.json();
                reviews = data.reviews || [];
                console.log('[Stats Debug] Reviews fetched:', reviews);
            } else {
                console.warn('[Stats Debug] Reviews fetch failed:', reviewsRes.status);
            }
        } catch (e) {
            console.error('[Stats Debug] Reviews fetch error:', e);
        }
        // Total bookings
        document.getElementById('statsTotalBookings').textContent = bookings.length;
        // Most booked service
        let mostBooked = 'N/A';
        if (bookings.length) {
            const serviceCounts = {};
            bookings.forEach(b => {
                const name = b.service?.name || b.serviceName || 'Unknown';
                serviceCounts[name] = (serviceCounts[name] || 0) + 1;
            });
            mostBooked = Object.entries(serviceCounts).sort((a,b) => b[1]-a[1])[0][0];
        }
        document.getElementById('statsMostBooked').textContent = mostBooked;
        // Average rating
        let avgRating = 'N/A';
        if (reviews.length) {
            const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
            avgRating = (sum / reviews.length).toFixed(2);
        }
        document.getElementById('statsAvgRating').textContent = avgRating;
        // Debug output for summary
        console.log('[Stats Debug] Summary:', {
            totalBookings: bookings.length,
            mostBooked,
            avgRating,
        });
    }
    async trackBooking(bookingId) {
        console.log('[TRACK BOOKING] Called with bookingId:', bookingId);
        const fetchUrl = `/api/users/bookings/${bookingId}/track`;
        // Create modal if not present
        let modal = document.getElementById('trackServiceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'trackServiceModal';
            modal.className = 'modal fade';
            modal.innerHTML = `
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Track Service Progress</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body" id="trackServiceModalBody">
                            <div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div><div>Loading service status...</div></div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        const modalBody = document.getElementById('trackServiceModalBody');
        if (window.bootstrap) {
            const modalInstance = window.bootstrap.Modal.getOrCreateInstance(modal);
            modalInstance.show();
        }
        // Show loading
        if (modalBody) {
            modalBody.innerHTML = `<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div><div>Loading service status...</div></div>`;
        }
        try {
            const token = localStorage.getItem('token');
            console.log('[TRACK BOOKING] Fetching:', fetchUrl);
            const response = await fetch(fetchUrl, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            console.log('[TRACK BOOKING] Fetch response status:', response.status);
            if (response.ok) {
                const data = await response.json();
                console.log('[TRACK BOOKING] Fetched data:', data);
                // Render timeline UI
                if (modalBody) {
                    modalBody.innerHTML = this.renderStatusTimeline(data);
                }
            } else {
                const errorText = await response.text();
                console.error('[TRACK BOOKING] Failed to fetch service status:', response.status, errorText);
                if (modalBody) modalBody.innerHTML = `<div class='text-danger'>Failed to fetch service status.<br>${errorText}</div>`;
            }
        } catch (err) {
            console.error('[TRACK BOOKING] Error loading service status:', err);
            if (modalBody) modalBody.innerHTML = `<div class='text-danger'>Error loading service status.<br>${err}</div>`;
        }
    }

    // Helper to render a status timeline/progress tracker
    renderStatusTimeline(data) {
        // Define all possible steps
        const steps = [
            { key: 'provider_assigned', label: 'Provider Assigned', icon: 'fa-user-check' },
            { key: 'service_accepted', label: 'Service Accepted', icon: 'fa-calendar-check' },
            { key: 'in_progress', label: 'Service In Progress', icon: 'fa-tools' },
            { key: 'completed', label: 'Service Completed', icon: 'fa-check-circle' }
        ];
        // Map backend status to step index
        let currentStep = 0;
        if (data.status === 'confirmed') currentStep = 1;
        else if (data.status === 'in_progress') currentStep = 2;
        else if (data.status === 'completed') currentStep = 3;

        // Timeline HTML
        let timeline = `<div class="timeline-tracker">`;
        steps.forEach((step, idx) => {
            let state = '';
            if (idx < currentStep) state = 'completed';
            else if (idx === currentStep) state = 'active';
            timeline += `
                <div class="timeline-step ${state}">
                    <div class="timeline-icon"><i class="fas ${step.icon}"></i></div>
                    <div class="timeline-label">${step.label}</div>
                </div>
            `;
        });
        timeline += `</div>`;

        // Optionally show provider info and current status
        let details = `<div class="mt-4">
            <b>Current Status:</b> ${data.statusLabel || data.status}<br>
            ${data.provider ? `<b>Provider:</b> ${data.provider.name}` : ''}
        </div>`;

        // Add some simple CSS for the timeline
        timeline += `
        <style>
        .timeline-tracker {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin: 30px 0 10px 0;
        }
        .timeline-step {
            flex: 1;
            text-align: center;
            position: relative;
        }
        .timeline-step:not(:last-child)::after {
            content: '';
            position: absolute;
            top: 18px;
            left: 50%;
            width: 100%;
            height: 4px;
            background: #dee2e6;
            z-index: 0;
        }
        .timeline-step.completed .timeline-icon, .timeline-step.active .timeline-icon {
            background: #0d6efd;
            color: #fff;
        }
        .timeline-step .timeline-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: #dee2e6;
            color: #6c757d;
            font-size: 18px;
            margin-bottom: 8px;
            z-index: 1;
            position: relative;
        }
        .timeline-step.completed .timeline-icon {
            background: #198754;
        }
        .timeline-step.active .timeline-icon {
            background: #0d6efd;
        }
        .timeline-step.completed .timeline-label, .timeline-step.active .timeline-label {
            font-weight: bold;
            color: #0d6efd;
        }
        .timeline-label {
            font-size: 14px;
            margin-top: 2px;
        }
        </style>
        `;
        return timeline + details;
    }
    // --- FIND SERVICES MODAL: SIMPLE LIST ---
    setupFindServicesModal() {
        const servicesGrid = document.getElementById('servicesGrid');
        this._allServices = [];
        const modal = document.getElementById('servicesModal');
        if (modal) {
            modal.addEventListener('show.bs.modal', async () => {
                servicesGrid.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-primary" role="status"></div><div>Loading services...</div></div>';
                await this.loadAllServicesForModal();
                this.renderServicesSimpleList(this._allServices);
            });
        }
    }

    // (already defined above, remove duplicate and broken code)
    setupQuickActions() {
        // Find Services
        const findServicesBtn = document.getElementById('quickFindServicesBtn');
        if (findServicesBtn) {
            findServicesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                // Open services modal if exists, else scroll to availableServices
                const modal = document.getElementById('servicesModal');
                if (modal && window.bootstrap) {
                    const modalInstance = window.bootstrap.Modal.getOrCreateInstance(modal);
                    modalInstance.show();
                } else {
                    const section = document.getElementById('availableServices');
                    if (section) section.scrollIntoView({ behavior: 'smooth' });
                }
            });
        }

        // Book Service (same as Find Services for now)
        const bookServiceBtn = document.getElementById('quickBookServiceBtn');
        if (bookServiceBtn) {
            bookServiceBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const modal = document.getElementById('servicesModal');
                if (modal && window.bootstrap) {
                    const modalInstance = window.bootstrap.Modal.getOrCreateInstance(modal);
                    modalInstance.show();
                } else {
                    const section = document.getElementById('availableServices');
                    if (section) section.scrollIntoView({ behavior: 'smooth' });
                }
            });
        }

        // View Bookings
        const viewBookingsBtn = document.getElementById('quickViewBookingsBtn');
        if (viewBookingsBtn) {
            viewBookingsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = '/user/booking.html';
            });
        }

        // Update Profile quick action
        const updateProfileBtn = document.getElementById('quickUpdateProfileBtn');
        if (updateProfileBtn) {
            updateProfileBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const section = document.getElementById('profileSection');
                if (section) {
                    section.style.display = '';
                    section.scrollIntoView({ behavior: 'smooth' });
                    // Prefill form with user data
                    const user = this.app.user;
                    document.getElementById('profileName').value = `${user.firstName || ''} ${user.lastName || ''}`.trim();
                    document.getElementById('profileEmail').value = user.email || '';
                } else {
                    alert('Profile section not found!');
                }
            });
        }
        // Handle profile form submission
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                // Always use separate fields
                const firstName = document.getElementById('profileFirstName').value.trim();
                const lastName = document.getElementById('profileLastName').value.trim();
                const email = document.getElementById('profileEmail').value.trim();
                const phone = document.getElementById('profilePhone').value.trim();
                const street = document.getElementById('profileStreet').value.trim();
                const city = document.getElementById('profileCity').value.trim();
                const state = document.getElementById('profileState').value.trim();
                const zipCode = document.getElementById('profileZip').value.trim();
                const token = localStorage.getItem('token');
                const body = {
                    firstName,
                    lastName,
                    email,
                    phone,
                    address: { street, city, state, zipCode }
                };
                // Debug: print token and user context
                console.log('[Profile Update] Token:', token);
                console.log('[Profile Update] User context:', this.app.user);
                try {
                    const response = await fetch('/api/user/profile', {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(body)
                    });
                    if (response.ok) {
                        const data = await response.json();
                        alert('Profile updated successfully!');
                        // Fetch latest user profile from backend
                        try {
                            const token = localStorage.getItem('token');
                            const profileRes = await fetch('/api/user/profile', {
                                method: 'GET',
                                headers: {
                                    'Authorization': `Bearer ${token}`,
                                    'Content-Type': 'application/json'
                                }
                            });
                            if (profileRes.ok) {
                                const profileData = await profileRes.json();
                                this.app.user = profileData.user;
                                localStorage.setItem('user', JSON.stringify(this.app.user));
                                this.updateUserInfo();
                            } else {
                                alert('Failed to fetch updated profile');
                            }
                        } catch (err) {
                            alert('Error fetching updated profile: ' + err);
                        }
                    } else {
                        const errorText = await response.text();
                        alert('Failed to update profile: ' + errorText);
                    }
                } catch (err) {
                    alert('Error updating profile: ' + err);
                }
            });
        }
    }
    // Fetch all bookings and update dashboard cards
    async refreshDashboardStats() {
        try {
            const token = localStorage.getItem('token');
            let allBookings = [];
            let page = 1;
            let totalPages = 1;
            do {
                const response = await fetch(`/api/bookings?page=${page}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    const bookings = data.bookings || data || [];
                    allBookings = allBookings.concat(bookings);
                    totalPages = data.pages || 1;
                    page++;
                } else {
                    break;
                }
            } while (page <= totalPages);
            if (allBookings.length > 0) {
                const bookings = allBookings;
                let totalBookings = bookings.length;
                let completedBookings = 0;
                let pendingBookings = 0;
                let activeBookings = 0;
                let totalSpent = 0;
                if (!Array.isArray(bookings) || bookings.length === 0) {
                    console.warn('[DEBUG] Bookings array is empty or not an array:', bookings);
                } else {
                    console.log('[DEBUG] Bookings fetched:', bookings);
                    console.log('[DEBUG] Booking summary:', bookings.map(b => ({status: b.status, amount: b.pricing?.totalAmount || b.pricing?.baseAmount || 0, id: b._id})));
                }
                bookings.forEach(b => {
                    if (b.status === 'completed') {
                        completedBookings++;
                        totalSpent += b.pricing?.totalAmount || b.pricing?.baseAmount || 0;
                    }
                    if (b.status === 'pending' || b.status === 'confirmed') {
                        pendingBookings++;
                        activeBookings++;
                    }
                });
                // Update DOM
                const totalBookingsEl = document.getElementById('totalBookings');
                if (totalBookingsEl) totalBookingsEl.textContent = totalBookings;
                const completedBookingsEl = document.getElementById('completedBookings');
                if (completedBookingsEl) completedBookingsEl.textContent = completedBookings;
                const pendingBookingsEl = document.getElementById('pendingBookings');
                if (pendingBookingsEl) pendingBookingsEl.textContent = pendingBookings;
                const activeBookingsEl = document.getElementById('activeBookings');
                if (activeBookingsEl) activeBookingsEl.textContent = activeBookings;
                const totalSpentEl = document.getElementById('totalSpent');
                if (totalSpentEl) totalSpentEl.textContent = `$${totalSpent.toFixed(2)}`;
                console.log('✅ User dashboard cards updated:', { totalBookings, completedBookings, pendingBookings, activeBookings, totalSpent });
            }
        } catch (error) {
            console.error('❌ Error refreshing dashboard stats:', error);
        }
    }
    constructor() {
        this.app = {
            user: null,
            token: null,
            isAuthenticated: () => this.app.token && this.app.user,
            hasRole: (role) => this.app.user && this.app.user.role === role
        };
        this.currentBookings = [];
        this.availableServices = [];
        this.init();
    }

    init() {
    this.setupFindServicesModal();
    this.checkAuthentication();
    this.setupEventListeners();
    this.loadDashboardData();
    this.refreshDashboardStats();
    this.setupQuickActions();
    this.initSidebar();
    }

    checkAuthentication() {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        if (!token || !storedUser) {
            window.location.href = '/login.html';
            return;
        }
        
        try {
            this.app.user = JSON.parse(storedUser);
            this.app.token = token;
        } catch (error) {
            console.error('Error parsing user data:', error);
            window.location.href = '/login.html';
            return;
        }
        
        // Check if user has access to user dashboard
        if (this.app.user.role !== 'user') {
            window.location.href = '/login.html';
            return;
        }
        
        this.updateUserInfo();
    }

    updateUserInfo() {
        const user = this.app.user;
        const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;
        const userNameElement = document.getElementById('userName');
        const dashboardUserNameElement = document.getElementById('dashboardUserName');
        
        if (userNameElement) {
            userNameElement.textContent = userName;
        }
        if (dashboardUserNameElement) {
            dashboardUserNameElement.textContent = userName;
        }
        
        // Update avatar with first letter of first name or email
        const avatarText = (user.firstName || user.email).charAt(0).toUpperCase();
        const userAvatarElement = document.getElementById('userAvatar');
        if (userAvatarElement) {
            userAvatarElement.alt = userName;
            // If it's an img element, we might want to show initials as text instead
            if (userAvatarElement.tagName === 'IMG') {
                // Create a placeholder with initials
                userAvatarElement.style.display = 'none';
                let initialsElement = document.querySelector('.user-initials');
                if (!initialsElement) {
                    initialsElement = document.createElement('div');
                    initialsElement.className = 'user-initials rounded-circle bg-primary text-white d-flex align-items-center justify-content-center';
                    initialsElement.style.width = '32px';
                    initialsElement.style.height = '32px';
                    initialsElement.style.fontSize = '14px';
                    initialsElement.style.fontWeight = 'bold';
                    userAvatarElement.parentNode.insertBefore(initialsElement, userAvatarElement);
                }
                initialsElement.textContent = avatarText;
            }
        }
    }

    async loadDashboardData() {
        await Promise.all([
            this.loadStats(),
            this.loadRecentBookings(),
            this.loadAvailableServices(),
            this.loadRecentActivity()
        ]);
        // Also refresh dashboard cards after loading data
        this.refreshDashboardStats();
    }

    async loadStats() {
        // No-op: stats now handled by refreshDashboardStats
    }

    updateStats(stats) {
        console.log('📊 Updating user dashboard stats:', stats);
        
        // Calculate booking statistics from bookingsByStatus array
        let totalBookings = 0;
        let completedBookings = 0;
        let pendingBookings = 0;
        
        if (stats.bookingsByStatus && Array.isArray(stats.bookingsByStatus)) {
            stats.bookingsByStatus.forEach(status => {
                totalBookings += status.count || 0;
                
                if (status._id === 'completed') {
                    completedBookings = status.count || 0;
                } else if (status._id === 'pending') {
                    pendingBookings = status.count || 0;
                }
            });
        }
        
        console.log('📊 Calculated stats - Total:', totalBookings, 'Completed:', completedBookings, 'Pending:', pendingBookings, 'Spent:', stats.totalSpent);
        
        // Update all stats cards
        const totalBookingsEl = document.getElementById('totalBookings');
        if (totalBookingsEl) {
            totalBookingsEl.textContent = totalBookings;
            console.log('✅ Updated totalBookings to:', totalBookings);
        }
        
        const completedBookingsEl = document.getElementById('completedBookings');
        if (completedBookingsEl) {
            completedBookingsEl.textContent = completedBookings;
            console.log('✅ Updated completedBookings to:', completedBookings);
        }
        
        const pendingBookingsEl = document.getElementById('pendingBookings');
        if (pendingBookingsEl) {
            pendingBookingsEl.textContent = pendingBookings;
            console.log('✅ Updated pendingBookings to:', pendingBookings);
        }
        
        const totalSpentEl = document.getElementById('totalSpent');
        if (totalSpentEl) {
            const spentAmount = `$${(stats.totalSpent || 0).toFixed(2)}`;
            totalSpentEl.textContent = spentAmount;
            console.log('✅ Updated totalSpent to:', spentAmount);
        }
    }

    async loadRecentBookings() {
        try {
            console.log('📋 Loading recent bookings for dashboard...');
            const token = localStorage.getItem('token');
            const response = await fetch('/api/bookings', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('📡 Recent bookings response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('✅ Recent bookings API response:', data);
                // Patch: Ensure all bookings are shown, regardless of status or missing fields
                let bookings = data.bookings || data || [];
                // Remove any filtering by status or missing fields
                // If you want to show only the most recent, sort by date descending
                bookings = bookings.sort((a, b) => {
                    const dateA = new Date(a.scheduledDate || a.createdAt || 0);
                    const dateB = new Date(b.scheduledDate || b.createdAt || 0);
                    return dateB - dateA;
                });
                console.log('📋 Recent bookings count:', bookings.length);
                this.renderRecentBookings(bookings.slice(0, 5)); // Show only first 5, but all statuses
            } else {
                console.log('❌ Recent bookings API error:', response.status);
                this.renderRecentBookings([]);
            }
        } catch (error) {
            console.error('❌ Error loading recent bookings:', error);
            this.renderRecentBookings([]);
        }
    }

    renderRecentBookings(bookings) {
    const container = document.getElementById('recentBookings');
    if (!container) return;
    console.log('[DEBUG] renderRecentBookings called with:', bookings.map(b => b._id));

        if (bookings.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No recent bookings found.</p>';
            return;
        }

        const bookingsHTML = bookings.map(booking => {
            const serviceName = booking.service?.name || booking.service?.title || 'Service Request';
            const providerName = booking.provider ? 
                (booking.provider.name || `${booking.provider.firstName || ''} ${booking.provider.lastName || ''}`.trim() || 'Provider TBD') :
                'Provider TBD';
            const bookingDate = new Date(booking.scheduledDate).toLocaleDateString();
            const bookingTime = booking.scheduledTime || 'TBD';
            const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
            const statusInfo = this.getStatusInfo(booking.status);
            const realBookingId = booking._id;
            const shortBookingId = booking.bookingId || (booking._id ? booking._id.slice(-8) : '');
            return `
            <div class="booking-item border rounded p-3 mb-3" data-booking-id="${realBookingId}">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-2">
                            <h6 class="mb-0 me-2">${serviceName}</h6>
                            <span class="badge ${statusInfo.badgeClass}">${statusInfo.label}</span>
                        </div>
                        <p class="text-muted mb-1">
                            <i class="fas fa-user me-1"></i>Provider: ${providerName}
                        </p>
                        <p class="text-muted mb-1">
                            <i class="fas fa-calendar me-1"></i>${bookingDate} at ${bookingTime}
                        </p>
                        <p class="text-muted mb-0">
                            <i class="fas fa-tag me-1"></i>Booking ID: ${shortBookingId}
                        </p>
                    </div>
                    <div class="text-end">
                    </div>
                </div>
                <div class="mt-3 d-flex gap-2 flex-wrap">
                    <button class="btn btn-sm btn-outline-primary" onclick="userDashboard.viewBookingDetailsModal('${realBookingId}')">
                        <i class="fas fa-eye me-1"></i>View Details
                    </button>
                    ${booking.status === 'pending' ? `
                        <button class="btn btn-sm btn-outline-danger" onclick="userDashboard.cancelBooking('${realBookingId}')">
                            <i class="fas fa-times me-1"></i>Cancel
                        </button>
                    ` : ''}
                    ${booking.status === 'completed' && !booking.rating?.customerRating ? `
                        <button class="btn btn-sm btn-outline-success" onclick="userDashboard.openReviewModal('${realBookingId}')">
                            <i class="fas fa-star me-1"></i>Leave Review
                        </button>
                    ` : ''}
                    <button class="btn btn-sm btn-outline-info btn-track-service" data-booking-id="${realBookingId}">
                        <i class="fas fa-truck me-1"></i>Track Service
                    </button>
                </div>
            </div>
            `;
        }).join('');

        container.innerHTML = bookingsHTML;
        // Attach event listener for Track Service buttons
        // Use event delegation to handle Track Service button clicks
        container.removeEventListener('click', this._trackServiceHandler); // Remove previous if any
        this._trackServiceHandler = async (e) => {
            const btn = e.target.closest('.btn-track-service');
            if (btn) {
                const bookingId = btn.getAttribute('data-booking-id');
                console.log('[Track Service Button Clicked] bookingId:', bookingId);
                // Remove any existing timeline
                document.querySelectorAll('.booking-timeline').forEach(el => el.remove());
                // Find the booking card
                const bookingCard = btn.closest('.booking-item');
                if (!bookingCard) return;
                // Show loading timeline below the card
                const timelineDiv = document.createElement('div');
                timelineDiv.className = 'booking-timeline p-3';
                timelineDiv.innerHTML = `<div class="text-center py-2"><div class="spinner-border text-primary" role="status"></div><div>Loading service status...</div></div>`;
                bookingCard.appendChild(timelineDiv);
                // Fetch timeline data
                try {
                    const token = localStorage.getItem('token');
                    const fetchUrl = `/api/users/bookings/${bookingId}/track`;
                    const response = await fetch(fetchUrl, {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        }
                    });
                    if (response.ok) {
                        const data = await response.json();
                        timelineDiv.innerHTML = this.renderStatusTimeline(data);
                    } else {
                        const errorText = await response.text();
                        timelineDiv.innerHTML = `<div class='text-danger'>Failed to fetch service status.<br>${errorText}</div>`;
                    }
                } catch (err) {
                    timelineDiv.innerHTML = `<div class='text-danger'>Error loading service status.<br>${err}</div>`;
                }
            }
        };
        container.addEventListener('click', this._trackServiceHandler);
    }

    async loadAvailableServices() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/services?limit=6', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                this.availableServices = data.services || [];
                this.renderAvailableServices(data.services || []);
            } else {
                console.log('Trying without auth for available services...');
                // Fallback to public endpoint
                const publicResponse = await fetch('/api/services?limit=6');
                const publicData = await publicResponse.json();
                
                if (publicResponse.ok && publicData.success) {
                    this.availableServices = publicData.services || [];
                    this.renderAvailableServices(publicData.services || []);
                } else {
                    this.renderAvailableServices([]);
                }
            }
        } catch (error) {
            console.error('Error loading services:', error);
            this.renderAvailableServices([]);
        }
    }

    renderAvailableServices(services) {
        const container = document.getElementById('availableServices');
        if (!container) return;

        if (services.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No services available at the moment.</p>';
            return;
        }

        const servicesHTML = services.map(service => {
            const serviceName = service.name || service.title || 'Unnamed Service';
            const serviceDescription = service.description || 'No description available';
            const servicePrice = service.basePrice || service.price || 0;
            const serviceRating = service.rating?.average || service.averageRating || 4.5;
            const providerName = service.provider ? 
                (service.provider.name || `${service.provider.firstName || ''} ${service.provider.lastName || ''}`.trim() || 'Unknown Provider') :
                'Unknown Provider';
            
            return `
            <div class="col-md-6 col-lg-4 mb-3">
                <div class="card service-card h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title">${serviceName}</h6>
                            <span class="badge bg-primary">${service.category || 'General'}</span>
                        </div>
                        <p class="card-text text-muted small">${serviceDescription.substring(0, 100)}${serviceDescription.length > 100 ? '...' : ''}</p>
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <strong class="text-success">$${servicePrice}</strong>
                            <small class="text-muted">
                                <i class="fas fa-star text-warning"></i> ${serviceRating.toFixed(1)}
                            </small>
                        </div>
                        <p class="small text-muted mb-2">
                            <i class="fas fa-user"></i> ${providerName}
                        </p>
                        <button class="btn btn-primary btn-sm w-100" onclick="userDashboard.openBookingModal('${service._id}')">
                            Book Now
                        </button>
                    </div>
                </div>
            </div>
            `;
        }).join('');

        container.innerHTML = servicesHTML;
    }

    async loadRecentActivity() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/users/recent-activity', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (response.ok) {
                const data = await response.json();
                this.renderRecentActivity(data.activities || []);
            } else {
                console.error('Failed to load recent activity:', response.statusText);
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
                'booking_created': 'fa-plus-circle',
                'booking_confirmed': 'fa-check-circle',
                'booking_completed': 'fa-star',
                'booking_cancelled': 'fa-times-circle',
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

    async bookService(serviceId) {
        try {
            const service = this.availableServices.find(s => s._id === serviceId);
            if (!service) return;

            // Show booking modal
            this.showBookingModal(service);
        } catch (error) {
            console.error('Error booking service:', error);
            this.app.showAlert('Error booking service', 'error');
        }
    }

    showBookingModal(service) {
        const modalHTML = `
            <div class="modal fade" id="bookingModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Book Service: ${service.title}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="bookingForm">
                                <div class="mb-3">
                                    <label class="form-label">Service Provider</label>
                                    <input type="text" class="form-control" value="Will be assigned after booking" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Price</label>
                                    <input type="text" class="form-control" value="${this.app.formatCurrency(service.price)}" readonly>
                                </div>
                                <div class="mb-3">
                                    <label for="scheduledDate" class="form-label">Preferred Date</label>
                                    <input type="datetime-local" class="form-control" id="scheduledDate" name="scheduledDate" required>
                                </div>
                                <div class="mb-3">
                                    <label for="notes" class="form-label">Additional Notes</label>
                                    <textarea class="form-control" id="notes" name="notes" rows="3" placeholder="Any special requirements or notes..."></textarea>
                                </div>
                                <input type="hidden" name="serviceId" value="${service._id}">
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="userDashboard.submitBooking()">
                                Confirm Booking
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('bookingModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('bookingModal'));
        modal.show();

        // Set minimum date to today
        const dateInput = document.getElementById('scheduledDate');
        const now = new Date();
        const minDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        dateInput.min = minDate;
    }

    async submitBooking() {
        const form = document.getElementById('bookingForm');
        const formData = new FormData(form);
        
        const bookingData = {
            service: formData.get('serviceId'),
            // No provider - will be assigned when provider accepts the request
            scheduledDate: formData.get('scheduledDate'),
            notes: formData.get('notes')
        };

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/bookings', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(bookingData)
            });
            const data = await response.json();
            if (response.ok && data.success) {
                this.app.showAlert('Booking created successfully!', 'success');
                const modal = bootstrap.Modal.getInstance(document.getElementById('bookingModal'));
                modal.hide();
                this.loadDashboardData(); // Refresh data
            } else {
                this.app.showAlert(data.message || 'Failed to create booking', 'error');
            }
        } catch (error) {
            console.error('Error creating booking:', error);
            this.app.showAlert('Error creating booking', 'error');
        }
    }

    async cancelBooking(bookingId) {
        if (!confirm('Are you sure you want to cancel this booking?')) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (response.ok && data.success) {
                this.app.showAlert('Booking cancelled successfully', 'success');
                this.loadDashboardData();
            } else {
                this.app.showAlert(data.message || 'Failed to cancel booking', 'error');
            }
        } catch (error) {
            console.error('Error cancelling booking:', error);
            this.app.showAlert('Error cancelling booking', 'error');
        }
    }

    showReviewModal(bookingId) {
        const modalHTML = `
            <div class="modal fade" id="reviewModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Leave a Review</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="reviewForm">
                                <div class="mb-3">
                                    <label class="form-label">Rating</label>
                                    <div class="rating-stars">
                                        ${[1,2,3,4,5].map(star => `
                                            <i class="fas fa-star star-rating" data-rating="${star}"></i>
                                        `).join('')}
                                    </div>
                                    <input type="hidden" name="rating" id="rating" required>
                                </div>
                                <div class="mb-3">
                                    <label for="comment" class="form-label">Comment</label>
                                    <textarea class="form-control" id="comment" name="comment" rows="4" required placeholder="Share your experience..."></textarea>
                                </div>
                                <input type="hidden" name="bookingId" value="${bookingId}">
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="userDashboard.submitReview()">
                                Submit Review
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('reviewModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('reviewModal'));
        modal.show();

        // Setup star rating
        this.setupStarRating();
    }

    setupStarRating() {
        const stars = document.querySelectorAll('.star-rating');
        stars.forEach(star => {
            star.addEventListener('click', (e) => {
                const rating = parseInt(e.target.dataset.rating);
                document.getElementById('rating').value = rating;
                
                stars.forEach((s, index) => {
                    if (index < rating) {
                        s.classList.add('text-warning');
                        s.classList.remove('text-muted');
                    } else {
                        s.classList.remove('text-warning');
                        s.classList.add('text-muted');
                    }
                });
            });

            star.addEventListener('mouseover', (e) => {
                const rating = parseInt(e.target.dataset.rating);
                stars.forEach((s, index) => {
                    if (index < rating) {
                        s.classList.add('text-warning');
                    } else {
                        s.classList.remove('text-warning');
                    }
                });
            });
        });

        // Initialize stars as muted
        stars.forEach(star => star.classList.add('text-muted'));
    }

    async submitReview() {
        const form = document.getElementById('reviewForm');
        const formData = new FormData(form);
        
        const reviewData = {
            booking: formData.get('bookingId'),
            rating: parseInt(formData.get('rating')),
            comment: formData.get('comment')
        };

        if (!reviewData.rating) {
            this.app.showAlert('Please select a rating', 'error');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/reviews', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(reviewData)
            });
            const data = await response.json();
            if (response.ok && data.success) {
                this.app.showAlert('Review submitted successfully!', 'success');
                const modal = bootstrap.Modal.getInstance(document.getElementById('reviewModal'));
                modal.hide();
                this.loadDashboardData();
            } else {
                this.app.showAlert(data.message || 'Failed to submit review', 'error');
            }
        } catch (error) {
            console.error('Error submitting review:', error);
            this.app.showAlert('Error submitting review', 'error');
        }
    }

    setupEventListeners() {
        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', this.toggleSidebar.bind(this));
        }

        // Navigation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('nav-link')) {
                this.handleNavigation(e.target);
            }
        });

        // Logout button in sidebar
        const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
        if (sidebarLogoutBtn) {
            sidebarLogoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        // Find Services functionality
        const findServicesBtn = document.getElementById('findServicesBtn');
        const quickFindServicesBtn = document.getElementById('quickFindServicesBtn');
        
        console.log('🔧 Setting up Find Services buttons...');
        console.log('Sidebar Find Services button:', findServicesBtn ? '✅ Found' : '❌ Not found');
        console.log('Quick Find Services button:', quickFindServicesBtn ? '✅ Found' : '❌ Not found');
        
        if (findServicesBtn) {
            findServicesBtn.addEventListener('click', (e) => {
                console.log('🖱️ Sidebar Find Services clicked!');
                e.preventDefault();
                this.loadFindServices();
            });
        }
        
        if (quickFindServicesBtn) {
            quickFindServicesBtn.addEventListener('click', (e) => {
                console.log('🖱️ Quick Find Services clicked!');
                e.preventDefault();
                this.loadFindServices();
            });
        }

        // Quick Book Service button
        const quickBookServiceBtn = document.getElementById('quickBookServiceBtn');
        if (quickBookServiceBtn) {
            quickBookServiceBtn.addEventListener('click', (e) => {
                console.log('🖱️ Quick Book Service clicked!');
                e.preventDefault();
                this.loadFindServices();
            });
        }

        // Book New Service button
        const bookNewServiceBtn = document.querySelector('[data-action="book-service"]');
        if (bookNewServiceBtn) {
            bookNewServiceBtn.addEventListener('click', () => this.openBookingModal());
        }

        // View Bookings button
        const viewBookingsBtn = document.querySelector('[data-action="view-bookings"]');
        if (viewBookingsBtn) {
            viewBookingsBtn.addEventListener('click', () => this.loadBookings());
        }

        // Update Profile button
        const updateProfileBtn = document.querySelector('[data-action="update-profile"]');
        if (updateProfileBtn) {
            updateProfileBtn.addEventListener('click', () => this.loadProfile());
        }

        // Payment methods
        document.addEventListener('change', (e) => {
            if (e.target.name === 'paymentMethod') {
                this.handlePaymentMethod(e.target.value);
            }
        });

        // Service booking from cards
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-book-service]')) {
                const serviceId = e.target.dataset.bookService;
                this.initiateServiceBooking(serviceId);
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

    // Find Services functionality
    async loadFindServices() {
        console.log('🔍 Find Services clicked! Starting to load...');
        
        // Show the modal first to let user see it's loading
        this.showServicesModal();
        
        // Start with public services API that we know works
        try {
            console.log('📡 Fetching services from /api/services...');
            
            // No authentication needed for public services
            const response = await fetch('/api/services?limit=20', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('📡 Response status:', response.status);
            console.log('📡 Response headers:', response.headers);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('📡 Response data:', data);
            
            if (data.success && data.services) {
                const services = data.services;
                console.log('✅ Loaded services successfully:', services.length);
                this.availableServices = services;
                
                // Add a small delay to ensure modal is fully shown
                setTimeout(() => {
                    console.log('⏰ Timeout triggered, calling renderServicesGrid...');
                    this.renderServicesGrid(services);
                }, 200);
            } else {
                console.error('❌ API returned error:', data);
                this.showServicesError(data.message || 'Error loading services. Please try again.');
            }
        } catch (error) {
            console.error('❌ Network error:', error);
            this.showServicesError(`Network error: ${error.message}`);
        }
    }

    async loadPublicServices() {
        try {
            console.log('Trying public services endpoint...');
            const response = await fetch('/api/services');
            const data = await response.json();
            console.log('Public services data:', data);
            
            if (response.ok && data.success) {
                const services = data.services || [];
                console.log('Found services:', services.length);
                this.availableServices = services;
                this.renderServicesGrid(services);
                this.showServicesModal();
            } else {
                console.error('Failed to load services:', data);
                this.showAlert(data.message || 'Error loading services. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Error loading public services:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    renderServicesGrid(services) {
        console.log('🎨 Rendering services grid with', services?.length || 0, 'services');
        const servicesGrid = document.getElementById('servicesGrid');
        if (!servicesGrid) {
            console.error('❌ Services grid container not found');
            return;
        }
        console.log('✅ Services grid container found');
        
        if (!services || services.length === 0) {
            servicesGrid.innerHTML = `
                <div class="col-12">
                    <div class="text-center py-5">
                        <i class="fas fa-search fa-3x text-muted mb-3"></i>
                        <h5 class="text-muted">No services found</h5>
                        <p class="text-muted">Try adjusting your search criteria.</p>
                    </div>
                </div>
            `;
            return;
        }
        
        console.log('🔧 About to render services HTML...');
        
        const servicesHTML = services.map(service => {
            const serviceName = service.name || service.title || 'Unnamed Service';
            const serviceDescription = service.description || 'No description available';
            const servicePrice = service.basePrice || service.price || 0;
            const serviceRating = service.rating?.average || service.rating || 4.5;
            const serviceBookings = service.totalBookings || service.reviewCount || 0;
            const providerName = service.provider ? 
                (service.provider.name || `${service.provider.firstName || ''} ${service.provider.lastName || ''}`.trim() || 'Unknown Provider') :
                'Unknown Provider';
            
            console.log(`🛠️ Rendering service: ${serviceName}`);
            
            return `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="service-card h-100 p-4 border rounded-3 shadow-sm">
                    <div class="service-icon text-primary mb-3">
                        <i class="${this.getServiceIcon(service.category)} fa-3x"></i>
                    </div>
                    <h5 class="fw-bold">${serviceName}</h5>
                    <p class="text-muted mb-3">${serviceDescription}</p>
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <span class="h5 text-primary mb-0">$${servicePrice}</span>
                        <div class="rating">
                            ${this.renderStars(serviceRating)}
                            <small class="text-muted ms-1">(${serviceBookings})</small>
                        </div>
                    </div>
                    <div class="mb-3">
                        <small class="text-muted">
                            <i class="fas fa-user me-1"></i>
                            ${providerName}
                        </small>
                    </div>
                    <button class="btn btn-primary w-100" onclick="userDashboard.openBookingModal('${service._id}')">
                        <i class="fas fa-calendar-plus me-2"></i>Book Now
                    </button>
                </div>
            </div>
            `;
        });
        
        console.log('🎨 Generated HTML for', servicesHTML.length, 'services');
        servicesGrid.innerHTML = servicesHTML.join('');
        console.log('✅ Services grid updated successfully');
    }

    createServicesGrid() {
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'servicesModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Available Services</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row mb-4">
                            <div class="col-md-6">
                                <input type="text" class="form-control" id="serviceSearch" placeholder="Search services...">
                            </div>
                            <div class="col-md-6">
                                <select class="form-select" id="categoryFilter">
                                    <option value="">All Categories</option>
                                    <option value="plumbing">Plumbing</option>
                                    <option value="electrical">Electrical</option>
                                    <option value="painting">Painting</option>
                                    <option value="cleaning">Cleaning</option>
                                    <option value="handyman">Handyman</option>
                                    <option value="hvac">HVAC</option>
                                </select>
                            </div>
                        </div>
                        <div class="row" id="servicesGrid"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        return document.getElementById('servicesGrid');
    }

    showServicesModal() {
        console.log('🎭 Attempting to show services modal...');
        const modalElement = document.getElementById('servicesModal');
        if (modalElement) {
            console.log('✅ Modal element found, showing modal...');
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
            console.log('✅ Modal shown successfully');
        } else {
            console.error('❌ Services modal not found in HTML');
        }
    }

    showServicesError(message) {
        const servicesGrid = document.getElementById('servicesGrid');
        if (servicesGrid) {
            servicesGrid.innerHTML = `
                <div class="col-12">
                    <div class="text-center py-5">
                        <i class="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
                        <h5 class="text-muted">${message}</h5>
                        <button class="btn btn-primary mt-3" onclick="userDashboard.loadFindServices()">
                            <i class="fas fa-refresh me-2"></i>Try Again
                        </button>
                    </div>
                </div>
            `;
        }
    }

    async applyServiceFilters() {
        const search = document.getElementById('serviceSearch').value;
        const category = document.getElementById('categoryFilter').value;
        const priceRange = document.getElementById('priceFilter').value;
        
        let filteredServices = [...this.availableServices];
        
        // Apply search filter
        if (search) {
            filteredServices = filteredServices.filter(service => 
                service.name.toLowerCase().includes(search.toLowerCase()) ||
                service.description.toLowerCase().includes(search.toLowerCase()) ||
                service.category.toLowerCase().includes(search.toLowerCase())
            );
        }
        
        // Apply category filter
        if (category) {
            filteredServices = filteredServices.filter(service => 
                service.category.toLowerCase() === category.toLowerCase()
            );
        }
        
        // Apply price filter
        if (priceRange) {
            const [min, max] = priceRange.split('-').map(p => p.replace('+', ''));
            filteredServices = filteredServices.filter(service => {
                const price = service.basePrice || service.price;
                if (priceRange === '200+') {
                    return price >= 200;
                } else {
                    return price >= parseInt(min) && price <= parseInt(max);
                }
            });
        }
        
        this.renderServicesGrid(filteredServices);
    }

    getServiceIcon(category) {
        const icons = {
            plumbing: 'fas fa-wrench',
            electrical: 'fas fa-bolt',
            painting: 'fas fa-paint-roller',
            cleaning: 'fas fa-broom',
            handyman: 'fas fa-hammer',
            hvac: 'fas fa-snowflake',
            carpentry: 'fas fa-hammer',
            'appliance-repair': 'fas fa-tools'
        };
        return icons[category?.toLowerCase()] || 'fas fa-tools';
    }

    // Booking functionality
    async initiateServiceBooking(serviceId) {
        try {
            const response = await fetch(`/api/services/${serviceId}`);
            const data = await response.json();
            
            if (response.ok) {
                this.openBookingModal(data.service);
            } else {
                this.showAlert('Error loading service details', 'error');
            }
        } catch (error) {
            console.error('Error loading service:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    async openBookingModal(service = null) {
        // Use static modal container
        const modal = document.getElementById('bookingModal');
        if (!modal) return;
        const formContent = modal.querySelector('#bookingFormContent');
        if (!formContent) return;

        // Build booking form HTML (cleaned up)
        let bookingFormHtml = '';
        if (!service) {
            bookingFormHtml += `
                <div class="mb-3">
                    <label class="form-label">Select Service</label>
                    <select class="form-select" name="serviceId" required>
                        <option value="">Choose a service...</option>
                    </select>
                </div>
            `;
        } else {
            bookingFormHtml += `<input type="hidden" name="serviceId" value="${service._id}">`;
        }
        bookingFormHtml += `
            <div class="row">
                <div class="col-md-6 mb-3">
                    <label class="form-label">Preferred Date</label>
                    <input type="date" class="form-control" name="preferredDate" required min="${new Date().toISOString().split('T')[0]}">
                </div>
                <div class="col-md-6 mb-3">
                    <label class="form-label">Preferred Time</label>
                    <select class="form-select" name="preferredTime" required>
                        <option value="">Select time...</option>
                        <option value="09:00">9:00 AM</option>
                        <option value="10:00">10:00 AM</option>
                        <option value="11:00">11:00 AM</option>
                        <option value="12:00">12:00 PM</option>
                        <option value="13:00">1:00 PM</option>
                        <option value="14:00">2:00 PM</option>
                        <option value="15:00">3:00 PM</option>
                        <option value="16:00">4:00 PM</option>
                        <option value="17:00">5:00 PM</option>
                    </select>
                </div>
            </div>
            <div class="mb-3">
                <label class="form-label">Service Address</label>
                <textarea class="form-control" name="address" rows="3" placeholder="Enter your complete address..." required></textarea>
            </div>
            <div class="mb-3">
                <label class="form-label">Description of Work</label>
                <textarea class="form-control" name="description" rows="4" placeholder="Please describe what needs to be done..." required></textarea>
            </div>
            <div class="mb-3">
                <label class="form-label">Estimated Price</label>
                <input type="number" class="form-control" name="estimatedPrice" value="${service && (service.basePrice || service.price) ? (service.basePrice || service.price) : 0}">
                <div class="form-text">Final price will be confirmed by the service provider</div>
            </div>
            <div class="mb-3">
                <label class="form-label">Payment Method</label>
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="paymentMethod" value="card" id="payCard" checked>
                    <label class="form-check-label" for="payCard">Credit/Debit Card</label>
                </div>
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="paymentMethod" value="cash" id="payCash">
                    <label class="form-check-label" for="payCash">Cash on Service</label>
                </div>
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="paymentMethod" value="paypal" id="payPaypal">
                    <label class="form-check-label" for="payPaypal">PayPal</label>
                </div>
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="paymentMethod" value="bank" id="payBank">
                    <label class="form-check-label" for="payBank">Bank Transfer</label>
                </div>
            </div>
            <div id="cardDetailsSection">
                <div class="mb-3">
                    <label class="form-label">Card Number</label>
                    <input type="text" class="form-control" name="cardNumber" placeholder="1234 5678 9012 3456">
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label">Expiry Date</label>
                        <input type="text" class="form-control" name="expiryDate" placeholder="MM/YY">
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label">CVV</label>
                        <input type="text" class="form-control" name="cvv" placeholder="123">
                    </div>
                </div>
                <div class="mb-3">
                    <label class="form-label">Cardholder Name</label>
                    <input type="text" class="form-control" name="cardholderName" placeholder="John Doe">
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="btn btn-primary" id="bookServiceBtn">Book Service</button>
            </div>
        `;
        formContent.innerHTML = bookingFormHtml;

        // If no specific service, load available services for dropdown
        if (!service) {
            try {
                const response = await fetch('/api/services/available', {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                const data = await response.json();
                if (response.ok && data.services) {
                    const serviceSelect = formContent.querySelector('select[name="serviceId"]');
                    if (serviceSelect) {
                        serviceSelect.innerHTML = '<option value="">Choose a service...</option>' +
                            data.services.map(srv => {
                                const price = srv.basePrice || srv.price || 0;
                                const name = srv.name || srv.title || 'Unnamed Service';
                                return `<option value="${srv._id}" data-price="${price}">${name} - $${price}</option>`;
                            }).join('');
                        // Update price when service is selected
                        serviceSelect.addEventListener('change', (e) => {
                            const selectedOption = e.target.selectedOptions[0];
                            const priceInput = formContent.querySelector('input[name="estimatedPrice"]');
                            if (selectedOption && priceInput) {
                                priceInput.value = selectedOption.dataset.price || 0;
                            }
                        });
                    }
                }
            } catch (error) {
                console.error('Error loading services for booking:', error);
            }
        }

        // Setup payment method switching
        formContent.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                // Hide card details unless 'card' is selected
                const cardSection = formContent.querySelector('#cardDetailsSection');
                if (e.target.value === 'card') {
                    cardSection.style.display = '';
                } else {
                    cardSection.style.display = 'none';
                }
            });
        });
        // Initialize card details section visibility
        const cardSection = formContent.querySelector('#cardDetailsSection');
        const selectedMethod = formContent.querySelector('input[name="paymentMethod"]:checked');
        if (selectedMethod && selectedMethod.value !== 'card') {
            cardSection.style.display = 'none';
        } else {
            cardSection.style.display = '';
        }
        // Setup Book Service button event
        const bookBtn = formContent.querySelector('#bookServiceBtn');
        if (bookBtn) {
            bookBtn.onclick = () => this.submitBooking();
        }

        // Setup card number formatting
        const cardNumberInput = formContent.querySelector('input[name="cardNumber"]');
        if (cardNumberInput) {
            cardNumberInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\s/g, '');
                let formattedValue = value.replace(/(.{4})/g, '$1 ').trim();
                if (formattedValue.length > 19) formattedValue = formattedValue.substr(0, 19);
                e.target.value = formattedValue;
            });
        }

        // Setup expiry date formatting
        const expiryInput = formContent.querySelector('input[name="expiryDate"]');
        if (expiryInput) {
            expiryInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                if (value.length >= 2) {
                    value = value.substr(0, 2) + '/' + value.substr(2, 2);
                }
                e.target.value = value;
            });
        }

        // Setup CVV validation
        const cvvInput = formContent.querySelector('input[name="cvv"]');
        if (cvvInput) {
            cvvInput.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/\D/g, '');
            });
        }

        // Show modal
        const bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modal) : new bootstrap.Modal(modal);
        bsModal.show();
    }


    handlePaymentMethod(method) {
        // Hide all payment details
        document.querySelectorAll('.payment-details').forEach(el => {
            el.style.display = 'none';
        });

        // Show selected payment method details
        const detailsEl = document.getElementById(`${method}PaymentDetails`);
        if (detailsEl) {
            detailsEl.style.display = 'block';
        }
    }

    async submitBooking() {
        const form = document.getElementById('bookingForm');
        if (!form) {
            this.showAlert('Booking form not found', 'error');
            return;
        }

        // Validate form before submission
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = new FormData(form);
        const formDataObject = Object.fromEntries(formData);
        console.log('📝 [DEBUG] Submitting booking with data:', formDataObject);

        // Validate required fields on frontend
        const requiredFields = ['serviceId', 'preferredDate', 'preferredTime', 'address', 'description', 'estimatedPrice', 'paymentMethod'];
        const missing = requiredFields.filter(field => !formDataObject[field]);
        if (missing.length > 0) {
            console.error('❌ [DEBUG] Missing required fields:', missing);
            this.showAlert(`Missing required fields: ${missing.join(', ')}`, 'error');
            return;
        }

        console.log('✅ [DEBUG] All required fields present');

        try {
            const response = await fetch('/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(formDataObject)
            });

            const data = await response.json();
            console.log('🔄 [DEBUG] Booking response:', data);

            if (response.ok) {
                // Show detailed booking confirmation
                this.showBookingConfirmation(data.booking);
                bootstrap.Modal.getInstance(document.getElementById('bookingModal')).hide();
                // Force dashboard refresh and log
                console.log('🔄 [DEBUG] Booking created, refreshing dashboard...');
                await this.loadDashboardData();
                console.log('✅ [DEBUG] Dashboard refreshed after booking creation.');

                // Process payment if not cash
                const paymentMethod = formDataObject.paymentMethod;
                if (paymentMethod !== 'cash') {
                    this.processPayment(data.booking._id, paymentMethod, formDataObject);
                }
            } else {
                // Show detailed validation errors if available
                if (data.errors && Array.isArray(data.errors)) {
                    const errorMessages = data.errors.map(err => err.msg).join('<br>');
                    this.showAlert(`Validation errors:<br>${errorMessages}`, 'error');
                } else {
                    this.showAlert(data.message || 'Booking failed', 'error');
                }
            }
        } catch (error) {
            console.error('❌ [DEBUG] Booking error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    async processPayment(bookingId, method, formDataObject) {
        try {
            console.log('💳 Processing payment:', { bookingId, method, formDataObject });
            
            const paymentData = {
                bookingId,
                method,
                amount: formDataObject.estimatedPrice || formDataObject.amount
            };

            if (method === 'card') {
                paymentData.card = {
                    number: formDataObject.cardNumber,
                    expiryDate: formDataObject.expiryDate,
                    cvv: formDataObject.cvv,
                    holderName: formDataObject.cardholderName
                };
            }

            console.log('💳 Payment data to send:', paymentData);

            const response = await fetch('/api/payments/process', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(paymentData)
            });

            console.log('💳 Payment response status:', response.status);
            const data = await response.json();
            console.log('💳 Payment response data:', data);

            if (response.ok) {
                if (method === 'paypal' && data.paypalUrl) {
                    this.showAlert('Redirecting to PayPal...', 'info');
                    window.open(data.paypalUrl, '_blank');
                } else {
                    this.showAlert('Payment processed successfully!', 'success');
                }
            } else {
                console.error('❌ Payment failed:', data);
                this.showAlert(data.message || 'Payment failed', 'error');
            }
        } catch (error) {
            console.error('❌ Payment processing error:', error);
            this.showAlert('Payment processing error: ' + error.message, 'error');
        }
    }

    showBookingConfirmation(booking) {
        const existingModal = document.getElementById('bookingConfirmationModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'bookingConfirmationModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-success text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-check-circle me-2"></i>Service Request Created Successfully!
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-4">
                            <i class="fas fa-calendar-check fa-3x text-success mb-3"></i>
                            <h4>Your service request has been submitted</h4>
                            <p class="text-muted">We'll notify you once a provider accepts your request</p>
                        </div>
                        
                        <div class="card">
                            <div class="card-header">
                                <h6 class="mb-0">Booking Details</h6>
                            </div>
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <p><strong>Booking ID:</strong> <span class="text-primary">${booking.bookingId || booking._id}</span></p>
                                        <p><strong>Service:</strong> ${booking.service?.name || booking.service?.title || 'Service Request'}</p>
                                        <p><strong>Date:</strong> ${new Date(booking.scheduledDate).toLocaleDateString()}</p>
                                        <p><strong>Time:</strong> ${booking.scheduledTime}</p>
                                    </div>
                                    <div class="col-md-6">
                                        <p><strong>Status:</strong> <span class="badge bg-warning text-dark">Pending Provider</span></p>
                                        <p><strong>Estimated Price:</strong> $${booking.pricing?.totalAmount || booking.pricing?.baseAmount}</p>
                                        <p><strong>Payment Method:</strong> ${booking.pricing?.paymentMethod || 'Cash'}</p>
                                    </div>
                                </div>
                                <div class="mt-3">
                                    <p><strong>Address:</strong> ${booking.fullAddress || booking.address?.street + ', ' + booking.address?.city}</p>
                                    <p><strong>Description:</strong> ${booking.problem?.description || 'No description provided'}</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="alert alert-info mt-3">
                            <i class="fas fa-info-circle me-2"></i>
                            <strong>What's Next?</strong><br>
                            • Service providers will review your request<br>
                            • You'll receive notifications when a provider accepts<br>
                            • You can track the status in "My Bookings"<br>
                            • The provider will contact you to confirm details
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        <button type="button" class="btn btn-primary" onclick="userDashboard.loadMyBookings(); bootstrap.Modal.getInstance(document.getElementById('bookingConfirmationModal')).hide();">
                            <i class="fas fa-calendar me-2"></i>View My Bookings
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
        
        // Start tracking this booking
        this.trackBooking(booking._id);
    }



    // Track booking status changes
    trackBooking(bookingId) {
        // Check for status updates every 5 seconds
        const trackingInterval = setInterval(async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/bookings/${bookingId}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    const booking = data.booking || data;
                    
                    // Check if status changed from pending
                    if (booking.status !== 'pending') {
                        clearInterval(trackingInterval);
                        
                        // Update UI if bookings are currently displayed
                        if (this.currentBookings && this.currentBookings.length > 0) {
                            this.loadMyBookings();
                        }
                        
                        // (Removed notification: status updates now only shown in modal)
                    }
                }
            } catch (error) {
                console.error('Error tracking booking:', error);
                clearInterval(trackingInterval);
            }
        }, 5000);

        // Stop tracking after 2 minutes to prevent memory leaks
        setTimeout(() => {
            clearInterval(trackingInterval);
        }, 120000);
    }

    // Show notification helper
    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotification = document.querySelector('.status-notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        // Create new notification
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'} status-notification`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border: none;
            border-radius: 8px;
        `;
        notification.innerHTML = `
            <div class="d-flex align-items-center">
                <div class="flex-grow-1">${message}</div>
                <button type="button" class="btn-close ms-2" onclick="this.parentElement.parentElement.remove()"></button>
            </div>
        `;

        document.body.appendChild(notification);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    // Apply booking filters
    applyBookingFilters() {
        const searchTerm = document.getElementById('bookingSearchInput')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('bookingStatusFilter')?.value || '';
        
        this.filterBookings(searchTerm, statusFilter);
    }

    // Filter bookings based on search term and status
    filterBookings(searchTerm = '', statusFilter = '') {
        if (!this.currentBookings) return;
        
        const filteredBookings = this.currentBookings.filter(booking => {
            // Text search filter
            const matchesSearch = !searchTerm || 
                (booking.service?.name?.toLowerCase().includes(searchTerm) ||
                 booking.service?.title?.toLowerCase().includes(searchTerm) ||
                 booking._id?.toLowerCase().includes(searchTerm) ||
                 booking.bookingId?.toLowerCase().includes(searchTerm) ||
                 booking.fullAddress?.toLowerCase().includes(searchTerm) ||
                 booking.address?.street?.toLowerCase().includes(searchTerm) ||
                 booking.address?.city?.toLowerCase().includes(searchTerm));
            
            // Status filter
            const matchesStatus = !statusFilter || booking.status === statusFilter;
            
            return matchesSearch && matchesStatus;
        });
        
        this.renderFilteredBookings(filteredBookings);
    }

    // Render filtered bookings
    renderFilteredBookings(filteredBookings) {
        const content = document.getElementById('myBookingsContent');
        if (!content) return;
        
        if (filteredBookings.length === 0) {
            content.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-search fa-3x text-muted mb-3"></i>
                    <h5 class="text-muted">No bookings found</h5>
                    <p class="text-muted">Try adjusting your search criteria or filters</p>
                </div>
            `;
            return;
        }
        
        const bookingsHtml = filteredBookings.map(booking => {
            const statusInfo = this.getStatusInfo(booking.status);
            const serviceName = booking.service?.name || booking.service?.title || 'Service Request';
            const bookingDate = new Date(booking.scheduledDate || booking.createdAt).toLocaleDateString();
            const bookingTime = booking.scheduledTime || 'Time TBD';
            const address = booking.fullAddress || 
                           (booking.address ? `${booking.address.street}, ${booking.address.city}` : 'Address not specified');
            const price = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 'TBD';
            
            return `
                <div class="booking-item mb-3 p-3 border rounded">
                    <div class="row align-items-center">
                        <div class="col-md-8">
                            <div class="d-flex align-items-center mb-2">
                                <h6 class="mb-0 me-3">${serviceName}</h6>
                                <span class="badge ${statusInfo.class}">${statusInfo.text}</span>
                            </div>
                            <div class="text-muted small">
                                <i class="fas fa-calendar me-1"></i>${bookingDate} at ${bookingTime}<br>
                                <i class="fas fa-map-marker-alt me-1"></i>${address}<br>
                                <i class="fas fa-dollar-sign me-1"></i>$${price}
                            </div>
                        </div>
                        <div class="col-md-4 text-end">
                            <div class="btn-group-vertical">
                                <button class="btn btn-sm btn-outline-primary mb-1" onclick="userDashboard.viewBookingDetails('${booking._id}')">
                                    <i class="fas fa-eye me-1"></i>View Details
                                </button>
                                ${booking.status === 'pending' ? 
                                    `<button class="btn btn-sm btn-outline-danger" onclick="userDashboard.cancelBooking('${booking._id}')">
                                        <i class="fas fa-times me-1"></i>Cancel
                                    </button>` : ''
                                }
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        content.innerHTML = bookingsHtml;
    }

    // My Bookings functionality
    async loadMyBookings() {
        try {
            console.log('🔄 Loading My Bookings...');
            const token = localStorage.getItem('token');
            console.log('🔑 Token:', token ? 'exists' : 'missing');
            
            const response = await fetch('/api/bookings', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('📡 Response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('✅ API Response:', data);
                this.currentBookings = data.bookings || data || [];
                console.log('📋 Bookings count:', this.currentBookings.length);
                console.log('📋 Setting currentBookings to:', this.currentBookings);
                
                // Force render the content immediately
                console.log('🎨 Force rendering content immediately...');
                this.renderMyBookingsContent();
            } else {
                const errorText = await response.text();
                console.log('❌ API Error:', response.status, errorText);
                this.currentBookings = [];
            }
            
            console.log('🎯 Showing modal...');
            this.showMyBookingsModal();
            
        } catch (error) {
            console.error('Error loading bookings:', error);
            this.currentBookings = [];
            this.showMyBookingsModal();
        }
    }

    showMyBookingsModal() {
        console.log('🎯 Opening My Bookings modal...');
        const modalElement = document.getElementById('myBookingsModal');
        console.log('📍 Modal element found:', modalElement);
        
        const contentElement = document.getElementById('myBookingsContent');
        console.log('📍 Content element found:', contentElement);
        
        if (modalElement && contentElement) {
            // Simple test first - insert basic content
            console.log('🧪 Testing basic content insertion...');
            contentElement.innerHTML = `
                <div class="alert alert-info">
                    <h5>📋 My Bookings</h5>
                    <p>Found ${this.currentBookings ? this.currentBookings.length : 0} bookings</p>
                    <p>Loading booking details...</p>
                </div>
            `;
            
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
            console.log('✅ Modal show initiated');
            
            // Render actual content after a short delay
            setTimeout(() => {
                console.log('� Rendering actual booking content...');
                this.renderMyBookingsContent();
            }, 100);
            
        } else {
            console.error('❌ Modal or content element not found!');
        }
    }

    renderMyBookingsContent() {
        console.log('🔍 renderMyBookingsContent called');
        const bookingsContent = document.getElementById('myBookingsContent');
        console.log('📍 myBookingsContent element:', bookingsContent);
        
        if (!bookingsContent) {
            console.error('❌ myBookingsContent element not found!');
            return;
        }

        console.log('📊 Current bookings:', this.currentBookings);
        console.log('📊 Bookings count:', this.currentBookings ? this.currentBookings.length : 'undefined');

        if (!this.currentBookings || this.currentBookings.length === 0) {
            console.log('⚠️ No bookings to display');
            bookingsContent.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-calendar-times fa-3x text-muted mb-3"></i>
                    <h5 class="text-muted">No bookings found</h5>
                    <p class="text-muted">You haven't made any bookings yet.</p>
                    <button class="btn btn-primary" onclick="userDashboard.loadFindServices()">
                        <i class="fas fa-search me-2"></i>Find Services
                    </button>
                </div>
            `;
            return;
        }

        // Use the EXACT same approach as renderRecentBookings that works
        console.log('🔄 Using Recent Bookings approach that works...');
        try {
            this.renderRecentBookingsInModal(this.currentBookings);
            console.log('✅ Successfully used Recent Bookings approach');
        } catch (error) {
            console.error('❌ Error using Recent Bookings approach:', error);
            // Fallback to original approach
            this.renderBookingsWithOriginalApproach();
        }
    }

    renderRecentBookingsInModal(bookings) {
        const container = document.getElementById('myBookingsContent');
        if (!container) return;

        const bookingsHTML = bookings.map(booking => {
            const serviceName = booking.service?.name || booking.service?.title || 'Service Request';
            const providerName = booking.provider ? 
                (booking.provider.name || `${booking.provider.firstName || ''} ${booking.provider.lastName || ''}`.trim() || 'Provider TBD') :
                'Provider TBD';
            const bookingDate = new Date(booking.scheduledDate || booking.createdAt).toLocaleDateString();
            const bookingTime = booking.scheduledTime || 'TBD';
            const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
            const statusInfo = this.getStatusInfo(booking.status);
            
            return `
            <div class="booking-item border rounded p-3 mb-3" data-booking-id="${booking._id}">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-2">
                            <h6 class="mb-0 me-2">${serviceName}</h6>
                            <span class="badge ${statusInfo.badgeClass}">${statusInfo.label}</span>
                        </div>
                        <p class="text-muted mb-1">
                            <i class="fas fa-user me-1"></i>Provider: ${providerName}
                        </p>
                        <p class="text-muted mb-1">
                            <i class="fas fa-calendar me-1"></i>${bookingDate} at ${bookingTime}
                        </p>
                        <p class="text-muted mb-0">
                            <i class="fas fa-tag me-1"></i>Booking ID: ${booking.bookingId || booking._id.slice(-8)}
                        </p>
                    </div>
                    <div class="text-end">
                        <div class="mb-2">
                            <strong class="text-success">$${amount.toFixed(2)}</strong>
                        </div>
                        <small class="text-muted">${this.timeAgo(booking.createdAt)}</small>
                    </div>
                </div>
                <div class="mt-3 d-flex gap-2 flex-wrap">
                    <button class="btn btn-sm btn-outline-primary" onclick="userDashboard.viewBookingDetailsModal('${booking._id}')">
                        <i class="fas fa-eye me-1"></i>View Details
                    </button>
                    ${booking.status === 'pending' ? `
                        <button class="btn btn-sm btn-outline-danger" onclick="userDashboard.cancelBooking('${booking._id}')">
                            <i class="fas fa-times me-1"></i>Cancel
                        </button>
                    ` : ''}
                    ${booking.status === 'completed' && !booking.rating?.customerRating ? `
                        <button class="btn btn-sm btn-outline-success" onclick="userDashboard.openReviewModal('${booking._id}')">
                            <i class="fas fa-star me-1"></i>Leave Review
                        </button>
                    ` : ''}
                    ${booking.status === 'confirmed' ? `
                        <button class="btn btn-sm btn-outline-info" onclick="userDashboard.trackBooking('${booking._id}')">
                            <i class="fas fa-truck me-1"></i>Track Service
                        </button>
                    ` : ''}
                </div>
            </div>
            `;
        }).join('');

        const statusCounts = bookings.reduce((acc, booking) => {
            acc[booking.status] = (acc[booking.status] || 0) + 1;
            return acc;
        }, {});

        const finalHTML = `
            <div class="mb-4">
                <div class="d-flex gap-2 flex-wrap mb-3">
                    <span class="badge bg-light text-dark fs-6 px-3 py-2">Total: ${bookings.length}</span>
                    ${statusCounts.pending ? `<span class="badge bg-warning text-dark fs-6 px-3 py-2">Pending: ${statusCounts.pending}</span>` : ''}
                    ${statusCounts.confirmed ? `<span class="badge bg-info fs-6 px-3 py-2">Confirmed: ${statusCounts.confirmed}</span>` : ''}
                    ${statusCounts.ongoing ? `<span class="badge bg-primary fs-6 px-3 py-2">In Progress: ${statusCounts.ongoing}</span>` : ''}
                    ${statusCounts.completed ? `<span class="badge bg-success fs-6 px-3 py-2">Completed: ${statusCounts.completed}</span>` : ''}
                </div>
            </div>
            ${bookingsHTML}
        `;

        container.innerHTML = finalHTML;
    }

    renderBookingsWithOriginalApproach() {

        // Calculate status counts
        const statusCounts = this.currentBookings.reduce((acc, booking) => {
            acc[booking.status] = (acc[booking.status] || 0) + 1;
            return acc;
        }, {});

        console.log('🏗️ Generating booking cards using Recent Bookings approach...');
        const bookingsHTML = this.currentBookings.map((booking, index) => {
            try {
                console.log(`📋 Processing booking ${index + 1}:`, booking);
                
                // Use the same approach as renderRecentBookings
                const serviceName = booking.service?.name || booking.service?.title || 'Service Request';
                const providerName = booking.provider ? 
                    (booking.provider.name || `${booking.provider.firstName || ''} ${booking.provider.lastName || ''}`.trim() || 'Provider TBD') :
                    'Provider TBD';
                const bookingDate = new Date(booking.scheduledDate || booking.createdAt).toLocaleDateString();
                const bookingTime = booking.scheduledTime || 'TBD';
                const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
                const statusInfo = this.getStatusInfo(booking.status);
                
                const cardHTML = `
                    <div class="card mb-3 booking-card" data-booking-id="${booking._id}">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start">
                                <div class="flex-grow-1">
                                    <div class="d-flex align-items-center mb-2">
                                        <h6 class="mb-0 me-2">${serviceName}</h6>
                                        <span class="badge ${statusInfo.badgeClass}">${statusInfo.label}</span>
                                    </div>
                                    <p class="text-muted mb-1">
                                        <i class="fas fa-user me-1"></i>Provider: ${providerName}
                                    </p>
                                    <p class="text-muted mb-1">
                                        <i class="fas fa-calendar me-1"></i>${bookingDate} at ${bookingTime}
                                    </p>
                                    <p class="text-muted mb-1">
                                        <i class="fas fa-map-marker-alt me-1"></i>${booking.fullAddress || 'Address not provided'}
                                    </p>
                                    <p class="text-muted mb-0">
                                        <i class="fas fa-tag me-1"></i>Booking ID: ${booking.bookingId || booking._id.slice(-8)}
                                    </p>
                                </div>
                                <div class="text-end">
                                    <div class="mb-2">
                                        <strong class="text-success">$${amount.toFixed(2)}</strong>
                                    </div>
                                    <small class="text-muted">${this.timeAgo(booking.createdAt)}</small>
                                </div>
                            </div>
                            <div class="mt-3 d-flex gap-2 flex-wrap">
                                <button class="btn btn-sm btn-outline-primary" onclick="userDashboard.viewBookingDetailsModal('${booking._id}')">
                                    <i class="fas fa-eye me-1"></i>View Details
                                </button>
                                ${booking.status === 'pending' ? `
                                    <button class="btn btn-sm btn-outline-danger" onclick="userDashboard.cancelBooking('${booking._id}')">
                                        <i class="fas fa-times me-1"></i>Cancel
                                    </button>
                                ` : ''}
                                ${booking.status === 'completed' && !booking.rating?.customerRating ? `
                                    <button class="btn btn-sm btn-outline-success" onclick="userDashboard.openReviewModal('${booking._id}')">
                                        <i class="fas fa-star me-1"></i>Leave Review
                                    </button>
                                ` : ''}
                                ${booking.status === 'confirmed' ? `
                                    <button class="btn btn-sm btn-outline-info" onclick="userDashboard.trackBooking('${booking._id}')">
                                        <i class="fas fa-truck me-1"></i>Track Service
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `;
                
                console.log(`✅ Generated card HTML for booking ${index + 1}, length:`, cardHTML.length);
                return cardHTML;
            } catch (error) {
                console.error(`❌ Error rendering booking ${index + 1}:`, error);
                return `<div class="alert alert-warning">Error rendering booking ${booking._id}</div>`;
            }
        }).join('');
        
        console.log('📝 Final bookings HTML length:', bookingsHTML.length);
        
        const finalHTML = `
            <div class="mb-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <div class="d-flex gap-2 flex-wrap">
                        <span class="badge bg-light text-dark fs-6 px-3 py-2">
                            Total: ${this.currentBookings.length}
                        </span>
                        ${statusCounts.pending ? `<span class="badge bg-warning text-dark fs-6 px-3 py-2">Pending: ${statusCounts.pending}</span>` : ''}
                        ${statusCounts.confirmed ? `<span class="badge bg-info fs-6 px-3 py-2">Confirmed: ${statusCounts.confirmed}</span>` : ''}
                        ${statusCounts.ongoing ? `<span class="badge bg-primary fs-6 px-3 py-2">In Progress: ${statusCounts.ongoing}</span>` : ''}
                        ${statusCounts.completed ? `<span class="badge bg-success fs-6 px-3 py-2">Completed: ${statusCounts.completed}</span>` : ''}
                    </div>
                    <select class="form-select" style="width: auto;" id="bookingStatusFilter" onchange="userDashboard.filterBookings()">
                        <option value="">All Bookings</option>
                        <option value="pending">Pending Provider</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="ongoing">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>
            </div>
            <div class="bookings-list">
                ${bookingsHTML}
            </div>
        `;
        
        console.log('🎯 Setting innerHTML to myBookingsContent...');
        console.log('📄 Final HTML preview (first 200 chars):', finalHTML.substring(0, 200));
        bookingsContent.innerHTML = finalHTML;
        console.log('✅ Content set successfully!');
        console.log('🔍 Verifying content in DOM:', bookingsContent.innerHTML.length, 'characters');
        
        // Double-check by trying to find booking cards
        const bookingCards = bookingsContent.querySelectorAll('.booking-card');
        console.log('🎴 Booking cards found in DOM:', bookingCards.length);
    }

    renderBookingsModal(bookings) {
        const existingModal = document.getElementById('bookingsModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'bookingsModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">My Bookings</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row mb-3">
                            <div class="col-md-6">
                                <select class="form-select" id="statusFilter">
                                    <option value="">All Bookings</option>
                                    <option value="pending">Pending</option>
                                    <option value="confirmed">Confirmed</option>
                                    <option value="in-progress">In Progress</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <div class="input-group">
                                    <input type="text" class="form-control" id="bookingSearch" placeholder="Search bookings...">
                                    <button class="btn btn-outline-secondary" type="button">
                                        <i class="fas fa-search"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        <div class="bookings-container">
                            ${bookings.length > 0 ? bookings.map(booking => this.renderBookingCard(booking)).join('') : this.renderEmptyBookings()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }

    renderBookingCard(booking) {
        try {
            console.log('Rendering booking:', booking);
            
            const statusColors = {
                pending: 'warning',
                confirmed: 'info',
                ongoing: 'primary',
                completed: 'success',
                cancelled: 'danger',
                rejected: 'danger'
            };

            // Safely get booking properties
            const bookingId = booking._id || booking.id || 'unknown';
            const status = booking.status || 'pending';
            const statusColor = statusColors[status] || 'secondary';
            
            // Get service name
            const serviceName = booking.service?.name || 
                               booking.service?.title || 
                               booking.problem?.title || 
                               'Service Request';
            
            // Get date and time
            const scheduledDate = booking.scheduledDate || booking.createdAt || new Date();
            const scheduledTime = booking.scheduledTime || 'Time TBD';
            
            // Get address
            let address = 'Address not provided';
            if (booking.fullAddress) {
                address = booking.fullAddress;
            } else if (booking.address) {
                const street = booking.address.street || '';
                const city = booking.address.city || '';
                const state = booking.address.state || '';
                address = [street, city, state].filter(Boolean).join(', ') || 'Address not provided';
            }
            
            // Get price
            const price = booking.pricing?.totalAmount || 
                         booking.pricing?.baseAmount || 
                         'TBD';
            
            // Get description
            const description = booking.problem?.description || 
                               booking.description || 
                               'No description provided';

            const cardHtml = `
                <div class="card mb-3 booking-card" data-booking-id="${bookingId}">
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-8">
                                <div class="d-flex justify-content-between align-items-start mb-2">
                                    <h5 class="card-title mb-1">${serviceName}</h5>
                                    <span class="badge bg-${statusColor}">${status.replace('-', ' ').toUpperCase()}</span>
                                </div>
                                
                                <div class="booking-details">
                                    <p class="mb-1">
                                        <i class="fas fa-calendar-alt text-muted me-2"></i>
                                        ${new Date(scheduledDate).toLocaleDateString()} at ${scheduledTime}
                                    </p>
                                    <p class="mb-1">
                                        <i class="fas fa-map-marker-alt text-muted me-2"></i>
                                        ${address}
                                    </p>
                                    <p class="mb-1">
                                        <i class="fas fa-dollar-sign text-muted me-2"></i>
                                        $${price}
                                    </p>
                                    ${booking.provider ? `
                                    <p class="mb-1">
                                        <i class="fas fa-user text-muted me-2"></i>
                                        Provider: ${booking.provider.firstName || ''} ${booking.provider.lastName || ''}
                                    </p>
                                    ` : ''}
                                </div>
                                
                                <p class="text-muted mb-0">${description}</p>
                            </div>
                            
                            <div class="col-md-4 text-end">
                                <div class="booking-actions">
                                    <button class="btn btn-sm btn-outline-primary" onclick="userDashboard.viewBookingDetails('${bookingId}')">
                                        <i class="fas fa-eye me-1"></i>View Details
                                    </button>
                                </div>
                                
                                <small class="text-muted d-block mt-2">
                                    Booked: ${new Date(booking.createdAt).toLocaleDateString()}
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            console.log('Generated card HTML for booking:', bookingId);
            return cardHtml;
            
        } catch (error) {
            console.error('Error rendering booking card:', error, booking);
            return `
                <div class="alert alert-warning mb-3">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    Error displaying booking (ID: ${booking._id || 'unknown'})
                </div>
            `;
        }
    }

    renderBookingActions(booking) {
        const actions = [];

        if (booking.status === 'pending' || booking.status === 'confirmed') {
            actions.push(`
                <button class="btn btn-sm btn-outline-danger me-2" onclick="userDashboard.cancelBooking('${booking._id}')">
                    <i class="fas fa-times me-1"></i>Cancel
                </button>
            `);
        }

        if (booking.status === 'completed' && !booking.reviewed) {
            actions.push(`
                <button class="btn btn-sm btn-outline-primary me-2" onclick="userDashboard.openReviewModal('${booking._id}')">
                    <i class="fas fa-star me-1"></i>Review
                </button>
            `);
        }

        actions.push(`
            <button class="btn btn-sm btn-outline-secondary" onclick="userDashboard.viewBookingDetailsModal('${booking._id}')">
                <i class="fas fa-eye me-1"></i>Details
            </button>
        `);

        return actions.join('');
    }

    renderEmptyBookings() {
        return `
            <div class="text-center py-5">
                <i class="fas fa-calendar-times fa-4x text-muted mb-3"></i>
                <h4>No Bookings Found</h4>
                <p class="text-muted mb-4">You haven't made any bookings yet. Start by finding a service!</p>
                <button class="btn btn-primary" onclick="userDashboard.loadFindServices()">
                    <i class="fas fa-search me-2"></i>Find Services
                </button>
            </div>
        `;
    }

    async cancelBooking(bookingId) {
        if (!confirm('Are you sure you want to cancel this booking?')) return;

        try {
            const response = await fetch(`/api/users/bookings/${bookingId}/cancel`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            const data = await response.json();

            if (response.ok) {
                this.showAlert('Booking cancelled successfully', 'success');
                this.loadMyBookings(); // Refresh bookings
            } else {
                this.showAlert(data.message || 'Failed to cancel booking', 'error');
            }
        } catch (error) {
            console.error('Cancel booking error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    async viewBookingDetailsModal(bookingId) {
        try {
            const response = await fetch(`/api/users/bookings/${bookingId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            const data = await response.json();

            if (response.ok) {
                this.showBookingDetailsModal(data.booking);
            } else {
                this.showAlert('Error loading booking details', 'error');
            }
        } catch (error) {
            console.error('Error loading booking details:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    showBookingDetailsModal(booking) {
        const existingModal = document.getElementById('bookingDetailsModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'bookingDetailsModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Booking Details</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6">
                                <h6>Service Information</h6>
                                <table class="table table-borderless">
                                    <tr><td><strong>Service:</strong></td><td>${booking.service?.title || 'N/A'}</td></tr>
                                    <tr><td><strong>Date:</strong></td><td>${new Date(booking.preferredDate).toLocaleDateString()}</td></tr>
                                    <tr><td><strong>Time:</strong></td><td>${booking.preferredTime}</td></tr>
                                    <tr><td><strong>Status:</strong></td><td><span class="badge bg-primary">${booking.status}</span></td></tr>
                                    <tr><td><strong>Price:</strong></td><td>$${booking.estimatedPrice}</td></tr>
                                </table>
                            </div>
                            <div class="col-md-6">
                                <h6>Contact Information</h6>
                                <table class="table table-borderless">
                                    <tr><td><strong>Address:</strong></td><td>${booking.address}</td></tr>
                                    ${booking.provider ? `
                                    <tr><td><strong>Provider:</strong></td><td>${booking.provider.name}</td></tr>
                                    <tr><td><strong>Phone:</strong></td><td>${booking.provider.phone || 'N/A'}</td></tr>
                                    <tr><td><strong>Email:</strong></td><td>${booking.provider.email || 'N/A'}</td></tr>
                                    ` : ''}
                                </table>
                            </div>
                        </div>
                        
                        <div class="mt-3">
                            <h6>Description</h6>
                            <p class="bg-light p-3 rounded">${booking.description}</p>
                        </div>

                        ${booking.payment ? `
                        <div class="mt-3">
                            <h6>Payment Information</h6>
                            <p><strong>Method:</strong> ${booking.payment.method}</p>
                            <p><strong>Status:</strong> <span class="badge bg-${booking.payment.status === 'completed' ? 'success' : 'warning'}">${booking.payment.status}</span></p>
                        </div>
                        ` : ''}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }

    // Reviews functionality
    async showReviewsModal() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/reviews/user', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            let reviews = [];
            if (response.ok) {
                const data = await response.json();
                reviews = data.reviews || data || [];
            } else {
                console.log('No reviews found or API error - showing empty state');
            }
            
            this.renderReviewsContent(reviews);
            const modal = new bootstrap.Modal(document.getElementById('reviewsModal'));
            modal.show();
            
        } catch (error) {
            console.error('Error loading reviews:', error);
            // Show empty state instead of error
            this.renderReviewsContent([]);
            const modal = new bootstrap.Modal(document.getElementById('reviewsModal'));
            modal.show();
        }
    }

    renderReviewsContent(reviews) {
        const reviewsContent = document.getElementById('reviewsContent');
        if (!reviewsContent) return;

        if (!reviews || reviews.length === 0) {
            reviewsContent.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-star fa-3x text-muted mb-3"></i>
                    <h5 class="text-muted">No reviews yet</h5>
                    <p class="text-muted">Complete your bookings to leave reviews.</p>
                    <button class="btn btn-primary" onclick="userDashboard.loadMyBookings()">
                        <i class="fas fa-calendar me-2"></i>View My Bookings
                    </button>
                </div>
            `;
            return;
        }

        const reviewsHTML = reviews.map(review => this.renderReviewCard(review)).join('');
        reviewsContent.innerHTML = `
            <div class="row">
                <div class="col-12">
                    <h6 class="mb-3">Your Reviews (${reviews.length})</h6>
                </div>
            </div>
            <div id="reviewsList">
                ${reviewsHTML}
            </div>
        `;
    }

    renderReviewCard(review) {
        let serviceId = '';
        let serviceName = '';
        let providerName = '';
        if (review.service) {
            serviceId = review.service._id || review.service.id || '';
            serviceName = review.service.title || review.service.name || '';
        }
        if (review.provider) {
            if (review.provider.firstName || review.provider.lastName) {
                providerName = `${review.provider.firstName || ''} ${review.provider.lastName || ''}`.trim();
            }
            if (!providerName) {
                providerName = review.provider.name || review.provider.fullName || review.provider.email || review.provider._id || 'Provider not available';
            }
        }
        const comment = (review.review && typeof review.review.comment === 'string' && review.review.comment.length > 0)
            ? review.review.comment
            : 'No comment provided';
        const rating = (review.rating && (review.rating.overall || review.rating)) || 0;
        return `
            <div class="card mb-3 review-card">
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-8">
                            <h6 class="card-title">Service ID: ${serviceId}</h6>
                            ${serviceName ? `<div class="mb-1"><strong>Service Name:</strong> ${serviceName}</div>` : ''}
                            ${providerName ? `<div class="mb-1"><strong>Provider:</strong> ${providerName}</div>` : ''}
                            <div class="rating-display mb-2">
                                ${this.renderStars(rating)}
                                <span class="ms-2 text-muted">(${rating}/5)</span>
                            </div>
                            <p class="card-text">${comment}</p>
                            <small class="text-muted">
                                <i class="fas fa-calendar me-1"></i>
                                ${new Date(review.createdAt).toLocaleDateString()}
                            </small>
                        </div>
                        <!-- Edit button removed as per user request -->
                    </div>
                </div>
            </div>
        `;
    }

    renderUserReviewsModal(reviews) {
        // Debug: log reviews array at modal entry
        console.log('🟢 renderUserReviewsModal reviews:', reviews);
        const existingModal = document.getElementById('userReviewsModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'userReviewsModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">My Reviews</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="reviews-container">
                            ${reviews.length > 0 ? reviews.map(review => this.renderUserReviewCard(review)).join('') : this.renderEmptyReviews()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }

    renderUserReviewCard(review) {
        let serviceId = '';
        let serviceName = '';
        let providerName = '';
        if (review.service) {
            serviceId = review.service._id || review.service.id || '';
            serviceName = review.service.title || review.service.name || '';
        }
        if (review.provider) {
            if (review.provider.firstName || review.provider.lastName) {
                providerName = `${review.provider.firstName || ''} ${review.provider.lastName || ''}`.trim();
            }
            if (!providerName) {
                providerName = review.provider.name || review.provider.fullName || review.provider.email || review.provider._id || 'Provider not available';
            }
        }
        const comment = (review.review && typeof review.review.comment === 'string' && review.review.comment.length > 0)
            ? review.review.comment
            : 'No comment provided';
        const rating = (review.rating && (review.rating.overall || review.rating)) || 0;
        return `
            <div class="card mb-3">
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-8">
                            <h5 class="card-title">Service ID: ${serviceId}</h5>
                            ${serviceName ? `<div class="mb-1"><strong>Service Name:</strong> ${serviceName}</div>` : ''}
                            ${providerName ? `<div class="mb-1"><strong>Provider:</strong> ${providerName}</div>` : ''}
                            <div class="mb-2">
                                <strong>Rating:</strong> ${this.renderStars(rating)}
                                <span class="ms-2">${rating}/5</span>
                            </div>
                            <p class="text-muted">${comment}</p>
                            ${review.wouldRecommend ? '<span class="badge bg-success">Recommended</span>' : ''}
                        </div>
                        <div class="col-md-4 text-end">
                            <small class="text-muted">
                                Reviewed: ${new Date(review.createdAt).toLocaleDateString()}
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderEmptyReviews() {
        return `
            <div class="text-center py-5">
                <i class="fas fa-star fa-4x text-muted mb-3"></i>
                <h4>No Reviews Yet</h4>
                <p class="text-muted mb-4">You haven't submitted any reviews yet. Complete a service to leave a review!</p>
                <button class="btn btn-primary" onclick="userDashboard.loadMyBookings()">
                    <i class="fas fa-calendar me-2"></i>View My Bookings
                </button>
            </div>
        `;
    }

    openReviewModal(bookingId) {
        const existingModal = document.getElementById('reviewModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'reviewModal';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Write a Review</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="reviewForm">
                            <input type="hidden" name="bookingId" value="${bookingId}">
                            
                            <div class="mb-3">
                                <label class="form-label">Rating</label>
                                <div class="rating-input">
                                    ${[1,2,3,4,5].map(star => `
                                        <input type="radio" name="rating" value="${star}" id="star${star}">
                                        <label for="star${star}" class="star-label">
                                            <i class="fas fa-star"></i>
                                        </label>
                                    `).join('')}
                                </div>
                            </div>


                            <div class="mb-3">
                                <label class="form-label">Your Review</label>
                                <textarea class="form-control" name="comment" rows="4" placeholder="Share your experience with this service..." required></textarea>
                            </div>

                            <div class="form-check mb-3">
                                <input type="checkbox" class="form-check-input" name="recommend" id="recommend">
                                <label class="form-check-label" for="recommend">
                                    I would recommend this service to others
                                </label>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="userDashboard.submitReview()">
                            <i class="fas fa-paper-plane me-2"></i>Submit Review
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();

        // Add rating interaction
        modal.querySelectorAll('.star-label').forEach((star, index) => {
            star.addEventListener('click', () => {
                modal.querySelectorAll('.star-label').forEach((s, i) => {
                    s.classList.toggle('active', i <= index);
                });
            });
        });
    }

    async submitReview() {
        const form = document.getElementById('reviewForm');
        const formData = new FormData(form);
        if (!formData.get('rating')) {
            this.showAlert('Please select a rating', 'error');
            return;
        }
        // Convert recommend to boolean
        let recommend = false;
        if (formData.get('recommend') !== null) {
            recommend = true;
        }
        const reviewPayload = {
            bookingId: formData.get('bookingId'),
            rating: parseInt(formData.get('rating'), 10),
            comment: formData.get('comment'),
            recommend: recommend
        };
        try {
            const response = await fetch('/api/reviews', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(reviewPayload)
            });
            const data = await response.json();
            if (response.ok) {
                this.showAlert('Review submitted successfully!', 'success');
                bootstrap.Modal.getInstance(document.getElementById('reviewModal')).hide();
                this.loadMyBookings(); // Refresh bookings
            } else {
                this.showAlert(data.message || 'Failed to submit review', 'error');
            }
        } catch (error) {
            console.error('Review submission error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    // Profile management
    async loadProfileManagement() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (response.ok) {
                this.renderProfileContent(data.data || data.user || data);
                this.showSection('profile-section');
            } else {
                console.error('API Error:', data);
                this.showAlert(data.message || 'Error loading profile', 'error');
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    renderProfileContent(user) {
        let profileSection = document.getElementById('profile-section');
        if (!profileSection) {
            profileSection = document.createElement('div');
            profileSection.id = 'profile-section';
            profileSection.className = 'content-section';
            profileSection.style.display = 'none';
            document.querySelector('main').appendChild(profileSection);
        }

        profileSection.innerHTML = `
            <div class="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-3 border-bottom">
                <h1 class="h2">Profile Management</h1>
            </div>

            <div class="row">
                <div class="col-lg-8">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Personal Information</h5>
                        </div>
                        <div class="card-body">
                            <form id="profileForm" onsubmit="userDashboard.updateProfile(event)">
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">First Name</label>
                                        <input type="text" class="form-control" name="firstName" value="${user.firstName || ''}" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">Last Name</label>
                                        <input type="text" class="form-control" name="lastName" value="${user.lastName || ''}" required>
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">Email</label>
                                        <input type="email" class="form-control" name="email" value="${user.email || ''}" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">Phone</label>
                                        <input type="tel" class="form-control" name="phone" value="${user.phone || ''}" required>
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-12 mb-3">
                                        <label class="form-label">Street Address</label>
                                        <input type="text" class="form-control" name="address.street" value="${user.address?.street || ''}">
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">City</label>
                                        <input type="text" class="form-control" name="address.city" value="${user.address?.city || ''}">
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">State</label>
                                        <input type="text" class="form-control" name="address.state" value="${user.address?.state || ''}">
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">ZIP Code</label>
                                        <input type="text" class="form-control" name="address.zipCode" value="${user.address?.zipCode || ''}">
                                    </div>
                                </div>
                                <button type="submit" class="btn btn-primary">Update Profile</button>
                            </form>
                        </div>
                    </div>
                </div>
                <div class="col-lg-4">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Account Settings</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-grid gap-2">
                                <button class="btn btn-outline-primary" onclick="userDashboard.showChangePasswordModal()">
                                    <i class="fas fa-key me-2"></i>Change Password
                                </button>
                                <button class="btn btn-outline-danger">
                                    <i class="fas fa-trash me-2"></i>Delete Account
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async updateProfile(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        const profileData = {};

        // Handle nested address object
        profileData.address = {};
        for (let [key, value] of formData.entries()) {
            if (key.startsWith('address.')) {
                const addressKey = key.replace('address.', '');
                profileData.address[addressKey] = value;
            } else {
                profileData[key] = value;
            }
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(profileData)
            });

            const data = await response.json();

            if (response.ok) {
                this.showAlert('Profile updated successfully!', 'success');
                // Update user info in memory
                this.app.user = { ...this.app.user, ...data.user };
                this.updateUserInfo();
            } else {
                this.showAlert(data.message || 'Error updating profile', 'error');
            }
        } catch (error) {
            console.error('Error updating profile:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    showProfileModal(user) {
        const existingModal = document.getElementById('profileModal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'profileModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Profile Management</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="profileForm">
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label class="form-label">First Name</label>
                                    <input type="text" class="form-control" name="firstName" value="${user.firstName || ''}" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label">Last Name</label>
                                    <input type="text" class="form-control" name="lastName" value="${user.lastName || ''}" required>
                                </div>
                            </div>

                            <div class="mb-3">
                                <label class="form-label">Email</label>
                                <input type="email" class="form-control" name="email" value="${user.email}" required>
                            </div>

                            <div class="mb-3">
                                <label class="form-label">Phone</label>
                                <input type="tel" class="form-control" name="phone" value="${user.phone || ''}">
                            </div>

                            <div class="mb-3">
                                <label class="form-label">Address</label>
                                <textarea class="form-control" name="address" rows="3">${user.address || ''}</textarea>
                            </div>

                            <div class="mb-3">
                                <label class="form-label">Bio</label>
                                <textarea class="form-control" name="bio" rows="3" placeholder="Tell us about yourself...">${user.bio || ''}</textarea>
                            </div>

                            <hr>
                            
                            <h6>Change Password</h6>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label class="form-label">New Password</label>
                                    <input type="password" class="form-control" name="newPassword" placeholder="Leave blank to keep current">
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label">Confirm Password</label>
                                    <input type="password" class="form-control" name="confirmPassword" placeholder="Confirm new password">
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="userDashboard.updateProfile()">
                            <i class="fas fa-save me-2"></i>Save Changes
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }

    async updateProfile() {
        const form = document.getElementById('profileForm');
        const formData = new FormData(form);
        
        // Validate password confirmation
        const newPassword = formData.get('newPassword');
        const confirmPassword = formData.get('confirmPassword');
        
        if (newPassword && newPassword !== confirmPassword) {
            this.showAlert('Passwords do not match', 'error');
            return;
        }

        try {
            const response = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(Object.fromEntries(formData))
            });

            const data = await response.json();

            if (response.ok) {
                this.showAlert('Profile updated successfully!', 'success');
                bootstrap.Modal.getInstance(document.getElementById('profileModal')).hide();
                this.loadDashboardData(); // Refresh dashboard
            } else {
                this.showAlert(data.message || 'Failed to update profile', 'error');
            }
        } catch (error) {
            console.error('Profile update error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        }
    }

    // Utility method for stars rendering
    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 !== 0;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        return `
            ${'<i class="fas fa-star text-warning"></i>'.repeat(fullStars)}
            ${hasHalfStar ? '<i class="fas fa-star-half-alt text-warning"></i>' : ''}
            ${'<i class="far fa-star text-warning"></i>'.repeat(emptyStars)}
        `;
    }

    // Alert utility
    showAlert(message, type = 'info') {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
        alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    toggleSidebar() {
        const sidebar = document.querySelector('.sidebar');
        sidebar.classList.toggle('collapsed');
    }

    showSection(sectionId) {
        // Hide all content sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.style.display = 'none';
        });
        
        // Show the selected section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.style.display = 'block';
        }
        
        // Update sidebar active state
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
    }

    showAlert(message, type = 'info') {
        // Remove existing alerts
        const existingAlert = document.querySelector('.custom-alert');
        if (existingAlert) {
            existingAlert.remove();
        }

        // Create new alert
        const alert = document.createElement('div');
        alert.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show custom-alert`;
        alert.style.position = 'fixed';
        alert.style.top = '20px';
        alert.style.right = '20px';
        alert.style.zIndex = '9999';
        alert.style.minWidth = '300px';
        
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(alert);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
        
        let stars = '';
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="fas fa-star text-warning"></i>';
        }
        if (hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt text-warning"></i>';
        }
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="far fa-star text-warning"></i>';
        }
        
        return stars;
    }

    filterBookings() {
        const filter = document.getElementById('bookingStatusFilter').value;
        const bookingCards = document.querySelectorAll('.booking-card');
        
        bookingCards.forEach(card => {
            const badge = card.querySelector('.badge');
            const status = badge ? badge.textContent.toLowerCase() : '';
            
            if (!filter || status.includes(filter)) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    }

    editReview(reviewId) {
        console.log('Edit review:', reviewId);
        this.showAlert('Review editing will be implemented soon!', 'info');
    }

    showChangePasswordModal() {
        // Show the actual change password modal instead of alert
        const changePasswordModal = document.getElementById('changePasswordModal');
        if (changePasswordModal && window.bootstrap) {
            const modalInstance = window.bootstrap.Modal.getOrCreateInstance(changePasswordModal);
            const changePasswordForm = document.getElementById('changePasswordForm');
            const changePasswordFeedback = document.getElementById('changePasswordFeedback');
            if (changePasswordForm) changePasswordForm.reset();
            if (changePasswordFeedback) changePasswordFeedback.style.display = 'none';
            modalInstance.show();
        } else {
            this.showAlert('Change password modal not found!', 'error');
        }
    }

    getStatusInfo(status) {
        const statusMap = {
            'pending': {
                label: 'Pending Provider',
                badgeClass: 'bg-warning text-dark',
                description: 'Waiting for a service provider to accept your request'
            },
            'confirmed': {
                label: 'Confirmed',
                badgeClass: 'bg-info text-white',
                description: 'Provider has confirmed and will contact you soon'
            },
            'ongoing': {
                label: 'In Progress',
                badgeClass: 'bg-primary text-white',
                description: 'Service is currently being performed'
            },
            'completed': {
                label: 'Completed',
                badgeClass: 'bg-success text-white',
                description: 'Service has been completed successfully'
            },
            'cancelled': {
                label: 'Cancelled',
                badgeClass: 'bg-danger text-white',
                description: 'This booking has been cancelled'
            },
            'rejected': {
                label: 'Rejected',
                badgeClass: 'bg-secondary text-white',
                description: 'No provider available for this request'
            }
        };
        
        return statusMap[status] || {
            label: status || 'Unknown',
            badgeClass: 'bg-secondary text-white',
            description: 'Status unknown'
        };
    }


    contactProvider(providerId) {
        this.showAlert('Provider contact feature will be implemented soon!', 'info');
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

    viewBookingDetails(bookingId) {
        // Implement booking details view
        console.log('View booking details:', bookingId);
    }
}

// Global helper functions for HTML onclick handlers
function showDashboard() {
    // Simply reload the dashboard data
    if (userDashboard) {
        userDashboard.loadDashboardData();
    }
}

// Initialize user dashboard when DOM is ready
let userDashboard;

document.addEventListener('DOMContentLoaded', function() {
    // Setup Update Profile button
    const updateProfileBtn = document.querySelector('.btn-outline-success, .btn-update-profile');
    if (updateProfileBtn) {
        updateProfileBtn.addEventListener('click', async function() {
            // Show profile section
            document.getElementById('dashboard-section').classList.add('d-none');
            document.getElementById('profile-section').classList.remove('d-none');
            // Fetch latest user profile from backend
            const token = localStorage.getItem('token');
            try {
                const response = await fetch('/api/user/profile', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    const user = data.user || {};
                    document.getElementById('profileFirstName').value = user.firstName || '';
                    document.getElementById('profileLastName').value = user.lastName || '';
                    document.getElementById('profileEmail').value = user.email || '';
                    document.getElementById('profilePhone').value = user.phone || '';
                    document.getElementById('profileStreet').value = (user.address && user.address.street) || '';
                    document.getElementById('profileCity').value = (user.address && user.address.city) || '';
                    document.getElementById('profileState').value = (user.address && user.address.state) || '';
                    document.getElementById('profileZip').value = (user.address && user.address.zipCode) || '';
                } else {
                    console.error('Failed to fetch user profile');
                }
            } catch (err) {
                console.error('Error fetching user profile:', err);
            }
        });
    }

    // Handle profile form submission
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const firstName = document.getElementById('profileFirstName').value.trim();
            const lastName = document.getElementById('profileLastName').value.trim();
            const email = document.getElementById('profileEmail').value.trim();
            const phone = document.getElementById('profilePhone').value.trim();
            const street = document.getElementById('profileStreet').value.trim();
            const city = document.getElementById('profileCity').value.trim();
            const state = document.getElementById('profileState').value.trim();
            const zipCode = document.getElementById('profileZip').value.trim();
            const token = localStorage.getItem('token');
            const body = {
                firstName, lastName, email, phone,
                address: { street, city, state, zipCode }
            };
            try {
                const response = await fetch('/api/user/profile', {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(body)
                });
                if (response.ok) {
                    const data = await response.json();
                    alert('Profile updated successfully!');
                    // Update local user data
                    localStorage.setItem('user', JSON.stringify(data.user));
                    // Optionally update UI
                    document.getElementById('dashboardUserName').textContent = `${firstName} ${lastName}`;
                    // Show dashboard again
                    document.getElementById('profile-section').classList.add('d-none');
                    document.getElementById('dashboard-section').classList.remove('d-none');
                } else {
                    const errorText = await response.text();
                    alert('Failed to update profile: ' + errorText);
                }
            } catch (err) {
                alert('Error updating profile: ' + err);
            }
        });
    }
    console.log('🚀 DOM loaded, initializing UserDashboard...');
    userDashboard = new UserDashboard();
    window.userDashboard = userDashboard;
    console.log('✅ UserDashboard initialized and made global');

    // Auto-show profile section if URL has ?profile=1 or #profile
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('profile') === '1' || window.location.hash === '#profile') {
        setTimeout(() => {
            const profileSection = document.getElementById('profile-section');
            if (profileSection) {
                profileSection.classList.remove('d-none');
                profileSection.scrollIntoView({ behavior: 'smooth' });
                // Prefill profile form with user data
                const user = window.userDashboard?.app?.user || JSON.parse(localStorage.getItem('user') || '{}');
                if (user) {
                    document.getElementById('profileFirstName').value = user.firstName || '';
                    document.getElementById('profileLastName').value = user.lastName || '';
                    document.getElementById('profileEmail').value = user.email || '';
                    document.getElementById('profilePhone').value = user.phone || '';
                    document.getElementById('profileStreet').value = user.address?.street || '';
                    document.getElementById('profileCity').value = user.address?.city || '';
                    document.getElementById('profileState').value = user.address?.state || '';
                    document.getElementById('profileZip').value = user.address?.zipCode || '';
                }
            }
        }, 200);
    }
});

// Global test function
window.testFindServices = function() {
    console.log('🧪 Testing Find Services...');
    if (window.userDashboard) {
        window.userDashboard.loadFindServices();
    } else {
        console.error('❌ userDashboard not found');
    }
};

// Change Password Modal logic
window.addEventListener('DOMContentLoaded', function() {
    const changePasswordBtn = document.getElementById('changePasswordBtn');
    const changePasswordModal = document.getElementById('changePasswordModal');
    const changePasswordForm = document.getElementById('changePasswordForm');
    const changePasswordFeedback = document.getElementById('changePasswordFeedback');
    if (changePasswordBtn && changePasswordModal && window.bootstrap) {
        changePasswordBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const modalInstance = window.bootstrap.Modal.getOrCreateInstance(changePasswordModal);
            changePasswordForm.reset();
            changePasswordFeedback.style.display = 'none';
            modalInstance.show();
        });
    }
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            changePasswordFeedback.style.display = 'none';
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmNewPassword = document.getElementById('confirmNewPassword').value;
            if (newPassword !== confirmNewPassword) {
                changePasswordFeedback.textContent = 'New passwords do not match.';
                changePasswordFeedback.style.display = 'block';
                return;
            }
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('/api/auth/change-password', {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ currentPassword, newPassword })
                });
                const result = await response.json();
                if (response.ok && result.success) {
                    changePasswordFeedback.textContent = 'Password changed successfully!';
                    changePasswordFeedback.classList.remove('text-danger');
                    changePasswordFeedback.classList.add('text-success');
                    changePasswordFeedback.style.display = 'block';
                    setTimeout(() => {
                        window.bootstrap.Modal.getOrCreateInstance(changePasswordModal).hide();
                    }, 1200);
                } else {
                    changePasswordFeedback.textContent = result.message || 'Failed to change password.';
                    changePasswordFeedback.classList.remove('text-success');
                    changePasswordFeedback.classList.add('text-danger');
                    changePasswordFeedback.style.display = 'block';
                }
            } catch (err) {
                changePasswordFeedback.textContent = 'Error: ' + err;
                changePasswordFeedback.classList.remove('text-success');
                changePasswordFeedback.classList.add('text-danger');
                changePasswordFeedback.style.display = 'block';
            }
        });
    }
});

// Test function for My Bookings modal
window.testMyBookingsModal = function() {
// Event delegation for Delete Account button
// Bulletproof event delegation for Delete Account button
document.body.addEventListener('click', async function(e) {
    const btn = e.target.closest('.btn-delete-account');
    if (btn) {
        console.log('🚨 Delete Account button clicked (body delegation)');
        if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/api/user/profile', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (response.ok) {
                alert('Your account has been deleted.');
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
            } else {
                alert('Failed to delete account. Please try again.');
            }
        } catch (err) {
            alert('Error deleting account: ' + err);
        }
    }
});
    console.log('🧪 Testing My Bookings Modal...');
    const contentElement = document.getElementById('myBookingsContent');
    if (contentElement) {
        contentElement.innerHTML = `
            <div class="alert alert-success">
                <h4>🧪 TEST SUCCESS!</h4>
                <p>This is a test message to verify the modal content area is accessible.</p>
                <p>Current timestamp: ${new Date().toLocaleString()}</p>
                <p>Element exists and can be modified!</p>
            </div>
        `;
        console.log('✅ Test content inserted successfully!');
    } else {
        console.error('❌ Could not find myBookingsContent element');
    }
};