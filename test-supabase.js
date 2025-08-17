require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

console.log('Testing Supabase connection...');
console.log('URL:', process.env.SUPABASE_URL);
console.log('Anon Key:', process.env.SUPABASE_ANON_KEY ? 'Present' : 'Missing');

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  console.log('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

// Test connection with a dummy query
supabase.from('_dummy_table_').select('*').limit(1)
  .then((result) => {
    console.log('✅ Supabase connection successful');
    console.log('Response:', result);
  })
  .catch((error) => {
    if (error.message.includes('relation "_dummy_table_" does not exist')) {
      console.log('✅ Supabase connection successful (expected error for dummy table)');
    } else {
      console.log('❌ Supabase connection failed:', error.message);
    }
  });
