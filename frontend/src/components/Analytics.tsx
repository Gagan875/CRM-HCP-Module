import React, { useEffect, useState } from 'react'
import { api } from '../api/client'
import { TrendingUp, Users, MessageSquare, ThumbsUp } from 'lucide-react'
import styles from './Analytics.module.css'

interface Interaction {
  id: number
  hcp_name: string
  interaction_type: string
  sentiment: string
  interaction_date: string
  topics_discussed?: string
}

export default function Analytics() {
  const [interactions, setInteractions] = useState<Interaction[]>([])

  useEffect(() => {
    api.get('/interactions/?limit=100').then(({ data }) => setInteractions(data)).catch(() => {})
  }, [])

  const total = interactions.length
  const positive = interactions.filter((i) => i.sentiment === 'positive').length
  const negative = interactions.filter((i) => i.sentiment === 'negative').length
  const neutral = interactions.filter((i) => i.sentiment === 'neutral').length

  const byType = interactions.reduce<Record<string, number>>((acc, i) => {
    acc[i.interaction_type] = (acc[i.interaction_type] || 0) + 1
    return acc
  }, {})

  const byHCP = interactions.reduce<Record<string, number>>((acc, i) => {
    acc[i.hcp_name] = (acc[i.hcp_name] || 0) + 1
    return acc
  }, {})

  const topHCPs = Object.entries(byHCP).sort((a, b) => b[1] - a[1]).slice(0, 5)

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Analytics</h2>

      {/* KPI Cards */}
      <div className={styles.kpiRow}>
        <div className={styles.kpi}>
          <MessageSquare size={20} className={styles.kpiIcon} />
          <div className={styles.kpiValue}>{total}</div>
          <div className={styles.kpiLabel}>Total Interactions</div>
        </div>
        <div className={`${styles.kpi} ${styles.positive}`}>
          <ThumbsUp size={20} className={styles.kpiIcon} />
          <div className={styles.kpiValue}>{positive}</div>
          <div className={styles.kpiLabel}>Positive Sentiment</div>
        </div>
        <div className={`${styles.kpi} ${styles.neutral}`}>
          <TrendingUp size={20} className={styles.kpiIcon} />
          <div className={styles.kpiValue}>{neutral}</div>
          <div className={styles.kpiLabel}>Neutral Sentiment</div>
        </div>
        <div className={`${styles.kpi} ${styles.negative}`}>
          <Users size={20} className={styles.kpiIcon} />
          <div className={styles.kpiValue}>{negative}</div>
          <div className={styles.kpiLabel}>Needs Attention</div>
        </div>
      </div>

      <div className={styles.row2}>
        {/* By Type */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>Interactions by Type</div>
          {Object.keys(byType).length === 0 ? (
            <p className={styles.empty}>No data yet</p>
          ) : (
            Object.entries(byType).map(([type, count]) => (
              <div key={type} className={styles.barRow}>
                <span className={styles.barLabel}>{type}</span>
                <div className={styles.barTrack}>
                  <div
                    className={styles.barFill}
                    style={{ width: `${(count / total) * 100}%` }}
                  />
                </div>
                <span className={styles.barCount}>{count}</span>
              </div>
            ))
          )}
        </div>

        {/* Top HCPs */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>Most Engaged HCPs</div>
          {topHCPs.length === 0 ? (
            <p className={styles.empty}>No data yet</p>
          ) : (
            topHCPs.map(([name, count]) => (
              <div key={name} className={styles.barRow}>
                <span className={styles.barLabel}>{name}</span>
                <div className={styles.barTrack}>
                  <div
                    className={styles.barFill}
                    style={{ width: `${(count / (topHCPs[0][1] || 1)) * 100}%` }}
                  />
                </div>
                <span className={styles.barCount}>{count}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent table */}
      <div className={styles.card} style={{ marginTop: 16 }}>
        <div className={styles.cardTitle}>Recent Interactions</div>
        {interactions.length === 0 ? (
          <p className={styles.empty}>No interactions logged yet.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>HCP</th>
                <th>Type</th>
                <th>Date</th>
                <th>Sentiment</th>
                <th>Topics</th>
              </tr>
            </thead>
            <tbody>
              {interactions.slice(0, 10).map((i) => (
                <tr key={i.id}>
                  <td>{i.hcp_name}</td>
                  <td>{i.interaction_type}</td>
                  <td>{i.interaction_date}</td>
                  <td>
                    <span className={`${styles.sentimentTag} ${styles[i.sentiment]}`}>
                      {i.sentiment}
                    </span>
                  </td>
                  <td className={styles.topics}>{i.topics_discussed || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
