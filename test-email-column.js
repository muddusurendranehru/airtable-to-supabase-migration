require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Create a fresh Supabase client instance
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Test if Email column is accessible
async function testEmailColumn() {
  console.log('Testing Email column access...');
  
  const { data, error } = await supabase
    .from('Patients')
    .select('Email')
    .limit(1);
  
  if (error) {
    console.error('❌ Email column test failed:', error.message);
    return false;
  } else {
    console.log('✅ Email column accessible:', data);
    return true;
  }
}

// Test all columns in the table
async function testAllColumns() {
  console.log('\nTesting all columns in Patients table...');
  
  const { data, error } = await supabase
    .from('Patients')
    .select('*')
    .limit(1);
  
  if (error) {
    console.error('❌ Table access failed:', error.message);
  } else {
    console.log('✅ Table accessible, columns available');
    if (data.length > 0) {
      console.log('Sample record columns:', Object.keys(data[0]));
    } else {
      console.log('Table is empty, but accessible');
    }
  }
}

// Run tests
async function runTests() {
  console.log('🔍 Testing Supabase Patients table...\n');
  
  await testAllColumns();
  await testEmailColumn();
  
  console.log('\n🎯 Test completed!');
}

runTests().catch(console.error);
