const { createClient } = require('@supabase/supabase-js');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const ProgressBar = require('progress');
require('dotenv').config();

class SupabaseImporter {
  constructor() {
    this.supabaseUrl = process.env.SUPABASE_URL;
    this.supabaseKey = process.env.SUPABASE_ANON_KEY;
    this.importDir = path.join(__dirname, '../../backup/airtable-export');

    if (!this.supabaseUrl || !this.supabaseKey) {
      throw new Error('Missing Supabase configuration. Please check your .env file.');
    }

    // 🔧 FIX: Create fresh client instance to avoid schema cache issues
    this.supabase = createClient(this.supabaseUrl, this.supabaseKey, {
      auth: {
        persistSession: false
      }
    });
  }

  async importFromExport() {
    try {
      console.log(chalk.blue('📥 Starting Supabase import...'));

      // Check if export directory exists
      if (!await fs.pathExists(this.importDir)) {
        throw new Error(`Export directory not found: ${this.importDir}`);
      }

      // Load complete export
      const exportPath = path.join(this.importDir, 'complete-export.json');
      if (!await fs.pathExists(exportPath)) {
        throw new Error(`Complete export file not found: ${exportPath}`);
      }

      const exportData = await fs.readJson(exportPath);
      const tables = Object.keys(exportData);

      console.log(chalk.green(`Found ${tables.length} tables to import`));

      const progressBar = new ProgressBar('Importing :table [:bar] :percent :etas', {
        complete: '█',
        incomplete: '░',
        width: 40,
        total: tables.length
      });

      const importResults = {};

      for (const tableName of tables) {
        progressBar.tick({ table: tableName });
        const tableData = exportData[tableName];
        const result = await this.importTable(tableName, tableData.records);
        importResults[tableName] = result;
      }

      // Save import results
      await fs.writeJson(
        path.join(this.importDir, 'import-results.json'),
        {
          importedAt: new Date().toISOString(),
          results: importResults
        },
        { spaces: 2 }
      );

      console.log(chalk.green('\n✅ Supabase import completed successfully!'));
      console.log(chalk.blue(`📁 Import results saved to: ${this.importDir}/import-results.json`));

      return importResults;
    } catch (error) {
      console.error(chalk.red('❌ Supabase import failed:'), error.message);
      throw error;
    }
  }

  async importTable(tableName, records) {
    try {
      console.log(chalk.blue(`\nImporting ${records.length} records to ${tableName}...`));

      if (records.length === 0) {
        return {
          success: true,
          imported: 0,
          skipped: 0,
          errors: []
        };
      }

      // 🔧 FIX: Test table access first with exact column names
      await this.validateTableAccess(tableName);

      const transformedRecords = records.map(record => this.transformRecord(record));

      // Insert records in batches
      const batchSize = 50; // Reduced batch size for better error handling
      const batches = [];
      for (let i = 0; i < transformedRecords.length; i += batchSize) {
        batches.push(transformedRecords.slice(i, i + batchSize));
      }

      let totalImported = 0;
      let totalSkipped = 0;
      const errors = [];

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        try {
          console.log(chalk.yellow(`Processing batch ${i + 1}/${batches.length} (${batch.length} records)...`));
          
          // 🔧 FIX: Use explicit column mapping to handle case sensitivity
          const mappedBatch = batch.map(record => this.mapToExactColumns(record));
          
          const { data, error } = await this.supabase
            .from(tableName)
            .insert(mappedBatch)
            .select();

          if (error) {
            console.error(chalk.red(`❌ Batch ${i + 1} failed:`), error.message);
            errors.push({
              batch: i + 1,
              batchSize: batch.length,
              error: error.message
            });
          } else {
            totalImported += data.length;
            console.log(chalk.green(`✅ Batch ${i + 1} imported: ${data.length} records`));
          }
        } catch (error) {
          console.error(chalk.red(`❌ Batch ${i + 1} exception:`), error.message);
          errors.push({
            batch: i + 1,
            batchSize: batch.length,
            error: error.message
          });
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      return {
        success: errors.length === 0,
        imported: totalImported,
        skipped: totalSkipped,
        errors
      };
    } catch (error) {
      throw new Error(`Failed to import table ${tableName}: ${error.message}`);
    }
  }

  // 🔧 FIX: Validate table access with exact column names
  async validateTableAccess(tableName) {
    try {
      console.log(chalk.blue(`Validating table access for ${tableName}...`));
      
      // Test with exact column names that we know exist
      const { data, error } = await this.supabase
        .from(tableName)
        .select('id, "Name", "Phone", "Email", "Category", "Notes", "Communication Count", "Labels", " MessageDay", "RevenueValue"')
        .limit(1);

      if (error) {
        throw new Error(`Table validation failed: ${error.message}`);
      }

      console.log(chalk.green(`✅ Table ${tableName} accessible with all columns`));
      return true;
    } catch (error) {
      throw new Error(`Failed to validate table ${tableName}: ${error.message}`);
    }
  }

  // 🔧 FIX: Map Airtable fields to exact Supabase column names
  mapToExactColumns(record) {
    const mapped = {
      id: record.id,
      createdTime: record.createdTime
    };

    // Map each field to exact column name with proper case
    if (record.fields) {
      Object.keys(record.fields).forEach(fieldName => {
        const value = record.fields[fieldName];
        
        // Map to exact column names with proper case
        switch (fieldName) {
          case 'Name':
            mapped['Name'] = value;
            break;
          case 'Phone':
            mapped['Phone'] = value;
            break;
          case 'Email':
            mapped['Email'] = value;
            break;
          case 'Category':
            mapped['Category'] = value;
            break;
          case 'Notes':
            mapped['Notes'] = value;
            break;
          case 'Communication Count':
            mapped['Communication Count'] = value;
            break;
          case 'Labels':
            mapped['Labels'] = value;
            break;
          case ' MessageDay': // Note: has leading space
            mapped[' MessageDay'] = value;
            break;
          case 'RevenueValue':
            mapped['RevenueValue'] = value;
            break;
          default:
            // For any other fields, use the exact field name
            mapped[fieldName] = value;
        }
      });
    }

    return mapped;
  }

  transformRecord(airtableRecord) {
    // 🔧 FIX: Transform to match EXACT Supabase table structure
    const transformed = {
      id: airtableRecord.id,
      createdTime: airtableRecord.createdTime  // Match Supabase column name exactly
    };

    // Add all fields from Airtable exactly as they are
    if (airtableRecord.fields) {
      Object.keys(airtableRecord.fields).forEach(key => {
        const value = airtableRecord.fields[key];
        
        // Keep field names exactly as they are (including spaces)
        transformed[key] = value;
      });
    }

    return transformed;
  }

  async validateTableStructure(tableName) {
    try {
      // 🔧 FIX: Use table name without extra quotes for Supabase client
      const { data, error } = await this.supabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (error) {
        throw new Error(`Table ${tableName} does not exist or is not accessible`);
      }

      return true;
    } catch (error) {
      throw new Error(`Failed to validate table ${tableName}: ${error.message}`);
    }
  }
}

// CLI execution
if (require.main === module) {
  const importer = new SupabaseImporter();
  importer.importFromExport()
    .then(() => {
      console.log(chalk.green('🎉 Import script completed!'));
      process.exit(0);
    })
    .catch((error) => {
      console.error(chalk.red('💥 Import script failed:'), error.message);
      process.exit(1);
    });
}

module.exports = SupabaseImporter;
