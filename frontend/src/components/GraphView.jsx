import React, { useEffect, useRef, useState } from 'react'
import { Network } from 'vis-network'
import { DataSet } from 'vis-data'
import styles from './GraphView.module.css'

const NODE_COLORS = {
  Customer:     { background: '#1e3a5f', border: '#3b82f6', highlight: { background: '#2563eb', border: '#60a5fa' } },
  SalesOrder:   { background: '#14532d', border: '#22c55e', highlight: { background: '#16a34a', border: '#4ade80' } },
  SOItem:       { background: '#1a2e05', border: '#84cc16', highlight: { background: '#4d7c0f', border: '#a3e635' } },
  Delivery:     { background: '#451a03', border: '#f59e0b', highlight: { background: '#b45309', border: '#fcd34d' } },
  BillingDoc:   { background: '#2e1065', border: '#a855f7', highlight: { background: '#7e22ce', border: '#c084fc' } },
  Payment:      { background: '#042f2e', border: '#14b8a6', highlight: { background: '#0f766e', border: '#2dd4bf' } },
  JournalEntry: { background: '#500724', border: '#ec4899', highlight: { background: '#9d174d', border: '#f472b6' } },
  Material:     { background: '#1e293b', border: '#64748b', highlight: { background: '#334155', border: '#94a3b8' } },
  Plant:        { background: '#431407', border: '#f97316', highlight: { background: '#c2410c', border: '#fb923c' } },
}

const NODE_SHAPES = {
  Customer: 'dot', SalesOrder: 'square', SOItem: 'triangle',
  Delivery: 'diamond', BillingDoc: 'star', Payment: 'dot',
  JournalEntry: 'triangleDown', Material: 'dot', Plant: 'dot',
}

const NODE_SIZES = {
  Customer: 18, SalesOrder: 14, SOItem: 10, Delivery: 14,
  BillingDoc: 14, Payment: 12, JournalEntry: 10, Material: 9, Plant: 13,
}

const NODE_TYPES = ['All', 'Customer', 'SalesOrder', 'SOItem', 'Delivery', 'BillingDoc', 'Payment', 'JournalEntry', 'Material', 'Plant']

function buildVisNode(n) {
  const color = NODE_COLORS[n.type] || NODE_COLORS.Material
  const shape = NODE_SHAPES[n.type] || 'dot'
  const size = NODE_SIZES[n.type] || 10
  return {
    id: n.id,
    label: n.label,
    title: `<b>${n.type}</b><br/>${n.label}`,
    color,
    shape,
    size,
    font: { color: '#c8d0e0', size: 10, face: 'IBM Plex Sans' },
    _type: n.type,
    _props: n.props,
  }
}

export default function GraphView({ data, loading, selectedNode, highlightIds, onNodeSelect, onExpand, onClearHighlight }) {
  const containerRef = useRef(null)
  const networkRef = useRef(null)
  const nodesRef = useRef(null)
  const [filterType, setFilterType] = useState('All')
  const [stabilizing, setStabilizing] = useState(true)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])

  // Search
  useEffect(() => {
    if (!search.trim() || search.length < 2) { setSearchResults([]); return }
    const q = search.toLowerCase()
    const results = data.nodes
      .filter(n => n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q))
      .slice(0, 8)
    setSearchResults(results)
  }, [search, data.nodes])

  function jumpToNode(node) {
    if (!networkRef.current) return
    networkRef.current.focus(node.id, { scale: 1.8, animation: { duration: 500, easingFunction: 'easeInOutQuad' } })
    networkRef.current.selectNodes([node.id])
    onNodeSelect(node)
    setSearch('')
    setSearchResults([])
  }

  // Build/rebuild graph when data or filter changes
  useEffect(() => {
    if (!containerRef.current || !data.nodes.length) return

    const filteredNodes = filterType === 'All' ? data.nodes : data.nodes.filter(n => n.type === filterType)
    const filteredNodeIds = new Set(filteredNodes.map(n => n.id))
    const filteredEdges = data.edges.filter(e => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target))

    const visNodes = new DataSet(filteredNodes.map(buildVisNode))
    const visEdges = new DataSet(filteredEdges.map(e => ({
      id: e.id,
      from: e.source,
      to: e.target,
      label: e.label,
      color: { color: '#1e2330', highlight: '#3b82f6', hover: '#4b5563' },
      font: { color: '#4a5266', size: 9, face: 'IBM Plex Mono' },
      arrows: { to: { enabled: true, scaleFactor: 0.5 } },
      width: 1,
      smooth: { type: 'dynamic' },
    })))

    nodesRef.current = visNodes

    const options = {
      physics: {
        enabled: true,
        solver: 'forceAtlas2Based',
        forceAtlas2Based: { gravitationalConstant: -50, centralGravity: 0.005, springLength: 120, springConstant: 0.06, damping: 0.7 },
        stabilization: { iterations: 200, fit: true },
      },
      interaction: { hover: true, tooltipDelay: 200, zoomView: true, dragView: true, multiselect: false },
      layout: { improvedLayout: false },
    }

    if (networkRef.current) networkRef.current.destroy()
    const net = new Network(containerRef.current, { nodes: visNodes, edges: visEdges }, options)
    networkRef.current = net

    setStabilizing(true)
    net.on('stabilizationIterationsDone', () => {
      setStabilizing(false)
      net.setOptions({ physics: { enabled: false } })
    })

    net.on('click', (params) => {
      if (params.nodes.length > 0) {
        const nodeId = params.nodes[0]
        const node = filteredNodes.find(n => n.id === nodeId)
        if (node) onNodeSelect(node)
      } else {
        onNodeSelect(null)
      }
    })

    net.on('doubleClick', (params) => {
      if (params.nodes.length > 0) onExpand(params.nodes[0])
    })

    return () => { if (networkRef.current) networkRef.current.destroy() }
  }, [data, filterType])

  // Highlight effect
  useEffect(() => {
    if (!nodesRef.current || !networkRef.current) return
    const allIds = nodesRef.current.getIds()

    if (!highlightIds || highlightIds.length === 0) {
      const updates = allIds.map(id => {
        const n = nodesRef.current.get(id)
        return { id, color: NODE_COLORS[n._type] || NODE_COLORS.Material, size: NODE_SIZES[n._type] || 10, borderWidth: 1 }
      })
      nodesRef.current.update(updates)
      return
    }

    const hlSet = new Set(highlightIds)
    const updates = allIds.map(id => {
      const n = nodesRef.current.get(id)
      if (hlSet.has(id)) {
        return { id, color: { background: '#292400', border: '#facc15', highlight: { background: '#ca8a04', border: '#fde047' } }, size: (NODE_SIZES[n._type] || 10) * 1.8, borderWidth: 3 }
      }
      return { id, color: { background: '#111318', border: '#1e2330' }, size: (NODE_SIZES[n._type] || 10) * 0.7, borderWidth: 1 }
    })
    nodesRef.current.update(updates)

    if (highlightIds.length > 0) {
      networkRef.current.focus(highlightIds[0], { scale: 1.2, animation: { duration: 600, easingFunction: 'easeInOutQuad' } })
    }
  }, [highlightIds])

  // Select node
  useEffect(() => {
    if (!networkRef.current || !selectedNode) return
    networkRef.current.selectNodes([selectedNode.id])
  }, [selectedNode])

  return (
    <div className={styles.wrapper}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        {/* Search */}
        <div className={styles.searchWrap}>
          <input
            className={styles.searchInput}
            placeholder="Search nodes…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {searchResults.length > 0 && (
            <div className={styles.searchDropdown}>
              {searchResults.map(n => (
                <button key={n.id} className={styles.searchItem} onClick={() => jumpToNode(n)}>
                  <span className={styles.searchType} style={{ color: NODE_COLORS[n.type]?.border || '#64748b' }}>{n.type}</span>
                  <span>{n.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filter buttons */}
        <div className={styles.filterRow}>
          {NODE_TYPES.map(t => (
            <button
              key={t}
              className={`${styles.filterBtn} ${filterType === t ? styles.filterActive : ''}`}
              style={filterType === t && t !== 'All' ? { borderColor: NODE_COLORS[t]?.border, color: NODE_COLORS[t]?.border } : {}}
              onClick={() => setFilterType(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Clear highlights */}
        {highlightIds && highlightIds.length > 0 && (
          <button className={styles.clearBtn} onClick={onClearHighlight}>
            ✕ Clear highlights
          </button>
        )}
      </div>

      {/* Canvas */}
      <div ref={containerRef} className={styles.canvas} />

      {/* Loading overlay */}
      {(loading || stabilizing) && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingSpinner} />
          <span>{loading ? 'Loading graph data…' : 'Laying out graph…'}</span>
        </div>
      )}

      {/* Hint bar */}
      <div className={styles.hint}>
        Scroll to zoom · Drag to pan · Click to inspect · Double-click to expand node
      </div>
    </div>
  )
}
