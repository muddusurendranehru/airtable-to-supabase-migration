const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const ProgressBar = require('progress');
require('dotenv').config();

class AirtableExporter {
  constructor() {
    this.airtableApiKey = process.env.AIRTABLE_TOKEN;
    this.airtableBaseId = process.env.AIRTABLE_BASE_ID;
    this.exportDir = path.join(__dirname, '../../backup/airtable-export');
    
    if (!this.airtableApiKey || !this.airtableBaseId) {
      throw new Error('Missing Airtable configuration. Please check your .env file.');
    }
  }

  async exportAllTables() {
    try {
      console.log(chalk.blue('📤 Starting Airtable export...'));
      
      // Create export directory
      await fs.ensureDir(this.exportDir);
      
      // Get all tables from Airtable
      const tables = await this.getTableList();
      console.log(chalk.green(`Found ${tables.length} tables to export`));
      
      const progressBar = new ProgressBar('Exporting :table [:bar] :percent :etas', {
        complete: '█',
        incomplete: '░',
        width: 40,
        total: tables.length
      });
      
      const exportData = {};
      
      for (const table of tables) {
        progressBar.tick({ table: table.name });
        const tableData = await this.exportTable(table.name);
        exportData[table.name] = tableData;
        
        // Save individual table file
        await fs.writeJson(
          path.join(this.exportDir, `${table.name}.json`),
          tableData,
          { spaces: 2 }
        );
      }
      
      // Save complete export
      await fs.writeJson(
        path.join(this.exportDir, 'complete-export.json'),
        exportData,
        { spaces: 2 }
      );
      
      console.log(chalk.green('\n✅ Airtable export completed successfully!'));
      console.log(chalk.blue(`📁 Export saved to: ${this.exportDir}`));
      
      return exportData;
    } catch (error) {
      console.error(chalk.red('❌ Export failed:'), error.message);
      throw error;
    }
  }

  async getTableList() {
    try {
      const response = await axios.get(
        `https://api.airtable.com/v0/meta/bases/${this.airtableBaseId}/tables`,
        {
          headers: {
            'Authorization': `Bearer ${this.airtableApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response.data.tables.map(table => ({
        name: table.name,
        id: table.id,
        description: table.description
      }));
    } catch (error) {
      throw new Error(`Failed to get table list: ${error.message}`);
    }
  }

  async exportTable(tableName) {
    try {
      const records = [];
      let offset = null;
      
      do {
        const params = new URLSearchParams({
          'pageSize': '100'
        });
        
        if (offset) {
          params.append('offset', offset);
        }
        
        const response = await axios.get(
          `https://api.airtable.com/v0/${this.airtableBaseId}/${encodeURIComponent(tableName)}?${params}`,
          {
            headers: {
              'Authorization': `Bearer ${this.airtableApiKey}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        records.push(...response.data.records);
        offset = response.data.offset;
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      } while (offset);
      
      return {
        tableName,
        recordCount: records.length,
        exportedAt: new Date().toISOString(),
        records
      };
    } catch (error) {
      throw new Error(`Failed to export table ${tableName}: ${error.message}`);
    }
  }
}

// CLI execution
if (require.main === module) {
  const exporter = new AirtableExporter();
  exporter.exportAllTables()
    .then(() => {
      console.log(chalk.green('🎉 Export script completed!'));
      process.exit(0);
    })
    .catch((error) => {
      console.error(chalk.red('💥 Export script failed:'), error.message);
      process.exit(1);
    });
}

module.exports = AirtableExporter;
