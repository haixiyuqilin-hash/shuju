/**
 * /api/market
 * 代理东方财富全市场A股行情 + 资金流向
 * 
 * Query params:
 *   page   - 页码 (default 1)
 *   size   - 每页数量 (default 100, max 5000)
 *   sort   - 排序字段: change|price|volume|capital|turnover (default change)
 *   order  - asc|desc (default desc)
 *   market - all|sh|sz (default all)
 *   search - 股票名称/代码搜索
 */

const FIELD_MAP = {
  f2:  'price',       // 最新价
  f3:  'change_pct',  // 涨跌幅%
  f4:  'change_amt',  // 涨跌额
  f5:  'volume',      // 成交量(手)
  f6:  'turnover',    // 成交额(元)
  f7:  'amplitude',   // 振幅%
  f8:  'turnover_rate', // 换手率%
  f9:  'pe_ratio',    // 市盈率(动)
  f10: 'vol_ratio',   // 量比
  f12: 'code',        // 股票代码
  f13: 'market',      // 市场(0=深,1=沪)
  f14: 'name',        // 股票名称
  f15: 'high',        // 最高
  f16: 'low',         // 最低
  f17: 'open',        // 今开
  f18: 'prev_close',  // 昨收
  f20: 'market_cap',  // 总市值
  f21: 'float_cap',   // 流通市值
  f23: 'pb_ratio',    // 市净率
  f62: 'main_net',    // 主力净流入(元)
  f184:'main_net_pct', // 主力净流入占比%
}

const SORT_FIELD = {
  change:  'f3',
  price:   'f2',
  volume:  'f5',
  turnover:'f6',
  capital: 'f62',
  turnover_rate: 'f8',
  vol_ratio: 'f10',
  market_cap: 'f20',
}

const MARKET_FILTER = {
  all: 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23',
  sh:  'm:1+t:2,m:1+t:23',
  sz:  'm:0+t:6,m:0+t:80',
}

export default async function handler(req, res) {
  const {
    page = 1,
    size = 100,
    sort = 'change',
    order = 'desc',
    market = 'all',
    search = '',
  } = req.query

  const fid = SORT_FIELD[sort] || 'f3'
  const po = order === 'asc' ? 0 : 1
  const fs = MARKET_FILTER[market] || MARKET_FILTER.all
  const fields = Object.keys(FIELD_MAP).join(',')

  const url = `https://push2.eastmoney.com/api/qt/clist/get` +
    `?pn=${page}&pz=${Math.min(size, 5000)}&po=${po}&np=1` +
    `&ut=bd1d9ddb04089700cf9c27f6f7426281&fltt=2&invt=2` +
    `&fid=${fid}&fs=${encodeURIComponent(fs)}` +
    `&fields=${fields}&_=${Date.now()}`

  try {
    const response = await fetch(url, {
      headers: {
        'Referer': 'https://quote.eastmoney.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) throw new Error(`Upstream ${response.status}`)

    const json = await response.json()
    const rawList = json?.data?.diff || []
    const total = json?.data?.total || 0

    // Map raw fields to named keys
    let stocks = rawList.map(item => {
      const stock = {}
      for (const [key, name] of Object.entries(FIELD_MAP)) {
        stock[name] = item[key] ?? null
      }
      // Normalize: market label
      stock.market_label = stock.market === 1 ? '沪' : '深'
      // Full code with prefix
      stock.full_code = stock.market === 1
        ? `sh${stock.code}`
        : `sz${stock.code}`
      // Format main net flow to 万元
      if (stock.main_net !== null && stock.main_net !== '-') {
        stock.main_net_wan = (Number(stock.main_net) / 10000).toFixed(2)
      } else {
        stock.main_net_wan = null
      }
      return stock
    })

    // Client-side search filter
    if (search) {
      const q = search.toLowerCase()
      stocks = stocks.filter(s =>
        s.name?.includes(search) || s.code?.includes(q)
      )
    }

    res.status(200).json({
      ok: true,
      total,
      page: Number(page),
      size: Number(size),
      count: stocks.length,
      timestamp: new Date().toISOString(),
      data: stocks,
    })
  } catch (err) {
    console.error('[market API]', err.message)
    res.status(500).json({ ok: false, error: err.message })
  }
}
