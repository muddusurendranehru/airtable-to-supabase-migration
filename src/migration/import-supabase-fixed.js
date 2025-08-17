const { createClient } = require('@supabase/supabase-js');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
require('dotenv').config();

// Create fresh Supabase client to avoid schema cache issues
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false // Disable caching
    }
  }
);

async function testDatabaseConnection() {
  console.log(chalk.blue('🔍 Testing database connection and column access...'));
  
  try {
    // Test table access
    const { data: testData, error: testError } = await supabase
      .from('Patients')
      .select('*')
      .limit(1);
    
    if (testError) {
      console.error(chalk.red('❌ Table access failed:'), testError.message);
      return false;
    }
    
    // Test specific columns with exact case
    const { data: emailTest, error: emailError } = await supabase
      .from('Patients')
      .select('"Email"')
      .limit(1);
    
    if (emailError) {
      console.error(chalk.red('❌ Email column access failed:'), emailError.message);
      return false;
    }
    
    console.log(chalk.green('✅ Database connection and Email column access verified'));
    return true;
    
  } catch (error) {
    console.error(chalk.red('❌ Database test failed:'), error.message);
    return false;
  }
}

async function importAirtableData() {
  console.log(chalk.blue('🚀 Starting Airtable to Supabase migration...'));
  
  // Test connection first
  const connectionOk = await testDatabaseConnection();
  if (!connectionOk) {
    console.error(chalk.red('❌ Stopping migration due to connection issues'));
    return;
  }
  
  try {
    // Load exported Airtable data
    const exportPath = path.join(__dirname, '../../backup/airtable-export/complete-export.json');
    if (!await fs.pathExists(exportPath)) {
      throw new Error(`Export file not found: ${exportPath}`);
    }
    
    const exportData = await fs.readJson(exportPath);
    const patientsData = exportData.Patients.records;
    
    console.log(chalk.green(`📊 Found ${patientsData.length} patient records to import`));
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < patientsData.length; i++) {
      const airtableRecord = patientsData[i];
      
      try {
        // Map Airtable fields to Supabase columns with exact case
        const patientData = {
          "id": airtableRecord.id,
          "createdTime": airtableRecord.createdTime,
          "Name": airtableRecord.fields.Name || '',
          "Phone": airtableRecord.fields.Phone || '',
          "Email": airtableRecord.fields.Email || '', // Handle Email field
          "Category": airtableRecord.fields.Category || '',
          "Notes": airtableRecord.fields.Notes || '',
          "Communication Count": airtableRecord.fields["Communication Count"] || 0,
          "Labels": airtableRecord.fields.Labels || '',
          " MessageDay": airtableRecord.fields[" MessageDay"] || '', // Note the space
          "RevenueValue": airtableRecord.fields.RevenueValue || 0
        };
        
        // Insert with exact column name matching
        const { data, error } = await supabase
          .from('Patients')
          .insert([patientData]);
        
        if (error) {
          console.error(chalk.red(`❌ Error importing record ${i + 1}:`), error.message);
          console.error(chalk.yellow('Record data:'), patientData);
          errorCount++;
          
          // Stop on first error to debug
          break;
        } else {
          successCount++;
          if (successCount % 50 === 0) {
            console.log(chalk.green(`✅ Imported ${successCount} records...`));
          }
        }
        
      } catch (recordError) {
        console.error(chalk.red(`❌ Exception importing record ${i + 1}:`), recordError.message);
        errorCount++;
        break;
      }
    }
    
    console.log(chalk.blue(`\n📈 Migration Summary:`));
    console.log(chalk.green(`✅ Successful imports: ${successCount}`));
    console.log(chalk.red(`❌ Failed imports: ${errorCount}`));
    
    if (errorCount === 0) {
      console.log(chalk.green(`🎉 Migration completed successfully!`));
    }
    
    // Save results
    await fs.writeJson(
      path.join(__dirname, '../../backup/airtable-export/import-results-fixed.json'),
      {
        importedAt: new Date().toISOString(),
        successCount,
        errorCount,
        totalRecords: patientsData.length
      },
      { spaces: 2 }
    );
    
  } catch (error) {
    console.error(chalk.red('❌ Migration failed:'), error.message);
  }
}

// CLI execution
if (require.main === module) {
  importAirtableData()
    .then(() => {
      console.log(chalk.green('🎉 Import script completed!'));
      process.exit(0);
    })
    .catch((error) => {
      console.error(chalk.red('💥 Import script failed:'), error.message);
      process.exit(1);
    });
}

module.exports = { importAirtableData, testDatabaseConnection };
