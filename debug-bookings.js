// Debug script to check assigned bookings data
// Run this in browser console

console.log('🔍 DEBUGGING ASSIGNED BOOKINGS');

// Check if provider dashboard exists
if (window.providerDashboard) {
    console.log('✅ Provider dashboard found');
    
    // Check if user is logged in
    const token = localStorage.getItem('token');
    console.log('🔐 Token exists:', !!token);
    
    if (token) {
        // Try to get the user info from token
        try {
            const tokenPayload = JSON.parse(atob(token.split('.')[1]));
            console.log('👤 Token payload:', tokenPayload);
            console.log('🆔 User ID from token:', tokenPayload.userId || tokenPayload.id);
        } catch (e) {
            console.error('❌ Error decoding token:', e);
        }
        
        // Make API call to check bookings
        fetch('/api/providers/bookings?status=confirmed', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            console.log('📊 API Response:', data);
            console.log('📋 Total bookings:', data.bookings?.length || 0);
            
            if (data.bookings && data.bookings.length > 0) {
                console.log('✅ Found bookings, forcing display...');
                
                // Force display the bookings
                const container = document.getElementById('dashboardAssignedBookings');
                if (container) {
                    console.log('📍 Container found, rendering bookings...');
                    
                    // Use the first few bookings for testing
                    const testBookings = data.bookings.slice(0, 8);
                    
                    const bookingsHTML = testBookings.map(booking => {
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
                    
                    container.innerHTML = `
                        <div style="width: 100%; overflow: hidden;">
                            <div class="row" style="margin: 0; display: flex; flex-wrap: wrap;">
                                ${bookingsHTML}
                            </div>
                        </div>
                    `;
                    
                    console.log('🎉 Bookings rendered successfully!');
                } else {
                    console.error('❌ Container not found');
                }
            } else {
                console.log('📭 No bookings found in API response');
            }
        })
        .catch(error => {
            console.error('❌ API Error:', error);
        });
    } else {
        console.log('❌ No token found - please login first');
    }
} else {
    console.log('❌ Provider dashboard not found');
}

// Also check the current state
console.log('📍 Current container state:');
const container = document.getElementById('dashboardAssignedBookings');
if (container) {
    console.log('Container innerHTML:', container.innerHTML.substring(0, 200) + '...');
} else {
    console.log('❌ Container dashboardAssignedBookings not found');
}