// Simple test to verify provider pending requests functionality
// Run this in browser console on the provider dashboard page

console.log('🔧 Testing Provider Dashboard Pending Requests...');

// Check if provider dashboard object exists
if (typeof providerDashboard !== 'undefined') {
    console.log('✅ providerDashboard object found');
    
    // Check if our function exists
    if (typeof providerDashboard.loadRecentPendingRequests === 'function') {
        console.log('✅ loadRecentPendingRequests function exists');
        
        // Test calling it directly
        providerDashboard.loadRecentPendingRequests()
            .then(() => {
                console.log('✅ loadRecentPendingRequests completed');
            })
            .catch(error => {
                console.error('❌ loadRecentPendingRequests error:', error);
            });
    } else {
        console.error('❌ loadRecentPendingRequests function not found');
        console.log('Available methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(providerDashboard)));
    }
} else {
    console.error('❌ providerDashboard object not found');
}

// Also check basic auth
const user = JSON.parse(localStorage.getItem('user') || '{}');
const token = localStorage.getItem('token');
console.log('👤 User:', user);
console.log('🔐 Token exists:', !!token);