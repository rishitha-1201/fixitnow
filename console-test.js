// Console script to test grid layout in provider dashboard
// Run this in browser console after logging into provider dashboard

console.log('🎯 Testing Provider Dashboard Grid Layout');

// Sample data for testing
const testBookings = [
    {
        _id: '670b505a46b0c139c5df0b6b',
        service: { name: 'Plumbing Service' },
        customer: { firstName: 'john', lastName: 'doe' },
        scheduledDate: new Date('2025-10-13'),
        pricing: { totalAmount: 100 },
        status: 'confirmed'
    },
    {
        _id: '670b505a46b0c139c5df0b6c',
        service: { name: 'Electrical Service' },
        customer: { firstName: 'Sarah', lastName: 'Johnson' },
        scheduledDate: new Date('2025-10-14'),
        pricing: { totalAmount: 100 },
        status: 'confirmed'
    },
    {
        _id: '670b505a46b0c139c5df0b6d',
        service: { name: 'Service Repair' },
        customer: { firstName: 'john', lastName: 'doe' },
        scheduledDate: new Date('2025-10-15'),
        pricing: { totalAmount: 85 },
        status: 'confirmed'
    },
    {
        _id: '670b505a46b0c139c5df0b6e',
        service: { name: 'Service Repair' },
        customer: { firstName: 'john', lastName: 'doe' },
        scheduledDate: new Date('2025-10-16'),
        pricing: { totalAmount: 70 },
        status: 'confirmed'
    }
];

// Function to render grid layout
function renderTestGrid() {
    console.log('🎨 Rendering test grid layout...');
    
    // Find the container
    const container = document.getElementById('dashboardAssignedBookings');
    if (!container) {
        console.error('❌ Container dashboardAssignedBookings not found');
        return;
    }

    // Generate the grid HTML
    const bookingsHTML = testBookings.map(booking => {
        const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
        const serviceName = booking.service?.name || 'Service';
        const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
        const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
        
        return `
            <div class="col-lg-3 col-md-4 col-sm-6 col-12 mb-4">
                <div class="card border-success shadow-sm h-100" style="min-height: 200px; max-width: 100%;">
                    <div class="card-body d-flex flex-column p-3">
                        <div class="mb-2">
                            <h6 class="card-title mb-2" style="font-size: 0.9rem; line-height: 1.2; height: 2.4em; overflow: hidden;" title="${serviceName}">${serviceName}</h6>
                            <span class="badge bg-success" style="font-size: 0.75rem;">CONFIRMED</span>
                        </div>
                        <div class="mb-3 flex-grow-1">
                            <div class="d-flex align-items-center mb-1">
                                <i class="fas fa-user text-muted me-2" style="width: 12px;"></i>
                                <span class="text-muted" style="font-size: 0.8rem;">${customerName}</span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-calendar text-muted me-2" style="width: 12px;"></i>
                                <span class="text-muted" style="font-size: 0.8rem;">${scheduledDate}</span>
                            </div>
                        </div>
                        <div class="mt-auto pt-2 border-top">
                            <div class="d-flex justify-content-between align-items-center">
                                <h5 class="text-success mb-0 fw-bold" style="font-size: 1.1rem;">$${amount}</h5>
                                <button class="btn btn-success btn-sm" style="font-size: 0.75rem; padding: 0.25rem 0.75rem;">Complete</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Apply the grid layout
    container.innerHTML = `
        <div class="container-fluid">
            <div class="row g-4">
                ${bookingsHTML}
            </div>
        </div>
    `;

    console.log('✅ Grid layout applied successfully!');
}

// Function to test with real data
async function testWithRealData() {
    console.log('🔄 Testing with real booking data...');
    
    const token = localStorage.getItem('token');
    if (!token) {
        console.log('❌ No token found. Please login first.');
        return;
    }

    try {
        const response = await fetch('/api/providers/bookings?status=confirmed', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const data = await response.json();
            console.log('✅ Real bookings loaded:', data.bookings?.length || 0);
            
            if (data.bookings && data.bookings.length > 0) {
                // Use the forceRenderAssignedBookings function if available
                if (window.providerDashboard && window.providerDashboard.forceRenderAssignedBookings) {
                    console.log('🎯 Using forceRenderAssignedBookings function');
                    window.providerDashboard.forceRenderAssignedBookings(data.bookings);
                } else {
                    console.log('🎯 Using manual render');
                    renderWithRealData(data.bookings);
                }
            } else {
                console.log('📝 No real bookings found, using test data');
                renderTestGrid();
            }
        } else {
            console.error('❌ Failed to load bookings:', response.status);
            renderTestGrid();
        }
    } catch (error) {
        console.error('❌ Error loading bookings:', error);
        renderTestGrid();
    }
}

function renderWithRealData(bookings) {
    const container = document.getElementById('dashboardAssignedBookings');
    if (!container) return;

    const bookingsHTML = bookings.map(booking => {
        const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || 'Customer';
        const serviceName = booking.service?.name || 'Service';
        const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
        const scheduledDate = new Date(booking.scheduledDate).toLocaleDateString();
        
        return `
            <div class="col-lg-3 col-md-4 col-sm-6 col-12 mb-4">
                <div class="card border-success shadow-sm h-100" style="min-height: 200px; max-width: 100%;">
                    <div class="card-body d-flex flex-column p-3">
                        <div class="mb-2">
                            <h6 class="card-title mb-2" style="font-size: 0.9rem; line-height: 1.2; height: 2.4em; overflow: hidden;" title="${serviceName}">${serviceName}</h6>
                            <span class="badge bg-success" style="font-size: 0.75rem;">CONFIRMED</span>
                        </div>
                        <div class="mb-3 flex-grow-1">
                            <div class="d-flex align-items-center mb-1">
                                <i class="fas fa-user text-muted me-2" style="width: 12px;"></i>
                                <span class="text-muted" style="font-size: 0.8rem;">${customerName}</span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-calendar text-muted me-2" style="width: 12px;"></i>
                                <span class="text-muted" style="font-size: 0.8rem;">${scheduledDate}</span>
                            </div>
                        </div>
                        <div class="mt-auto pt-2 border-top">
                            <div class="d-flex justify-content-between align-items-center">
                                <h5 class="text-success mb-0 fw-bold" style="font-size: 1.1rem;">$${amount}</h5>
                                <button class="btn btn-success btn-sm" style="font-size: 0.75rem; padding: 0.25rem 0.75rem;">Complete</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="container-fluid">
            <div class="row g-4">
                ${bookingsHTML}
            </div>
        </div>
    `;
}

// Instructions
console.log(`
🎯 Provider Dashboard Grid Test Script Loaded!

Available commands:
1. renderTestGrid() - Shows grid with sample data
2. testWithRealData() - Loads real bookings from API and displays in grid
3. window.providerDashboard.forceRenderAssignedBookings() - If logged in

Steps:
1. Make sure you're logged in as provider (john.provider@fixitnow.com / password123)
2. Run: testWithRealData()
3. Or run: renderTestGrid() for demo

🚀 Ready to test!
`);

// Auto-run test if provider dashboard is available
if (window.providerDashboard) {
    console.log('✅ Provider dashboard detected, running auto-test...');
    setTimeout(() => {
        testWithRealData();
    }, 1000);
} else {
    console.log('⏳ Waiting for provider dashboard to load...');
    setTimeout(() => {
        if (window.providerDashboard) {
            testWithRealData();
        } else {
            console.log('📝 Provider dashboard not detected, you can run renderTestGrid() manually');
        }
    }, 3000);
}