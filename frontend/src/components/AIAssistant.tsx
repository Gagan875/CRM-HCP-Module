import React, { useState, useRef, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '../store'
import { sendChatMessage, clearChat } from '../store/chatSlice'
import { mergeFormData, setSuggestedFollowups } from '../store/interactionSlice'
import { Bot, Send, RefreshCw } from 'lucide-react'
import styles from './AIAssistant.module.css'

export default function AIAssistant() {
  const dispatch = useDispatch<AppDispatch>()
  const messages = useSelector((s: RootState) => s.chat.messages)
  const loading = useSelector((s: RootState) => s.chat.loading)
  const sessionId = useSelector((s: RootState) => s.chat.sessionId)
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = async () => {
    const trimmed = input.trim()
    if (!trimmed || loading) return
    setInput('')
    const result = await dispatch(sendChatMessage({ message: trimmed, sessionId }))
    const payload = (result as any).payload
    if (payload?.extracted_data) {
      dispatch(mergeFormData(payload.extracted_data))
    }
    if (payload?.suggested_followups?.length) {
      dispatch(setSuggestedFollowups(payload.suggested_followups))
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.avatar}>
            <Bot size={14} />
          </div>
          <div>
            <div className={styles.headerTitle}>AI Assistant</div>
            <div className={styles.headerSub}>Log interaction via chat</div>
          </div>
        </div>
        <button
          className={styles.clearBtn}
          onClick={() => dispatch(clearChat())}
          title="Clear conversation"
        >
          <RefreshCw size={13} />
        </button>
      </div>

      {/* Messages */}
      <div className={styles.messages}>
        {messages.map((msg, i) => (
          <div key={i} className={`${styles.message} ${styles[msg.role]}`}>
            <div className={styles.bubble}>{msg.content}</div>
          </div>
        ))}
        {loading && (
          <div className={`${styles.message} ${styles.assistant}`}>
            <div className={styles.bubble}>
              <span className={styles.typing}>
                <span /><span /><span />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className={styles.inputRow}>
        <input
          className={styles.input}
          placeholder="Describe interaction..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          disabled={loading}
        />
        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={loading || !input.trim()}
          aria-label="Send message"
        >
          <Send size={14} />
          Log
        </button>
      </div>
    </div>
  )
}
