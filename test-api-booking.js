const https = require('https');
const http = require('http');

function fetch(url, options = {}) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const lib = isHttps ? https : http;
        
        const req = lib.request({
            hostname: urlObj.hostname,
            port: urlObj.port || (isHttps ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            method: options.method || 'GET',
            headers: options.headers || {}
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                resolve({
                    ok: res.statusCode >= 200 && res.statusCode < 300,
                    status: res.statusCode,
                    json: () => Promise.resolve(JSON.parse(data)),
                    text: () => Promise.resolve(data)
                });
            });
        });
        
        req.on('error', reject);
        
        if (options.body) {
            req.write(options.body);
        }
        
        req.end();
    });
}

async function testAPIBooking() {
    try {
        console.log('🧪 Testing API booking creation...');
        
        // First, login to get a token
        console.log('🔐 Logging in as Sarah...');
        const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'testuser@fixitnow.com',
                password: 'password123'
            })
        });
        
        const loginData = await loginResponse.json();
        console.log('🔑 Login response:', loginData);
        console.log('🔑 Login status:', loginData.success ? 'Success' : 'Failed');
        
        if (!loginData.success) {
            console.log('❌ Login failed, creating user first...');
            // Create user first
            const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    firstName: 'Sarah',
                    lastName: 'Johnson',
                    email: 'sarah.user@fixitnow.com',
                    password: 'password123',
                    phone: '15550456',
                    role: 'user'
                })
            });
            
            const registerData = await registerResponse.json();
            console.log('👤 Register response:', registerData.success ? 'Success' : 'Failed');
            
            if (registerData.success) {
                return testAPIBooking(); // Retry the test
            } else {
                throw new Error('Failed to create user: ' + registerData.message);
            }
        }
        
        const token = loginData.token;
        
        // Get a service
        console.log('🔍 Getting available services...');
        const servicesResponse = await fetch('http://localhost:3000/api/services', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const servicesData = await servicesResponse.json();
        console.log('📋 Services found:', servicesData.services?.length || 0);
        
        if (!servicesData.services || servicesData.services.length === 0) {
            throw new Error('No services found');
        }
        
        const service = servicesData.services[0];
        console.log('🔧 Using service:', service.name);
        
        // Create booking with the exact same data structure as frontend
        const bookingData = {
            serviceId: service._id,
            preferredDate: '2025-10-15', // Future date
            preferredTime: '09:00',
            address: '121, nyc street',
            description: 'new ac installation',
            estimatedPrice: '120',
            paymentMethod: 'cash'
        };
        
        console.log('📝 Booking data:', JSON.stringify(bookingData, null, 2));
        
        // Make the booking request
        console.log('🚀 Creating booking...');
        const bookingResponse = await fetch('http://localhost:3000/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookingData)
        });
        
        const responseText = await bookingResponse.text();
        console.log('📤 Response status:', bookingResponse.status);
        console.log('📤 Response text:', responseText);
        
        try {
            const responseData = JSON.parse(responseText);
            console.log('✅ Booking response:', responseData);
            
            if (responseData.success) {
                console.log('🎉 Booking created successfully!');
                console.log('📋 Booking ID:', responseData.booking._id);
            } else {
                console.log('❌ Booking failed:', responseData.message);
                if (responseData.errors) {
                    console.log('🚨 Validation errors:', responseData.errors);
                }
            }
        } catch (parseError) {
            console.log('❌ Failed to parse response as JSON:', parseError.message);
        }
        
    } catch (error) {
        console.error('❌ Test error:', error);
    }
}

// Check if node-fetch is available
try {
    require.resolve('node-fetch');
    testAPIBooking();
} catch (e) {
    console.log('Installing node-fetch...');
    require('child_process').exec('npm install node-fetch@2', (error) => {
        if (error) {
            console.error('Failed to install node-fetch:', error);
        } else {
            console.log('node-fetch installed, running test...');
            delete require.cache[require.resolve(__filename)];
            require(__filename);
        }
    });
}