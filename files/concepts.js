/**
 * /api/concepts
 * 热门概念板块 + 资金流向
 * 数据来源：东方财富概念板块
 */

export default async function handler(req, res) {
  const { sort = 'change', order = 'desc' } = req.query

  const SORT = {
    change:  'f3',
    capital: 'f62',
    turnover:'f6',
  }
  const fid = SORT[sort] || 'f3'
  const po = order === 'asc' ? 0 : 1

  // 概念板块列表
  const url = `https://push2.eastmoney.com/api/qt/clist/get` +
    `?pn=1&pz=100&po=${po}&np=1` +
    `&ut=bd1d9ddb04089700cf9c27f6f7426281&fltt=2&invt=2` +
    `&fid=${fid}&fs=m:90+t:3+f:!50` +
    `&fields=f12,f14,f2,f3,f4,f5,f6,f62,f184,f7,f8,f128,f204,f205,f207` +
    `&_=${Date.now()}`

  try {
    const response = await fetch(url, {
      headers: {
        'Referer': 'https://quote.eastmoney.com/',
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(10000),
    })

    const json = await response.json()
    const raw = json?.data?.diff || []

    const concepts = raw.map((item, i) => ({
      rank: i + 1,
      code: item.f12,
      name: item.f14,
      price: item.f2,
      change_pct: item.f3,
      change_amt: item.f4,
      volume: item.f5,
      turnover: item.f6,
      amplitude: item.f7,
      turnover_rate: item.f8,
      main_net: item.f62,
      main_net_pct: item.f184,
      main_net_wan: item.f62 !== null && item.f62 !== '-'
        ? (Number(item.f62) / 10000).toFixed(2) : null,
      leading_stock: item.f128,   // 领涨股
      leading_change: item.f204,  // 领涨股涨幅
    }))

    res.status(200).json({
      ok: true,
      count: concepts.length,
      timestamp: new Date().toISOString(),
      data: concepts,
    })
  } catch (err) {
    console.error('[concepts API]', err.message)
    res.status(500).json({ ok: false, error: err.message })
  }
}
