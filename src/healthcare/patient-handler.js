const { supabase } = require('../../lib/supabase-client');
const logger = require('../utils/logger');

class PatientHandler {
    constructor() {
        this.tableName = 'diabetes_patients';
    }

    /**
     * Save a new patient to the database
     * @param {Object} patientData - Patient information
     * @returns {Object} Result with success status and data/error
     */
    async savePatient(patientData) {
        try {
            logger.info(`💾 Saving patient: ${patientData.name} (${patientData.phone})`);

            // Validate required fields
            if (!patientData.name || !patientData.phone) {
                throw new Error('Name and phone are required fields');
            }

            // Check for duplicate phone number
            const { data: existingPatient, error: checkError } = await supabase
                .from(this.tableName)
                .select('id, name, submitted_at')
                .eq('phone', patientData.phone)
                .single();

            if (checkError && checkError.code !== 'PGRST116') {
                throw new Error(`Database check failed: ${checkError.message}`);
            }

            if (existingPatient) {
                logger.warn(`⚠️ Duplicate phone number found: ${patientData.phone} (existing patient: ${existingPatient.name})`);
                return {
                    success: false,
                    error: 'A patient with this phone number already exists',
                    data: existingPatient
                };
            }

            // Insert new patient
            const { data, error } = await supabase
                .from(this.tableName)
                .insert([patientData])
                .select()
                .single();

            if (error) {
                throw new Error(`Database insert failed: ${error.message}`);
            }

            logger.info(`✅ Patient saved successfully: ${data.id}`);
            return { success: true, data };

        } catch (error) {
            logger.error(`❌ Failed to save patient: ${error.message}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get patient statistics
     * @returns {Object} Statistics data
     */
    async getPatientStats() {
        try {
            logger.info('📊 Fetching patient statistics...');

            // Get total count
            const { count: totalPatients, error: countError } = await supabase
                .from(this.tableName)
                .select('*', { count: 'exact', head: true });

            if (countError) throw countError;

            // Get today's count
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            const { count: todayPatients, error: todayError } = await supabase
                .from(this.tableName)
                .select('*', { count: 'exact', head: true })
                .gte('submitted_at', today.toISOString());

            if (todayError) throw todayError;

            // Get this week's count
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            
            const { count: weekPatients, error: weekError } = await supabase
                .from(this.tableName)
                .select('*', { count: 'exact', head: true })
                .gte('submitted_at', weekAgo.toISOString());

            if (weekError) throw weekError;

            // Get lead source breakdown
            const { data: leadSources, error: sourceError } = await supabase
                .from(this.tableName)
                .select('lead_source')
                .not('lead_source', 'is', null);

            if (sourceError) throw sourceError;

            const sourceBreakdown = leadSources.reduce((acc, patient) => {
                const source = patient.lead_source || 'unknown';
                acc[source] = (acc[source] || 0) + 1;
                return acc;
            }, {});

            const stats = {
                total: totalPatients || 0,
                today: todayPatients || 0,
                thisWeek: weekPatients || 0,
                leadSources: sourceBreakdown,
                lastUpdated: new Date().toISOString()
            };

            logger.info(`✅ Statistics fetched: ${stats.total} total patients`);
            return stats;

        } catch (error) {
            logger.error(`❌ Failed to fetch statistics: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get recent patients
     * @param {number} days - Number of days to look back
     * @returns {Array} Recent patients
     */
    async getRecentPatients(days = 7) {
        try {
            logger.info(`📋 Fetching patients from last ${days} days...`);

            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);

            const { data, error } = await supabase
                .from(this.tableName)
                .select('*')
                .gte('submitted_at', cutoffDate.toISOString())
                .order('submitted_at', { ascending: false })
                .limit(100);

            if (error) throw error;

            logger.info(`✅ Found ${data.length} recent patients`);
            return data;

        } catch (error) {
            logger.error(`❌ Failed to fetch recent patients: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get patient by ID
     * @param {string} patientId - Patient UUID
     * @returns {Object} Patient data
     */
    async getPatientById(patientId) {
        try {
            logger.info(`🔍 Fetching patient: ${patientId}`);

            const { data, error } = await supabase
                .from(this.tableName)
                .select('*')
                .eq('id', patientId)
                .single();

            if (error) throw error;

            logger.info(`✅ Patient found: ${data.name}`);
            return data;

        } catch (error) {
            logger.error(`❌ Failed to fetch patient: ${error.message}`);
            throw error;
        }
    }

    /**
     * Update patient information
     * @param {string} patientId - Patient UUID
     * @param {Object} updates - Fields to update
     * @returns {Object} Updated patient data
     */
    async updatePatient(patientId, updates) {
        try {
            logger.info(`✏️ Updating patient: ${patientId}`);

            const { data, error } = await supabase
                .from(this.tableName)
                .update({
                    ...updates,
                    updated_at: new Date().toISOString()
                })
                .eq('id', patientId)
                .select()
                .single();

            if (error) throw error;

            logger.info(`✅ Patient updated: ${data.name}`);
            return data;

        } catch (error) {
            logger.error(`❌ Failed to update patient: ${error.message}`);
            throw error;
        }
    }

    /**
     * Search patients by phone number
     * @param {string} phone - Phone number to search
     * @returns {Object} Patient data or null
     */
    async findPatientByPhone(phone) {
        try {
            logger.info(`🔍 Searching patient by phone: ${phone}`);

            const { data, error } = await supabase
                .from(this.tableName)
                .select('*')
                .eq('phone', phone)
                .single();

            if (error && error.code === 'PGRST116') {
                logger.info(`ℹ️ No patient found with phone: ${phone}`);
                return null;
            }

            if (error) throw error;

            logger.info(`✅ Patient found: ${data.name}`);
            return data;

        } catch (error) {
            logger.error(`❌ Failed to search patient: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new PatientHandler();
