import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { apiURL } from '../api'
import styles from './ChatPanel.module.css'

const SUGGESTED = [
  'Which products are associated with the most billing documents?',
  'Trace the full flow of billing document 90504274',
  'Show sales orders with broken flows (delivered but not billed)',
  'Which customer has the highest total order value?',
  'List all sales orders and their delivery status',
  'Show payments that cleared in April 2025',
]

function SqlBlock({ sql }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(sql)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className={styles.sqlBlock}>
      <div className={styles.sqlHeader}>
        <span>SQL</span>
        <button onClick={copy}>{copied ? '✓ Copied' : 'Copy'}</button>
      </div>
      <pre className={styles.sqlCode}>{sql}</pre>
    </div>
  )
}

function ResultTable({ rows }) {
  if (!rows || !rows.length) return <div className={styles.noRows}>No rows returned</div>
  const cols = Object.keys(rows[0])
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>{cols.map(c => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.slice(0, 10).map((row, i) => (
            <tr key={i}>
              {cols.map(c => (
                <td key={c}>{row[c] !== null && row[c] !== undefined ? String(row[c]).substring(0, 40) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 10 && <div className={styles.moreRows}>+{rows.length - 10} more rows</div>}
    </div>
  )
}

export default function ChatPanel({ onHighlight, onToggle, isOpen }) {
  const [messages, setMessages] = useState([
    {
      id: 0,
      role: 'assistant',
      content: "👋 I'm your SAP O2C analyst. Ask me anything about orders, deliveries, invoices, payments, customers, or products in this dataset.",
      sql: null,
      rows: [],
      isGuardrail: false,
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedSql, setExpandedSql] = useState(new Set())
  const [expandedTable, setExpandedTable] = useState(new Set())
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const historyRef = useRef([])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text) {
    const msgText = (text || input).trim()
    if (!msgText || loading) return
    setInput('')

    const userMsg = { id: Date.now(), role: 'user', content: msgText }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    // Clear highlights while loading
    onHighlight([])

    try {
      const { data } = await axios.post(apiURL('/api/query'), {
        message: msgText,
        history: historyRef.current.slice(-6),
      })

      const assistantMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: data.answer,
        sql: data.sql,
        rows: data.rows || [],
        rowCount: data.rowCount,
        highlightIds: data.highlightIds || [],
        isGuardrail: data.isGuardrail,
      }

      setMessages(prev => [...prev, assistantMsg])

      // Update conversation history for context
      historyRef.current = [
        ...historyRef.current,
        { role: 'user', content: msgText },
        { role: 'assistant', content: data.answer },
      ]

      if (data.highlightIds?.length) {
        onHighlight(data.highlightIds)
      }

    } catch (e) {
      // Extract the most useful error message
      let errorMsg = '⚠ Failed to connect to the backend. Make sure the Express server is running.'

      if (e.response) {
        // Server replied with an error status
        const serverError = e.response.data?.error || ''
        if (serverError.includes('429') || serverError.includes('RESOURCE_EXHAUSTED') || serverError.includes('quota')) {
          errorMsg = '⚠ Gemini API quota exceeded. Your free tier limit is full. Please wait until the quota resets (usually within 1 minute or at midnight Pacific Time), or get a new API key from https://aistudio.google.com/app/apikey'
        } else if (serverError.includes('API_KEY') || serverError.includes('401') || serverError.includes('403')) {
          errorMsg = '⚠ Invalid Gemini API key. Please check your GEMINI_API_KEY in backend/.env'
        } else if (serverError.includes('404') || serverError.includes('NOT_FOUND')) {
          errorMsg = '⚠ Gemini model not found. Try changing GEMINI_MODEL to "gemini-2.0-flash" in backend/index.js'
        } else if (serverError) {
          errorMsg = `⚠ Backend error: ${serverError}`
        }
      } else if (e.message?.includes('Network Error') || e.code === 'ERR_NETWORK') {
        errorMsg = '⚠ Cannot reach the backend server. Make sure you ran "node index.js" in the backend folder.'
      }

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: errorMsg,
        sql: null,
        rows: [],
        isError: true,
      }])
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function toggleSql(id) {
    setExpandedSql(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  function toggleTable(id) {
    setExpandedTable(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  if (!isOpen) {
    return (
      <div className={styles.collapsed}>
        <button className={styles.toggleBtnCollapsed} onClick={onToggle} title="Open chat">
          <span>💬</span>
        </button>
      </div>
    )
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <span className={styles.headerIcon}>💬</span>
          <span>Query Interface</span>
        </div>
        <button className={styles.toggleBtn} onClick={onToggle} title="Collapse">›</button>
      </div>

      {/* Suggested queries */}
      <div className={styles.suggested}>
        <div className={styles.suggestedLabel}>Try asking:</div>
        <div className={styles.chips}>
          {SUGGESTED.map((s, i) => (
            <button key={i} className={styles.chip} onClick={() => sendMessage(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className={styles.messages}>
        {messages.map(msg => (
          <div key={msg.id} className={`${styles.msg} ${styles[msg.role]} ${msg.isGuardrail ? styles.guardrail : ''} ${msg.isError ? styles.errorMsg : ''}`}>
            <div className={styles.msgRole}>{msg.role === 'user' ? 'You' : 'Analyst'}</div>
            <div className={styles.msgContent}>{msg.content}</div>

            {msg.sql && (
              <div className={styles.extras}>
                <button className={styles.extraToggle} onClick={() => toggleSql(msg.id)}>
                  {expandedSql.has(msg.id) ? '▾ Hide SQL' : '▸ View SQL'}
                </button>
                {expandedSql.has(msg.id) && <SqlBlock sql={msg.sql} />}

                {msg.rows?.length > 0 && (
                  <>
                    <button className={styles.extraToggle} onClick={() => toggleTable(msg.id)}>
                      {expandedTable.has(msg.id) ? `▾ Hide table (${msg.rowCount} rows)` : `▸ View table (${msg.rowCount} rows)`}
                    </button>
                    {expandedTable.has(msg.id) && <ResultTable rows={msg.rows} />}
                  </>
                )}

                {msg.highlightIds?.length > 0 && (
                  <button className={styles.highlightBtn} onClick={() => onHighlight(msg.highlightIds)}>
                    ◉ Highlight {msg.highlightIds.length} node{msg.highlightIds.length !== 1 ? 's' : ''} on graph
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className={`${styles.msg} ${styles.assistant}`}>
            <div className={styles.msgRole}>Analyst</div>
            <div className={styles.thinkingDots}>
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className={styles.inputArea}>
        <textarea
          ref={inputRef}
          className={styles.input}
          placeholder="Ask about orders, deliveries, billing, payments…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          rows={2}
          disabled={loading}
        />
        <button
          className={styles.sendBtn}
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
        >
          {loading ? <span className={styles.spinner} /> : '↑'}
        </button>
      </div>
    </div>
  )
}
