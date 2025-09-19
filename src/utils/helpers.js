const fs = require('fs').promises;
const path = require('path');
const logger = require('./logger');

class Helpers {
    /**
     * 确保目录存在，如果不存在则创建
     */
    static async ensureDirectoryExists(dirPath) {
        try {
            await fs.access(dirPath);
        } catch (error) {
            if (error.code === 'ENOENT') {
                await fs.mkdir(dirPath, { recursive: true });
                logger.info(`📁 创建目录: ${dirPath}`);
            } else {
                throw error;
            }
        }
    }

    /**
     * 延迟执行
     */
    static delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 随机延迟（模拟人类操作）
     */
    static randomDelay(min = 1000, max = 3000) {
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        return this.delay(delay);
    }

    /**
     * 重试执行函数
     */
    static async retry(fn, maxRetries = 3, delayMs = 1000) {
        let lastError;
        
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                logger.warning(`重试 ${i + 1}/${maxRetries} 失败:`, error.message);
                
                if (i < maxRetries - 1) {
                    await this.delay(delayMs);
                }
            }
        }
        
        throw lastError;
    }

    /**
     * 格式化时间
     */
    static formatTime(date = new Date()) {
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    /**
     * 格式化持续时间
     */
    static formatDuration(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
            return `${hours}小时${minutes % 60}分钟`;
        } else if (minutes > 0) {
            return `${minutes}分钟${seconds % 60}秒`;
        } else {
            return `${seconds}秒`;
        }
    }

    /**
     * 生成随机用户代理
     */
    static getRandomUserAgent() {
        const userAgents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/120.0.0.0 Safari/537.36'
        ];
        
        return userAgents[Math.floor(Math.random() * userAgents.length)];
    }

    /**
     * 清理旧文件
     */
    static async cleanupOldFiles(directory, maxAge = 7 * 24 * 60 * 60 * 1000) { // 默认7天
        try {
            const files = await fs.readdir(directory);
            const now = Date.now();
            
            for (const file of files) {
                const filePath = path.join(directory, file);
                const stats = await fs.stat(filePath);
                
                if (now - stats.mtime.getTime() > maxAge) {
                    await fs.unlink(filePath);
                    logger.info(`🗑️ 删除旧文件: ${file}`);
                }
            }
        } catch (error) {
            logger.warning('清理旧文件失败', error);
        }
    }

    /**
     * 验证邮箱格式
     */
    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * 安全地解析JSON
     */
    static safeJsonParse(str, defaultValue = null) {
        try {
            return JSON.parse(str);
        } catch (error) {
            return defaultValue;
        }
    }

    /**
     * 获取系统信息
     */
    static getSystemInfo() {
        const os = require('os');
        return {
            platform: os.platform(),
            arch: os.arch(),
            release: os.release(),
            totalMemory: Math.round(os.totalmem() / 1024 / 1024 / 1024) + 'GB',
            freeMemory: Math.round(os.freemem() / 1024 / 1024 / 1024) + 'GB',
            cpus: os.cpus().length,
            uptime: this.formatDuration(os.uptime() * 1000)
        };
    }

    /**
     * 检查网络连接
     */
    static async checkNetworkConnection(url = 'https://www.microsoft.com') {
        try {
            const { default: fetch } = await import('node-fetch');
            const response = await fetch(url, { 
                method: 'HEAD',
                timeout: 5000 
            });
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    /**
     * 生成唯一ID
     */
    static generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * 截断文本
     */
    static truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) {
            return text;
        }
        return text.substr(0, maxLength - 3) + '...';
    }
}

module.exports = Helpers;