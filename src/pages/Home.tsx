import { useState } from 'react'
import { generateRoomCode } from '../utils/room'
import { isSecureContext, isWebRTCSupported } from '../utils/media'

interface HomeProps {
  onCreateCall: (roomCode: string) => void
  onJoinCall: (url: string) => void
}

export function Home({ onCreateCall, onJoinCall }: HomeProps) {
  const [joinUrl, setJoinUrl] = useState('')
  const [error, setError] = useState('')

  const handleCreate = () => {
    if (!isSecureContext()) {
      setError('视频通话需要 HTTPS 或 localhost 环境')
      return
    }
    if (!isWebRTCSupported()) {
      setError('当前浏览器不支持 WebRTC')
      return
    }
    const code = generateRoomCode()
    onCreateCall(code)
  }

  const handleJoin = () => {
    if (!joinUrl.trim()) {
      setError('请输入加入链接')
      return
    }
    if (!joinUrl.includes('#signal=')) {
      setError('链接格式不正确')
      return
    }
    onJoinCall(joinUrl.trim())
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        gap: '24px',
        padding: '20px',
      }}
    >
      <h1 style={{ fontSize: '2.5rem' }}>P2P 视频通话</h1>
      <p style={{ color: '#999' }}>无需服务器，端到端加密的点对点视频通话</p>

      {error && (
        <div style={{ background: '#dc2626', padding: '12px 24px', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          maxWidth: '400px',
        }}
      >
        <button
          onClick={handleCreate}
          style={{
            padding: '16px 32px',
            fontSize: '18px',
            borderRadius: '12px',
            border: 'none',
            background: '#0f3460',
            color: '#eee',
            cursor: 'pointer',
          }}
        >
          发起通话
        </button>

        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={joinUrl}
            onChange={(e) => {
              setJoinUrl(e.target.value)
              setError('')
            }}
            placeholder="粘贴加入链接..."
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '12px',
              border: '1px solid #444',
              background: '#16213e',
              color: '#eee',
              outline: 'none',
            }}
          />
          <button
            onClick={handleJoin}
            style={{
              padding: '12px 24px',
              borderRadius: '12px',
              border: 'none',
              background: '#1e40af',
              color: '#eee',
              cursor: 'pointer',
            }}
          >
            加入
          </button>
        </div>
      </div>
    </div>
  )
}
