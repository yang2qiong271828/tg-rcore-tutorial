import puppeteer from 'puppeteer';
import { Product } from '../types';

export class PDScraper {
  async scrape(keyword: string, limit: number = 10): Promise<Product[]> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    const products: Product[] = [];
    
    try {
      // 拼多多搜索页面
      await page.goto(`https://mobile.yangkeduo.com/search_result.html?search_key=${encodeURIComponent(keyword)}`, {
        waitUntil: 'networkidle2'
      });
      
      // 等待商品列表加载
      await page.waitForSelector('.search_result_item', { timeout: 10000 });
      
      // 提取商品信息
      const items = await page.$$('.search_result_item');
      
      for (let i = 0; i < Math.min(items.length, limit); i++) {
        const item = items[i];
        
        try {
          // 商品名称
          const nameElement = await item.$('.title');
          const name = nameElement ? await nameElement.evaluate(el => el.textContent?.trim() || '') : '';
          
          // 商品价格
          const priceElement = await item.$('.price .price_text');
          const priceText = priceElement ? await priceElement.evaluate(el => el.textContent || '') : '0';
          const price = parseFloat(priceText.replace(/[^0-9.]/g, '')) || 0;
          
          // 商品销量
          const salesElement = await item.$('.sales');
          const salesText = salesElement ? await salesElement.evaluate(el => el.textContent || '') : '0';
          const sales = parseInt(salesText.replace(/[^0-9]/g, '')) || 0;
          
          // 店铺名称
          const shopElement = await item.$('.shop_name');
          const shop = shopElement ? await shopElement.evaluate(el => el.textContent?.trim() || '') : '';
          
          // 商品链接
          const linkElement = await item.$('a');
          const url = linkElement ? await linkElement.evaluate(el => el.getAttribute('href') || '') : '';
          const fullUrl = url.startsWith('http') ? url : `https://mobile.yangkeduo.com${url}`;
          
          // 商品图片
          const imageElement = await item.$('.image img');
          const image = imageElement ? await imageElement.evaluate(el => el.getAttribute('src') || '') : '';
          const fullImage = image.startsWith('http') ? image : `https:${image}`;
          
          // 店铺评分（拼多多商品页面通常不直接显示店铺评分，这里设置为默认值）
          const rating = 4.5; // 默认评分
          
          if (name && price > 0) {
            products.push({
              id: `pdd_${Date.now()}_${i}`,
              name,
              price,
              sales,
              rating,
              shop,
              url: fullUrl,
              platform: '拼多多',
              image: fullImage,
              crawlTime: new Date().toISOString()
            });
          }
        } catch (error) {
          console.error(`拼多多商品解析错误: ${error}`);
          continue;
        }
      }
    } catch (error) {
      console.error(`拼多多爬虫错误: ${error}`);
    } finally {
      await browser.close();
    }
    
    return products;
  }
}
