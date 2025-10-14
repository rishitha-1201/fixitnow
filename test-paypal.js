// For Node.js 18+, fetch is built-in
// For older versions, install node-fetch first
const fetch = globalThis.fetch || require('node-fetch');

async function testPayPalPayment() {
    try {
        console.log('🧪 Testing PayPal payment functionality...');
        
        // First login to get a token
        const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@fixitnow.com',
                password: 'admin123'
            })
        });
        
        if (!loginResponse.ok) {
            console.log('❌ Login failed');
            return;
        }
        
        const loginData = await loginResponse.json();
        console.log('✅ Login successful');
        
        const token = loginData.token;
        
        // Get a service ID first
        const servicesResponse = await fetch('http://localhost:3000/api/services', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const servicesData = await servicesResponse.json();
        
        if (!servicesData.success || !servicesData.services.length) {
            console.log('❌ No services available');
            return;
        }
        
        const serviceId = servicesData.services[0]._id;
        console.log('✅ Found service:', serviceId);
        
        // Create a booking
        const bookingData = {
            serviceId: serviceId,
            preferredDate: '2025-09-26',
            preferredTime: '10:00',
            address: 'Test Address, Test City, Test State',
            description: 'Test booking for PayPal payment',
            estimatedPrice: 100,
            paymentMethod: 'paypal'
        };
        
        const bookingResponse = await fetch('http://localhost:3000/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookingData)
        });
        
        const bookingResult = await bookingResponse.json();
        
        if (!bookingResponse.ok) {
            console.log('❌ Booking failed:', bookingResult);
            return;
        }
        
        console.log('✅ Booking created:', bookingResult.booking._id);
        
        // Now test PayPal payment
        const paymentData = {
            bookingId: bookingResult.booking._id,
            method: 'paypal',
            amount: 100
        };
        
        console.log('💳 Testing PayPal payment...');
        const paymentResponse = await fetch('http://localhost:3000/api/payments/process', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(paymentData)
        });
        
        const paymentResult = await paymentResponse.json();
        
        if (paymentResponse.ok) {
            console.log('✅ PayPal payment successful!');
            console.log('PayPal URL:', paymentResult.paypalUrl);
            console.log('Payment status:', paymentResult.payment?.status);
        } else {
            console.log('❌ PayPal payment failed:', paymentResult);
        }
        
    } catch (error) {
        console.error('❌ Test error:', error);
    }
}

testPayPalPayment();