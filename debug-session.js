// Debug current session
console.log('🔐 Token:', localStorage.getItem('token'));
console.log('👤 User:', JSON.parse(localStorage.getItem('user') || '{}'));

// Decode JWT token to see user ID
const token = localStorage.getItem('token');
if (token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('🔑 JWT Payload:', payload);
        console.log('🆔 User ID from JWT:', payload.userId || payload.id);
    } catch (e) {
        console.error('❌ Error decoding JWT:', e);
    }
}