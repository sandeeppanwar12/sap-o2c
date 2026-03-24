import React, { useState } from 'react'
import styles from './SchemaPanel.module.css'

const TABLE_ICONS = {
  sales_order_headers: '📋',
  sales_order_items: '📝',
  business_partners: '👤',
  outbound_delivery_headers: '🚚',
  billing_document_cancellations: '🧾',
  payments_accounts_receivable: '💳',
  journal_entry_items_accounts_receivable: '📒',
  plants: '🏭',
  product_descriptions: '📦',
  product_plants: '🔗',
  product_storage_locations: '🗄️',
  customer_company_assignments: '🏢',
  customer_sales_area_assignments: '🗺️',
}

const TABLE_DESCRIPTIONS = {
  sales_order_headers: 'Sales order master records with customer, amount, and status',
  sales_order_items: 'Line items per sales order — product, qty, plant',
  business_partners: 'Customers and their full names',
  outbound_delivery_headers: 'Outbound delivery documents — shipping status',
  billing_document_cancellations: 'Billing/invoice documents and cancellations',
  payments_accounts_receivable: 'Payment records against invoices',
  journal_entry_items_accounts_receivable: 'GL journal entries for AR clearing',
  plants: 'Plant master data — name and location',
  product_descriptions: 'Product/material names',
  product_plants: 'Product-to-plant assignments',
  product_storage_locations: 'Storage location inventory',
  customer_company_assignments: 'Customer to company code linkage',
  customer_sales_area_assignments: 'Customer sales area, terms, and channel',
}

export default function SchemaPanel({ schema }) {
  const [expanded, setExpanded] = useState(new Set(['sales_order_headers']))
  const [searchCol, setSearchCol] = useState('')

  function toggle(name) {
    setExpanded(prev => {
      const n = new Set(prev)
      n.has(name) ? n.delete(name) : n.add(name)
      return n
    })
  }

  const tables = Object.entries(schema).sort((a, b) => b[1].count - a[1].count)
  const filtered = searchCol.trim()
    ? tables.filter(([name, info]) =>
        name.includes(searchCol.toLowerCase()) ||
        info.columns.some(c => c.toLowerCase().includes(searchCol.toLowerCase()))
      )
    : tables

  return (
    <div className={styles.panel}>
      <div className={styles.searchWrap}>
        <input
          className={styles.search}
          placeholder="Search tables or columns…"
          value={searchCol}
          onChange={e => setSearchCol(e.target.value)}
        />
      </div>

      <div className={styles.tables}>
        {filtered.map(([name, info]) => (
          <div key={name} className={styles.tableBlock}>
            <button className={styles.tableHeader} onClick={() => toggle(name)}>
              <span className={styles.tableIcon}>{TABLE_ICONS[name] || '📊'}</span>
              <div className={styles.tableInfo}>
                <span className={styles.tableName}>{name}</span>
                <span className={styles.tableCount}>{info.count.toLocaleString()} rows</span>
              </div>
              <span className={styles.chevron}>{expanded.has(name) ? '▾' : '▸'}</span>
            </button>

            {expanded.has(name) && (
              <div className={styles.tableBody}>
                {TABLE_DESCRIPTIONS[name] && (
                  <div className={styles.tableDesc}>{TABLE_DESCRIPTIONS[name]}</div>
                )}
                <div className={styles.columns}>
                  {info.columns.map(col => (
                    <div key={col} className={styles.col}>
                      <span className={styles.colDot} />
                      <span className={styles.colName}
                        style={searchCol && col.toLowerCase().includes(searchCol.toLowerCase())
                          ? { color: 'var(--accent)' } : {}}>
                        {col}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
