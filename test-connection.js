require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

console.log('🔍 Testing Healthcare Automation System Connections...\n');

// Test Supabase connection
async function testSupabase() {
    console.log('📊 Testing Supabase connection...');
    
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
        console.log('❌ Missing Supabase credentials');
        return false;
    }

    try {
        const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
        
        // Test with a dummy query
        const { error } = await supabase.from('_dummy_table_').select('*').limit(1);
        
        if (error && error.message.includes('relation "_dummy_table_" does not exist')) {
            console.log('✅ Supabase connection successful (expected error for dummy table)');
            return true;
        } else if (error) {
            console.log('❌ Supabase connection failed:', error.message);
            return false;
        }
        
        console.log('✅ Supabase connection successful');
        return true;
    } catch (error) {
        console.log('❌ Supabase connection failed:', error.message);
        return false;
    }
}

// Test environment variables
function testEnvironment() {
    console.log('🔧 Testing environment configuration...');
    
    const required = [
        'SUPABASE_URL',
        'SUPABASE_ANON_KEY',
        'TELEGRAM_BOT_TOKEN',
        'TELEGRAM_CHAT_ID'
    ];
    
    const optional = [
        'TWILIO_ACCOUNT_SID',
        'TWILIO_AUTH_TOKEN',
        'TWILIO_MESSAGING_SERVICE_SID'
    ];
    
    let allGood = true;
    
    console.log('\nRequired variables:');
    required.forEach(varName => {
        if (process.env[varName]) {
            console.log(`✅ ${varName}: Configured`);
        } else {
            console.log(`❌ ${varName}: Missing`);
            allGood = false;
        }
    });
    
    console.log('\nOptional variables:');
    optional.forEach(varName => {
        if (process.env[varName]) {
            console.log(`✅ ${varName}: Configured`);
        } else {
            console.log(`⚠️  ${varName}: Not configured (SMS will be disabled)`);
        }
    });
    
    return allGood;
}

// Main test function
async function runTests() {
    console.log('🚀 Starting connection tests...\n');
    
    const envOk = testEnvironment();
    console.log('\n' + '='.repeat(50) + '\n');
    
    const supabaseOk = await testSupabase();
    console.log('\n' + '='.repeat(50) + '\n');
    
    console.log('📋 Test Summary:');
    console.log(`Environment: ${envOk ? '✅ OK' : '❌ Issues found'}`);
    console.log(`Supabase: ${supabaseOk ? '✅ OK' : '❌ Failed'}`);
    
    if (envOk && supabaseOk) {
        console.log('\n🎉 All tests passed! Your healthcare automation system is ready.');
        console.log('\nNext steps:');
        console.log('1. Create the diabetes_patients table in Supabase');
        console.log('2. Run: npm install (to install Twilio)');
        console.log('3. Run: npm start (to start the server)');
        console.log('4. Visit: http://localhost:3022');
    } else {
        console.log('\n⚠️  Some tests failed. Please check your configuration.');
        process.exit(1);
    }
}

// Run tests
runTests().catch(console.error);
