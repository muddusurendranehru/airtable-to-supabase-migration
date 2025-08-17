// Test Airtable Connection
require('dotenv').config();

console.log('🔍 Environment variables check:');
console.log('AIRTABLE_TOKEN:', process.env.AIRTABLE_TOKEN ? 'Present' : 'MISSING');
console.log('AIRTABLE_BASE_ID:', process.env.AIRTABLE_BASE_ID || 'MISSING');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? 'Present' : 'MISSING');
console.log('PORT:', process.env.PORT || 'MISSING');

if (!process.env.AIRTABLE_TOKEN || !process.env.AIRTABLE_BASE_ID) {
    console.error('❌ Missing Airtable credentials');
    console.log('✅ Create .env file with AIRTABLE_TOKEN and AIRTABLE_BASE_ID');
} else {
    console.log('✅ All environment variables present');
}