const logger = require('../utils/logger');
const config = require('../config/config');

class RedeemHandler {
    constructor() {
        this.redeemAttempts = 0;
        this.maxRetries = config.MAX_RETRIES;
    }

    async attemptRedeem(page) {
        this.redeemAttempts++;
        
        try {
            logger.info(`🎯 开始第${this.redeemAttempts}次兑换尝试...`);
            
            // 确保在正确的页面
            await page.goto(config.URLS.KFC_VOUCHER, { 
                waitUntil: 'networkidle2',
                timeout: 30000 
            });

            await this.delay(2000);

            // 查找并点击兑换按钮
            const redeemSuccess = await this.clickRedeemButton(page);
            if (!redeemSuccess) {
                throw new Error('无法找到或点击兑换按钮');
            }

            // 等待确认页面加载
            await this.delay(3000);

            // 处理确认对话框
            const confirmSuccess = await this.handleConfirmation(page);
            if (!confirmSuccess) {
                throw new Error('确认兑换失败');
            }

            // 验证兑换结果
            const verifyResult = await this.verifyRedemption(page);
            
            if (verifyResult.success) {
                logger.success('🎊 兑换成功！');
                await this.takeSuccessScreenshot(page);
                
                return {
                    success: true,
                    message: '兑换成功',
                    details: verifyResult.details
                };
            } else {
                throw new Error(verifyResult.error || '兑换验证失败');
            }
            
        } catch (error) {
            logger.failure(`第${this.redeemAttempts}次兑换失败`, error);
            
            // 截图保存错误状态
            await this.takeErrorScreenshot(page);
            
            // 如果还有重试机会
            if (this.redeemAttempts < this.maxRetries) {
                logger.info(`⏳ 等待${config.RETRY_DELAY/1000}秒后重试...`);
                await this.delay(config.RETRY_DELAY);
                return await this.attemptRedeem(page);
            }
            
            return {
                success: false,
                error: error.message,
                attempts: this.redeemAttempts
            };
        }
    }

    async clickRedeemButton(page) {
        try {
            // 多种可能的兑换按钮选择器
            const redeemSelectors = [
                '[data-bi-name="redeem"]',
                '.redeem-button',
                '.reward-redeem-button',
                'button[aria-label*="兑换"]',
                'button:contains("兑换")',
                '.c-call-to-action',
                '.primary-button'
            ];

            for (const selector of redeemSelectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        // 检查按钮是否可点击
                        const isClickable = await page.evaluate(el => {
                            return !el.disabled && 
                                   !el.classList.contains('disabled') && 
                                   el.getAttribute('aria-disabled') !== 'true' &&
                                   el.offsetParent !== null; // 检查是否可见
                        }, element);

                        if (isClickable) {
                            logger.info(`🖱️ 找到兑换按钮，使用选择器: ${selector}`);
                            
                            // 滚动到按钮位置
                            await page.evaluate(el => {
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }, element);
                            
                            await this.delay(1000);
                            
                            // 点击按钮
                            await element.click();
                            logger.success('兑换按钮点击成功');
                            return true;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            // 尝试通过文本内容查找按钮
            const buttons = await page.$$('button');
            for (const button of buttons) {
                try {
                    const text = await page.evaluate(el => el.textContent, button);
                    if (text && (text.includes('兑换') || text.includes('Redeem'))) {
                        const isClickable = await page.evaluate(el => {
                            return !el.disabled && !el.classList.contains('disabled');
                        }, button);
                        
                        if (isClickable) {
                            await button.click();
                            logger.success('通过文本找到并点击兑换按钮');
                            return true;
                        }
                    }
                } catch (e) {
                    continue;
                }
            }

            return false;
            
        } catch (error) {
            logger.failure('点击兑换按钮失败', error);
            return false;
        }
    }

    async handleConfirmation(page) {
        try {
            logger.info('🔍 查找确认对话框...');
            
            // 等待可能的确认对话框
            const confirmSelectors = [
                '.confirm-redeem-button',
                '.confirm-button',
                'button[aria-label*="确认"]',
                'button:contains("确认")',
                'button:contains("Confirm")',
                '.modal-confirm',
                '.dialog-confirm'
            ];

            // 等待一段时间让对话框出现
            await this.delay(2000);

            for (const selector of confirmSelectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        logger.info(`🖱️ 找到确认按钮，使用选择器: ${selector}`);
                        await element.click();
                        logger.success('确认按钮点击成功');
                        await this.delay(2000);
                        return true;
                    }
                } catch (e) {
                    continue;
                }
            }

            // 检查是否有模态对话框
            const modalButtons = await page.$$('.modal button, .dialog button');
            for (const button of modalButtons) {
                try {
                    const text = await page.evaluate(el => el.textContent, button);
                    if (text && (text.includes('确认') || text.includes('Confirm') || text.includes('是'))) {
                        await button.click();
                        logger.success('通过模态对话框确认');
                        await this.delay(2000);
                        return true;
                    }
                } catch (e) {
                    continue;
                }
            }

            // 如果没有找到确认按钮，可能不需要确认
            logger.info('未找到确认对话框，可能直接兑换成功');
            return true;
            
        } catch (error) {
            logger.warning('处理确认对话框时出错', error);
            return true; // 继续执行，可能不需要确认
        }
    }

    async verifyRedemption(page) {
        try {
            logger.info('✅ 验证兑换结果...');
            
            // 等待页面更新
            await this.delay(3000);

            // 检查成功标识
            const successIndicators = [
                '.success-message',
                '.redemption-success',
                '.order-success',
                '.confirmation-message'
            ];

            for (const selector of successIndicators) {
                const element = await page.$(selector);
                if (element) {
                    const text = await page.evaluate(el => el.textContent, element);
                    logger.success(`找到成功标识: ${text}`);
                    return {
                        success: true,
                        details: text
                    };
                }
            }

            // 检查页面URL变化
            const currentUrl = page.url();
            if (currentUrl.includes('success') || currentUrl.includes('confirmation') || currentUrl.includes('order')) {
                logger.success('URL显示兑换成功');
                return {
                    success: true,
                    details: '通过URL确认兑换成功'
                };
            }

            // 检查页面内容
            const pageContent = await page.content();
            const successKeywords = ['兑换成功', '订单确认', '兑换完成', 'successfully redeemed', 'order confirmed'];
            
            for (const keyword of successKeywords) {
                if (pageContent.includes(keyword)) {
                    logger.success(`页面内容确认兑换成功: ${keyword}`);
                    return {
                        success: true,
                        details: `通过关键词确认: ${keyword}`
                    };
                }
            }

            // 检查错误信息
            const errorKeywords = ['兑换失败', '库存不足', '积分不足', 'redemption failed', 'insufficient points'];
            for (const keyword of errorKeywords) {
                if (pageContent.includes(keyword)) {
                    return {
                        success: false,
                        error: `检测到错误: ${keyword}`
                    };
                }
            }

            // 如果没有明确的成功或失败标识，检查积分是否减少
            // 这需要在兑换前记录积分数量
            logger.warning('无法明确确认兑换结果');
            return {
                success: false,
                error: '无法验证兑换结果'
            };
            
        } catch (error) {
            logger.failure('验证兑换结果失败', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async takeSuccessScreenshot(page) {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `success_${timestamp}.png`;
            await page.screenshot({ 
                path: `screenshots/${filename}`,
                fullPage: true 
            });
            logger.info(`📸 成功截图已保存: ${filename}`);
        } catch (error) {
            logger.warning('保存成功截图失败', error);
        }
    }

    async takeErrorScreenshot(page) {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `error_${timestamp}.png`;
            await page.screenshot({ 
                path: `screenshots/${filename}`,
                fullPage: true 
            });
            logger.info(`📸 错误截图已保存: ${filename}`);
        } catch (error) {
            logger.warning('保存错误截图失败', error);
        }
    }

    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    reset() {
        this.redeemAttempts = 0;
    }
}

module.exports = RedeemHandler;