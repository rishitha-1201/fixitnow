// Simple test to check if pending requests API is working
console.log('Testing provider dashboard API...');

// Test the API call that the dashboard should be making
async function testProviderDashboard() {
    try {
        console.log('🔍 Checking local storage...');
        console.log('Token exists:', !!localStorage.getItem('token'));
        console.log('User exists:', !!localStorage.getItem('user'));
        
        if (localStorage.getItem('user')) {
            console.log('Current user:', JSON.parse(localStorage.getItem('user')));
        }
        
        const token = localStorage.getItem('token');
        if (!token) {
            console.error('❌ No authentication token found!');
            return;
        }
        
        console.log('📡 Making API request to /api/providers/bookings?status=pending');
        
        const response = await fetch('/api/providers/bookings?status=pending', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('📊 Response status:', response.status);
        console.log('📊 Response ok:', response.ok);
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ API Response:', data);
            console.log('📋 Number of bookings returned:', data.bookings ? data.bookings.length : 0);
            
            if (data.bookings && data.bookings.length > 0) {
                console.log('📋 First booking details:');
                console.log('  - ID:', data.bookings[0]._id);
                console.log('  - Status:', data.bookings[0].status);
                console.log('  - Provider:', data.bookings[0].provider);
                console.log('  - Customer:', data.bookings[0].customer);
            }
        } else {
            const errorText = await response.text();
            console.error('❌ API Error:', response.status, errorText);
        }
        
    } catch (error) {
        console.error('❌ Error:', error);
    }
}

// Run the test
testProviderDashboard();