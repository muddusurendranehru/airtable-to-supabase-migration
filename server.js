// Healthcare Automation Server - Supabase Integration
// Main server file for patient lead automation system

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

// Error handling
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise);
  console.error('Reason:', reason);
  process.exit(1);
});

const app = express();
const PORT = process.env.PORT || 3022;

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

try {
  // Security middleware
  app.use(helmet({
      contentSecurityPolicy: {
          directives: {
              defaultSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
              scriptSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: ["'self'", "data:", "https:"],
          },
      },
  }));

  // Rate limiting
  const limiter = rateLimit({
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
      message: {
          error: 'Too many requests from this IP, please try again later.',
          retryAfter: '15 minutes'
      }
  });

  app.use(limiter);

  // CORS configuration
  app.use(cors({
      origin: process.env.NODE_ENV === 'production'
          ? ['https://fb-lead-sms-telegram-system.onrender.com']
          : ['http://localhost:3022', 'http://127.0.0.1:3022'],
      credentials: true
  }));

  // Body parser middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Static files
  app.use(express.static(path.join(__dirname, 'public')));

  // Logging middleware
  app.use((req, res, next) => {
      console.log(`${req.method} ${req.path} - ${req.ip}`);
      next();
  });

  // ============================================================================
  // ROUTES
  // ============================================================================

  // Health check endpoint
  app.get('/health', (req, res) => {
      res.json({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          version: '1.0.0',
          database: 'supabase',
          environment: process.env.NODE_ENV || 'development'
      });
  });

  // Serve main form
  app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  // API endpoint for listing patients
  app.get('/api/patients', async (req, res) => {
      try {
          console.log('🏥 Fetching patients from Supabase...');
          
          let supabase;
          try {
              const supabaseModule = require('./lib/supabase-client');
              supabase = supabaseModule.supabase;
          } catch (importError) {
              console.error('❌ Could not import supabase client:', importError.message);
              return res.status(500).json({ 
                  error: 'Database connection not configured',
                  details: importError.message 
              });
          }

          const { data, error } = await supabase
              .from('Patients')
              .select('*')
              .limit(10);

          if (error) {
              console.error('❌ Database error:', error);
              return res.status(500).json({ error: error.message });
          }

          console.log(`✅ Retrieved ${data.length} patients`);
          res.json({ 
              success: true, 
              count: data.length, 
              patients: data 
          });

      } catch (error) {
          console.error('❌ API error:', error);
          res.status(500).json({ 
              error: 'Internal server error',
              details: error.message 
          });
      }
  });

  // Patient Statistics endpoint
  app.get('/api/patient-stats', async (req, res) => {
      try {
          console.log('📊 Fetching patient statistics...');
          
          let supabase;
          try {
              const supabaseModule = require('./lib/supabase-client');
              supabase = supabaseModule.supabase;
          } catch (importError) {
              console.error('❌ Could not import supabase client:', importError.message);
              return res.status(500).json({ 
                  error: 'Database connection not configured' 
              });
          }

          const [
              totalPatientsResult,
              patientsWithEmailResult,
              patientsWithPhoneResult,
              categoryStatsResult,
              revenueStatsResult,
              communicationStatsResult,
              messageDayStatsResult
          ] = await Promise.all([
              supabase.from('Patients').select('id', { count: 'exact', head: true }),
              supabase.from('Patients').select('id', { count: 'exact', head: true }).not('Email', 'eq', ''),
              supabase.from('Patients').select('id', { count: 'exact', head: true }).not('Phone', 'eq', ''),
              supabase.from('Patients').select('Category'),
              supabase.from('Patients').select('RevenueValue'),
              supabase.from('Patients').select('"Communication Count"'),
              supabase.from('Patients').select('" MessageDay"').not(' MessageDay', 'eq', '')
          ]);

          // Calculate statistics
          const categoryStats = {};
          categoryStatsResult.data?.forEach(patient => {
              const category = patient.Category || 'Uncategorized';
              categoryStats[category] = (categoryStats[category] || 0) + 1;
          });

          const revenueValues = revenueStatsResult.data?.map(p => parseFloat(p.RevenueValue) || 0) || [];
          const totalRevenue = revenueValues.reduce((sum, val) => sum + val, 0);
          const avgRevenue = revenueValues.length > 0 ? totalRevenue / revenueValues.length : 0;

          const commCounts = communicationStatsResult.data?.map(p => p["Communication Count"] || 0) || [];
          const totalCommunications = commCounts.reduce((sum, val) => sum + val, 0);
          const avgCommunications = commCounts.length > 0 ? totalCommunications / commCounts.length : 0;

          const messageDayStats = {};
          messageDayStatsResult.data?.forEach(patient => {
              const day = patient[" MessageDay"] || 'Not Set';
              messageDayStats[day] = (messageDayStats[day] || 0) + 1;
          });

          const statistics = {
              overview: {
                  totalPatients: totalPatientsResult.count || 0,
                  patientsWithEmail: patientsWithEmailResult.count || 0,
                  patientsWithPhone: patientsWithPhoneResult.count || 0,
                  emailPercentage: totalPatientsResult.count > 0 ? 
                      Math.round((patientsWithEmailResult.count / totalPatientsResult.count) * 100) : 0,
                  phonePercentage: totalPatientsResult.count > 0 ? 
                      Math.round((patientsWithPhoneResult.count / totalPatientsResult.count) * 100) : 0
              },
              categories: categoryStats,
              revenue: {
                  total: Math.round(totalRevenue * 100) / 100,
                  average: Math.round(avgRevenue * 100) / 100,
                  currency: 'INR'
              },
              communication: {
                  totalCommunications: totalCommunications,
                  averagePerPatient: Math.round(avgCommunications * 100) / 100
              },
              messageDays: messageDayStats,
              generatedAt: new Date().toISOString()
          };

          console.log(`✅ Generated statistics for ${totalPatientsResult.count} patients`);
          res.json({ 
              success: true, 
              statistics 
          });

      } catch (error) {
          console.error('❌ Statistics error:', error);
          res.status(500).json({ 
              error: 'Failed to generate statistics',
              details: error.message 
          });
      }
  });

  // API endpoint to submit patient data (PHONE VALIDATION FIXED)
  app.post('/api/submit-patient', async (req, res) => {
      try {
          console.log('🏥 New patient submission received');
          console.log('📋 Request body:', JSON.stringify(req.body, null, 2));
          
          // Generate unique ID compatible with existing format
          function generatePatientId() {
              const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
              const prefix = 'rec';
              let result = prefix;
              for (let i = 0; i < 14; i++) {
                  result += chars.charAt(Math.floor(Math.random() * chars.length));
              }
              return result;
          }
          
          // Simple phone number processing - just digits only
          function cleanPhoneNumber(phoneInput) {
              if (!phoneInput) return '';
              
              // Remove all non-digit characters
              let phone = phoneInput.replace(/\D/g, '');
              
              // Limit to 10 digits max
              if (phone.length > 10) {
                  phone = phone.substring(0, 10);
              }
              
              // Add +91 prefix for Indian numbers
              if (phone.length === 10 && !phone.startsWith('0')) {
                  return '+91' + phone;
              }
              
              return phone;
          }
          
          // Enhanced validation
          const errors = [];
          
          // Get and clean form data
          const name = (req.body.name || req.body.Name || '').trim();
          const rawPhone = (req.body.phone || req.body.Phone || '').trim();
          const email = (req.body.email || req.body.Email || '').trim();
          
          // Clean phone number with enhanced processing
          const phone = cleanPhoneNumber(rawPhone);
          
          console.log('📱 Phone processing:', {
              raw: rawPhone,
              cleaned: phone
          });
          
          // Validation
          if (!name || name.length < 2) {
              errors.push('Name is required and must be at least 2 characters');
          }
          
          // Enhanced phone validation
          if (!phone) {
              errors.push('Phone number is required');
          } else if (phone.length < 10) {
              errors.push('Phone number must be at least 10 digits');
          } else if (phone.length > 16) {
              errors.push('Phone number is too long (max 16 characters)');
          } else if (!phone.match(/^\+?[\d]{10,15}$/)) {
              errors.push('Phone number format is invalid');
          }
          
          // Validate email if provided
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              errors.push('Please provide a valid email address');
          }
          
          if (errors.length > 0) {
              console.log('❌ Validation errors:', errors);
              return res.status(400).json({ 
                  error: 'Validation failed',
                  details: errors,
                  receivedData: {
                      name: name,
                      phone: phone,
                      rawPhone: rawPhone,
                      email: email
                  }
              });
          }

          // Import Supabase client
          let supabase;
          try {
              const supabaseModule = require('./lib/supabase-client');
              supabase = supabaseModule.supabase;
          } catch (importError) {
              console.error('❌ Could not import supabase client:', importError.message);
              return res.status(500).json({ 
                  error: 'Database connection not configured',
                  details: importError.message 
              });
          }

          // Generate unique ID
          const patientId = generatePatientId();
          console.log('🆔 Generated patient ID:', patientId);

          // Prepare health data for Notes field
          const healthData = [];
          if (req.body.current_treatment && req.body.current_treatment.trim()) {
              healthData.push(`Treatment: ${req.body.current_treatment.trim()}`);
          }
          if (req.body.age && parseInt(req.body.age) > 0) {
              healthData.push(`Age: ${req.body.age} years`);
          }
          if (req.body.weight && req.body.height && parseFloat(req.body.weight) > 0 && parseFloat(req.body.height) > 0) {
              const weight = parseFloat(req.body.weight);
              const height = parseFloat(req.body.height);
              const bmi = (weight / Math.pow(height / 100, 2)).toFixed(1);
              healthData.push(`BMI: ${bmi} (Weight: ${weight}kg, Height: ${height}cm)`);
          } else {
              if (req.body.weight && parseFloat(req.body.weight) > 0) healthData.push(`Weight: ${req.body.weight}kg`);
              if (req.body.height && parseFloat(req.body.height) > 0) healthData.push(`Height: ${req.body.height}cm`);
          }
          if (req.body.hba1c && parseFloat(req.body.hba1c) > 0) {
              healthData.push(`HbA1c: ${req.body.hba1c}%`);
          }

          // Map form fields to database columns with generated ID
          const patientData = {
              "id": patientId,
              "Name": name,
              "Phone": phone, // Now properly cleaned and validated
              "Email": email,
              "Category": "diabetes-patient",
              "Notes": healthData.length > 0 ? healthData.join(' | ') : 'Diabetes patient from web registration',
              "Communication Count": 0,
              "Labels": "diabetes ::: web-form ::: new-patient",
              " MessageDay": "", 
              "RevenueValue": 0,
              "createdTime": new Date().toISOString()
          };

          console.log('📊 Processed patient data:', JSON.stringify(patientData, null, 2));

          // Insert into database
          const { data, error } = await supabase
              .from('Patients')
              .insert([patientData])
              .select();

          if (error) {
              console.error('❌ Database insert error:', error);
              return res.status(500).json({ 
                  error: 'Failed to save patient data',
                  details: error.message,
                  code: error.code,
                  hint: error.hint
              });
          }

          console.log('✅ Diabetes patient created successfully:', data[0].id);
          res.json({ 
              success: true, 
              message: 'Diabetes patient registered successfully! Our healthcare team will contact you soon.',
              patient: {
                  id: data[0].id,
                  name: data[0].Name,
                  phone: data[0].Phone,
                  category: data[0].Category,
                  healthData: healthData.length > 0 ? healthData.join(' | ') : 'No health data provided'
              }
          });

      } catch (error) {
          console.error('❌ Submit patient error:', error);
          res.status(500).json({ 
              error: 'Internal server error',
              details: error.message,
              stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
          });
      }
  });

  // ============================================================================
  // SERVER STARTUP
  // ============================================================================

  app.listen(PORT, () => {
      console.log(`🚀 Healthcare Automation Server running on port ${PORT}`);
      console.log(`🏥 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📊 Database: Supabase`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`📋 API docs: http://localhost:${PORT}/api/patients`);
  });

} catch (error) {
  console.error('❌ Server startup error:', error.message);
  console.error('Full error:', error);
  process.exit(1);
}
