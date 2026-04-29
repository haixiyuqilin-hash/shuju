/**
 * /api/overview
 * 大盘指数 + 市场统计（涨跌停家数等）
 */

export default async function handler(req, res) {
  try {
    // 主要指数: 上证综指, 深证成指, 创业板指, 北证50, 科创50
    const indices = [
      { code: 'sh000001', name: '上证指数' },
      { code: 'sz399001', name: '深证成指' },
      { code: 'sz399006', name: '创业板指' },
      { code: 'sh000688', name: '科创50' },
      { code: 'bj899050', name: '北证50' },
    ]

    const codes = indices.map(i => i.code).join(',')
    const sinaUrl = `https://hq.sinajs.cn/list=${codes}`

    const sinaRes = await fetch(sinaUrl, {
      headers: {
        'Referer': 'https://finance.sina.com.cn/',
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(8000),
    })
    const text = await sinaRes.text()

    const lines = text.trim().split('\n')
    const parsedIndices = lines.map((line, i) => {
      const match = line.match(/="([^"]+)"/)
      if (!match) return null
      const parts = match[1].split(',')
      const price = parseFloat(parts[3] || 0)
      const prevClose = parseFloat(parts[2] || 0)
      const change = price - prevClose
      const changePct = prevClose ? (change / prevClose * 100) : 0
      return {
        ...indices[i],
        price: price.toFixed(2),
        change: change.toFixed(2),
        change_pct: changePct.toFixed(2),
        open: parseFloat(parts[1] || 0).toFixed(2),
        high: parseFloat(parts[4] || 0).toFixed(2),
        low: parseFloat(parts[5] || 0).toFixed(2),
        volume: parts[8] ? (parseFloat(parts[8]) / 100000000).toFixed(2) : '0',   // 亿股
        turnover: parts[9] ? (parseFloat(parts[9]) / 100000000).toFixed(2) : '0', // 亿元
        time: parts[31] || '',
      }
    }).filter(Boolean)

    // 涨跌停统计 from eastmoney
    const limitUrl = `https://push2ex.eastmoney.com/getTopicDJTJ?cb=&date=${getTodayStr()}&type=0&market=0&_=${Date.now()}`
    let limitUp = 0, limitDown = 0
    try {
      const limitRes = await fetch(limitUrl, {
        headers: { 'Referer': 'https://quote.eastmoney.com/' },
        signal: AbortSignal.timeout(5000),
      })
      const limitJson = await limitRes.json()
      limitUp = limitJson?.data?.lbc || 0
      limitDown = limitJson?.data?.tbc || 0
    } catch {}

    res.status(200).json({
      ok: true,
      timestamp: new Date().toISOString(),
      indices: parsedIndices,
      stats: { limit_up: limitUp, limit_down: limitDown },
    })
  } catch (err) {
    console.error('[overview API]', err.message)
    res.status(500).json({ ok: false, error: err.message })
  }
}

function getTodayStr() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`
}
