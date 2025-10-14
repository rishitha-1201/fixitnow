// Run this in browser console to debug current user
console.log('=== DEBUGGING CURRENT USER ===');

// Check localStorage
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

console.log('📱 User from localStorage:', user);
console.log('🔐 Token exists:', !!token);

if (token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('🔑 JWT Payload:', payload);
        console.log('🆔 User ID from JWT:', payload.userId || payload.id);
        console.log('🕐 Token expires:', new Date(payload.exp * 1000));
    } catch (e) {
        console.error('❌ Error decoding JWT:', e);
    }
}

// Make API call to check what provider the backend sees
fetch('/api/providers/dashboard', {
    headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    }
})
.then(response => response.json())
.then(data => {
    console.log('🏢 API Response Provider Info:', data.data?.provider);
    console.log('📊 API Response Stats:', data.data?.stats);
})
.catch(error => console.error('❌ API Error:', error));