const express = require('express');
const path = require('path');
const { migrateAirtableToSupabase } = require('./src/migration/migrate');
const { validateConfiguration } = require('./src/utils/validation');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/success', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'success.html'));
});

// API Routes
app.post('/api/migrate', async (req, res) => {
  try {
    console.log('🚀 Starting migration via API...');
    
    // Validate configuration
    const configValid = await validateConfiguration();
    if (!configValid) {
      return res.status(400).json({ 
        success: false, 
        error: 'Configuration validation failed. Please check your .env file.' 
      });
    }
    
    // Run migration
    await migrateAirtableToSupabase();
    
    res.json({ 
      success: true, 
      message: 'Migration completed successfully!' 
    });
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

app.get('/api/status', async (req, res) => {
  try {
    const configValid = await validateConfiguration();
    res.json({ 
      status: 'ready',
      configValid,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'error',
      error: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 Web interface: http://localhost:${PORT}`);
});

module.exports = app;
