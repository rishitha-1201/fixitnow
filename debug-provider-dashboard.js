// Quick debugging script to check user data and bookings
console.log('🔍 Debugging FixItNow Provider Dashboard Issues');

// Check localStorage
const token = localStorage.getItem('token');
const userStr = localStorage.getItem('user');
const user = userStr ? JSON.parse(userStr) : null;

console.log('🔐 Token exists:', !!token);
if (token) {
    try {
        const tokenParts = token.split('.');
        const payload = JSON.parse(atob(tokenParts[1]));
        console.log('🔐 JWT Payload:', payload);
    } catch (e) {
        console.error('❌ Could not decode token:', e);
    }
}

console.log('👤 User object:', user);
console.log('👤 User keys:', user ? Object.keys(user) : 'No user');
console.log('👤 User._id:', user?._id);
console.log('👤 User.id:', user?.id);

// Test API call to get bookings
if (token) {
    fetch('/api/providers/bookings', {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        console.log('📋 API Response:', data);
        if (data.bookings) {
            console.log('📋 Total bookings:', data.bookings.length);
            data.bookings.forEach((booking, index) => {
                console.log(`📋 Booking ${index + 1}:`, {
                    id: booking._id?.slice(-6),
                    status: booking.status,
                    provider: booking.provider,
                    providerType: typeof booking.provider
                });
            });
        }
    })
    .catch(error => console.error('❌ API Error:', error));
}