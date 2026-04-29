import { useState, useEffect, useCallback, useRef } from 'react'
import Head from 'next/head'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(v, digits = 2) {
  if (v === null || v === undefined || v === '-') return '—'
  const n = Number(v)
  if (isNaN(n)) return '—'
  return n.toFixed(digits)
}

function fmtWan(v) {
  if (v === null || v === undefined || v === '-') return '—'
  const n = Number(v) / 10000
  if (isNaN(n)) return '—'
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(2) + '亿'
  return n.toFixed(2) + '万'
}

function fmtYi(v) {
  if (v === null || v === undefined || v === '-') return '—'
  const n = Number(v) / 100000000
  if (isNaN(n)) return '—'
  return n.toFixed(2) + '亿'
}

function colorClass(v) {
  if (v === null || v === undefined || v === '-') return 'flat'
  const n = Number(v)
  if (n > 0) return 'up'
  if (n < 0) return 'down'
  return 'flat'
}

function signStr(v, digits = 2) {
  if (v === null || v === undefined || v === '-') return '—'
  const n = Number(v)
  if (isNaN(n)) return '—'
  return (n > 0 ? '+' : '') + n.toFixed(digits)
}

// CSV export
function exportCSV(data, filename) {
  if (!data.length) return
  const headers = Object.keys(data[0])
  const rows = data.map(row =>
    headers.map(h => {
      const v = row[h]
      if (v === null || v === undefined) return ''
      const s = String(v)
      return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s
    }).join(',')
  )
  const csv = '\ufeff' + [headers.join(','), ...rows].join('\n') // BOM for Excel
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function IndexCard({ idx }) {
  const cc = colorClass(idx.change_pct)
  return (
    <div className="stat-card" style={{ minWidth: 140 }}>
      <div style={{ color: 'var(--muted)', fontSize: 11, marginBottom: 4 }}>{idx.name}</div>
      <div className={`font-mono ${cc}`} style={{ fontSize: 20, fontWeight: 600 }}>
        {idx.price}
      </div>
      <div className={`font-mono ${cc}`} style={{ fontSize: 12, marginTop: 2 }}>
        {signStr(idx.change_pct)}% &nbsp;{signStr(idx.change)}
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 10, marginTop: 6 }}>
        成交 {idx.turnover}亿 &nbsp;|&nbsp; {idx.time?.slice(0,5) || '--'}
      </div>
    </div>
  )
}

function SortTh({ label, field, sort, onSort }) {
  const active = sort.field === field
  return (
    <th onClick={() => onSort(field)} style={{
      color: active ? 'var(--accent)' : undefined,
    }}>
      {label}
      {active && <span style={{ marginLeft: 3 }}>{sort.order === 'desc' ? '▼' : '▲'}</span>}
    </th>
  )
}

// ─── Market Table ──────────────────────────────────────────────────────────────

function MarketTable({ stocks, sort, onSort, loading }) {
  return (
    <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 320px)' }}>
      <table>
        <thead>
          <tr>
            <th style={{ width: 60 }}>代码</th>
            <SortTh label="名称" field="name" sort={sort} onSort={onSort} />
            <SortTh label="最新价" field="price" sort={sort} onSort={onSort} />
            <SortTh label="涨跌幅%" field="change_pct" sort={sort} onSort={onSort} />
            <SortTh label="涨跌额" field="change_amt" sort={sort} onSort={onSort} />
            <SortTh label="成交额" field="turnover" sort={sort} onSort={onSort} />
            <SortTh label="换手率%" field="turnover_rate" sort={sort} onSort={onSort} />
            <SortTh label="量比" field="vol_ratio" sort={sort} onSort={onSort} />
            <SortTh label="主力净流入" field="main_net" sort={sort} onSort={onSort} />
            <th>净流入%</th>
            <SortTh label="总市值" field="market_cap" sort={sort} onSort={onSort} />
            <th>市盈率</th>
            <th>市净率</th>
            <th>今开</th>
            <th>最高</th>
            <th>最低</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={16} style={{ textAlign:'center', padding:'40px', color:'var(--muted)' }}>
              加载中…
            </td></tr>
          )}
          {!loading && stocks.length === 0 && (
            <tr><td colSpan={16} style={{ textAlign:'center', padding:'40px', color:'var(--muted)' }}>
              暂无数据
            </td></tr>
          )}
          {stocks.map(s => {
            const cc = colorClass(s.change_pct)
            const mc = colorClass(s.main_net)
            return (
              <tr key={s.full_code} className="fade-in">
                <td className="font-mono" style={{ color:'var(--muted)', fontSize:11 }}>
                  <span style={{ fontSize:9, marginRight:3,
                    color: s.market_label==='沪' ? '#ff9800' : '#00bcd4'
                  }}>{s.market_label}</span>
                  {s.code}
                </td>
                <td style={{ fontWeight:500 }}>{s.name}</td>
                <td className={`font-mono ${cc}`} style={{ fontWeight:600 }}>{fmt(s.price)}</td>
                <td className={`font-mono ${cc}`}>
                  <span className={`badge badge-${cc==='up'?'up':cc==='down'?'down':''}`}>
                    {signStr(s.change_pct)}%
                  </span>
                </td>
                <td className={`font-mono ${cc}`}>{signStr(s.change_amt)}</td>
                <td className="font-mono">{fmtYi(s.turnover)}</td>
                <td className="font-mono">{fmt(s.turnover_rate)}%</td>
                <td className="font-mono" style={{ color: Number(s.vol_ratio)>2 ? 'var(--gold)' : undefined }}>
                  {fmt(s.vol_ratio)}
                </td>
                <td className={`font-mono ${mc}`}>{fmtWan(s.main_net)}</td>
                <td className={`font-mono ${mc}`}>{s.main_net_pct !== null ? signStr(s.main_net_pct)+'%' : '—'}</td>
                <td className="font-mono">{fmtYi(s.market_cap)}</td>
                <td className="font-mono" style={{ color:'var(--muted)' }}>{fmt(s.pe_ratio)}</td>
                <td className="font-mono" style={{ color:'var(--muted)' }}>{fmt(s.pb_ratio)}</td>
                <td className="font-mono" style={{ color:'var(--muted)' }}>{fmt(s.open)}</td>
                <td className="font-mono up">{fmt(s.high)}</td>
                <td className="font-mono down">{fmt(s.low)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─── Concepts Table ────────────────────────────────────────────────────────────

function ConceptsTable({ concepts, loading }) {
  return (
    <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 320px)' }}>
      <table>
        <thead>
          <tr>
            <th style={{ width:36 }}>排名</th>
            <th>概念名称</th>
            <th>板块指数</th>
            <th>涨跌幅%</th>
            <th>成交额</th>
            <th>换手率%</th>
            <th>主力净流入</th>
            <th>净流入%</th>
            <th>领涨股</th>
            <th>领涨股涨幅</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={10} style={{ textAlign:'center', padding:'40px', color:'var(--muted)' }}>
              加载中…
            </td></tr>
          )}
          {!loading && concepts.map(c => {
            const cc = colorClass(c.change_pct)
            const mc = colorClass(c.main_net)
            return (
              <tr key={c.code} className="fade-in">
                <td className="font-mono" style={{ color:'var(--muted)', textAlign:'center' }}>{c.rank}</td>
                <td style={{ fontWeight:500, color:'var(--accent)' }}>{c.name}</td>
                <td className="font-mono">{fmt(c.price)}</td>
                <td className={`font-mono ${cc}`}>
                  <span className={`badge badge-${cc==='up'?'up':cc==='down'?'down':''}`}>
                    {signStr(c.change_pct)}%
                  </span>
                </td>
                <td className="font-mono">{fmtYi(c.turnover)}</td>
                <td className="font-mono">{fmt(c.turnover_rate)}%</td>
                <td className={`font-mono ${mc}`}>{fmtWan(c.main_net)}</td>
                <td className={`font-mono ${mc}`}>{c.main_net_pct !== null ? signStr(c.main_net_pct)+'%' : '—'}</td>
                <td style={{ color:'var(--gold)' }}>{c.leading_stock || '—'}</td>
                <td className={`font-mono ${colorClass(c.leading_change)}`}>
                  {c.leading_change ? signStr(c.leading_change)+'%' : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [tab, setTab] = useState('market') // market | concepts
  const [overview, setOverview] = useState(null)
  const [stocks, setStocks] = useState([])
  const [concepts, setConcepts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [market, setMarket] = useState('all')
  const [sort, setSort] = useState({ field: 'change_pct', order: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize] = useState(100)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const timerRef = useRef(null)

  // Fetch overview
  const fetchOverview = useCallback(async () => {
    try {
      const r = await fetch('/api/overview')
      const d = await r.json()
      if (d.ok) setOverview(d)
    } catch {}
  }, [])

  // Fetch market stocks
  const fetchMarket = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page, size: pageSize,
        sort: sort.field === 'change_pct' ? 'change' : sort.field,
        order: sort.order,
        market,
        search,
      })
      const r = await fetch(`/api/market?${params}`)
      const d = await r.json()
      if (d.ok) {
        setStocks(d.data)
        setTotal(d.total)
        setLastUpdate(new Date())
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, sort, market, search])

  // Fetch concepts
  const fetchConcepts = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/concepts?sort=change&order=desc')
      const d = await r.json()
      if (d.ok) {
        setConcepts(d.data)
        setLastUpdate(new Date())
      }
    } catch {}
    finally { setLoading(false) }
  }, [])

  // Unified refresh
  const refresh = useCallback(() => {
    fetchOverview()
    if (tab === 'market') fetchMarket()
    else fetchConcepts()
  }, [fetchOverview, fetchMarket, fetchConcepts, tab])

  useEffect(() => { refresh() }, [refresh])

  // Auto-refresh
  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(refresh, 10000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [autoRefresh, refresh])

  // Sort handler
  const handleSort = (field) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === 'desc' ? 'asc' : 'desc',
    }))
    setPage(1)
  }

  // Search
  const handleSearch = (e) => {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  // Export
  const handleExport = () => {
    if (tab === 'market') {
      const rows = stocks.map(s => ({
        代码: s.code,
        名称: s.name,
        市场: s.market_label,
        最新价: s.price,
        涨跌幅: s.change_pct,
        涨跌额: s.change_amt,
        成交额元: s.turnover,
        换手率: s.turnover_rate,
        量比: s.vol_ratio,
        主力净流入元: s.main_net,
        主力净流入万元: s.main_net_wan,
        净流入占比: s.main_net_pct,
        总市值: s.market_cap,
        市盈率: s.pe_ratio,
        市净率: s.pb_ratio,
        今开: s.open,
        最高: s.high,
        最低: s.low,
        昨收: s.prev_close,
      }))
      exportCSV(rows, `A股行情_${fmtDate()}.csv`)
    } else {
      const rows = concepts.map(c => ({
        排名: c.rank,
        代码: c.code,
        概念名称: c.name,
        板块指数: c.price,
        涨跌幅: c.change_pct,
        成交额元: c.turnover,
        换手率: c.turnover_rate,
        主力净流入元: c.main_net,
        主力净流入万元: c.main_net_wan,
        净流入占比: c.main_net_pct,
        领涨股: c.leading_stock,
        领涨涨幅: c.leading_change,
      }))
      exportCSV(rows, `人气题材_${fmtDate()}.csv`)
    }
  }

  // Breadth stats from stocks
  const upCount = stocks.filter(s => Number(s.change_pct) > 0).length
  const dnCount = stocks.filter(s => Number(s.change_pct) < 0).length
  const limitUpCount = stocks.filter(s => Number(s.change_pct) >= 9.9).length
  const limitDnCount = stocks.filter(s => Number(s.change_pct) <= -9.9).length

  return (
    <>
      <Head>
        <title>A股实时看板</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>📈</text></svg>" />
      </Head>

      <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        {/* Header */}
        <header style={{
          borderBottom: '1px solid var(--border)',
          padding: '10px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          background: 'rgba(10,14,23,0.95)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backdropFilter: 'blur(10px)',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ fontSize:20 }}>📈</span>
            <span style={{ fontWeight:700, fontSize:15, color:'var(--accent)', letterSpacing:'0.05em' }}>
              A股实时看板
            </span>
          </div>

          <div style={{ display:'flex', gap:4 }}>
            {['all','sh','sz'].map(m => (
              <button key={m} className={`tab-btn ${market===m?'active':''}`}
                onClick={() => { setMarket(m); setPage(1) }}
              >
                { m==='all'?'全市场' : m==='sh'?'沪市':'深市' }
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} style={{ display:'flex', gap:6, marginLeft:'auto' }}>
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="搜索股票代码/名称"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '5px 10px',
                color: 'var(--text)',
                fontSize: 12,
                outline: 'none',
                width: 160,
              }}
            />
            <button type="submit" style={{
              background: 'rgba(0,212,255,0.12)',
              border: '1px solid rgba(0,212,255,0.3)',
              color: 'var(--accent)',
              borderRadius: 4,
              padding: '5px 12px',
              cursor: 'pointer',
              fontSize: 12,
            }}>搜索</button>
          </form>

          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span className="live-dot" />
            <span style={{ color:'var(--muted)', fontSize:11 }}>
              {lastUpdate ? lastUpdate.toLocaleTimeString('zh-CN') : '—'}
            </span>
          </div>

          <label style={{ display:'flex', alignItems:'center', gap:6, cursor:'pointer', fontSize:12, color:'var(--muted)' }}>
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)}
              style={{ accentColor:'var(--accent)' }} />
            自动刷新(10s)
          </label>

          <button onClick={refresh} style={{
            background: 'transparent',
            border: '1px solid var(--border)',
            color: 'var(--text)',
            borderRadius: 4,
            padding: '5px 12px',
            cursor: 'pointer',
            fontSize: 12,
          }}>⟳ 刷新</button>

          <button onClick={handleExport} style={{
            background: 'rgba(0,230,118,0.12)',
            border: '1px solid rgba(0,230,118,0.3)',
            color: 'var(--green)',
            borderRadius: 4,
            padding: '5px 12px',
            cursor: 'pointer',
            fontSize: 12,
          }}>⬇ 导出CSV</button>
        </header>

        <div style={{ padding: '12px 20px' }}>
          {/* Index Cards */}
          {overview?.indices && (
            <div style={{ display:'flex', gap:10, marginBottom:12, flexWrap:'wrap' }}>
              {overview.indices.map(idx => <IndexCard key={idx.code} idx={idx} />)}
              {/* Breadth */}
              <div className="stat-card" style={{ minWidth:160 }}>
                <div style={{ color:'var(--muted)', fontSize:11, marginBottom:6 }}>市场概况</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
                  <div>
                    <span style={{ color:'var(--muted)', fontSize:10 }}>上涨 </span>
                    <span className="up font-mono" style={{ fontWeight:600 }}>{upCount}</span>
                  </div>
                  <div>
                    <span style={{ color:'var(--muted)', fontSize:10 }}>下跌 </span>
                    <span className="down font-mono" style={{ fontWeight:600 }}>{dnCount}</span>
                  </div>
                  <div>
                    <span style={{ color:'var(--muted)', fontSize:10 }}>涨停 </span>
                    <span className="up font-mono" style={{ fontWeight:700 }}>{limitUpCount}</span>
                  </div>
                  <div>
                    <span style={{ color:'var(--muted)', fontSize:10 }}>跌停 </span>
                    <span className="down font-mono" style={{ fontWeight:700 }}>{limitDnCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div style={{ display:'flex', gap:4, marginBottom:10, alignItems:'center' }}>
            <button className={`tab-btn ${tab==='market'?'active':''}`} onClick={() => setTab('market')}>
              📊 全盘行情
            </button>
            <button className={`tab-btn ${tab==='concepts'?'active':''}`} onClick={() => setTab('concepts')}>
              🔥 人气题材
            </button>
            {tab === 'market' && (
              <span style={{ marginLeft:'auto', color:'var(--muted)', fontSize:11 }}>
                共 {total.toLocaleString()} 只 / 显示 {stocks.length} 只
              </span>
            )}
          </div>

          {/* Tables */}
          {tab === 'market' && (
            <MarketTable stocks={stocks} sort={sort} onSort={handleSort} loading={loading} />
          )}
          {tab === 'concepts' && (
            <ConceptsTable concepts={concepts} loading={loading} />
          )}

          {/* Pagination (market only) */}
          {tab === 'market' && (
            <div style={{ display:'flex', gap:8, padding:'12px 0', alignItems:'center', justifyContent:'center' }}>
              <button className="tab-btn" disabled={page===1} onClick={() => setPage(1)}>«</button>
              <button className="tab-btn" disabled={page===1} onClick={() => setPage(p => Math.max(1,p-1))}>‹</button>
              <span style={{ color:'var(--muted)', fontSize:12, padding:'0 8px' }}>
                第 {page} / {Math.ceil(total/pageSize)} 页
              </span>
              <button className="tab-btn" disabled={page*pageSize>=total} onClick={() => setPage(p => p+1)}>›</button>
              <button className="tab-btn" disabled={page*pageSize>=total}
                onClick={() => setPage(Math.ceil(total/pageSize))}>»</button>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer style={{
          borderTop: '1px solid var(--border)',
          padding: '8px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: 'var(--muted)',
          fontSize: 11,
        }}>
          <span>数据来源：东方财富 / 新浪财经 · 仅供参考，不构成投资建议</span>
          <span>© A股实时看板</span>
        </footer>
      </div>
    </>
  )
}

function fmtDate() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`
}
