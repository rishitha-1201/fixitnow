// Paste this in browser console to force refresh the grid layout
console.log('🔄 Forcing grid refresh...');

// Clear existing content first
const container = document.getElementById('dashboardAssignedBookings');
if (container) {
    container.innerHTML = '<div class="text-center py-4"><i class="fas fa-spinner fa-spin"></i> Refreshing...</div>';
}

// Force reload after 1 second
setTimeout(() => {
    if (window.providerDashboard && window.providerDashboard.loadAssignedBookings) {
        console.log('🎯 Reloading assigned bookings...');
        window.providerDashboard.loadAssignedBookings();
    } else {
        console.log('⚠️ Provider dashboard not found');
    }
}, 1000);

console.log('✅ Grid refresh initiated');