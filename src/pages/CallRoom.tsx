import { useState, useCallback, useRef, useEffect } from 'react'
import type { CallRole, PeerConnectionState } from '../types/webrtc'
import { usePeerConnection } from '../hooks/usePeerConnection'
import { useDataChannel } from '../hooks/useDataChannel'
import { getLocalMediaStream, stopMediaStream, toggleAudio, toggleVideo } from '../utils/media'
import { buildSignalingUrl, parseSignalingUrl } from '../utils/signaling'
import { VideoPlayer } from '../components/VideoPlayer'
import { CallControls } from '../components/CallControls'
import { ChatPanel } from '../components/ChatPanel'

interface CallRoomProps {
  role: CallRole
  roomCode: string
  initialSignalUrl?: string
  onLeave: () => void
}

type CallPhase = 'preparing' | 'waiting-for-peer' | 'exchanging' | 'connected' | 'disconnected' | 'error'

export function CallRoom({ role, roomCode, initialSignalUrl, onLeave }: CallRoomProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [phase, setPhase] = useState<CallPhase>('preparing')
  const [error, setError] = useState('')
  const [isAudioOn, setIsAudioOn] = useState(true)
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [shareUrl, setShareUrl] = useState('')
  const [answerUrl, setAnswerUrl] = useState('')
  const [connectionState, setConnectionState] = useState<PeerConnectionState>('new')
  const [iceCandidates, setIceCandidates] = useState({ host: 0, srflx: 0, relay: 0 })
  const [isChatOpen, setIsChatOpen] = useState(true)

  const [dataChannel, setDataChannel] = useState<RTCDataChannel | null>(null)
  const candidatesRef = useRef<RTCIceCandidateInit[]>([])

  // PiP drag state
  const [pipPos, setPipPos] = useState({ x: -1, y: -1 }) // -1 = default (bottom-right)
  const pipRef = useRef<HTMLDivElement>(null)
  const dragStart = useRef({ pipX: 0, pipY: 0, touchX: 0, touchY: 0 })

  const handleICECandidate = useCallback((candidate: RTCIceCandidateInit) => {
    candidatesRef.current.push(candidate)
    // Track candidate types for diagnostics
    const candStr = candidate.candidate || ''
    setIceCandidates(prev => {
      if (candStr.includes(' typ host')) return { ...prev, host: prev.host + 1 }
      if (candStr.includes(' typ srflx')) return { ...prev, srflx: prev.srflx + 1 }
      if (candStr.includes(' typ relay')) return { ...prev, relay: prev.relay + 1 }
      return prev
    })
    const baseUrl = window.location.origin + window.location.pathname
    if (role === 'caller' && shareUrl) {
      const parsed = parseSignalingUrl(shareUrl)
      const data = { offer: parsed.offer, candidates: candidatesRef.current }
      setShareUrl(buildSignalingUrl(baseUrl, data))
    } else if (role === 'callee' && shareUrl) {
      const parsed = parseSignalingUrl(shareUrl)
      const data = { answer: parsed.answer, candidates: candidatesRef.current }
      setShareUrl(buildSignalingUrl(baseUrl, data))
    }
  }, [role, shareUrl])

  const handleRemoteStream = useCallback((stream: MediaStream) => {
    setRemoteStream(stream)
    setPhase('connected')
  }, [])

  const handleDataChannel = useCallback((channel: RTCDataChannel) => {
    setDataChannel(channel)
  }, [])

  const handleConnectionStateChange = useCallback((state: PeerConnectionState) => {
    setConnectionState(state)
    if (state === 'disconnected' || state === 'failed' || state === 'closed') {
      setPhase('disconnected')
    }
  }, [])

  const {
    createOffer,
    createAnswer,
    setRemoteDescription,
    addICECandidate,
    close: closeConnection,
  } = usePeerConnection({
    localStream,
    onICECandidate: handleICECandidate,
    onRemoteStream: handleRemoteStream,
    onDataChannel: handleDataChannel,
    onDataChannelCreated: handleDataChannel,
    onConnectionStateChange: handleConnectionStateChange,
  })

  const { messages, sendMessage, isOpen: isDataChannelOpen } = useDataChannel(dataChannel)

  const streamRef = useRef<MediaStream | null>(null)

  // Initialize media and start connection
  useEffect(() => {
    let stream: MediaStream | null = null

    async function init() {
      try {
        stream = await getLocalMediaStream()
        streamRef.current = stream
        setLocalStream(stream)

        const baseUrl = window.location.origin + window.location.pathname

        if (role === 'caller') {
          const offer = await createOffer()
          const data = { offer, candidates: [] }
          const url = buildSignalingUrl(baseUrl, data)
          setShareUrl(url)
          setPhase('waiting-for-peer')
        } else if (role === 'callee' && initialSignalUrl) {
          const signalData = parseSignalingUrl(initialSignalUrl)
          if (signalData.offer) {
            const answer = await createAnswer(signalData.offer)
            if (signalData.candidates) {
              for (const candidate of signalData.candidates) {
                await addICECandidate(candidate)
              }
            }
            const data = { answer, candidates: candidatesRef.current }
            const url = buildSignalingUrl(baseUrl, data)
            setShareUrl(url)
            setPhase('exchanging')
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '初始化失败')
        setPhase('error')
      }
    }

    init()

    return () => {
      if (stream) stopMediaStream(stream)
      if (streamRef.current) stopMediaStream(streamRef.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Handle caller receiving answer URL
  const handleAnswerSubmitted = async () => {
    if (!answerUrl) return
    try {
      const signalData = parseSignalingUrl(answerUrl)
      if (signalData.answer) {
        await setRemoteDescription(signalData.answer)
        if (signalData.candidates) {
          for (const candidate of signalData.candidates) {
            await addICECandidate(candidate)
          }
        }
        setPhase('exchanging')
      }
    } catch (err) {
      setError('处理应答失败：' + (err instanceof Error ? err.message : '未知错误'))
      setPhase('error')
    }
  }

  const handleHangup = () => {
    closeConnection()
    if (localStream) stopMediaStream(localStream)
    onLeave()
  }

  const handleToggleAudio = () => {
    if (localStream) {
      const newState = !isAudioOn
      toggleAudio(localStream, newState)
      setIsAudioOn(newState)
    }
  }

  const handleToggleVideo = () => {
    if (localStream) {
      const newState = !isVideoOn
      toggleVideo(localStream, newState)
      setIsVideoOn(newState)
    }
  }

  // PiP drag handlers
  const handleDragStart = (clientX: number, clientY: number) => {
    const rect = pipRef.current?.getBoundingClientRect()
    dragStart.current = {
      pipX: rect?.left ?? 0,
      pipY: rect?.top ?? 0,
      touchX: clientX,
      touchY: clientY,
    }
  }

  const handleDragMove = (clientX: number, clientY: number) => {
    const dx = clientX - dragStart.current.touchX
    const dy = clientY - dragStart.current.touchY
    setPipPos({
      x: dragStart.current.pipX + dx,
      y: dragStart.current.pipY + dy,
    })
  }

  const handleDragEnd = () => {
    // Snap to nearest edge
    const vw = window.innerWidth
    const vh = window.innerHeight
    setPipPos(prev => {
      const centerX = prev.x + 75 // half of pip width (150px)
      const centerY = prev.y + 100 // half of pip height (~200px)
      const snapX = centerX < vw / 2 ? 12 : vw - 162
      const snapY = centerY < vh / 2 ? 12 : vh - 224
      return { x: snapX, y: snapY }
    })
  }

  const pipStyle: React.CSSProperties = pipPos.x >= 0
    ? { position: 'fixed', left: pipPos.x, top: pipPos.y, zIndex: 10, cursor: 'move' }
    : { position: 'absolute', bottom: '80px', right: '16px', zIndex: 10, cursor: 'move' }

  if (phase === 'error') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px' }}>
        <div style={{ background: '#dc2626', padding: '16px 24px', borderRadius: '8px' }}>{error}</div>
        <button onClick={onLeave} style={{ padding: '12px 24px', borderRadius: '8px', border: 'none', background: '#374151', color: '#eee', cursor: 'pointer' }}>
          返回首页
        </button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {/* Video area */}
        <div style={{ flex: 1, position: 'relative' }}>
          <VideoPlayer stream={remoteStream} label="对方" />
        </div>

        {/* Draggable PiP - local video */}
        <div
          ref={pipRef}
          style={{ ...pipStyle, width: '150px', touchAction: 'none' }}
          onMouseDown={(e) => { e.preventDefault(); handleDragStart(e.clientX, e.clientY); }}
          onMouseMove={(e) => { if (e.buttons === 1) handleDragMove(e.clientX, e.clientY); }}
          onMouseUp={handleDragEnd}
          onTouchStart={(e) => { const t = e.touches[0]; handleDragStart(t.clientX, t.clientY); }}
          onTouchMove={(e) => { const t = e.touches[0]; handleDragMove(t.clientX, t.clientY); }}
          onTouchEnd={handleDragEnd}
        >
          <VideoPlayer stream={localStream} muted label="我" />
        </div>

        {/* Status bar */}
        <div style={{ textAlign: 'center', padding: '8px', color: '#999', fontSize: '13px' }}>
          房间: {roomCode} | {connectionState === 'connected' ? '✅ 已连接' : phase === 'waiting-for-peer' ? '⏳ 等待对方加入' : phase === 'exchanging' ? '🔄 建立连接中...' : connectionState}
          {(phase === 'exchanging' || connectionState === 'connecting') && (
            <span style={{ marginLeft: 8, color: '#666' }}>
              ICE: host={iceCandidates.host} srflx={iceCandidates.srflx} relay={iceCandidates.relay}
              {iceCandidates.srflx === 0 && iceCandidates.relay === 0 && (
                <span style={{ color: '#f59e0b', marginLeft: 4 }}>(需要TURN服务器)</span>
              )}
            </span>
          )}
        </div>

        {/* Share URL area (waiting phase) */}
        {(phase === 'waiting-for-peer' || phase === 'exchanging') && (
          <div style={{ padding: '16px', background: '#16213e', borderTop: '1px solid #333' }}>
            <div style={{ marginBottom: '8px', fontSize: '14px' }}>
              {role === 'caller' && phase === 'waiting-for-peer'
                ? '分享此链接给对方（可通过微信/短信发送）：'
                : role === 'callee'
                ? '将以下链接分享回给发起方：'
                : '等待对方打开链接...'}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={shareUrl}
                readOnly
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #444',
                  background: '#1a1a2e',
                  color: '#eee',
                  fontSize: '11px',
                }}
              />
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl)
                }}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#0f3460', color: '#eee', cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                复制链接
              </button>
            </div>

            {role === 'caller' && phase === 'waiting-for-peer' && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ marginBottom: '8px', fontSize: '14px' }}>对方打开后，粘贴返回的链接：</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={answerUrl}
                    onChange={(e) => setAnswerUrl(e.target.value)}
                    placeholder="粘贴对方返回的链接..."
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #444',
                      background: '#1a1a2e',
                      color: '#eee',
                    }}
                  />
                  <button
                    onClick={handleAnswerSubmitted}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#1e40af', color: '#eee', cursor: 'pointer' }}
                  >
                    确认
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Controls */}
        <CallControls
          onHangup={handleHangup}
          onToggleAudio={handleToggleAudio}
          onToggleVideo={handleToggleVideo}
          isAudioEnabled={isAudioOn}
          isVideoEnabled={isVideoOn}
        />
      </div>

      {/* Chat panel toggle button (always visible) */}
      <button
        onClick={() => setIsChatOpen(!isChatOpen)}
        style={{
          position: 'fixed',
          right: isChatOpen ? '312px' : '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 20,
          width: '32px',
          height: '60px',
          borderRadius: '8px 0 0 8px',
          border: 'none',
          background: '#0f3460',
          color: '#eee',
          cursor: 'pointer',
          fontSize: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'right 0.2s',
        }}
        title={isChatOpen ? '收起聊天' : '展开聊天'}
      >
        {isChatOpen ? '›' : '‹'}
      </button>

      {/* Chat panel */}
      <div style={{
        width: isChatOpen ? '300px' : '0',
        transition: 'width 0.2s',
        overflow: 'hidden',
        flexShrink: 0,
      }}>
        <ChatPanel messages={messages} onSendMessage={sendMessage} isOpen={isDataChannelOpen} />
      </div>
    </div>
  )
}
