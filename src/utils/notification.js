const logger = require('./logger');
const config = require('../config/config');

class NotificationManager {
    constructor() {
        this.enabledMethods = [];
        this.initializeNotificationMethods();
    }

    initializeNotificationMethods() {
        // 这里可以根据配置启用不同的通知方式
        this.enabledMethods = ['console']; // 默认只启用控制台通知
        
        // 如果配置了邮件，可以启用邮件通知
        if (process.env.EMAIL_ENABLED === 'true') {
            this.enabledMethods.push('email');
        }
        
        // 如果配置了微信，可以启用微信通知
        if (process.env.WECHAT_ENABLED === 'true') {
            this.enabledMethods.push('wechat');
        }
    }

    async sendNotification(title, message, type = 'info') {
        const notification = {
            title,
            message,
            type,
            timestamp: new Date().toISOString()
        };

        logger.info(`📢 发送通知: ${title} - ${message}`);

        // 并行发送所有启用的通知方式
        const promises = this.enabledMethods.map(method => 
            this.sendByMethod(method, notification)
        );

        try {
            await Promise.allSettled(promises);
        } catch (error) {
            logger.warning('发送通知时出现错误', error);
        }
    }

    async sendByMethod(method, notification) {
        try {
            switch (method) {
                case 'console':
                    this.sendConsoleNotification(notification);
                    break;
                case 'email':
                    await this.sendEmailNotification(notification);
                    break;
                case 'wechat':
                    await this.sendWeChatNotification(notification);
                    break;
                default:
                    logger.warning(`未知的通知方式: ${method}`);
            }
        } catch (error) {
            logger.warning(`通过${method}发送通知失败`, error);
        }
    }

    sendConsoleNotification(notification) {
        const emoji = this.getEmojiByType(notification.type);
        console.log(`\n${emoji} ${notification.title}`);
        console.log(`📝 ${notification.message}`);
        console.log(`⏰ ${new Date(notification.timestamp).toLocaleString('zh-CN')}\n`);
    }

    async sendEmailNotification(notification) {
        // 这里可以集成邮件发送服务
        // 例如使用 nodemailer
        logger.info('邮件通知功能待实现');
    }

    async sendWeChatNotification(notification) {
        // 这里可以集成微信通知服务
        // 例如使用企业微信机器人或Server酱
        logger.info('微信通知功能待实现');
    }

    getEmojiByType(type) {
        const emojiMap = {
            'success': '🎉',
            'error': '❌',
            'warning': '⚠️',
            'info': 'ℹ️'
        };
        return emojiMap[type] || 'ℹ️';
    }

    // 快捷方法
    async success(title, message) {
        await this.sendNotification(title, message, 'success');
    }

    async error(title, message) {
        await this.sendNotification(title, message, 'error');
    }

    async warning(title, message) {
        await this.sendNotification(title, message, 'warning');
    }

    async info(title, message) {
        await this.sendNotification(title, message, 'info');
    }
}

module.exports = new NotificationManager();