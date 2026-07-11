import React, { useEffect, useState } from 'react'
import { api } from '../api/client'
import { User, Search, Building2, Mail, Plus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import styles from './HCPDirectory.module.css'

interface HCP {
  id: number
  name: string
  specialty?: string
  institution?: string
  email?: string
}

const SPECIALTIES = [
  'Oncology','Cardiology','Neurology','Endocrinology','Rheumatology',
  'Dermatology','Gastroenterology','Pulmonology','Nephrology','Other'
]

const emptyForm = { name: '', specialty: '', institution: '', email: '', phone: '' }

export default function HCPDirectory() {
  const [hcps, setHcps] = useState<HCP[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const fetchHCPs = async (q = '') => {
    setLoading(true)
    try {
      const url = q ? `/hcps/search?q=${encodeURIComponent(q)}` : '/hcps/'
      const { data } = await api.get(url)
      setHcps(data)
    } catch {
      setHcps([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchHCPs() }, [])

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
    fetchHCPs(e.target.value)
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Name is required'); return }
    setSaving(true)
    try {
      await api.post('/hcps/', form)
      toast.success('HCP added!')
      setShowForm(false)
      setForm(emptyForm)
      fetchHCPs()
    } catch {
      toast.error('Failed to add HCP')
    } finally {
      setSaving(false)
    }
  }

  const f = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value })

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>HCP Directory</h2>
        <div className={styles.headerRight}>
          <div className={styles.searchBox}>
            <Search size={14} className={styles.searchIcon} />
            <input placeholder="Search by name or specialty..." value={query} onChange={handleSearch} />
          </div>
          <button className={styles.addBtn} onClick={() => setShowForm(true)}>
            <Plus size={14} /> Add HCP
          </button>
        </div>
      </div>

      {showForm && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.modalHead}>
              <span>Add New HCP</span>
              <button onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd} className={styles.modalBody}>
              <div className={styles.field}>
                <label>Full Name *</label>
                <input value={form.name} onChange={f('name')} placeholder="Dr. John Smith" />
              </div>
              <div className={styles.row2}>
                <div className={styles.field}>
                  <label>Specialty</label>
                  <select value={form.specialty} onChange={f('specialty')}>
                    <option value="">Select specialty</option>
                    {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className={styles.field}>
                  <label>Institution</label>
                  <input value={form.institution} onChange={f('institution')} placeholder="Hospital / Clinic" />
                </div>
              </div>
              <div className={styles.row2}>
                <div className={styles.field}>
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={f('email')} placeholder="doctor@hospital.com" />
                </div>
                <div className={styles.field}>
                  <label>Phone</label>
                  <input value={form.phone} onChange={f('phone')} placeholder="+91 XXXXX XXXXX" />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.cancelBtn} onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className={styles.saveBtn} disabled={saving}>
                  {saving ? 'Saving...' : 'Add HCP'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className={styles.empty}>Loading...</div>
      ) : hcps.length === 0 ? (
        <div className={styles.empty}>
          No HCPs found. Click "Add HCP" to add one.
        </div>
      ) : (
        <div className={styles.grid}>
          {hcps.map(hcp => (
            <div key={hcp.id} className={styles.card}>
              <div className={styles.avatar}><User size={20} /></div>
              <div className={styles.info}>
                <div className={styles.name}>{hcp.name}</div>
                {hcp.specialty && <div className={styles.detail}><span className={styles.badge}>{hcp.specialty}</span></div>}
                {hcp.institution && <div className={styles.detail}><Building2 size={11} />{hcp.institution}</div>}
                {hcp.email && <div className={styles.detail}><Mail size={11} />{hcp.email}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
