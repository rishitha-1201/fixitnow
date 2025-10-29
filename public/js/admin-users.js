// admin-users.js
// Loads and displays all users for the admin users page

window.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('usersTableContainer');
    container.innerHTML = '<div class="text-center">Loading users...</div>';
    try {
        const token = localStorage.getItem('token');
    const response = await fetch('/api/admin/users?limit=1000&page=1&role=all', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const result = await response.json();
        if (result && Array.isArray(result.users)) {
            const users = result.users.filter(u => u.role === 'user');
            let html = '<table class="table table-hover"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th></tr></thead><tbody>';
            users.forEach(u => {
                html += `<tr>
                    <td>${u.name || u.firstName + ' ' + u.lastName || 'User'}</td>
                    <td>${u.email}</td>
                    <td>${u.role}</td>
                    <td>${u.status || 'active'}</td>
                    <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}</td>
                    <td><button class="btn btn-outline-primary btn-sm" onclick="showUserDetails('${u._id}')">Details</button></td>
                </tr>`;
            });
            html += '</tbody></table>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<div class="alert alert-danger">No users found.</div>';
        }
        window.showUserDetails = async function(userId) {
            const token = localStorage.getItem('token');
            const modalBody = document.getElementById('userDetailsModalBody');
            modalBody.innerHTML = '<div class="text-center">Loading...</div>';
            const response = await fetch(`/api/admin/users/${userId}`, {
                headers: { 'Authorization': 'Bearer ' + token }
            });
            const result = await response.json();
            if (result.success && result.user) {
                let html = `<h4>${result.user.name || result.user.firstName + ' ' + result.user.lastName || 'User'}</h4>`;
                html += `<p><strong>Email:</strong> ${result.user.email}</p>`;
                html += `<p><strong>Role:</strong> ${result.user.role}</p>`;
                html += `<p><strong>Joined:</strong> ${result.user.createdAt ? new Date(result.user.createdAt).toLocaleDateString() : ''}</p>`;
                html += `<hr><h5>Booking History</h5>`;
                if (result.bookings && result.bookings.length > 0) {
                    html += `<table class="table table-sm"><thead><tr><th>Date</th><th>Service</th><th>Provider</th><th>Status</th></tr></thead><tbody>`;
                    result.bookings.forEach(b => {
                        html += `<tr>
                            <td>${b.createdAt ? new Date(b.createdAt).toLocaleDateString() : ''}</td>
                            <td>${b.service ? b.service.name : ''}</td>
                            <td>${b.provider ? b.provider.firstName + ' ' + b.provider.lastName : ''}</td>
                            <td>${b.status}</td>
                        </tr>`;
                    });
                    html += '</tbody></table>';
                } else {
                    html += '<p>No bookings found.</p>';
                }
                modalBody.innerHTML = html;
            } else {
                modalBody.innerHTML = '<div class="alert alert-danger">Failed to load user details.</div>';
            }
            const modal = new bootstrap.Modal(document.getElementById('userDetailsModal'));
            modal.show();
        }
    } catch (err) {
        container.innerHTML = '<div class="alert alert-danger">Error loading users.</div>';
    }
});
