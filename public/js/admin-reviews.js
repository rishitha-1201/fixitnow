document.addEventListener('DOMContentLoaded', async function() {
    const container = document.getElementById('reviewsTableContainer');
    try {
        const response = await fetch('/api/admin/reviews/all', {
            headers: {
                'Authorization': 'Bearer ' + (localStorage.getItem('token') || '')
            }
        });
        const result = await response.json();
        if (response.ok && result.success && Array.isArray(result.reviews)) {
            if (result.reviews.length === 0) {
                container.innerHTML = '<p class="text-muted">No reviews found.</p>';
                return;
            }
            let html = '<table class="table table-bordered table-striped">';
            html += '<thead><tr><th>Date</th><th>Reviewer</th><th>Provider</th><th>Service</th><th>Rating</th><th>Review</th></tr></thead><tbody>';
            result.reviews.forEach(r => {
                html += `<tr>
                    <td>${r.date}</td>
                    <td>${r.reviewer}</td>
                    <td>${r.provider}</td>
                    <td>${r.service}</td>
                    <td>${r.rating}</td>
                    <td>${r.text}</td>
                </tr>`;
            });
            html += '</tbody></table>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p class="text-danger">Failed to load reviews.</p>';
        }
    } catch (err) {
        container.innerHTML = '<p class="text-danger">Error loading reviews.</p>';
        console.error('Error fetching reviews:', err);
    }
});
