import React from 'react'
import styles from './NodeInspector.module.css'

const TYPE_COLOR = {
  Customer:     'var(--node-customer)',
  SalesOrder:   'var(--node-salesorder)',
  SOItem:       'var(--node-soitem)',
  Delivery:     'var(--node-delivery)',
  BillingDoc:   'var(--node-billingdoc)',
  Payment:      'var(--node-payment)',
  JournalEntry: 'var(--node-journalentry)',
  Material:     'var(--node-material)',
  Plant:        'var(--node-plant)',
}

function formatKey(k) {
  return k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())
}

function formatVal(v) {
  if (!v || v === 'null' || v === 'undefined') return <span style={{ color: 'var(--text3)' }}>—</span>
  if (v.startsWith('{') || v.startsWith('[')) {
    try {
      const parsed = JSON.parse(v)
      if (parsed && typeof parsed === 'object') {
        const inner = Object.entries(parsed).map(([k, val]) => `${k}: ${val}`).join(', ')
        return <span>{inner}</span>
      }
    } catch {}
  }
  if (v.includes('T00:00:00')) return v.split('T')[0]
  return v
}

export default function NodeInspector({ node, onClose, onExpand }) {
  if (!node) return null
  const color = TYPE_COLOR[node.type] || 'var(--text3)'
  const props = node.props || {}

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.typeTag} style={{ borderColor: color, color }}>
          {node.type}
        </div>
        <div className={styles.nodeLabel}>{node.label}</div>
        <button className={styles.close} onClick={onClose}>✕</button>
      </div>

      <div className={styles.body}>
        {Object.entries(props)
          .filter(([k, v]) => v !== null && v !== undefined && v !== '' && v !== '{}')
          .map(([k, v]) => (
            <div key={k} className={styles.row}>
              <div className={styles.key}>{formatKey(k)}</div>
              <div className={styles.val}>{formatVal(String(v))}</div>
            </div>
          ))}
      </div>

      <div className={styles.footer}>
        <button className={styles.expandBtn} onClick={() => onExpand(node.id)}>
          ⊕ Expand neighbors
        </button>
      </div>
    </div>
  )
}
