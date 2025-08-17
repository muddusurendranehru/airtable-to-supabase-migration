const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');
const Joi = require('joi');

// Patient data validation schema
const patientDataSchema = Joi.object({
    name: Joi.string().min(2).max(100).required()
        .messages({
            'string.empty': 'Name is required',
            'string.min': 'Name must be at least 2 characters long',
            'string.max': 'Name cannot exceed 100 characters'
        }),
    
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).required()
        .messages({
            'string.empty': 'Phone number is required',
            'string.pattern.base': 'Please enter a valid phone number'
        }),
    
    email: Joi.string().email().optional().allow('', null)
        .messages({
            'string.email': 'Please enter a valid email address'
        }),
    
    age: Joi.number().integer().min(1).max(120).optional().allow('', null)
        .messages({
            'number.base': 'Age must be a number',
            'number.integer': 'Age must be a whole number',
            'number.min': 'Age must be at least 1',
            'number.max': 'Age cannot exceed 120'
        }),
    
    weight: Joi.number().min(20).max(300).optional().allow('', null)
        .messages({
            'number.base': 'Weight must be a number',
            'number.min': 'Weight must be at least 20 kg',
            'number.max': 'Weight cannot exceed 300 kg'
        }),
    
    height: Joi.number().min(100).max(250).optional().allow('', null)
        .messages({
            'number.base': 'Height must be a number',
            'number.min': 'Height must be at least 100 cm',
            'number.max': 'Height cannot exceed 250 cm'
        }),
    
    hba1c: Joi.number().min(3.0).max(20.0).optional().allow('', null)
        .messages({
            'number.base': 'HbA1c must be a number',
            'number.min': 'HbA1c must be at least 3.0%',
            'number.max': 'HbA1c cannot exceed 20.0%'
        }),
    
    current_treatment: Joi.string().max(500).optional().allow('', null)
        .messages({
            'string.max': 'Current treatment description cannot exceed 500 characters'
        })
});

async function validateAirtableConfig(config) {
    try {
        if (!config.apiKey) {
            console.error('❌ AIRTABLE_TOKEN is required');
            return false;
        }

        if (!config.baseId) {
            console.error('❌ AIRTABLE_BASE_ID is required');
            return false;
        }

        // Test connection to Airtable using the metadata API
        const response = await axios.get(
            `https://api.airtable.com/v0/meta/bases/${config.baseId}/tables`,
            {
                headers: {
                    'Authorization': `Bearer ${config.apiKey}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (response.status === 200) {
            console.log(`✅ Airtable connection validated for base: ${config.baseId}`);
            console.log(`📋 Found ${response.data.tables.length} tables`);
            return true;
        } else {
            console.error('❌ Airtable validation failed: Unexpected response status');
            return false;
        }
    } catch (error) {
        if (error.response) {
            if (error.response.status === 401) {
                console.error('❌ Airtable authentication failed - check your API key');
            } else if (error.response.status === 404) {
                console.error('❌ Airtable base not found - check your base ID');
            } else {
                console.error('❌ Airtable validation failed:', error.response.data?.error || error.message);
            }
        } else {
            console.error('❌ Airtable validation failed:', error.message);
        }
        return false;
    }
}

async function validateSupabaseConfig(config) {
    try {
        if (!config.url) {
            console.error('❌ SUPABASE_URL is required');
            return false;
        }

        if (!config.anonKey) {
            console.error('❌ SUPABASE_ANON_KEY is required');
            return false;
        }

        // Test connection to Supabase
        const supabase = createClient(config.url, config.anonKey);
        
        // Try a simple query to validate connection
        const { error } = await supabase.from('_dummy_table_').select('*').limit(1);
        
        // We expect an error for a dummy table, but if it's a connection error, that's different
        if (error && (error.message.includes('relation "_dummy_table_" does not exist') || error.message.includes("Could not find the table 'public._dummy_table_' in the schema cache"))) {
            console.log('✅ Supabase connection validated');
            return true;
        } else if (error && error.message.includes('JWT')) {
            console.error('❌ Supabase authentication failed - check your anon key');
            return false;
        } else if (error) {
            console.error('❌ Supabase connection failed:', error.message);
            return false;
        }

        return true;
    } catch (error) {
        console.error('❌ Supabase validation failed:', error.message);
        return false;
    }
}

async function validateConfiguration() {
    try {
        const airtableConfig = {
            apiKey: process.env.AIRTABLE_TOKEN,
            baseId: process.env.AIRTABLE_BASE_ID
        };
        
        const supabaseConfig = {
            url: process.env.SUPABASE_URL,
            anonKey: process.env.SUPABASE_ANON_KEY
        };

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

/**
 * Validate patient data
 * @param {Object} data - Patient data to validate
 * @returns {Object} Validation result with error and value properties
 */
function validatePatientData(data) {
    return patientDataSchema.validate(data, {
        abortEarly: false,
        stripUnknown: true,
        convert: true
    });
}

/**
 * Validate phone number format
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid
 */
function validatePhoneNumber(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone);
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate age range
 * @param {number} age - Age to validate
 * @returns {boolean} True if valid
 */
function validateAge(age) {
    return age >= 1 && age <= 120 && Number.isInteger(age);
}

/**
 * Validate weight range
 * @param {number} weight - Weight in kg
 * @returns {boolean} True if valid
 */
function validateWeight(weight) {
    return weight >= 20 && weight <= 300;
}

/**
 * Validate height range
 * @param {number} height - Height in cm
 * @returns {boolean} True if valid
 */
function validateHeight(height) {
    return height >= 100 && height <= 250;
}

/**
 * Validate HbA1c range
 * @param {number} hba1c - HbA1c percentage
 * @returns {boolean} True if valid
 */
function validateHbA1c(hba1c) {
    return hba1c >= 3.0 && hba1c <= 20.0;
}

/**
 * Sanitize patient data
 * @param {Object} data - Raw patient data
 * @returns {Object} Sanitized patient data
 */
function sanitizePatientData(data) {
    const sanitized = {};
    
    if (data.name) {
        sanitized.name = data.name.trim();
    }
    
    if (data.phone) {
        sanitized.phone = data.phone.replace(/\s+/g, '');
    }
    
    if (data.email) {
        sanitized.email = data.email.trim().toLowerCase();
    }
    
    if (data.age) {
        sanitized.age = parseInt(data.age);
    }
    
    if (data.weight) {
        sanitized.weight = parseFloat(data.weight);
    }
    
    if (data.height) {
        sanitized.height = parseFloat(data.height);
    }
    
    if (data.hba1c) {
        sanitized.hba1c = parseFloat(data.hba1c);
    }
    
    if (data.current_treatment) {
        sanitized.current_treatment = data.current_treatment.trim();
    }
    
    return sanitized;
}

module.exports = {
    validateAirtableConfig,
    validateSupabaseConfig,
    validateConfiguration,
    validatePatientData,
    validatePhoneNumber,
    validateEmail,
    validateAge,
    validateWeight,
    validateHeight,
    validateHbA1c,
    sanitizePatientData
};
