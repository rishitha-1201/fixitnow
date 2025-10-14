// Quick fix to show all bookings in grid format
// Run this in browser console

console.log('🚀 QUICK FIX: Forcing bookings display');

const token = localStorage.getItem('token');
if (!token) {
    alert('Please login first');
} else {
    fetch('/api/providers/bookings?status=confirmed', {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        console.log('📊 Got bookings:', data.bookings?.length || 0);
        
        if (data.bookings && data.bookings.length > 0) {
            // Force the bookings to display
            const container = document.getElementById('dashboardAssignedBookings');
            if (container) {
                // Take all bookings and render them
                const allBookings = data.bookings.slice(0, 12); // Show up to 12 for demo
                
                const bookingsHTML = allBookings.map(booking => {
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
                                        <span class="badge bg-success" style="font-size: 0.7rem; padding: 0.2rem 0.5rem;">${booking.status.toUpperCase()}</span>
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

                alert(`✅ Successfully displayed ${allBookings.length} bookings in grid format!`);
                console.log('🎉 Bookings grid applied successfully');
            } else {
                alert('❌ Container not found');
            }
        } else {
            alert('📭 No bookings found');
        }
    })
    .catch(error => {
        console.error('❌ Error:', error);
        alert('❌ Error loading bookings: ' + error.message);
    });
}