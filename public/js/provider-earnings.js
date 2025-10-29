// public/js/provider-earnings.js

const earningsTableBody = document.querySelector('#earningsTable tbody');

function renderEarnings(earnings) {
    earningsTableBody.innerHTML = '';
    earnings.forEach(day => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${day.date}</td>
            <td class="amount">$${day.amount}</td>
        `;
        earningsTableBody.appendChild(row);
    });
}

async function fetchEarnings() {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/providers/earnings?groupBy=day', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!res.ok) throw new Error('Failed to fetch earnings');
        const data = await res.json();
        // Transform earnings to match UI needs (use _id and totalEarnings from backend)
        const formattedEarnings = (data.earnings || []).map(e => ({
            date: e._id ? new Date(e._id).toLocaleDateString() : '',
            amount: e.totalEarnings || 0
        }));
        renderEarnings(formattedEarnings);
    } catch (err) {
        earningsTableBody.innerHTML = `<tr><td colspan='2' style='color:red;'>Error loading earnings</td></tr>`;
    }
}

// Initial load
fetchEarnings();
// Auto-refresh every 10 seconds
setInterval(fetchEarnings, 10000);
