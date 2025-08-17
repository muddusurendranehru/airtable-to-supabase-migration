const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class Logger {
    constructor() {
        this.logLevel = process.env.LOG_LEVEL || 'info';
        this.logFile = process.env.LOG_FILE || 'logs/healthcare-automation.log';
        this.logDir = path.dirname(this.logFile);
        
        // Ensure log directory exists
        this.ensureLogDirectory();
        
        // Log levels
        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3
        };
    }

    /**
     * Ensure log directory exists
     */
    async ensureLogDirectory() {
        try {
            await fs.ensureDir(this.logDir);
        } catch (error) {
            console.error('Failed to create log directory:', error);
        }
    }

    /**
     * Get current timestamp
     * @returns {string} Formatted timestamp
     */
    getTimestamp() {
        return new Date().toISOString();
    }

    /**
     * Format log message
     * @param {string} level - Log level
     * @param {string} message - Log message
     * @returns {string} Formatted log message
     */
    formatMessage(level, message) {
        const timestamp = this.getTimestamp();
        const levelUpper = level.toUpperCase().padEnd(5);
        return `[${timestamp}] ${levelUpper} ${message}`;
    }

    /**
     * Write log to file
     * @param {string} message - Log message
     */
    async writeToFile(message) {
        try {
            await fs.appendFile(this.logFile, message + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error);
        }
    }

    /**
     * Log message with color
     * @param {string} level - Log level
     * @param {string} message - Log message
     * @param {string} color - Chalk color function
     */
    logWithColor(level, message, color) {
        if (this.levels[level] <= this.levels[this.logLevel]) {
            const formattedMessage = this.formatMessage(level, message);
            console.log(color(formattedMessage));
            this.writeToFile(formattedMessage);
        }
    }

    /**
     * Log error message
     * @param {string} message - Error message
     * @param {Error} error - Error object (optional)
     */
    error(message, error = null) {
        let fullMessage = message;
        if (error) {
            fullMessage += `\n${error.stack || error.message}`;
        }
        this.logWithColor('error', fullMessage, chalk.red);
    }

    /**
     * Log warning message
     * @param {string} message - Warning message
     */
    warn(message) {
        this.logWithColor('warn', message, chalk.yellow);
    }

    /**
     * Log info message
     * @param {string} message - Info message
     */
    info(message) {
        this.logWithColor('info', message, chalk.blue);
    }

    /**
     * Log debug message
     * @param {string} message - Debug message
     */
    debug(message) {
        this.logWithColor('debug', message, chalk.gray);
    }

    /**
     * Log success message
     * @param {string} message - Success message
     */
    success(message) {
        this.logWithColor('info', message, chalk.green);
    }

    /**
     * Log patient submission
     * @param {Object} patientData - Patient data
     */
    logPatientSubmission(patientData) {
        this.info(`🏥 New patient submission: ${patientData.name} (${patientData.phone})`);
        this.debug(`Patient details: ${JSON.stringify(patientData, null, 2)}`);
    }

    /**
     * Log notification sent
     * @param {string} type - Notification type
     * @param {string} patientName - Patient name
     * @param {Object} result - Notification result
     */
    logNotification(type, patientName, result) {
        if (result.success) {
            this.success(`📢 ${type} notification sent for ${patientName}`);
        } else {
            this.error(`📢 ${type} notification failed for ${patientName}: ${result.error}`);
        }
    }

    /**
     * Log database operation
     * @param {string} operation - Database operation
     * @param {string} table - Table name
     * @param {Object} result - Operation result
     */
    logDatabaseOperation(operation, table, result) {
        if (result.success) {
            this.info(`💾 Database ${operation} successful on ${table}`);
        } else {
            this.error(`💾 Database ${operation} failed on ${table}: ${result.error}`);
        }
    }

    /**
     * Log API request
     * @param {string} method - HTTP method
     * @param {string} path - Request path
     * @param {string} ip - Client IP
     * @param {number} statusCode - Response status code
     * @param {number} responseTime - Response time in ms
     */
    logApiRequest(method, path, ip, statusCode, responseTime) {
        const statusColor = statusCode >= 400 ? chalk.red : statusCode >= 300 ? chalk.yellow : chalk.green;
        const message = `${method} ${path} - ${ip} - ${statusColor(statusCode)} - ${responseTime}ms`;
        this.info(message);
    }

    /**
     * Get log file path
     * @returns {string} Log file path
     */
    getLogFilePath() {
        return this.logFile;
    }

    /**
     * Get recent logs
     * @param {number} lines - Number of lines to retrieve
     * @returns {Promise<Array>} Recent log lines
     */
    async getRecentLogs(lines = 100) {
        try {
            if (!await fs.pathExists(this.logFile)) {
                return [];
            }

            const content = await fs.readFile(this.logFile, 'utf8');
            const logLines = content.split('\n').filter(line => line.trim());
            return logLines.slice(-lines);
        } catch (error) {
            this.error('Failed to read recent logs:', error);
            return [];
        }
    }

    /**
     * Clear log file
     */
    async clearLogs() {
        try {
            await fs.writeFile(this.logFile, '');
            this.info('Log file cleared');
        } catch (error) {
            this.error('Failed to clear log file:', error);
        }
    }

    /**
     * Get log statistics
     * @returns {Promise<Object>} Log statistics
     */
    async getLogStats() {
        try {
            if (!await fs.pathExists(this.logFile)) {
                return { totalLines: 0, fileSize: 0, lastModified: null };
            }

            const stats = await fs.stat(this.logFile);
            const content = await fs.readFile(this.logFile, 'utf8');
            const lines = content.split('\n').filter(line => line.trim());

            return {
                totalLines: lines.length,
                fileSize: stats.size,
                lastModified: stats.mtime,
                logLevel: this.logLevel
            };
        } catch (error) {
            this.error('Failed to get log statistics:', error);
            return { error: error.message };
        }
    }
}

// Create singleton instance
const logger = new Logger();

module.exports = logger;
