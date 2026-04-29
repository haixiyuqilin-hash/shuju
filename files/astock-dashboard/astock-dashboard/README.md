# 📈 A股实时看板

一个部署在 Vercel 的实时 A 股数据工具，数据来源东方财富 + 新浪财经，**无需 API Key**。

## 功能特性

| 功能 | 说明 |
|------|------|
| 📊 全盘行情 | 全部 A 股实时价格、涨跌幅、成交额 |
| 💰 主力资金流向 | 主力净流入金额、占比（每股） |
| 🔥 人气题材 | 热门概念板块排名 + 板块资金流向 + 领涨股 |
| ⬇️ CSV 导出 | 一键导出当前数据为 Excel 可打开的 CSV |
| 🔄 自动刷新 | 每 10 秒自动更新（可开关） |
| 🔍 搜索 | 按股票代码 / 名称实时过滤 |
| 📑 分页 | 每页 100 条，支持翻页 |
| 🏷️ 沪 / 深 / 全市场 | 快速切换市场 |

## 一键部署到 Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/astock-dashboard)

> 把上面链接里的 `YOUR_USERNAME` 替换成你的 GitHub 用户名

## 手动部署步骤

### 1. 上传到 GitHub

```bash
# 初始化仓库
git init
git add .
git commit -m "init: A股实时看板"

# 在 GitHub 新建仓库后推送
git remote add origin https://github.com/YOUR_USERNAME/astock-dashboard.git
git branch -M main
git push -u origin main
```

### 2. Vercel 部署

1. 访问 [vercel.com](https://vercel.com) 并用 GitHub 登录
2. 点击 **New Project** → 导入你的 `astock-dashboard` 仓库
3. Framework 选 **Next.js**（会自动检测）
4. 点击 **Deploy** → 等待 2 分钟部署完成
5. 获得你的 URL，如 `https://astock-dashboard.vercel.app`

### 3. 本地开发

```bash
npm install
npm run dev
# 访问 http://localhost:3000
```

## 项目结构

```
astock-dashboard/
├── pages/
│   ├── index.js          # 主界面（全部 UI）
│   └── api/
│       ├── market.js     # 全市场行情 API（代理东方财富）
│       ├── concepts.js   # 热门概念板块 API
│       └── overview.js   # 大盘指数 API（代理新浪）
├── styles/
│   └── globals.css       # 暗色主题样式
├── next.config.js
├── tailwind.config.js
└── package.json
```

## API 说明

所有 API 均为 Next.js 服务端代理，避免浏览器 CORS 问题。

| 路径 | 参数 | 说明 |
|------|------|------|
| `/api/market` | `page, size, sort, order, market, search` | 全盘行情 + 资金流向 |
| `/api/concepts` | `sort, order` | 热门概念板块 |
| `/api/overview` | — | 大盘指数 |

### `/api/market` 参数

| 参数 | 默认值 | 可选值 |
|------|--------|--------|
| page | 1 | 正整数 |
| size | 100 | 最大 5000 |
| sort | change | change / price / volume / capital / turnover / turnover_rate |
| order | desc | asc / desc |
| market | all | all / sh / sz |
| search | — | 股票代码或名称 |

## 数据来源

- **行情数据**：[东方财富 push2 API](https://push2.eastmoney.com)
- **大盘指数**：[新浪财经 HQ API](https://hq.sinajs.cn)
- 数据仅供参考，**不构成投资建议**

## 注意事项

- 数据来源为公开免费 API，非交易时段数据不更新
- Vercel 免费套餐每月 100GB 流量、无服务端超时限制（适合本项目）
- 如访问量大建议添加 Redis 缓存（Vercel KV）

## 扩展建议

- [ ] 增加个股详情页（K 线图）
- [ ] 增加北向资金实时数据
- [ ] 添加自选股功能（localStorage）
- [ ] 接入 Vercel KV 做数据缓存降低上游请求
- [ ] 增加涨停板连板数据

---

Made with Next.js + Vercel · 数据来自东方财富开放接口
