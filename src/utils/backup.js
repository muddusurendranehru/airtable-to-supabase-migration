const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

class BackupManager {
  constructor() {
    this.backupDir = path.join(__dirname, '../../backup');
    this.timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.backupId = uuidv4().substring(0, 8);
  }

  async createBackup() {
    try {
      console.log(chalk.blue('💾 Starting backup process...'));
      
      // Create backup directory structure
      const backupPath = path.join(this.backupDir, `backup-${this.timestamp}-${this.backupId}`);
      await fs.ensureDir(backupPath);
      
      // Create subdirectories
      const subdirs = ['airtable-export', 'supabase-import', 'logs', 'config'];
      for (const dir of subdirs) {
        await fs.ensureDir(path.join(backupPath, dir));
      }
      
      // Backup configuration files
      await this.backupConfigFiles(backupPath);
      
      // Backup existing exports if they exist
      await this.backupExistingExports(backupPath);
      
      // Backup logs
      await this.backupLogs(backupPath);
      
      // Create backup manifest
      await this.createBackupManifest(backupPath);
      
      console.log(chalk.green('✅ Backup completed successfully!'));
      console.log(chalk.blue(`📁 Backup location: ${backupPath}`));
      
      return backupPath;
    } catch (error) {
      console.error(chalk.red('❌ Backup failed:'), error.message);
      throw error;
    }
  }

  async backupConfigFiles(backupPath) {
    try {
      const configDir = path.join(backupPath, 'config');
      const filesToBackup = [
        '.env',
        'package.json',
        'server.js',
        'config.js'
      ];
      
      for (const file of filesToBackup) {
        const sourcePath = path.join(__dirname, '../../', file);
        if (await fs.pathExists(sourcePath)) {
          await fs.copy(sourcePath, path.join(configDir, file));
          console.log(chalk.gray(`📄 Backed up: ${file}`));
        }
      }
    } catch (error) {
      console.warn(chalk.yellow('⚠️  Config backup warning:'), error.message);
    }
  }

  async backupExistingExports(backupPath) {
    try {
      const sourceExportDir = path.join(__dirname, '../../backup/airtable-export');
      const targetExportDir = path.join(backupPath, 'airtable-export');
      
      if (await fs.pathExists(sourceExportDir)) {
        const files = await fs.readdir(sourceExportDir);
        if (files.length > 0) {
          await fs.copy(sourceExportDir, targetExportDir);
          console.log(chalk.gray(`📦 Backed up existing exports (${files.length} files)`));
        }
      }
    } catch (error) {
      console.warn(chalk.yellow('⚠️  Export backup warning:'), error.message);
    }
  }

  async backupLogs(backupPath) {
    try {
      const sourceLogsDir = path.join(__dirname, '../../logs');
      const targetLogsDir = path.join(backupPath, 'logs');
      
      if (await fs.pathExists(sourceLogsDir)) {
        await fs.copy(sourceLogsDir, targetLogsDir);
        console.log(chalk.gray('📋 Backed up logs'));
      }
    } catch (error) {
      console.warn(chalk.yellow('⚠️  Log backup warning:'), error.message);
    }
  }

  async createBackupManifest(backupPath) {
    const manifest = {
      backupId: this.backupId,
      timestamp: this.timestamp,
      createdAt: new Date().toISOString(),
      version: '1.0.0',
      description: 'Airtable to Supabase migration backup',
      files: [],
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      }
    };
    
    // Scan backup directory for files
    const scanDirectory = async (dir, relativePath = '') => {
      const items = await fs.readdir(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const relativeItemPath = path.join(relativePath, item);
        const stats = await fs.stat(fullPath);
        
        if (stats.isDirectory()) {
          await scanDirectory(fullPath, relativeItemPath);
        } else {
          manifest.files.push({
            path: relativeItemPath,
            size: stats.size,
            modified: stats.mtime.toISOString()
          });
        }
      }
    };
    
    await scanDirectory(backupPath);
    
    await fs.writeJson(
      path.join(backupPath, 'backup-manifest.json'),
      manifest,
      { spaces: 2 }
    );
    
    console.log(chalk.gray(`📋 Created backup manifest (${manifest.files.length} files)`));
  }

  async listBackups() {
    try {
      if (!await fs.pathExists(this.backupDir)) {
        return [];
      }
      
      const items = await fs.readdir(this.backupDir);
      const backups = [];
      
      for (const item of items) {
        const backupPath = path.join(this.backupDir, item);
        const stats = await fs.stat(backupPath);
        
        if (stats.isDirectory() && item.startsWith('backup-')) {
          const manifestPath = path.join(backupPath, 'backup-manifest.json');
          let manifest = null;
          
          if (await fs.pathExists(manifestPath)) {
            manifest = await fs.readJson(manifestPath);
          }
          
          backups.push({
            name: item,
            path: backupPath,
            size: await this.getDirectorySize(backupPath),
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime,
            manifest
          });
        }
      }
      
      return backups.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
      console.error(chalk.red('❌ Failed to list backups:'), error.message);
      return [];
    }
  }

  async getDirectorySize(dirPath) {
    try {
      let totalSize = 0;
      
      const scanDirectory = async (dir) => {
        const items = await fs.readdir(dir);
        
        for (const item of items) {
          const fullPath = path.join(dir, item);
          const stats = await fs.stat(fullPath);
          
          if (stats.isDirectory()) {
            await scanDirectory(fullPath);
          } else {
            totalSize += stats.size;
          }
        }
      };
      
      await scanDirectory(dirPath);
      return totalSize;
    } catch (error) {
      return 0;
    }
  }

  async restoreBackup(backupName) {
    try {
      console.log(chalk.blue(`🔄 Restoring backup: ${backupName}`));
      
      const backupPath = path.join(this.backupDir, backupName);
      if (!await fs.pathExists(backupPath)) {
        throw new Error(`Backup not found: ${backupName}`);
      }
      
      // Validate backup
      const manifestPath = path.join(backupPath, 'backup-manifest.json');
      if (!await fs.pathExists(manifestPath)) {
        throw new Error('Invalid backup: missing manifest file');
      }
      
      const manifest = await fs.readJson(manifestPath);
      console.log(chalk.gray(`📋 Backup info: ${manifest.description}`));
      
      // Restore exports
      const sourceExportDir = path.join(backupPath, 'airtable-export');
      const targetExportDir = path.join(__dirname, '../../backup/airtable-export');
      
      if (await fs.pathExists(sourceExportDir)) {
        await fs.ensureDir(targetExportDir);
        await fs.copy(sourceExportDir, targetExportDir);
        console.log(chalk.green('✅ Exports restored'));
      }
      
      console.log(chalk.green('✅ Backup restoration completed!'));
      return true;
    } catch (error) {
      console.error(chalk.red('❌ Backup restoration failed:'), error.message);
      throw error;
    }
  }
}

// CLI execution
if (require.main === module) {
  const backupManager = new BackupManager();
  const command = process.argv[2];
  
  const runCommand = async () => {
    try {
      switch (command) {
        case 'create':
          await backupManager.createBackup();
          break;
          
        case 'list':
          const backups = await backupManager.listBackups();
          if (backups.length === 0) {
            console.log(chalk.yellow('No backups found'));
          } else {
            console.log(chalk.blue('📋 Available backups:'));
            backups.forEach(backup => {
              const sizeMB = (backup.size / 1024 / 1024).toFixed(2);
              console.log(`  ${backup.name} (${sizeMB} MB) - ${backup.createdAt.toLocaleDateString()}`);
            });
          }
          break;
          
        case 'restore':
          const backupName = process.argv[3];
          if (!backupName) {
            console.error(chalk.red('❌ Please specify backup name'));
            process.exit(1);
          }
          await backupManager.restoreBackup(backupName);
          break;
          
        default:
          console.log(chalk.blue('💾 Backup Manager Commands:'));
          console.log('  npm run backup create  - Create a new backup');
          console.log('  npm run backup list    - List available backups');
          console.log('  npm run backup restore <name> - Restore a backup');
          break;
      }
    } catch (error) {
      console.error(chalk.red('💥 Backup operation failed:'), error.message);
      process.exit(1);
    }
  };
  
  runCommand();
}

module.exports = BackupManager;
