async function testProviderDashboardAPI() {
    try {
        console.log('🔐 Testing provider dashboard API workflow...');
        
        // Step 1: Login
        console.log('1. Logging in as test provider...');
        const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'newprovider@test.com',
                password: 'password123'
            })
        });
        
        const loginData = await loginResponse.json();
        
        if (loginData.success) {
            console.log('✅ Login successful');
            const token = loginData.token;
            const user = loginData.user;
            
            console.log('👤 Logged in user:', user.firstName, user.lastName, '(', user.role, ')');
            
            // Step 2: Test pending requests API
            console.log('\n2. Testing pending requests API...');
            const pendingResponse = await fetch(
                'http://localhost:3000/api/providers/bookings?status=pending&limit=4',
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );
            
            const pendingData = await pendingResponse.json();
            
            if (pendingData.success) {
                console.log('✅ Pending requests API call successful');
                console.log(`📊 Total bookings returned: ${pendingData.bookings.length}`);
                
                // Filter for unassigned pending (same logic as frontend)
                const unassignedPending = pendingData.bookings.filter(booking => 
                    booking.status === 'pending' && !booking.provider
                );
                
                console.log(`🎯 Unassigned pending requests: ${unassignedPending.length}`);
                
                if (unassignedPending.length > 0) {
                    console.log('\n📋 Pending requests that SHOULD appear in dashboard:');
                    unassignedPending.forEach((booking, index) => {
                        const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim();
                        const serviceName = booking.service?.name || 'Unknown Service';
                        const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
                        
                        console.log(`   ${index + 1}. ${serviceName}`);
                        console.log(`      Customer: ${customerName}`);
                        console.log(`      Amount: $${amount}`);
                        console.log(`      ID: ${booking._id}`);
                        console.log(`      Status: ${booking.status}`);
                        console.log(`      Provider: ${booking.provider || 'None'}`);
                        console.log('');
                    });
                    
                    console.log('🎉 SUCCESS: The API is working correctly!');
                    console.log('✅ The issue must be in the frontend JavaScript or the function call.');
                    
                } else {
                    console.log('❌ No unassigned pending requests found');
                    console.log('   This means either:');
                    console.log('   - All pending requests have providers assigned');
                    console.log('   - No pending requests exist');
                    console.log('   - The API is filtering incorrectly');
                }
                
            } else {
                console.log('❌ Pending requests API failed:', pendingData.message);
            }
            
        } else {
            console.log('❌ Login failed:', loginData.message);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Error details:', error);
    }
}

testProviderDashboardAPI();