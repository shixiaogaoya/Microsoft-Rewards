const winston = require('winston');
const path = require('path');
const fs = require('fs');
const config = require('../config/config');

// 确保日志目录存在
const logDir = path.dirname(config.LOG_FILE);
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

// 自定义日志格式
const logFormat = winston.format.combine(
    winston.format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ level, message, timestamp, stack }) => {
        const logMessage = stack || message;
        return `[${timestamp}] ${level.toUpperCase()}: ${logMessage}`;
    })
);

// 创建logger实例
const logger = winston.createLogger({
    level: config.LOG_LEVEL,
    format: logFormat,
    transports: [
        // 控制台输出
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                logFormat
            )
        }),
        // 文件输出
        new winston.transports.File({
            filename: config.LOG_FILE,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
            tailable: true
        }),
        // 错误日志单独文件
        new winston.transports.File({
            filename: path.join(logDir, 'error.log'),
            level: 'error',
            maxsize: 10 * 1024 * 1024,
            maxFiles: 3
        })
    ]
});

// 添加自定义方法
logger.success = (message, ...args) => {
    logger.info(`✅ ${message}`, ...args);
};

logger.warning = (message, ...args) => {
    logger.warn(`⚠️ ${message}`, ...args);
};

logger.failure = (message, ...args) => {
    logger.error(`❌ ${message}`, ...args);
};

module.exports = logger;