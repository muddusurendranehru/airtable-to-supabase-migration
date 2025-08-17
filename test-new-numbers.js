// Test script for problematic phone numbers
const axios = require('axios');

async function testProblematicNumbers() {
    console.log('🧪 Testing Problematic Phone Numbers...\n');
    
    const problematicCases = [
        {
            name: "Problem 1",
            phone: "1234567890",
            email: "test1@example.com",
            description: "10 digits but not valid Indian mobile"
        },
        {
            name: "Problem 2", 
            phone: "987654321",
            email: "test2@example.com",
            description: "9 digits (too short)"
        },
        {
            name: "Problem 3",
            phone: "98765432101",
            email: "test3@example.com", 
            description: "11 digits (might be invalid)"
        },
        {
            name: "Problem 4",
            phone: "1234567890123456",
            email: "test4@example.com",
            description: "16 digits (too long)"
        },
        {
            name: "Problem 5",
            phone: "abc123def",
            email: "test5@example.com",
            description: "Contains letters"
        },
        {
            name: "Problem 6",
            phone: "",
            email: "test6@example.com",
            description: "Empty phone number"
        },
        {
            name: "Problem 7",
            phone: "9876543210",
            email: "test7@example.com",
            description: "Valid 10-digit number"
        }
    ];
    
    for (let i = 0; i < problematicCases.length; i++) {
        const testCase = problematicCases[i];
        console.log(`📱 Test ${i + 1}: ${testCase.description}`);
        console.log(`   Phone: "${testCase.phone}"`);
        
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

testProblematicNumbers().catch(console.error);
