import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '../store'
import { updateField, saveInteraction, resetForm, setSuggestedFollowups } from '../store/interactionSlice'
import { Mic, Search, PlusCircle, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import styles from './LogInteractionForm.module.css'

const INTERACTION_TYPES = ['Meeting', 'Call', 'Email', 'Conference', 'Virtual']
const SENTIMENTS = ['positive', 'neutral', 'negative']

export default function LogInteractionForm() {
  const dispatch = useDispatch<AppDispatch>()
  const form = useSelector((s: RootState) => s.interaction.form)
  const saving = useSelector((s: RootState) => s.interaction.saving)
  const suggestedFollowups = useSelector((s: RootState) => s.interaction.suggestedFollowups)
  const editingId = useSelector((s: RootState) => s.interaction.editingId)

  const set = (field: any) => (e: React.ChangeEvent<any>) =>
    dispatch(updateField({ field, value: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.hcp_name) return toast.error('HCP Name is required')
    if (!form.interaction_date) return toast.error('Date is required')
    await dispatch(saveInteraction(form))
    toast.success(editingId ? 'Interaction updated!' : 'Interaction logged successfully!')
  }

  const handleSuggestedFollowup = (suggestion: string) => {
    const current = form.follow_up_actions
    const updated = current ? `${current}\n• ${suggestion}` : `• ${suggestion}`
    dispatch(updateField({ field: 'follow_up_actions', value: updated }))
    dispatch(setSuggestedFollowups(suggestedFollowups.filter((s) => s !== suggestion)))
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2 className={styles.title}>Log HCP Interaction</h2>

      {/* Section: Interaction Details */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Interaction Details</div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label>HCP Name</label>
            <div className={styles.inputWithIcon}>
              <Search size={14} className={styles.inputIcon} />
              <input
                type="text"
                placeholder="Search or select HCP..."
                value={form.hcp_name}
                onChange={set('hcp_name')}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label>Interaction Type</label>
            <select value={form.interaction_type} onChange={set('interaction_type')}>
              {INTERACTION_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label>Date</label>
            <input type="date" value={form.interaction_date} onChange={set('interaction_date')} />
          </div>
          <div className={styles.field}>
            <label>Time</label>
            <input type="time" value={form.interaction_time} onChange={set('interaction_time')} />
          </div>
        </div>

        <div className={styles.field}>
          <label>Attendees</label>
          <input
            type="text"
            placeholder="Enter names or search..."
            value={form.attendees}
            onChange={set('attendees')}
          />
        </div>

        <div className={styles.field}>
          <label>Topics Discussed</label>
          <div className={styles.textareaWrapper}>
            <textarea
              placeholder="Enter key discussion points..."
              value={form.topics_discussed}
              onChange={set('topics_discussed')}
              rows={4}
            />
            <Mic size={14} className={styles.textareaIcon} />
          </div>
          <button type="button" className={styles.voiceBtn}>
            <Sparkles size={12} /> Summarize from Voice Note (Requires Consent)
          </button>
        </div>
      </div>

      {/* Section: Materials & Samples */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Materials Shared / Samples Distributed</div>

        <div className={styles.materialRow}>
          <div className={styles.materialBox}>
            <div className={styles.materialHeader}>
              <span>Materials Shared</span>
              <button type="button" className={styles.addBtn}>
                <Search size={12} /> Search/Add
              </button>
            </div>
            <p className={styles.emptyLabel}>No materials added.</p>
          </div>

          <div className={styles.materialBox}>
            <div className={styles.materialHeader}>
              <span>Samples Distributed</span>
              <button type="button" className={styles.addBtn}>
                <PlusCircle size={12} /> Add Sample
              </button>
            </div>
            <p className={styles.emptyLabel}>No samples added.</p>
          </div>
        </div>
      </div>

      {/* Section: Sentiment */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Observed/Inferred HCP Sentiment</div>
        <div className={styles.sentimentRow}>
          {SENTIMENTS.map((s) => (
            <label key={s} className={`${styles.sentimentOption} ${styles[s]} ${form.sentiment === s ? styles.active : ''}`}>
              <input
                type="radio"
                name="sentiment"
                value={s}
                checked={form.sentiment === s}
                onChange={set('sentiment')}
              />
              <span className={styles.sentimentDot} />
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </label>
          ))}
        </div>
      </div>

      {/* Section: Outcomes */}
      <div className={styles.section}>
        <div className={styles.field}>
          <label>Outcomes</label>
          <textarea
            placeholder="Key outcomes or agreements..."
            value={form.outcomes}
            onChange={set('outcomes')}
            rows={3}
          />
        </div>

        <div className={styles.field}>
          <label>Follow-up Actions</label>
          <textarea
            placeholder="Enter next steps or tasks..."
            value={form.follow_up_actions}
            onChange={set('follow_up_actions')}
            rows={3}
          />
        </div>

        {suggestedFollowups.length > 0 && (
          <div className={styles.aiSuggestions}>
            <span className={styles.aiLabel}>
              <Sparkles size={12} /> AI Suggested Follow-ups:
            </span>
            <ul>
              {suggestedFollowups.map((s, i) => (
                <li key={i}>
                  <button type="button" onClick={() => handleSuggestedFollowup(s)}>
                    + {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelBtn} onClick={() => dispatch(resetForm())}>
          Cancel
        </button>
        <button type="submit" className={styles.submitBtn} disabled={saving}>
          {saving ? 'Saving...' : editingId ? 'Update Interaction' : 'Log Interaction'}
        </button>
      </div>
    </form>
  )
}
