// Test user creation and login
async function testUserLogin() {
    console.log('🧪 Testing user login process...');
    
    // First create a test user
    try {
        console.log('👤 Creating test user...');
        const registerResponse = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                firstName: 'Test',
                lastName: 'User',
                email: 'test@example.com',
                password: 'password123',
                phone: '1234567890'
            })
        });
        
        const registerData = await registerResponse.json();
        console.log('Register response:', registerData);
        
        if (registerData.success) {
            console.log('✅ User created successfully');
            
            // Store the token and user data
            localStorage.setItem('token', registerData.token);
            localStorage.setItem('user', JSON.stringify(registerData.user));
            
            console.log('✅ User logged in, redirecting to dashboard...');
            window.location.href = '/user/dashboard';
        } else {
            // Try to login if user already exists
            console.log('👤 User might exist, trying to login...');
            const loginResponse = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: 'test@example.com',
                    password: 'password123'
                })
            });
            
            const loginData = await loginResponse.json();
            console.log('Login response:', loginData);
            
            if (loginData.success) {
                console.log('✅ User logged in successfully');
                
                // Store the token and user data
                localStorage.setItem('token', loginData.token);
                localStorage.setItem('user', JSON.stringify(loginData.user));
                
                console.log('✅ Redirecting to dashboard...');
                window.location.href = '/user/dashboard';
            } else {
                console.error('❌ Login failed:', loginData);
            }
        }
        
    } catch (error) {
        console.error('❌ Error during login process:', error);
    }
}

// Run the test
testUserLogin();