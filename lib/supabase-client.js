const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Validate required environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    throw new Error('Missing Supabase configuration. Please check your .env file.');
}

// Create Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        },
        db: {
            schema: 'public'
        },
        global: {
            headers: {
                'X-Client-Info': 'healthcare-automation-system'
            }
        }
    }
);

// Test connection function
async function testConnection() {
    try {
        const { data, error } = await supabase
            .from('diabetes_patients')
            .select('count(*)', { count: 'exact', head: true });
        
        if (error) {
            throw error;
        }
        
        return { success: true, data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Initialize database tables if they don't exist
async function initializeDatabase() {
    try {
        // Create diabetes_patients table if it doesn't exist
        const { error } = await supabase.rpc('create_table_if_not_exists', {
            table_name: 'diabetes_patients',
            table_sql: `
                CREATE TABLE IF NOT EXISTS diabetes_patients (
                    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    phone VARCHAR(20) NOT NULL,
                    email VARCHAR(255),
                    age INTEGER,
                    weight DECIMAL(5,2),
                    height DECIMAL(5,2),
                    hba1c DECIMAL(4,2),
                    current_treatment TEXT,
                    lead_source VARCHAR(100),
                    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    ip_address INET,
                    user_agent TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
                
                -- Create indexes for better performance
                CREATE INDEX IF NOT EXISTS idx_diabetes_patients_phone ON diabetes_patients(phone);
                CREATE INDEX IF NOT EXISTS idx_diabetes_patients_submitted_at ON diabetes_patients(submitted_at);
                CREATE INDEX IF NOT EXISTS idx_diabetes_patients_lead_source ON diabetes_patients(lead_source);
            `
        });
        
        if (error) {
            console.warn('⚠️ Could not create table automatically:', error.message);
            console.log('📋 Please create the diabetes_patients table manually in Supabase');
        }
        
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

module.exports = {
    supabase,
    testConnection,
    initializeDatabase
};
