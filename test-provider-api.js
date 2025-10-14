const http = require('http');
const querystring = require('querystring');

// Test the provider bookings API endpoint directly
function makeRequest(options, postData = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({ status: res.statusCode, data: jsonData });
                } catch (error) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });
        
        req.on('error', (error) => {
            reject(error);
        });
        
        if (postData) {
            req.write(postData);
        }
        
        req.end();
    });
}

async function testProviderAPI() {
    try {
        // First login as provider
        console.log('🔐 Logging in as provider...');
        
        const loginData = JSON.stringify({
            email: 'john.provider@fixitnow.com',
            password: 'password123'
        });
        
        const loginOptions = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(loginData)
            }
        };
        
        const loginResponse = await makeRequest(loginOptions, loginData);
        console.log('Login response status:', loginResponse.status);
        
        if (loginResponse.status !== 200 || !loginResponse.data.success) {
            console.error('❌ Failed to login:', loginResponse.data);
            return;
        }
        
        const token = loginResponse.data.token;
        console.log('✅ Successfully logged in as provider');
        
        // Now test the pending bookings API
        console.log('\n📡 Testing /api/providers/bookings?status=pending...');
        
        const bookingsOptions = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/providers/bookings?status=pending',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        };
        
        const bookingsResponse = await makeRequest(bookingsOptions);
        console.log('Bookings response status:', bookingsResponse.status);
        console.log('Bookings response data:', JSON.stringify(bookingsResponse.data, null, 2));
        
        if (bookingsResponse.data.success) {
            console.log('✅ API returned', bookingsResponse.data.bookings.length, 'pending bookings');
            bookingsResponse.data.bookings.forEach((booking, index) => {
                console.log(`${index + 1}. ID: ${booking._id}, Status: ${booking.status}, Provider: ${booking.provider || 'null'}`);
            });
        } else {
            console.error('❌ API returned error:', bookingsResponse.data.message);
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testProviderAPI();