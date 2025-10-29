document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('profileForm');
    const messageDiv = document.getElementById('profileMessage');

    async function fetchProfile() {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('/api/providers/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to fetch profile');
            const data = await res.json();
            const user = data.user || {};
            form.firstName.value = user.firstName || '';
            form.lastName.value = user.lastName || '';
            form.email.value = user.email || '';
            form.phone.value = user.phone || '';
            form.address.value = user.address || '';
        } catch (err) {
            messageDiv.textContent = 'Error loading profile.';
            messageDiv.className = 'text-danger';
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        messageDiv.textContent = '';
        try {
            const token = localStorage.getItem('token');
            const body = {
                firstName: form.firstName.value,
                lastName: form.lastName.value,
                phone: form.phone.value,
                address: form.address.value
            };
            const res = await fetch('/api/providers/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error('Failed to update profile');
            messageDiv.textContent = 'Profile updated successfully!';
            messageDiv.className = 'text-success';
        } catch (err) {
            messageDiv.textContent = 'Error updating profile.';
            messageDiv.className = 'text-danger';
        }
    });

    fetchProfile();
});
