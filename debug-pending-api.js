// Debug script to test provider dashboard API calls
console.log('🔧 Debug: Testing provider API authentication and pending requests...');

// Check if user is logged in
const user = JSON.parse(localStorage.getItem('user') || '{}');
const token = localStorage.getItem('token');

console.log('👤 Current user:', user);
console.log('🔐 Token exists:', !!token);

if (token && user._id) {
    console.log('✅ User is authenticated');
    
    // Test the pending requests API call
    fetch('/api/providers/bookings?status=pending&limit=4', {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        console.log('📡 API Response status:', response.status);
        return response.json();
    })
    .then(data => {
        console.log('📋 API Response data:', data);
        
        if (data.success && data.bookings) {
            console.log(`✅ Found ${data.bookings.length} pending requests`);
            
            const unassignedPending = data.bookings.filter(booking => 
                booking.status === 'pending' && !booking.provider
            );
            
            console.log(`🎯 Unassigned pending requests: ${unassignedPending.length}`);
            
            if (unassignedPending.length > 0) {
                console.log('📝 Pending requests details:');
                unassignedPending.forEach((booking, index) => {
                    console.log(`${index + 1}. ${booking.service?.name} - ${booking.customer?.firstName} ${booking.customer?.lastName} - $${booking.pricing?.totalAmount}`);
                });
            } else {
                console.log('❌ No unassigned pending requests found');
            }
        } else {
            console.log('❌ API call failed or no bookings returned');
        }
    })
    .catch(error => {
        console.error('❌ API Error:', error);
    });
} else {
    console.log('❌ User not authenticated');
}