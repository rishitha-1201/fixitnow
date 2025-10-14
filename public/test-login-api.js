// Test login and pending requests API
async function testProviderLogin() {
    try {
        console.log('🔐 Testing provider login...');
        
        // Login request
        const loginResponse = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'testprovider@dashboard.com',
                password: 'password123'
            })
        });
        
        const loginData = await loginResponse.json();
        console.log('Login response:', loginData);
        
        if (loginData.success && loginData.token) {
            console.log('✅ Login successful');
            
            // Test pending requests API with the token
            const token = loginData.token;
            
            console.log('🔍 Testing pending requests API...');
            const pendingResponse = await fetch('/api/providers/bookings?status=pending&limit=4', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const pendingData = await pendingResponse.json();
            console.log('Pending requests response:', pendingData);
            
            if (pendingData.success && pendingData.bookings) {
                console.log(`✅ Found ${pendingData.bookings.length} bookings`);
                
                const unassignedPending = pendingData.bookings.filter(booking => 
                    booking.status === 'pending' && !booking.provider
                );
                
                console.log(`🎯 Unassigned pending: ${unassignedPending.length}`);
                
                if (unassignedPending.length > 0) {
                    console.log('📋 Pending requests that should show in dashboard:');
                    unassignedPending.forEach(booking => {
                        console.log(`- ${booking.service?.name} for ${booking.customer?.firstName} ${booking.customer?.lastName} - $${booking.pricing?.totalAmount}`);
                    });
                    
                    return { token, pendingRequests: unassignedPending };
                } else {
                    console.log('❌ No unassigned pending requests found');
                }
            } else {
                console.log('❌ Failed to get pending requests');
            }
        } else {
            console.log('❌ Login failed:', loginData.message);
        }
        
    } catch (error) {
        console.error('❌ Test error:', error);
    }
}

// Run the test
testProviderLogin();