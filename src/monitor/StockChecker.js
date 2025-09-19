const logger = require('../utils/logger');
const config = require('../config/config');

class StockChecker {
    constructor() {
        this.lastStockStatus = null;
    }

    async checkStock(page) {
        try {
            logger.info('🔍 检查库存状态...');
            
            // 导航到肯德基消费券页面
            await page.goto(config.URLS.KFC_VOUCHER, { 
                waitUntil: 'networkidle2',
                timeout: 30000 
            });

            // 等待页面加载
            await this.delay(2000);

            // 获取当前积分
            const currentPoints = await this.getCurrentPoints(page);
            
            // 检查库存状态
            const stockStatus = await this.checkAvailability(page);
            
            // 检查价格信息
            const productInfo = await this.getProductInfo(page);
            
            const result = {
                available: stockStatus.available,
                currentPoints: currentPoints,
                requiredPoints: productInfo.points,
                productName: productInfo.name,
                stockMessage: stockStatus.message,
                timestamp: new Date().toISOString()
            };

            // 记录状态变化
            if (this.lastStockStatus && this.lastStockStatus.available !== result.available) {
                if (result.available) {
                    logger.success('🎉 库存状态变化: 无库存 → 有库存');
                } else {
                    logger.warning('📉 库存状态变化: 有库存 → 无库存');
                }
            }

            this.lastStockStatus = result;
            return result;
            
        } catch (error) {
            logger.failure('检查库存失败', error);
            throw error;
        }
    }

    async getCurrentPoints(page) {
        try {
            // 等待页面完全加载
            await page.waitForTimeout(3000);
            
            // 尝试多个可能的积分选择器（更新为微软Rewards实际使用的选择器）
            const pointsSelectors = [
                '[data-bi-name="points-balance"]',
                '.c-subheading-3',
                '.points-balance',
                '.reward-points-balance',
                '[aria-label*="积分"]',
                '[aria-label*="points"]',
                '.mee-rewards-points-balance',
                '.points-display'
            ];

            logger.info('🔍 正在查找积分信息...');
            
            // 先尝试直接查找包含数字的元素
            const allElements = await page.$$('*');
            for (const element of allElements) {
                try {
                    const text = await page.evaluate(el => el.textContent?.trim(), element);
                    if (text && /^\d{1,3}(,\d{3})*$/.test(text.replace(/[^\d,]/g, ''))) {
                        const points = this.extractPointsFromText(text);
                        if (points > 1000) { // 假设积分应该大于1000
                            logger.info(`✅ 找到积分: ${points} (选择器: 直接搜索)`);
                            return points;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            // 如果直接搜索失败，使用预定义选择器
            for (const selector of pointsSelectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        const pointsText = await page.evaluate(el => el.textContent, element);
                        const points = this.extractPointsFromText(pointsText);
                        if (points !== null && points > 0) {
                            logger.info(`✅ 找到积分: ${points} (选择器: ${selector})`);
                            return points;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            // 截图以便调试
            await page.screenshot({ path: `screenshots/points-debug-${Date.now()}.png`, fullPage: true });
            logger.warning('⚠️ 无法获取当前积分信息，已保存调试截图');
            return 0;
            
        } catch (error) {
            logger.warning('获取积分失败', error);
            return 0;
        }
    }

    async checkAvailability(page) {
        try {
            // 检查是否有"缺货"或"不可用"的标识
            const outOfStockSelectors = [
                '.out-of-stock',
                '.unavailable',
                '.sold-out',
                '[data-testid="out-of-stock"]',
                '.reward-unavailable'
            ];

            for (const selector of outOfStockSelectors) {
                const element = await page.$(selector);
                if (element) {
                    const text = await page.evaluate(el => el.textContent, element);
                    return {
                        available: false,
                        message: text.trim()
                    };
                }
            }

            // 检查兑换按钮是否可用
            const redeemButtonSelectors = [
                '[data-bi-name="redeem"]',
                '.redeem-button',
                '.reward-redeem-button',
                'button[aria-label*="兑换"]'
            ];

            for (const selector of redeemButtonSelectors) {
                const element = await page.$(selector);
                if (element) {
                    const isDisabled = await page.evaluate(el => {
                        return el.disabled || el.classList.contains('disabled') || 
                               el.getAttribute('aria-disabled') === 'true';
                    }, element);

                    if (!isDisabled) {
                        return {
                            available: true,
                            message: '库存充足'
                        };
                    }
                }
            }

            // 通过页面文本内容判断
            const pageContent = await page.content();
            const unavailableKeywords = ['缺货', '售罄', '不可用', '暂时无法兑换', 'out of stock'];
            
            for (const keyword of unavailableKeywords) {
                if (pageContent.includes(keyword)) {
                    return {
                        available: false,
                        message: `检测到关键词: ${keyword}`
                    };
                }
            }

            // 默认认为有库存
            return {
                available: true,
                message: '状态未知，假设有库存'
            };
            
        } catch (error) {
            logger.warning('检查可用性失败', error);
            return {
                available: false,
                message: '检查失败'
            };
        }
    }

    async getProductInfo(page) {
        try {
            // 获取产品名称
            const nameSelectors = [
                '.c-heading-6',
                '.product-title',
                '.reward-title',
                'h1', 'h2', 'h3'
            ];

            let productName = config.TARGET_PRODUCT_NAME;
            for (const selector of nameSelectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        const name = await page.evaluate(el => el.textContent, element);
                        if (name && name.includes('肯德基')) {
                            productName = name.trim();
                            break;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            // 获取所需积分
            const pointsSelectors = [
                '.reward-points',
                '.points-required',
                '.price-points',
                '[data-testid="points"]'
            ];

            let requiredPoints = config.TARGET_PRODUCT_POINTS;
            for (const selector of pointsSelectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        const pointsText = await page.evaluate(el => el.textContent, element);
                        const points = this.extractPointsFromText(pointsText);
                        if (points !== null) {
                            requiredPoints = points;
                            break;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            return {
                name: productName,
                points: requiredPoints
            };
            
        } catch (error) {
            logger.warning('获取产品信息失败', error);
            return {
                name: config.TARGET_PRODUCT_NAME,
                points: config.TARGET_PRODUCT_POINTS
            };
        }
    }

    extractPointsFromText(text) {
        if (!text) return null;
        
        // 匹配数字（可能包含逗号分隔符）
        const matches = text.match(/[\d,]+/g);
        if (matches) {
            // 取最大的数字作为积分值
            const numbers = matches.map(match => parseInt(match.replace(/,/g, '')));
            return Math.max(...numbers);
        }
        
        return null;
    }

    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = StockChecker;