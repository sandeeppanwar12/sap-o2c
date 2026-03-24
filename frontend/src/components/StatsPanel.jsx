import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { apiURL } from '../api'
import styles from './StatsPanel.module.css'

function StatCard({ label, value, sub, color }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardVal} style={{ color }}>{value}</div>
      <div className={styles.cardLabel}>{label}</div>
      {sub && <div className={styles.cardSub}>{sub}</div>}
    </div>
  )
}

function FlowBar({ label, complete, broken, total }) {
  const completePct = total ? (complete / total) * 100 : 0
  const brokenPct = total ? (broken / total) * 100 : 0
  return (
    <div className={styles.flowRow}>
      <div className={styles.flowLabel}>{label}</div>
      <div className={styles.flowBar}>
        <div className={styles.flowFill} style={{ width: `${completePct}%`, background: 'var(--green)' }} />
        <div className={styles.flowFill} style={{ width: `${brokenPct}%`, background: 'var(--red)' }} />
      </div>
      <div className={styles.flowStats}>
        <span style={{ color: 'var(--green)' }}>{complete} ok</span>
        <span style={{ color: 'var(--red)' }}>{broken} broken</span>
      </div>
    </div>
  )
}

export default function StatsPanel({ schema }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    setLoading(true)
    try {
      // Fetch top customers by order value
      const [topCust, topProd, flowStats, paymentStats] = await Promise.all([
        axios.post(apiURL('/api/query'), { message: 'Show top 5 customers by total order value with their names and total amount' }),
        axios.post(apiURL('/api/query'), { message: 'Which top 5 products (material) appear in the most sales order items? Show material and count' }),
        axios.post(apiURL('/api/query'), { message: 'How many sales orders have a corresponding billing document vs total sales orders? Give me counts for billed and total.' }),
        axios.post(apiURL('/api/query'), { message: 'What is the total payment amount received and count of payments?' }),
      ])

      setStats({
        topCustomers: topCust.data.rows || [],
        topProducts: topProd.data.rows || [],
        flowData: flowStats.data,
        paymentData: paymentStats.data,
        schemaCounts: schema,
      })
    } catch (e) {
      console.error('Stats load error:', e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.panel}>
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <span>Loading statistics…</span>
        </div>
      </div>
    )
  }

  if (!stats) return null

  const { schemaCounts } = stats

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Dataset Overview</div>
        <div className={styles.cards}>
          <StatCard label="Sales Orders" value={schemaCounts?.sales_order_headers?.count ?? '—'} color="var(--node-salesorder)" />
          <StatCard label="Deliveries" value={schemaCounts?.outbound_delivery_headers?.count ?? '—'} color="var(--node-delivery)" />
          <StatCard label="Billing Docs" value={schemaCounts?.billing_document_cancellations?.count ?? '—'} color="var(--node-billingdoc)" />
          <StatCard label="Payments" value={schemaCounts?.payments_accounts_receivable?.count ?? '—'} color="var(--node-payment)" />
          <StatCard label="Customers" value={schemaCounts?.business_partners?.count ?? '—'} color="var(--node-customer)" />
          <StatCard label="Products" value={schemaCounts?.product_descriptions?.count ?? '—'} color="var(--node-material)" />
          <StatCard label="Plants" value={schemaCounts?.plants?.count ?? '—'} color="var(--node-plant)" />
          <StatCard label="Journal Entries" value={schemaCounts?.journal_entry_items_accounts_receivable?.count ?? '—'} color="var(--node-journalentry)" />
        </div>
      </div>

      {stats.topCustomers.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Top Customers by Order Value</div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr>{Object.keys(stats.topCustomers[0]).map(k => <th key={k}>{k}</th>)}</tr></thead>
              <tbody>
                {stats.topCustomers.slice(0, 5).map((row, i) => (
                  <tr key={i}>{Object.values(row).map((v, j) => <td key={j}>{v ?? '—'}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {stats.topProducts.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Top Products in Orders</div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr>{Object.keys(stats.topProducts[0]).map(k => <th key={k}>{k}</th>)}</tr></thead>
              <tbody>
                {stats.topProducts.slice(0, 5).map((row, i) => (
                  <tr key={i}>{Object.values(row).map((v, j) => <td key={j}>{v ?? '—'}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className={styles.section}>
        <div className={styles.sectionTitle}>O2C Flow Completeness</div>
        <div className={styles.flowRows}>
          <FlowBar
            label="Billed Orders"
            complete={schemaCounts?.billing_document_cancellations?.count ?? 0}
            broken={Math.max(0, (schemaCounts?.sales_order_headers?.count ?? 0) - (schemaCounts?.billing_document_cancellations?.count ?? 0))}
            total={schemaCounts?.sales_order_headers?.count ?? 1}
          />
          <FlowBar
            label="Paid Invoices"
            complete={schemaCounts?.payments_accounts_receivable?.count ?? 0}
            broken={Math.max(0, (schemaCounts?.billing_document_cancellations?.count ?? 0) - (schemaCounts?.payments_accounts_receivable?.count ?? 0))}
            total={schemaCounts?.billing_document_cancellations?.count ?? 1}
          />
          <FlowBar
            label="Cleared Payments"
            complete={schemaCounts?.journal_entry_items_accounts_receivable?.count ?? 0}
            broken={Math.max(0, (schemaCounts?.payments_accounts_receivable?.count ?? 0) - (schemaCounts?.journal_entry_items_accounts_receivable?.count ?? 0))}
            total={schemaCounts?.payments_accounts_receivable?.count ?? 1}
          />
        </div>
      </div>
    </div>
  )
}
