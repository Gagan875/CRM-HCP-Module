import React, { useState } from 'react'
import LogInteractionForm from './components/LogInteractionForm'
import AIAssistant from './components/AIAssistant'
import InteractionList from './components/InteractionList'
import HCPDirectory from './components/HCPDirectory'
import Analytics from './components/Analytics'
import styles from './App.module.css'

type Tab = 'log' | 'hcp' | 'analytics'

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('log')

  return (
    <div className={styles.app}>
      <header className={styles.nav}>
        <div className={styles.navBrand}>
          <span className={styles.navLogo}>◆</span>
          <span>LifeScience CRM</span>
          <span className={styles.navModule}>HCP Module</span>
        </div>
        <nav className={styles.navLinks}>
          <button
            className={activeTab === 'log' ? styles.active : ''}
            onClick={() => setActiveTab('log')}
          >
            Log Interaction
          </button>
          <button
            className={activeTab === 'hcp' ? styles.active : ''}
            onClick={() => setActiveTab('hcp')}
          >
            HCP Directory
          </button>
          <button
            className={activeTab === 'analytics' ? styles.active : ''}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
        </nav>
      </header>

      <main className={styles.main}>
        {activeTab === 'log' && (
          <>
            <div className={styles.formCol}>
              <LogInteractionForm />
            </div>
            <div className={styles.sideCol}>
              <div className={styles.chatWrap}>
                <AIAssistant />
              </div>
              <InteractionList />
            </div>
          </>
        )}

        {activeTab === 'hcp' && (
          <div className={styles.fullCol}>
            <HCPDirectory />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className={styles.fullCol}>
            <Analytics />
          </div>
        )}
      </main>
    </div>
  )
}
