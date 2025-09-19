const fs = require('fs').promises;
const path = require('path');
const logger = require('./logger');

class CookieManager {
    constructor() {
        this.cookieFile = path.join(__dirname, '../../cookies/rewards-cookies.json');
        this.ensureCookieDir();
    }

    async ensureCookieDir() {
        const cookieDir = path.dirname(this.cookieFile);
        try {
            await fs.mkdir(cookieDir, { recursive: true });
        } catch (error) {
            // 目录可能已存在
        }
    }

    /**
     * 保存Cookie到文件
     */
    async saveCookies(page) {
        try {
            const cookies = await page.cookies();
            await fs.writeFile(this.cookieFile, JSON.stringify(cookies, null, 2));
            logger.info('🍪 Cookie已保存');
            return true;
        } catch (error) {
            logger.error('保存Cookie失败', error);
            return false;
        }
    }

    /**
     * 从文件加载Cookie
     */
    async loadCookies(page) {
        try {
            const cookieData = await fs.readFile(this.cookieFile, 'utf8');
            const cookies = JSON.parse(cookieData);
            
            if (cookies && cookies.length > 0) {
                await page.setCookie(...cookies);
                logger.info('🍪 Cookie已加载');
                return true;
            }
            return false;
        } catch (error) {
            logger.info('🍪 未找到已保存的Cookie或加载失败');
            return false;
        }
    }

    /**
     * 检查Cookie是否存在且有效
     */
    async hasCookies() {
        try {
            const stats = await fs.stat(this.cookieFile);
            // 检查文件是否在24小时内创建（Cookie可能有时效性）
            const dayAgo = Date.now() - (24 * 60 * 60 * 1000);
            return stats.mtime.getTime() > dayAgo;
        } catch (error) {
            return false;
        }
    }

    /**
     * 清除保存的Cookie
     */
    async clearCookies() {
        try {
            await fs.unlink(this.cookieFile);
            logger.info('🍪 Cookie已清除');
            return true;
        } catch (error) {
            logger.info('🍪 没有Cookie需要清除');
            return false;
        }
    }

    /**
     * 验证登录状态
     */
    async verifyLoginStatus(page) {
        try {
            // 检查当前页面是否包含登录状态的标识
            const currentUrl = page.url();
            
            // 如果在登录页面，说明Cookie无效
            if (currentUrl.includes('login.live.com') || currentUrl.includes('oauth')) {
                return false;
            }

            // 检查是否在Rewards页面且有用户信息
            if (currentUrl.includes('rewards.bing.com')) {
                // 等待页面加载
                await page.waitForTimeout(3000);
                
                // 查找用户相关的元素（积分、用户名等）
                const userElements = await page.$$eval('*', elements => {
                    return elements.some(el => {
                        const text = el.textContent || '';
                        return /\d{1,3}(,\d{3})*/.test(text) && text.length < 20; // 可能是积分
                    });
                });

                return userElements;
            }

            return false;
        } catch (error) {
            logger.warning('验证登录状态失败', error);
            return false;
        }
    }
}

module.exports = CookieManager;