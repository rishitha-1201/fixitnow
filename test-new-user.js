const http = require('http');

function makeRequest(options, data = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ data: parsed, status: res.statusCode });
                } catch (e) {
                    resolve({ data: body, status: res.statusCode });
                }
            });
        });
        
        req.on('error', reject);
        
        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

async function testNewUserRegistration() {
    try {
        const baseURL = 'localhost';
        const port = 3000;
        
        console.log('🧪 Testing new user registration and dashboard access...\n');
        
        // 1. Register a new user
        console.log('👤 Registering new user...');
        const newUser = {
            firstName: 'Test',
            lastName: 'User',
            email: `testuser${Date.now()}@example.com`,
            password: 'testpass123',
            phone: '1234567890',
            role: 'user'
        };
        
        const registerOptions = {
            hostname: baseURL,
            port: port,
            path: '/api/auth/register',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        };
        
        const registerResponse = await makeRequest(registerOptions, newUser);
        
        if (registerResponse.status !== 201) {
            throw new Error(`Registration failed: ${JSON.stringify(registerResponse.data)}`);
        }
        
        console.log('✅ Registration successful:', registerResponse.data.user.firstName, registerResponse.data.user.lastName);
        
        // 2. Login with new user
        console.log('\n🔐 Logging in with new user...');
        const loginOptions = {
            hostname: baseURL,
            port: port,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        };
        
        const loginResponse = await makeRequest(loginOptions, {
            email: newUser.email,
            password: newUser.password
        });
        
        if (loginResponse.status !== 200) {
            throw new Error(`Login failed: ${JSON.stringify(loginResponse.data)}`);
        }
        
        const token = loginResponse.data.token;
        console.log('✅ Login successful, token received');
        
        // 3. Test dashboard access
        console.log('\n📊 Testing dashboard access...');
        const dashboardOptions = {
            hostname: baseURL,
            port: port,
            path: '/api/users/dashboard',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        };
        
        const dashboardResponse = await makeRequest(dashboardOptions);
        
        if (dashboardResponse.status !== 200) {
            throw new Error(`Dashboard access failed: ${JSON.stringify(dashboardResponse.data)}`);
        }
        
        console.log('✅ Dashboard access successful');
        console.log('📈 Stats:', dashboardResponse.data.data.stats);
        
        // 4. Test services access
        console.log('\n🔧 Testing services access...');
        const servicesOptions = {
            hostname: baseURL,
            port: port,
            path: '/api/services',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        };
        
        const servicesResponse = await makeRequest(servicesOptions);
        
        if (servicesResponse.status !== 200) {
            throw new Error(`Services access failed: ${JSON.stringify(servicesResponse.data)}`);
        }
        
        console.log('✅ Services access successful');
        console.log(`📋 Found ${servicesResponse.data.data.services.length} services available`);
        
        console.log('\n🎉 All tests passed! New users have full dashboard access.');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Error details:', error);
    }
}

testNewUserRegistration();