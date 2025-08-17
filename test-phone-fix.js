// Test script to verify phone validation fix
const axios = require('axios');

async function testPhoneFix() {
    console.log('🧪 Testing Phone Validation Fix...\n');
    
    const testCases = [
        {
            name: "Test Long Number",
            phone: "+91-9191919963-7219-99",
            expected: "+919191919963",
            description: "Long number with dashes should be truncated to 13 chars"
        },
        {
            name: "Test Normal Number", 
            phone: "9876543210",
            expected: "+919876543210",
            description: "Normal 10-digit should get +91 prefix"
        },
        {
            name: "Test With Spaces",
            phone: "+91 98765 43210",
            expected: "+919876543210",
            description: "Number with spaces should be cleaned"
        }
    ];
    
    for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        console.log(`📱 Test ${i + 1}: ${testCase.description}`);
        console.log(`   Input: "${testCase.phone}"`);
        console.log(`   Expected: "${testCase.expected}"`);
        
        try {
            const response = await axios.post('http://localhost:3022/api/submit-patient', {
                name: testCase.name,
                phone: testCase.phone,
                email: `test${i}@example.com`
            });
            
            const processedPhone = response.data.patient.phone;
            const isCorrect = processedPhone === testCase.expected;
            
            console.log(`   ✅ SUCCESS: ${response.data.message}`);
            console.log(`   📊 Processed: "${processedPhone}"`);
            console.log(`   ${isCorrect ? '✅' : '❌'} Match: ${isCorrect ? 'CORRECT' : 'INCORRECT'}`);
            
        } catch (error) {
            if (error.response) {
                console.log(`   ❌ ERROR: ${error.response.data.error}`);
                if (error.response.data.details) {
                    console.log(`   📋 Details: ${JSON.stringify(error.response.data.details)}`);
                }
            } else {
                console.log(`   ❌ NETWORK ERROR: ${error.message}`);
            }
        }
        
        console.log(''); // Empty line for readability
    }
}

testPhoneFix().catch(console.error);
