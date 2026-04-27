## 1. Architecture Design
```mermaid
flowchart TD
    A[用户] --> B[命令行工具]
    A --> C[Web界面]
    B --> D[数据采集模块]
    C --> D
    D --> E[数据处理模块]
    E --> F[数据存储]
    E --> G[数据可视化模块]
    F --> G
    G --> C

    subgraph 前端
        C
        G
    end

    subgraph 后端
        D
        E
        F
    end

    D --> H[京东API]
    D --> I[淘宝API]
    D --> J[拼多多API]
```

## 2. Technology Description
- 前端：React@18 + TypeScript + Tailwind CSS + Vite
- 初始化工具：vite-init
- 后端：Node.js + Express@4
- 数据采集：Puppeteer（用于动态渲染页面） + Cheerio（用于解析HTML）
- 数据可视化：ECharts
- 数据存储：本地JSON文件
- 其他依赖：axios（HTTP请求）、commander（命令行参数解析）

## 3. Route Definitions
| Route | Purpose |
|-------|---------|
| / | 首页，包含搜索功能和结果展示 |
| /api/scrape | 触发数据采集的API端点 |
| /api/results | 获取采集结果的API端点 |

## 4. API Definitions
### 4.1 数据采集API
- **URL**: `/api/scrape`
- **Method**: POST
- **Request Body**:
  ```typescript
  interface ScrapeRequest {
    keyword: string;  // 搜索关键词
    platforms: string[];  // 要采集的平台 ['jd', 'taobao', 'pdd']
    limit?: number;  // 每个平台采集的商品数量
  }
  ```
- **Response**:
  ```typescript
  interface ScrapeResponse {
    success: boolean;
    message: string;
    taskId?: string;  // 任务ID，用于查询状态
  }
  ```

### 4.2 获取结果API
- **URL**: `/api/results`
- **Method**: GET
- **Query Parameters**:
  - `taskId`: 任务ID
  - `sortBy`: 排序字段 ('price', 'sales', 'rating')
  - `order`: 排序方式 ('asc', 'desc')
- **Response**:
  ```typescript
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

  interface ResultsResponse {
    success: boolean;
    products: Product[];
    statistics: {
      averagePrice: number;
      lowestPrice: number;
      highestPrice: number;
      totalProducts: number;
    };
  }
  ```

## 5. Server Architecture Diagram
```mermaid
flowchart TD
    A[API Controller] --> B[Scrape Service]
    B --> C[Platform Scrapers]
    C --> D[JD Scraper]
    C --> E[Taobao Scraper]
    C --> F[PDD Scraper]
    B --> G[Data Processor]
    G --> H[Data Storage]
    A --> G
```

## 6. Data Model
### 6.1 Data Model Definition
```mermaid
erDiagram
    PRODUCT {
        string id
        string name
        number price
        number sales
        number rating
        string shop
        string url
        string platform
        string image
        string crawlTime
    }
```

### 6.2 Data Definition Language
由于使用本地JSON文件存储，不需要SQL语句。数据结构如下：

```typescript
interface Product {
  id: string;           // 唯一标识符
  name: string;         // 商品名称
  price: number;        // 价格
  sales: number;        // 销量
  rating: number;       // 店铺评分
  shop: string;         // 店铺名称
  url: string;          // 商品链接
  platform: string;     // 电商平台
  image: string;        // 商品图片URL
  crawlTime: string;    // 采集时间
}

interface ScrapedData {
  taskId: string;
  keyword: string;
  timestamp: string;
  products: Product[];
  statistics: {
    averagePrice: number;
    lowestPrice: number;
    highestPrice: number;
    totalProducts: number;
  };
}
```