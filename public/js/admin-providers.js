// admin-providers.js
// Loads and displays all providers for the admin providers page

window.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('usersTableContainer');
    container.innerHTML = '<div class="text-center">Loading providers...</div>';

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/providers?limit=1000&page=1', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const result = await response.json();
        if (!response.ok) {
            container.innerHTML = `<div class="alert alert-danger">${result.message || 'Error loading providers.'}</div>`;
            return;
        }
        if (result && Array.isArray(result.providers)) {
            const providers = result.providers;
            let html = '<table class="table table-hover"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Joined</th></tr></thead><tbody>';
            providers.forEach(p => {
                html += `<tr><td>${p.name || p.firstName + ' ' + p.lastName || 'Provider'}</td><td>${p.email}</td><td>${p.status || 'active'}</td><td>${p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ''}</td></tr>`;
            });
            html += '</tbody></table>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<div class="alert alert-danger">No providers found.</div>';
        }
    } catch (err) {
        container.innerHTML = `<div class="alert alert-danger">${err.message || 'Error loading providers.'}</div>`;
    }
});
