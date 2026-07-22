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

  const [dataChannel, setDataChannel] = useState<RTCDataChannel | null>(null)
  const candidatesRef = useRef<RTCIceCandidateInit[]>([])

  const handleICECandidate = useCallback((candidate: RTCIceCandidateInit) => {
    candidatesRef.current.push(candidate)
    // Update share URL with accumulated candidates
    const baseUrl = window.location.origin + window.location.pathname
    if (role === 'caller' && shareUrl) {
      const data = {
        offer: parseSignalingUrl(shareUrl).offer,
        candidates: candidatesRef.current,
      }
      setShareUrl(buildSignalingUrl(baseUrl, data))
    } else if (role === 'callee' && shareUrl) {
      const data = {
        answer: parseSignalingUrl(shareUrl).answer,
        candidates: candidatesRef.current,
      }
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
          // Caller: create offer
          const offer = await createOffer()
          const data = { offer, candidates: [] }
          const url = buildSignalingUrl(baseUrl, data)
          setShareUrl(url)
          setPhase('waiting-for-peer')
        } else if (role === 'callee' && initialSignalUrl) {
          // Callee: parse offer from URL and create answer
          const signalData = parseSignalingUrl(initialSignalUrl)
          if (signalData.offer) {
            const answer = await createAnswer(signalData.offer)
            // Add any ICE candidates from the offer URL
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
    <div style={{ display: 'flex', height: '100vh' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Video area */}
        <div style={{ flex: 1, display: 'flex', gap: '8px', padding: '8px' }}>
          <div style={{ flex: 1 }}>
            <VideoPlayer stream={remoteStream} label="对方" />
          </div>
          <div style={{ width: '200px', position: 'absolute', bottom: '80px', right: '16px' }}>
            <VideoPlayer stream={localStream} muted label="我" />
          </div>
        </div>

        {/* Status bar */}
        <div style={{ textAlign: 'center', padding: '8px', color: '#999', fontSize: '14px' }}>
          房间: {roomCode} | 状态: {connectionState === 'connected' ? '已连接' : phase === 'waiting-for-peer' ? '等待对方加入' : phase === 'exchanging' ? '建立连接中...' : connectionState}
        </div>

        {/* Share URL area (waiting phase) */}
        {(phase === 'waiting-for-peer' || phase === 'exchanging') && (
          <div style={{ padding: '16px', background: '#16213e', borderTop: '1px solid #333' }}>
            <div style={{ marginBottom: '8px', fontSize: '14px' }}>
              {role === 'caller' && phase === 'waiting-for-peer'
                ? '分享此链接给对方：'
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
                  fontSize: '12px',
                }}
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl)
                }}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#0f3460', color: '#eee', cursor: 'pointer' }}
              >
                复制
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

      {/* Chat panel */}
      <ChatPanel messages={messages} onSendMessage={sendMessage} isOpen={isDataChannelOpen} />
    </div>
  )
}
