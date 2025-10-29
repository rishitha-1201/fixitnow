// public/js/provider-services.js

const servicesGrid = document.getElementById('servicesGrid');

function renderServices(services) {
    servicesGrid.innerHTML = '';
    services.forEach(booking => {
        // Fix service name and avoid 'undefined'
        const serviceName = booking.serviceName && booking.serviceName !== 'undefined' ? booking.serviceName : (booking.serviceName || 'Service');
        const customerName = booking.customerName && booking.customerName !== 'undefined' ? booking.customerName : 'Customer';
        const completedDate = booking.completedDate || '';
        const price = booking.price || 0;
        const card = document.createElement('div');
        card.className = 'service-card';
        card.innerHTML = `
            <div class="service-title">${serviceName}</div>
            <div class="service-status completed">Completed</div>
            <div class="service-info">
                <span><i class='fas fa-user' style='color:#333;'></i> ${customerName}</span>
                <span><i class='fas fa-calendar-alt' style='color:#333;'></i> ${completedDate}</span>
            </div>
            <div class="service-price" style="color:#388e3c;font-size:1.1rem;font-weight:bold;">$${price}</div>
            <div class="service-completed" style="color:#388e3c;font-size:1rem;font-weight:500;display:flex;align-items:center;gap:6px;margin-top:8px;">
                <i class="fas fa-check-circle" style="color:#388e3c;"></i> Completed
            </div>
        `;
        servicesGrid.appendChild(card);
    });
}

async function fetchServices() {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/providers/bookings?status=completed', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!res.ok) throw new Error('Failed to fetch bookings');
        const data = await res.json();
        // Transform bookings to match UI needs
        const formattedBookings = (data.bookings || []).map(booking => ({
            serviceName: booking.service?.name || 'Service',
            customerName: booking.customer?.firstName ? `${booking.customer.firstName} ${booking.customer.lastName}` : 'Customer',
            completedDate: booking.updatedAt ? new Date(booking.updatedAt).toLocaleDateString() : '',
            price: booking.service?.basePrice || booking.price || 0
        }));
        renderServices(formattedBookings);
    } catch (err) {
        servicesGrid.innerHTML = `<div style='color:red;'>Error loading completed bookings</div>`;
    }
}

// Initial load
fetchServices();
// Auto-refresh every 10 seconds
setInterval(fetchServices, 10000);
