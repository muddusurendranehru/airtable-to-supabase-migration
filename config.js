const { validateAirtableConfig, validateSupabaseConfig } = require('./src/utils/validation');

function getAirtableConfig() {
  return {
    apiKey: process.env.AIRTABLE_TOKEN,
    baseId: process.env.AIRTABLE_BASE_ID,
    tables: process.env.AIRTABLE_TABLES ? process.env.AIRTABLE_TABLES.split(',') : []
  };
}

function getSupabaseConfig() {
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_KEY,
    anonKey: process.env.SUPABASE_ANON_KEY
  };
}

async function validateConfiguration() {
  try {
    const airtableConfig = getAirtableConfig();
    const supabaseConfig = getSupabaseConfig();

    // Validate Airtable configuration
    const airtableValid = await validateAirtableConfig(airtableConfig);
    if (!airtableValid) {
      console.error('❌ Airtable configuration is invalid');
      return false;
    }

    // Validate Supabase configuration
    const supabaseValid = await validateSupabaseConfig(supabaseConfig);
    if (!supabaseValid) {
      console.error('❌ Supabase configuration is invalid');
      return false;
    }

    console.log('✅ Configuration validation passed');
    return true;
  } catch (error) {
    console.error('❌ Configuration validation error:', error.message);
    return false;
  }
}

module.exports = {
  getAirtableConfig,
  getSupabaseConfig,
  validateConfiguration
};
