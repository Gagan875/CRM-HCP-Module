import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '../store'
import { fetchInteractions, setEditingInteraction } from '../store/interactionSlice'
import { ClipboardList, Pencil, Calendar, User } from 'lucide-react'
import styles from './InteractionList.module.css'

const SENTIMENT_COLORS: Record<string, string> = {
  positive: '#16a34a',
  neutral: '#d97706',
  negative: '#dc2626',
}

export default function InteractionList() {
  const dispatch = useDispatch<AppDispatch>()
  const list = useSelector((s: RootState) => s.interaction.list)
  const loading = useSelector((s: RootState) => s.interaction.loading)

  useEffect(() => {
    dispatch(fetchInteractions())
  }, [dispatch])

  if (loading) return <div className={styles.empty}>Loading...</div>
  if (!list.length)
    return (
      <div className={styles.empty}>
        <ClipboardList size={32} color="#d1d5db" />
        <p>No interactions logged yet</p>
      </div>
    )

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>Recent Interactions</h3>
        <span className={styles.badge}>{list.length}</span>
      </div>
      <div className={styles.list}>
        {list.map((item: any) => (
          <div key={item.id} className={styles.card}>
            <div className={styles.cardTop}>
              <div className={styles.hcpName}>
                <User size={13} />
                {item.hcp_name}
              </div>
              <div className={styles.cardRight}>
                <span
                  className={styles.sentimentBadge}
                  style={{ color: SENTIMENT_COLORS[item.sentiment] || '#6b7280' }}
                >
                  ● {item.sentiment}
                </span>
                <span className={styles.typeBadge}>{item.interaction_type}</span>
                <button
                  className={styles.editBtn}
                  onClick={() => dispatch(setEditingInteraction(item))}
                  title="Edit interaction"
                >
                  <Pencil size={12} />
                </button>
              </div>
            </div>
            <div className={styles.cardDate}>
              <Calendar size={11} />
              {item.interaction_date} {item.interaction_time && `• ${item.interaction_time}`}
            </div>
            {item.topics_discussed && (
              <div className={styles.topics}>{item.topics_discussed}</div>
            )}
            {item.ai_suggested_followups?.length > 0 && (
              <div className={styles.followups}>
                {item.ai_suggested_followups.slice(0, 2).map((f: string, i: number) => (
                  <span key={i} className={styles.followupTag}>→ {f}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
