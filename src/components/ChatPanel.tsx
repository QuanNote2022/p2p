import { useState, useRef, useEffect } from 'react'
import type { ChatMessage } from '../types/webrtc'

interface ChatPanelProps {
  messages: ChatMessage[]
  onSendMessage: (text: string) => void
  isOpen: boolean
}

export function ChatPanel({ messages, onSendMessage, isOpen }: ChatPanelProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text) return
    onSendMessage(text)
    setInput('')
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '300px',
        height: '100%',
        background: '#16213e',
        borderLeft: '1px solid #333',
      }}
    >
      <div style={{ padding: '12px', borderBottom: '1px solid #333', fontWeight: 'bold' }}>
        文字聊天
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {messages.length === 0 && (
          <div style={{ color: '#666', textAlign: 'center', marginTop: '20px' }}>暂无消息</div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              alignSelf: msg.sender === 'local' ? 'flex-end' : 'flex-start',
              background: msg.sender === 'local' ? '#0f3460' : '#374151',
              padding: '8px 12px',
              borderRadius: '12px',
              maxWidth: '80%',
              wordBreak: 'break-word',
            }}
          >
            <div style={{ fontSize: '13px' }}>{msg.text}</div>
            <div style={{ fontSize: '10px', color: '#999', marginTop: '4px' }}>
              {new Date(msg.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} style={{ padding: '12px', borderTop: '1px solid #333', display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入消息..."
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '20px',
            border: '1px solid #444',
            background: '#1a1a2e',
            color: '#eee',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          style={{
            padding: '8px 16px',
            borderRadius: '20px',
            border: 'none',
            background: '#0f3460',
            color: '#eee',
            cursor: 'pointer',
          }}
        >
          发送
        </button>
      </form>
    </div>
  )
}
