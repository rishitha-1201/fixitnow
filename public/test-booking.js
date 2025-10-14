// Test booking creation
async function testBooking() {
    try {
        console.log('🧪 Testing booking creation...');
        
        // First, login to get a token
        console.log('👤 Logging in...');
        const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'test@fixitnow.com',
                password: 'password123'
            })
        });
        
        if (!loginResponse.ok) {
            console.log('❌ Login failed, trying to register...');
            const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    firstName: 'Test',
                    lastName: 'User',
                    email: 'test@fixitnow.com',
                    password: 'password123',
                    phone: '1234567890'
                })
            });
            
            const registerData = await registerResponse.json();
            console.log('📋 Register response:', registerData);
            
            if (!registerResponse.ok) {
                throw new Error('Registration failed: ' + registerData.message);
            }
            
            var token = registerData.token;
        } else {
            const loginData = await loginResponse.json();
            console.log('📋 Login response:', loginData);
            var token = loginData.token;
        }
        
        console.log('✅ Got token:', token ? 'Yes' : 'No');
        
        // Get a service ID
        console.log('🔍 Getting services...');
        const servicesResponse = await fetch('http://localhost:3000/api/services');
        const servicesData = await servicesResponse.json();
        
        if (!servicesData.success || !servicesData.services.length) {
            throw new Error('No services available');
        }
        
        const service = servicesData.services[0];
        console.log('🛠️ Using service:', service.name, 'ID:', service._id);
        
        // Create booking
        console.log('📝 Creating booking...');
        const bookingData = {
            serviceId: service._id,
            preferredDate: '2025-09-26',
            preferredTime: '10:00',
            address: '123 Main Street, Anytown, State, 12345',
            description: 'Test booking - need help with service',
            estimatedPrice: service.basePrice || 100,
            paymentMethod: 'cash'
        };
        
        console.log('📤 Sending booking data:', bookingData);
        
        const bookingResponse = await fetch('http://localhost:3000/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookingData)
        });
        
        const bookingResult = await bookingResponse.json();
        console.log('📋 Booking response:', bookingResult);
        
        if (bookingResponse.ok) {
            console.log('✅ Booking created successfully!');
        } else {
            console.log('❌ Booking failed:', bookingResult.message);
            if (bookingResult.errors) {
                console.log('🔍 Validation errors:', bookingResult.errors);
            }
        }
        
    } catch (error) {
        console.error('❌ Test error:', error.message);
    }
}

// Run the test
testBooking();