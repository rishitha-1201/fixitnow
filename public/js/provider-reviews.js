const reviewsTableBody = document.querySelector('#reviewsTable tbody');

function renderReviews(reviews) {
    reviewsTableBody.innerHTML = '';
    if (reviews.length === 0) {
        reviewsTableBody.innerHTML = `<tr><td colspan='5' style='color:red;'>No reviews found</td></tr>`;
        return;
    }
    reviews.forEach(review => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${review.customer?.firstName || ''} ${review.customer?.lastName || ''}</td>
            <td>${review.service?.name || ''}</td>
            <td class="rating">${review.rating?.overall || review.rating || ''}</td>
            <td>${review.review?.comment || review.comment || review.text || ''}</td>
            <td>${review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}</td>
        `;
        reviewsTableBody.appendChild(row);
    });
}

async function fetchReviews() {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/providers/reviews', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!res.ok) {
            const errorText = await res.text();
            reviewsTableBody.innerHTML = `<tr><td colspan='5' style='color:red;'>Error loading reviews: ${res.status} ${errorText}</td></tr>`;
            return;
        }
        const data = await res.json();
        renderReviews(data.reviews || []);
    } catch (err) {
        reviewsTableBody.innerHTML = `<tr><td colspan='5' style='color:red;'>Error loading reviews</td></tr>`;
    }
}

fetchReviews();
setInterval(fetchReviews, 10000);
