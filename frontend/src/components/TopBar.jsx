import React from 'react'
import styles from './TopBar.module.css'

const NODE_TYPE_COLORS = {
  Customer:     'var(--node-customer)',
  SalesOrder:   'var(--node-salesorder)',
  Delivery:     'var(--node-delivery)',
  BillingDoc:   'var(--node-billingdoc)',
  Payment:      'var(--node-payment)',
  JournalEntry: 'var(--node-journalentry)',
  Material:     'var(--node-material)',
  Plant:        'var(--node-plant)',
}

export default function TopBar({ schema, nodeCount, edgeCount }) {
  const tableCount = Object.keys(schema || {}).length
  return (
    <header className={styles.bar}>
      <div className={styles.brand}>
        <span className={styles.logoBox}>O2C</span>
        <div>
          <div className={styles.title}>SAP Order-to-Cash</div>
          <div className={styles.subtitle}>Graph Explorer</div>
        </div>
      </div>

      <div className={styles.legend}>
        {Object.entries(NODE_TYPE_COLORS).map(([type, color]) => (
          <div key={type} className={styles.legendItem}>
            <div className={styles.dot} style={{ background: color }} />
            <span>{type}</span>
          </div>
        ))}
      </div>

      <div className={styles.metrics}>
        <div className={styles.metric}>
          <span className={styles.metricVal}>{nodeCount.toLocaleString()}</span>
          <span className={styles.metricLabel}>nodes</span>
        </div>
        <div className={styles.metricDivider} />
        <div className={styles.metric}>
          <span className={styles.metricVal}>{edgeCount.toLocaleString()}</span>
          <span className={styles.metricLabel}>edges</span>
        </div>
        <div className={styles.metricDivider} />
        <div className={styles.metric}>
          <span className={styles.metricVal}>{tableCount}</span>
          <span className={styles.metricLabel}>tables</span>
        </div>
      </div>
    </header>
  )
}
