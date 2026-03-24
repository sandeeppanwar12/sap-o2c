import React, { useState, useEffect, useCallback } from 'react'
import GraphView from './components/GraphView'
import ChatPanel from './components/ChatPanel'
import TopBar from './components/TopBar'
import NodeInspector from './components/NodeInspector'
import StatsPanel from './components/StatsPanel'
import SchemaPanel from './components/SchemaPanel'
import axios from 'axios'
import { apiURL } from './api'
import styles from './App.module.css'

const TABS = [
  { id: 'graph', label: 'Graph', icon: '⬡' },
  { id: 'stats', label: 'Stats', icon: '▦' },
  { id: 'schema', label: 'Schema', icon: '⊞' },
]

export default function App() {
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedNode, setSelectedNode] = useState(null)
  const [highlightIds, setHighlightIds] = useState([])
  const [schema, setSchema] = useState({})
  const [chatOpen, setChatOpen] = useState(true)
  const [activeTab, setActiveTab] = useState('graph')

  useEffect(() => {
    loadGraph()
    loadSchema()
  }, [])

  async function loadGraph() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await axios.get(apiURL('/api/graph'))
      setGraphData(data)
    } catch (e) {
      setError('Cannot connect to backend. Make sure the Express server is running on port 3001.')
    } finally {
      setLoading(false)
    }
  }

  async function loadSchema() {
    try {
      const { data } = await axios.get(apiURL('/api/schema'))
      setSchema(data)
    } catch {}
  }

  const handleNodeSelect = useCallback((node) => setSelectedNode(node), [])

  const handleHighlight = useCallback((ids) => {
    setHighlightIds(ids)
    if (ids.length > 0) setActiveTab('graph')
  }, [])

  const handleClearHighlight = useCallback(() => setHighlightIds([]), [])

  const handleExpand = useCallback(async (nodeId) => {
    try {
      const { data } = await axios.get(apiURL(`/api/expand/${nodeId}`))
      setGraphData(prev => {
        const existingNodeIds = new Set(prev.nodes.map(n => n.id))
        const existingEdgeIds = new Set(prev.edges.map(e => e.id))
        return {
          nodes: [...prev.nodes, ...data.nodes.filter(n => !existingNodeIds.has(n.id))],
          edges: [...prev.edges, ...data.edges.filter(e => !existingEdgeIds.has(e.id))]
        }
      })
    } catch (e) { console.error('Expand error:', e) }
  }, [])

  return (
    <div className={styles.app}>
      <TopBar schema={schema} nodeCount={graphData.nodes.length} edgeCount={graphData.edges.length} />

      <div className={styles.body}>
        {/* Left: tabs + content */}
        <div className={styles.leftPane}>
          {/* Tab bar */}
          <div className={styles.tabBar}>
            {TABS.map(t => (
              <button
                key={t.id}
                className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <span className={styles.tabIcon}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className={styles.tabContent}>
            {/* Graph tab */}
            <div className={`${styles.tabPane} ${activeTab === 'graph' ? styles.tabVisible : ''}`}>
              {error ? (
                <div className={styles.errorState}>
                  <div className={styles.errorIcon}>⚠</div>
                  <div className={styles.errorText}>{error}</div>
                  <button className={styles.retryBtn} onClick={loadGraph}>Retry Connection</button>
                </div>
              ) : (
                <GraphView
                  data={graphData}
                  loading={loading}
                  selectedNode={selectedNode}
                  highlightIds={highlightIds}
                  onNodeSelect={handleNodeSelect}
                  onExpand={handleExpand}
                  onClearHighlight={handleClearHighlight}
                />
              )}
              {selectedNode && (
                <NodeInspector
                  node={selectedNode}
                  onClose={() => setSelectedNode(null)}
                  onExpand={handleExpand}
                />
              )}
            </div>

            {/* Stats tab */}
            <div className={`${styles.tabPane} ${activeTab === 'stats' ? styles.tabVisible : ''}`}>
              {activeTab === 'stats' && <StatsPanel schema={schema} />}
            </div>

            {/* Schema tab */}
            <div className={`${styles.tabPane} ${activeTab === 'schema' ? styles.tabVisible : ''}`}>
              {Object.keys(schema).length > 0 && <SchemaPanel schema={schema} />}
            </div>
          </div>
        </div>

        {/* Right: chat */}
        <div className={`${styles.chatArea} ${chatOpen ? styles.chatOpen : styles.chatClosed}`}>
          <ChatPanel
            onHighlight={handleHighlight}
            onToggle={() => setChatOpen(v => !v)}
            isOpen={chatOpen}
          />
        </div>
      </div>
    </div>
  )
}
