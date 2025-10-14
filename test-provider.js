// Test which provider is logged in and their earnings
async function testCurrentProvider() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    console.log('🔐 Current user:', user);
    console.log('🔐 User ID:', user.id || user._id);
    console.log('🔐 User role:', user.role);
    
    if (token) {
        try {
            const response = await fetch('/api/providers/dashboard', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            console.log('📊 Dashboard API response:', data);
            
            if (data.success && data.data && data.data.stats) {
                console.log('💰 Total earnings from API:', data.data.stats.totalEarnings);
                console.log('📅 Monthly earnings from API:', data.data.stats.monthlyEarnings);
            }
        } catch (error) {
            console.error('❌ API call failed:', error);
        }
    }
}

// Run the test
testCurrentProvider();