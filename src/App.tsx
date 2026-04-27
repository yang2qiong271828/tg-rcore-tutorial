import React, { useState, useEffect } from 'react';
import * as echarts from 'echarts';

interface Product {
  id: string;
  name: string;
  price: number;
  sales: number;
  rating: number;
  shop: string;
  url: string;
  platform: string;
  image: string;
  crawlTime: string;
}

interface AnalysisResult {
  keyword: string;
  totalProducts: number;
  averagePrice: number;
  lowestPrice: number;
  highestPrice: number;
  platformPrices: Record<string, number>;
  salesDistribution: Record<string, number>;
  priceDistribution: Record<string, number>;
  bestValueProducts: Product[];
  lowestPriceByPlatform: Record<string, Product | null>;
}

interface ResultsResponse {
  success: boolean;
  products: Product[];
  statistics: {
    averagePrice: number;
    lowestPrice: number;
    highestPrice: number;
    totalProducts: number;
  };
  analysis?: AnalysisResult;
}

function App() {
  const [keyword, setKeyword] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(['jd', 'taobao', 'pdd']);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [sortBy, setSortBy] = useState('price');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // 处理平台选择变化
  const handlePlatformChange = (platform: string) => {
    if (platforms.includes(platform)) {
      setPlatforms(platforms.filter(p => p !== platform));
    } else {
      setPlatforms([...platforms, platform]);
    }
  };
  
  // 处理搜索提交
  const handleSearch = async () => {
    if (!keyword || platforms.length === 0) {
      alert('请输入关键词并选择至少一个平台');
      return;
    }
    
    setIsLoading(true);
    
    try {
      // 启动数据采集
      const scrapeResponse = await fetch('http://localhost:3001/api/scrape/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ keyword, platforms, limit: 10 })
      });
      
      const scrapeData = await scrapeResponse.json();
      
      if (scrapeData.success && scrapeData.taskId) {
        // 轮询获取结果
        const pollInterval = setInterval(async () => {
          const resultsResponse = await fetch(`http://localhost:3001/api/scrape/results?taskId=${scrapeData.taskId}&sortBy=${sortBy}&order=${sortOrder}`);
          const resultsData = await resultsResponse.json();
          
          if (resultsData.success && resultsData.products.length > 0) {
            clearInterval(pollInterval);
            setResults(resultsData);
            setIsLoading(false);
            // 渲染图表
            setTimeout(() => {
              renderCharts(resultsData);
            }, 100);
          }
        }, 2000);
      } else {
        setIsLoading(false);
        alert('数据采集失败，请稍后重试');
      }
    } catch (error) {
      setIsLoading(false);
      console.error('搜索失败:', error);
      alert('搜索失败，请稍后重试');
    }
  };
  
  // 处理排序变化
  const handleSortChange = (newSortBy: string) => {
    if (newSortBy === sortBy) {
      // 切换排序顺序
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // 切换排序字段，默认升序
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  };
  
  // 渲染图表
  const renderCharts = (data: ResultsResponse) => {
    if (!data.analysis) return;
    
    // 平台价格对比图表
    const platformPriceChart = echarts.init(document.getElementById('platform-price-chart'));
    platformPriceChart.setOption({
      title: {
        text: '各平台平均价格对比',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      xAxis: {
        type: 'category',
        data: Object.keys(data.analysis.platformPrices)
      },
      yAxis: {
        type: 'value',
        name: '价格 (元)'
      },
      series: [{
        data: Object.values(data.analysis.platformPrices),
        type: 'bar',
        itemStyle: {
          color: '#4A90E2'
        }
      }]
    });
    
    // 价格分布图表
    const priceDistributionChart = echarts.init(document.getElementById('price-distribution-chart'));
    priceDistributionChart.setOption({
      title: {
        text: '价格分布',
        left: 'center'
      },
      tooltip: {
        trigger: 'item'
      },
      series: [{
        type: 'pie',
        radius: '60%',
        data: Object.entries(data.analysis.priceDistribution).map(([range, count]) => ({
          name: range,
          value: count
        })),
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }]
    });
    
    // 销量分布图表
    const salesDistributionChart = echarts.init(document.getElementById('sales-distribution-chart'));
    salesDistributionChart.setOption({
      title: {
        text: '销量分布',
        left: 'center'
      },
      tooltip: {
        trigger: 'item'
      },
      series: [{
        type: 'pie',
        radius: '60%',
        data: Object.entries(data.analysis.salesDistribution).map(([range, count]) => ({
          name: range,
          value: count
        })),
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }]
    });
    
    // 响应式调整
    window.addEventListener('resize', () => {
      platformPriceChart.resize();
      priceDistributionChart.resize();
      salesDistributionChart.resize();
    });
  };
  
  // 加载示例数据
  useEffect(() => {
    // 这里可以加载示例数据，用于初始化展示
    const sampleData: ResultsResponse = {
      success: true,
      products: [
        {
          id: 'sample_1',
          name: 'Apple iPhone 15 Pro Max 256GB',
          price: 9999,
          sales: 12500,
          rating: 4.8,
          shop: 'Apple官方旗舰店',
          url: 'https://example.com/iphone',
          platform: '京东',
          image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
          crawlTime: new Date().toISOString()
        },
        {
          id: 'sample_2',
          name: 'Apple iPhone 15 Pro Max 256GB',
          price: 9899,
          sales: 8900,
          rating: 4.7,
          shop: '淘宝Apple官方店',
          url: 'https://example.com/iphone',
          platform: '淘宝',
          image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
          crawlTime: new Date().toISOString()
        },
        {
          id: 'sample_3',
          name: 'Apple iPhone 15 Pro Max 256GB',
          price: 9799,
          sales: 5600,
          rating: 4.6,
          shop: '拼多多Apple旗舰店',
          url: 'https://example.com/iphone',
          platform: '拼多多',
          image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
          crawlTime: new Date().toISOString()
        }
      ],
      statistics: {
        averagePrice: 9899,
        lowestPrice: 9799,
        highestPrice: 9999,
        totalProducts: 3
      },
      analysis: {
        keyword: 'iPhone 15 Pro Max',
        totalProducts: 3,
        averagePrice: 9899,
        lowestPrice: 9799,
        highestPrice: 9999,
        platformPrices: {
          '京东': 9999,
          '淘宝': 9899,
          '拼多多': 9799
        },
        salesDistribution: {
          '1001-10000': 2,
          '10001+': 1,
          '0-100': 0,
          '101-1000': 0
        },
        priceDistribution: {
          '1001+': 3,
          '0-50': 0,
          '51-200': 0,
          '201-500': 0,
          '501-1000': 0
        },
        bestValueProducts: [
          {
            id: 'sample_3',
            name: 'Apple iPhone 15 Pro Max 256GB',
            price: 9799,
            sales: 5600,
            rating: 4.6,
            shop: '拼多多Apple旗舰店',
            url: 'https://example.com/iphone',
            platform: '拼多多',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
            crawlTime: new Date().toISOString()
          }
        ],
        lowestPriceByPlatform: {
          '京东': {
            id: 'sample_1',
            name: 'Apple iPhone 15 Pro Max 256GB',
            price: 9999,
            sales: 12500,
            rating: 4.8,
            shop: 'Apple官方旗舰店',
            url: 'https://example.com/iphone',
            platform: '京东',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
            crawlTime: new Date().toISOString()
          },
          '淘宝': {
            id: 'sample_2',
            name: 'Apple iPhone 15 Pro Max 256GB',
            price: 9899,
            sales: 8900,
            rating: 4.7,
            shop: '淘宝Apple官方店',
            url: 'https://example.com/iphone',
            platform: '淘宝',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
            crawlTime: new Date().toISOString()
          },
          '拼多多': {
            id: 'sample_3',
            name: 'Apple iPhone 15 Pro Max 256GB',
            price: 9799,
            sales: 5600,
            rating: 4.6,
            shop: '拼多多Apple旗舰店',
            url: 'https://example.com/iphone',
            platform: '拼多多',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20iPhone%2015%20Pro%20Max%20smartphone&image_size=square',
            crawlTime: new Date().toISOString()
          }
        }
      }
    };
    
    setResults(sampleData);
    
    // 渲染示例图表
    setTimeout(() => {
      renderCharts(sampleData);
    }, 100);
  }, []);
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <header className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white py-6 shadow-md">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl font-bold text-center">电商商品价格采集与对比工具</h1>
          <p className="text-center mt-2">快速获取多个平台的商品价格信息并进行智能分析</p>
        </div>
      </header>
      
      {/* 搜索区域 */}
      <section className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="请输入商品关键词，例如：iPhone 15 Pro"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  采集ing...
                </>
              ) : (
                '开始采集'
              )}
            </button>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={platforms.includes('jd')}
                onChange={() => handlePlatformChange('jd')}
                className="mr-2"
              />
              京东
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={platforms.includes('taobao')}
                onChange={() => handlePlatformChange('taobao')}
                className="mr-2"
              />
              淘宝
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={platforms.includes('pdd')}
                onChange={() => handlePlatformChange('pdd')}
                className="mr-2"
              />
              拼多多
            </label>
          </div>
        </div>
      </section>
      
      {/* 结果展示区域 */}
      {results && (
        <section className="container mx-auto px-4 py-8">
          {/* 统计信息 */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">统计信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-gray-600">总商品数</p>
                <p className="text-2xl font-bold text-blue-500">{results.statistics.totalProducts}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-gray-600">平均价格</p>
                <p className="text-2xl font-bold text-green-500">¥{results.statistics.averagePrice}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-gray-600">最低价格</p>
                <p className="text-2xl font-bold text-red-500">¥{results.statistics.lowestPrice}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-gray-600">最高价格</p>
                <p className="text-2xl font-bold text-purple-500">¥{results.statistics.highestPrice}</p>
              </div>
            </div>
          </div>
          
          {/* 数据可视化 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-4">
              <div id="platform-price-chart" style={{ width: '100%', height: '300px' }}></div>
            </div>
            <div className="bg-white rounded-lg shadow-md p-4">
              <div id="price-distribution-chart" style={{ width: '100%', height: '300px' }}></div>
            </div>
            <div className="bg-white rounded-lg shadow-md p-4">
              <div id="sales-distribution-chart" style={{ width: '100%', height: '300px' }}></div>
            </div>
          </div>
          
          {/* 性价比推荐 */}
          {results.analysis && results.analysis.bestValueProducts.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-bold mb-4">性价比推荐</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {results.analysis.bestValueProducts.map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center mb-2">
                      <span className="bg-orange-100 text-orange-800 text-xs font-medium px-2.5 py-0.5 rounded-full mr-2">
                        性价比推荐
                      </span>
                      <span className="text-sm text-gray-600">{product.platform}</span>
                    </div>
                    <img src={product.image} alt={product.name} className="w-full h-40 object-contain mb-3" />
                    <h3 className="font-medium text-gray-900 mb-1 line-clamp-2">{product.name}</h3>
                    <p className="text-red-500 font-bold text-lg mb-1">¥{product.price}</p>
                    <p className="text-sm text-gray-600 mb-1">销量: {product.sales}</p>
                    <p className="text-sm text-gray-600 mb-3">店铺: {product.shop}</p>
                    <a href={product.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline text-sm">
                      查看详情
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* 商品列表 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">商品列表</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSortChange('price')}
                  className={`px-3 py-1 rounded-md text-sm ${sortBy === 'price' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
                >
                  价格 {sortBy === 'price' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button
                  onClick={() => handleSortChange('sales')}
                  className={`px-3 py-1 rounded-md text-sm ${sortBy === 'sales' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
                >
                  销量 {sortBy === 'sales' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button
                  onClick={() => handleSortChange('rating')}
                  className={`px-3 py-1 rounded-md text-sm ${sortBy === 'rating' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
                >
                  评分 {sortBy === 'rating' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      商品
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      平台
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      价格
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      销量
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      评分
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      店铺
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.products.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <img className="h-10 w-10 object-contain" src={product.image} alt={product.name} />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 line-clamp-2">{product.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                          {product.platform}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ¥{product.price}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.sales}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.rating}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.shop}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <a href={product.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">
                          查看
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      
      {/* 底部 */}
      <footer className="bg-gray-800 text-white py-6 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p>电商商品价格采集与对比工具 © {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
