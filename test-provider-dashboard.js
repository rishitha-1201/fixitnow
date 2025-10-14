// Quick test to verify provider dashboard functionality
console.log('=== PROVIDER DASHBOARD TEST ===');

// Simulate login and test the loadAssignedBookings function
async function testProviderDashboard() {
    try {
        // Test the token
        const token = localStorage.getItem('token');
        console.log('Token exists:', !!token);
        
        if (!token) {
            console.log('No token found - need to login first');
            return;
        }

        // Test API call
        const response = await fetch('/api/providers/bookings?status=confirmed', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const data = await response.json();
            console.log('API Response:', data);
            console.log('Bookings count:', data.bookings?.length || 0);
            
            // Test if our JavaScript functions exist
            if (window.providerDashboard) {
                console.log('✅ providerDashboard object exists');
                console.log('✅ Available methods:', Object.keys(window.providerDashboard));
                
                // Test force render function
                if (typeof window.providerDashboard.forceRenderAssignedBookings === 'function') {
                    console.log('✅ forceRenderAssignedBookings function exists');
                    window.providerDashboard.forceRenderAssignedBookings(data.bookings || []);
                }
            } else {
                console.log('❌ providerDashboard object not found');
            }
        } else {
            console.log('❌ API call failed:', response.status);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Run test after page loads
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(testProviderDashboard, 2000);
});

// Also run immediately if already loaded
if (document.readyState === 'complete') {
    setTimeout(testProviderDashboard, 1000);
}