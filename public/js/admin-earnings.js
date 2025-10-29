document.addEventListener('DOMContentLoaded', async function() {
    const container = document.getElementById('earningsTableContainer');
    try {
        const response = await fetch('/api/admin/earnings/daywise', {
            headers: {
                'Authorization': 'Bearer ' + (localStorage.getItem('token') || '')
            }
        });
        const result = await response.json();
        if (response.ok && result.success && Array.isArray(result.earnings)) {
            if (result.earnings.length === 0) {
                container.innerHTML = '<p class="text-muted">No earnings data available.</p>';
                return;
            }
            let html = '<table class="table table-bordered table-striped">';
            html += '<thead><tr><th>Date</th><th>Total Earnings</th></tr></thead><tbody>';
            result.earnings.forEach(day => {
                html += `<tr><td>${day.date}</td><td>${day.total.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</td></tr>`;
            });
            html += '</tbody></table>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p class="text-danger">Failed to load earnings data.</p>';
        }
    } catch (err) {
        container.innerHTML = '<p class="text-danger">Error loading earnings data.</p>';
        console.error('Error fetching earnings:', err);
    }
});
