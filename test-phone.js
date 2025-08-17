// Test script for phone validation
const axios = require('axios');

async function testPhoneValidation() {
    console.log('🧪 Testing Phone Validation System...\n');
    
    const testCases = [
        {
            name: "Test Patient 1",
            phone: "+919191919963721999",
            email: "test1@example.com",
            description: "Long Indian number with +91"
        },
        {
            name: "Test Patient 2", 
            phone: "919876543210",
            email: "test2@example.com",
            description: "Indian number without +"
        },
        {
            name: "Test Patient 3",
            phone: "9876543210",
            email: "test3@example.com", 
            description: "10-digit number"
        },
        {
            name: "Test Patient 4",
            phone: "+91 98765 43210",
            email: "test4@example.com",
            description: "Number with spaces"
        },
        {
            name: "Test Patient 5",
            phone: "+91-98765-43210",
            email: "test5@example.com",
            description: "Number with dashes"
        }
    ];
    
    for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        console.log(`📱 Test ${i + 1}: ${testCase.description}`);
        console.log(`   Phone: ${testCase.phone}`);
        
        try {
            const response = await axios.post('http://localhost:3022/api/submit-patient', {
                name: testCase.name,
                phone: testCase.phone,
                email: testCase.email
            });
            
            console.log(`   ✅ SUCCESS: ${response.data.message}`);
            console.log(`   📊 Processed Phone: ${response.data.patient.phone}`);
            
        } catch (error) {
            if (error.response) {
                console.log(`   ❌ ERROR: ${error.response.data.error}`);
                if (error.response.data.details) {
                    console.log(`   📋 Details: ${JSON.stringify(error.response.data.details)}`);
                }
                if (error.response.data.receivedData) {
                    console.log(`   📥 Received: ${JSON.stringify(error.response.data.receivedData)}`);
                }
            } else {
                console.log(`   ❌ NETWORK ERROR: ${error.message}`);
            }
        }
        
        console.log(''); // Empty line for readability
    }
}

testPhoneValidation().catch(console.error);
