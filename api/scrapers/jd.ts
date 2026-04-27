import puppeteer from 'puppeteer';
import { Product } from '../types';

export class JDScraper {
  async scrape(keyword: string, limit: number = 10): Promise<Product[]> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    const products: Product[] = [];
    
    try {
      // 京东搜索页面
      await page.goto(`https://search.jd.com/Search?keyword=${encodeURIComponent(keyword)}`, {
        waitUntil: 'networkidle2'
      });
      
      // 等待商品列表加载
      await page.waitForSelector('.gl-item', { timeout: 10000 });
      
      // 提取商品信息
      const items = await page.$$('.gl-item');
      
      for (let i = 0; i < Math.min(items.length, limit); i++) {
        const item = items[i];
        
        try {
          // 商品名称
          const nameElement = await item.$('.p-name em');
          const name = nameElement ? await nameElement.evaluate(el => el.textContent?.trim() || '') : '';
          
          // 商品价格
          const priceElement = await item.$('.p-price i');
          const priceText = priceElement ? await priceElement.evaluate(el => el.textContent || '') : '0';
          const price = parseFloat(priceText.replace(/[^0-9.]/g, '')) || 0;
          
          // 商品销量
          const salesElement = await item.$('.p-commit a');
          const salesText = salesElement ? await salesElement.evaluate(el => el.textContent || '') : '0';
          const sales = parseInt(salesText.replace(/[^0-9]/g, '')) || 0;
          
          // 店铺名称
          const shopElement = await item.$('.p-shop a');
          const shop = shopElement ? await shopElement.evaluate(el => el.textContent?.trim() || '') : '';
          
          // 商品链接
          const linkElement = await item.$('.p-name a');
          const url = linkElement ? await linkElement.evaluate(el => el.getAttribute('href') || '') : '';
          const fullUrl = url.startsWith('http') ? url : `https:${url}`;
          
          // 商品图片
          const imageElement = await item.$('.p-img img');
          const image = imageElement ? await imageElement.evaluate(el => el.getAttribute('src') || el.getAttribute('data-lazy-img') || '') : '';
          const fullImage = image.startsWith('http') ? image : `https:${image}`;
          
          // 店铺评分（京东商品页面通常不直接显示店铺评分，这里设置为默认值）
          const rating = 4.5; // 默认评分
          
          if (name && price > 0) {
            products.push({
              id: `jd_${Date.now()}_${i}`,
              name,
              price,
              sales,
              rating,
              shop,
              url: fullUrl,
              platform: '京东',
              image: fullImage,
              crawlTime: new Date().toISOString()
            });
          }
        } catch (error) {
          console.error(`京东商品解析错误: ${error}`);
          continue;
        }
      }
    } catch (error) {
      console.error(`京东爬虫错误: ${error}`);
    } finally {
      await browser.close();
    }
    
    return products;
  }
}
