// user-bookings.js
// Loads and displays all bookings for the logged-in user

window.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('bookingsTableContainer');
    container.innerHTML = '<div class="text-center">Loading bookings...</div>';

    try {
        const userRaw = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        console.log('DEBUG: user in localStorage:', userRaw);
        console.log('DEBUG: token in localStorage:', token);
        let user = {};
        try {
            user = JSON.parse(userRaw || '{}');
        } catch (e) {
            console.error('DEBUG: Error parsing user from localStorage:', e);
        }
        if (!user || typeof user !== 'object') {
            container.innerHTML = '<div class="alert alert-danger">User info missing. Please log in again.</div>';
            return;
        }
        if (!user._id) {
            container.innerHTML = '<div class="alert alert-danger">User ID missing in user object. Please log in again.</div>';
            return;
        }
        if (!token) {
            container.innerHTML = '<div class="alert alert-danger">Token missing. Please log in again.</div>';
            return;
        }
        const response = await fetch(`/api/users/${user._id}/bookings`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const result = await response.json();
        if (!response.ok) {
            container.innerHTML = `<div class="alert alert-danger">${result.message || 'Error loading bookings.'}</div>`;
            return;
        }
        if (result && Array.isArray(result.bookings)) {
            const bookings = result.bookings;
            if (bookings.length === 0) {
                container.innerHTML = '<div class="alert alert-info">No bookings found.</div>';
                return;
            }
            let html = '<table class="table table-hover"><thead><tr><th>Service</th><th>Date</th><th>Status</th><th>Provider</th></tr></thead><tbody>';
            bookings.forEach(b => {
                html += `<tr><td>${b.service?.name || 'Service'}</td><td>${b.createdAt ? new Date(b.createdAt).toLocaleDateString() : ''}</td><td>${b.status || ''}</td><td>${b.provider?.firstName || ''} ${b.provider?.lastName || ''}</td></tr>`;
            });
            html += '</tbody></table>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<div class="alert alert-danger">No bookings found.</div>';
        }
    } catch (err) {
        container.innerHTML = `<div class="alert alert-danger">${err.message || 'Error loading bookings.'}</div>`;
    }
});
