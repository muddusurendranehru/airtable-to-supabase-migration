const AirtableExporter = require('./export-airtable');
const SupabaseImporter = require('./import-supabase');
const { validateConfiguration } = require('../utils/validation');
const chalk = require('chalk');
require('dotenv').config();

class AirtableToSupabaseMigration {
  constructor() {
    this.exporter = new AirtableExporter();
    this.importer = new SupabaseImporter();
  }

  async migrateAirtableToSupabase() {
    try {
      console.log(chalk.blue('🚀 Starting Airtable to Supabase migration...'));
      
      // Step 1: Validate configuration
      console.log(chalk.yellow('🔍 Validating configuration...'));
      const configValid = await validateConfiguration();
      if (!configValid) {
        throw new Error('Configuration validation failed. Please check your .env file.');
      }
      
      // Step 2: Export from Airtable
      console.log(chalk.yellow('📤 Exporting data from Airtable...'));
      const exportData = await this.exporter.exportAllTables();
      
      // Step 3: Import to Supabase
      console.log(chalk.yellow('📥 Importing data to Supabase...'));
      const importResults = await this.importer.importFromExport();
      
      // Step 4: Generate summary
      await this.generateMigrationSummary(exportData, importResults);
      
      console.log(chalk.green('✅ Migration completed successfully!'));
      return { exportData, importResults };
    } catch (error) {
      console.error(chalk.red('❌ Migration failed:'), error.message);
      throw error;
    }
  }

  async generateMigrationSummary(exportData, importResults) {
    console.log(chalk.blue('\n📊 Migration Summary:'));
    console.log(chalk.gray('═'.repeat(50)));
    
    // Export summary
    console.log(chalk.cyan('📤 Export Summary:'));
    for (const [tableName, tableData] of Object.entries(exportData)) {
      console.log(`  ${tableName}: ${tableData.recordCount} records`);
    }
    
    console.log(chalk.gray('─'.repeat(50)));
    
    // Import summary
    console.log(chalk.cyan('📥 Import Summary:'));
    for (const [tableName, result] of Object.entries(importResults)) {
      const status = result.success ? chalk.green('✅') : chalk.red('❌');
      console.log(`  ${status} ${tableName}: ${result.imported} imported, ${result.skipped} skipped`);
      
      if (result.errors && result.errors.length > 0) {
        console.log(chalk.yellow(`    ⚠️  ${result.errors.length} errors`));
      }
    }
    
    console.log(chalk.gray('═'.repeat(50)));
  }

  async validateMigration(exportData, importResults) {
    console.log(chalk.yellow('🔍 Validating migration...'));
    
    let totalExported = 0;
    let totalImported = 0;
    let validationErrors = [];
    
    for (const [tableName, tableData] of Object.entries(exportData)) {
      const exportedCount = tableData.recordCount;
      const importedCount = importResults[tableName]?.imported || 0;
      
      totalExported += exportedCount;
      totalImported += importedCount;
      
      if (exportedCount !== importedCount) {
        validationErrors.push({
          table: tableName,
          exported: exportedCount,
          imported: importedCount,
          difference: exportedCount - importedCount
        });
      }
    }
    
    if (validationErrors.length === 0) {
      console.log(chalk.green(`✅ Migration validation passed: ${totalImported}/${totalExported} records migrated`));
      return true;
    } else {
      console.log(chalk.red(`❌ Migration validation failed: ${totalImported}/${totalExported} records migrated`));
      console.log(chalk.yellow('⚠️  Validation errors:'));
      validationErrors.forEach(error => {
        console.log(`  ${error.table}: ${error.exported} exported, ${error.imported} imported (diff: ${error.difference})`);
      });
      return false;
    }
  }
}

async function migrateAirtableToSupabase() {
  const migration = new AirtableToSupabaseMigration();
  const result = await migration.migrateAirtableToSupabase();
  
  // Validate the migration
  await migration.validateMigration(result.exportData, result.importResults);
  
  return result;
}

// CLI execution
if (require.main === module) {
  migrateAirtableToSupabase()
    .then(() => {
      console.log(chalk.green('🎉 Migration script completed successfully!'));
      process.exit(0);
    })
    .catch((error) => {
      console.error(chalk.red('💥 Migration script failed:'), error.message);
      process.exit(1);
    });
}

module.exports = { migrateAirtableToSupabase, AirtableToSupabaseMigration };
