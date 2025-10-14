const http = require('http');

function testAPI() {
    console.log('Testing API endpoints...');
    
    const options = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/services/available',
        method: 'GET'
    };
    
    const req = http.request(options, (res) => {
        console.log('Services API Response:');
        console.log('Status:', res.statusCode);
        
        let data = '';
        res.on('data', (chunk) => {
            data += chunk;
        });
        
        res.on('end', () => {
            try {
                const parsedData = JSON.parse(data);
                console.log('Data:', JSON.stringify(parsedData, null, 2));
            } catch (e) {
                console.log('Raw data:', data);
            }
        });
    });
    
    req.on('error', (error) => {
        console.error('Error testing API:', error.message);
    });
    
    req.end();
}

testAPI();