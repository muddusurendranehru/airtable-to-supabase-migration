const { migrateAirtableToSupabase } = require('./migration');
const { validateConfiguration } = require('./config');
require('dotenv').config();

async function main() {
  try {
    console.log('🚀 Starting Airtable to Supabase Migration...');
    
    // Validate configuration
    const configValid = await validateConfiguration();
    if (!configValid) {
      console.error('❌ Configuration validation failed. Please check your .env file.');
      process.exit(1);
    }
    
    // Run migration
    await migrateAirtableToSupabase();
    
    console.log('✅ Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
