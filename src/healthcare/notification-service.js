const axios = require('axios');
const logger = require('../utils/logger');

// Twilio SMS integration
let twilioClient = null;
try {
    const twilio = require('twilio');
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        logger.info('✅ Twilio SMS client initialized');
    }
} catch (error) {
    logger.warn('⚠️ Twilio package not installed. SMS notifications will be disabled.');
}

class NotificationService {
    constructor() {
        this.telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
        this.telegramChatId = process.env.TELEGRAM_CHAT_ID;
        this.telegramApiUrl = `https://api.telegram.org/bot${this.telegramBotToken}`;
        
        // Twilio configuration
        this.twilioClient = twilioClient;
        this.twilioMessagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
        this.healthcarePhoneNumber = process.env.HEALTHCARE_PHONE_NUMBER || '+91-98765-43210';
    }

    /**
     * Send all notifications for a new patient
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     */
    async sendAllNotifications(patientData, patientId) {
        try {
            logger.info(`📢 Sending notifications for patient: ${patientData.name}`);

            const notifications = [];

            // Send Telegram notification
            if (this.telegramBotToken && this.telegramChatId) {
                notifications.push(this.sendTelegramNotification(patientData, patientId));
            } else {
                logger.warn('⚠️ Telegram credentials not configured');
            }

            // Send SMS notification via Twilio
            if (this.twilioClient && this.twilioMessagingServiceSid) {
                notifications.push(this.sendSMSNotification(patientData, patientId));
            } else {
                logger.warn('⚠️ Twilio SMS not configured');
            }

            // Send email notification (if configured)
            if (process.env.EMAIL_SERVICE_ENABLED === 'true') {
                notifications.push(this.sendEmailNotification(patientData, patientId));
            }

            // Wait for all notifications to complete
            const results = await Promise.allSettled(notifications);
            
            // Log results
            results.forEach((result, index) => {
                if (result.status === 'fulfilled') {
                    logger.info(`✅ Notification ${index + 1} sent successfully`);
                } else {
                    logger.error(`❌ Notification ${index + 1} failed:`, result.reason);
                }
            });

            logger.info(`📢 All notifications processed for patient: ${patientData.name}`);

        } catch (error) {
            logger.error(`❌ Notification service error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Send Telegram notification
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     */
    async sendTelegramNotification(patientData, patientId) {
        try {
            if (!this.telegramBotToken || !this.telegramChatId) {
                throw new Error('Telegram credentials not configured');
            }

            const message = this.formatTelegramMessage(patientData, patientId);
            
            const response = await axios.post(`${this.telegramApiUrl}/sendMessage`, {
                chat_id: this.telegramChatId,
                text: message,
                parse_mode: 'HTML',
                disable_web_page_preview: true
            });

            if (response.data.ok) {
                logger.info(`✅ Telegram notification sent successfully`);
                return { success: true, messageId: response.data.result.message_id };
            } else {
                throw new Error(`Telegram API error: ${response.data.description}`);
            }

        } catch (error) {
            logger.error(`❌ Telegram notification failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Send SMS notification via Twilio
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     */
    async sendSMSNotification(patientData, patientId) {
        try {
            if (!this.twilioClient || !this.twilioMessagingServiceSid) {
                throw new Error('Twilio SMS not configured');
            }

            const message = this.formatSMSMessage(patientData, patientId);
            const patientPhone = patientData.phone.replace(/[^0-9+]/g, '');

            // Send SMS to healthcare team
            const smsResult = await this.twilioClient.messages.create({
                body: message,
                messagingServiceSid: this.twilioMessagingServiceSid,
                to: this.healthcarePhoneNumber
            });

            logger.info(`✅ SMS notification sent successfully (SID: ${smsResult.sid})`);
            return { success: true, messageId: smsResult.sid };

        } catch (error) {
            logger.error(`❌ SMS notification failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Format message for SMS
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     * @returns {string} Formatted message
     */
    formatSMSMessage(patientData, patientId) {
        const timestamp = new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

        let message = `🏥 NEW DIABETES PATIENT LEAD\n\n`;
        message += `Name: ${patientData.name}\n`;
        message += `Phone: ${patientData.phone}\n`;
        
        if (patientData.email) {
            message += `Email: ${patientData.email}\n`;
        }
        
        if (patientData.age) {
            message += `Age: ${patientData.age} years\n`;
        }
        
        if (patientData.weight && patientData.height) {
            const bmi = (patientData.weight / Math.pow(patientData.height / 100, 2)).toFixed(1);
            message += `Weight: ${patientData.weight} kg\n`;
            message += `Height: ${patientData.height} cm\n`;
            message += `BMI: ${bmi}\n`;
        }
        
        if (patientData.hba1c) {
            message += `HbA1c: ${patientData.hba1c}%\n`;
        }
        
        if (patientData.current_treatment) {
            message += `Treatment: ${patientData.current_treatment.substring(0, 100)}${patientData.current_treatment.length > 100 ? '...' : ''}\n`;
        }
        
        message += `\nSubmitted: ${timestamp}\n`;
        message += `ID: ${patientId}\n`;
        message += `Source: ${patientData.lead_source || 'Unknown'}\n`;
        
        return message;
    }

    /**
     * Format message for Telegram
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     * @returns {string} Formatted message
     */
    formatTelegramMessage(patientData, patientId) {
        const timestamp = new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

        let message = `🏥 <b>NEW DIABETES PATIENT LEAD</b>\n\n`;
        message += `👤 <b>Name:</b> ${patientData.name}\n`;
        message += `📱 <b>Phone:</b> ${patientData.phone}\n`;
        
        if (patientData.email) {
            message += `📧 <b>Email:</b> ${patientData.email}\n`;
        }
        
        if (patientData.age) {
            message += `🎂 <b>Age:</b> ${patientData.age} years\n`;
        }
        
        if (patientData.weight && patientData.height) {
            const bmi = (patientData.weight / Math.pow(patientData.height / 100, 2)).toFixed(1);
            message += `⚖️ <b>Weight:</b> ${patientData.weight} kg\n`;
            message += `📏 <b>Height:</b> ${patientData.height} cm\n`;
            message += `📊 <b>BMI:</b> ${bmi}\n`;
        }
        
        if (patientData.hba1c) {
            message += `🔬 <b>HbA1c:</b> ${patientData.hba1c}%\n`;
        }
        
        if (patientData.current_treatment) {
            message += `💊 <b>Current Treatment:</b> ${patientData.current_treatment}\n`;
        }
        
        message += `\n📅 <b>Submitted:</b> ${timestamp}\n`;
        message += `🆔 <b>ID:</b> <code>${patientId}</code>\n`;
        message += `🌐 <b>Source:</b> ${patientData.lead_source || 'Unknown'}\n`;
        
        // Add action buttons
        message += `\n🔗 <b>Quick Actions:</b>\n`;
        message += `• Call: <a href="tel:${patientData.phone}">${patientData.phone}</a>\n`;
        message += `• WhatsApp: <a href="https://wa.me/${patientData.phone.replace(/[^0-9]/g, '')}">Send Message</a>\n`;
        
        return message;
    }

    /**
     * Send email notification (placeholder)
     * @param {Object} patientData - Patient information
     * @param {string} patientId - Patient UUID
     */
    async sendEmailNotification(patientData, patientId) {
        try {
            logger.info(`📧 Email notification would be sent for patient: ${patientData.name}`);
            // TODO: Implement email service integration
            return { success: true, message: 'Email notification placeholder' };
        } catch (error) {
            logger.error(`❌ Email notification failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Test Telegram connection
     * @returns {Object} Test result
     */
    async testTelegramConnection() {
        try {
            if (!this.telegramBotToken || !this.telegramChatId) {
                return { success: false, error: 'Telegram credentials not configured' };
            }

            const response = await axios.post(`${this.telegramApiUrl}/sendMessage`, {
                chat_id: this.telegramChatId,
                text: '🧪 Test notification from Healthcare Automation System\n\n✅ Telegram integration is working correctly!',
                parse_mode: 'HTML'
            });

            if (response.data.ok) {
                return { success: true, message: 'Telegram test successful' };
            } else {
                return { success: false, error: response.data.description };
            }

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Test Twilio SMS connection
     * @returns {Object} Test result
     */
    async testTwilioConnection() {
        try {
            if (!this.twilioClient || !this.twilioMessagingServiceSid) {
                return { success: false, error: 'Twilio SMS not configured' };
            }

            const testMessage = '🧪 Test SMS from Healthcare Automation System\n\n✅ Twilio SMS integration is working correctly!';

            const smsResult = await this.twilioClient.messages.create({
                body: testMessage,
                messagingServiceSid: this.twilioMessagingServiceSid,
                to: this.healthcarePhoneNumber
            });

            return { success: true, message: 'Twilio SMS test successful', messageId: smsResult.sid };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Get notification status
     * @returns {Object} Status information
     */
    getNotificationStatus() {
        return {
            telegram: {
                configured: !!(this.telegramBotToken && this.telegramChatId),
                botToken: this.telegramBotToken ? 'Configured' : 'Missing',
                chatId: this.telegramChatId ? 'Configured' : 'Missing'
            },
            sms: {
                configured: !!(this.twilioClient && this.twilioMessagingServiceSid),
                twilioClient: this.twilioClient ? 'Configured' : 'Missing',
                messagingServiceSid: this.twilioMessagingServiceSid ? 'Configured' : 'Missing'
            },
            email: {
                configured: process.env.EMAIL_SERVICE_ENABLED === 'true',
                enabled: process.env.EMAIL_SERVICE_ENABLED === 'true'
            }
        };
    }
}

module.exports = new NotificationService();
