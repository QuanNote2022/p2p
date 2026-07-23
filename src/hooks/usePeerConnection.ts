import { useState, useRef, useCallback, useEffect } from 'react'
import type { PeerConnectionState } from '../types/webrtc'

const ICE_SERVERS: RTCIceServer[] = [
  // STUN servers (for NAT type discovery)
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.relay.metered.ca:80' },
  // TURN servers (relay for symmetric NAT / mobile data)
  {
    urls: 'turn:global.relay.metered.ca:80',
    username: '62554286b84fa4ecca0abbce',
    credential: 'YPFO6NLtaI5ikS+6',
  },
  {
    urls: 'turn:global.relay.metered.ca:80?transport=tcp',
    username: '62554286b84fa4ecca0abbce',
    credential: 'YPFO6NLtaI5ikS+6',
  },
  {
    urls: 'turn:global.relay.metered.ca:443',
    username: '62554286b84fa4ecca0abbce',
    credential: 'YPFO6NLtaI5ikS+6',
  },
  {
    urls: 'turns:global.relay.metered.ca:443?transport=tcp',
    username: '62554286b84fa4ecca0abbce',
    credential: 'YPFO6NLtaI5ikS+6',
  },
]

interface UsePeerConnectionOptions {
  localStream: MediaStream | null
  onICECandidate: (candidate: RTCIceCandidateInit) => void
  onRemoteStream: (stream: MediaStream) => void
  onDataChannel: (channel: RTCDataChannel) => void
  onDataChannelCreated: (channel: RTCDataChannel) => void
  onConnectionStateChange: (state: PeerConnectionState) => void
}

export function usePeerConnection({
  localStream,
  onICECandidate,
  onRemoteStream,
  onDataChannel,
  onDataChannelCreated,
  onConnectionStateChange,
}: UsePeerConnectionOptions) {
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [connectionState, setConnectionState] = useState<PeerConnectionState>('new')

  const createPeerConnection = useCallback((): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        onICECandidate(event.candidate.toJSON())
      }
    }

    pc.ontrack = (event) => {
      const [stream] = event.streams
      if (stream) {
        setRemoteStream(stream)
        onRemoteStream(stream)
      }
    }

    pc.ondatachannel = (event) => {
      onDataChannel(event.channel)
    }

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState as PeerConnectionState
      setConnectionState(state)
      onConnectionStateChange(state)
    }

    pcRef.current = pc
    return pc
  }, [onICECandidate, onRemoteStream, onDataChannel, onConnectionStateChange])

  // Add local tracks when stream is available
  useEffect(() => {
    const pc = pcRef.current
    if (!pc || !localStream) return

    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream)
    })
  }, [localStream])

  const createOffer = useCallback(async (): Promise<RTCSessionDescriptionInit> => {
    const pc = createPeerConnection()
    const channel = pc.createDataChannel('chat')
    onDataChannelCreated(channel)
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    return pc.localDescription!.toJSON()
  }, [createPeerConnection, onDataChannelCreated])

  const createAnswer = useCallback(
    async (offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> => {
      const pc = createPeerConnection()
      await pc.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      return pc.localDescription!.toJSON()
    },
    [createPeerConnection],
  )

  const setRemoteDescription = useCallback(
    async (desc: RTCSessionDescriptionInit): Promise<void> => {
      const pc = pcRef.current
      if (!pc) throw new Error('PeerConnection 未初始化')
      await pc.setRemoteDescription(new RTCSessionDescription(desc))
    },
    [],
  )

  const addICECandidate = useCallback(async (candidate: RTCIceCandidateInit): Promise<void> => {
    const pc = pcRef.current
    if (!pc) throw new Error('PeerConnection 未初始化')
    await pc.addIceCandidate(new RTCIceCandidate(candidate))
  }, [])

  const close = useCallback((): void => {
    const pc = pcRef.current
    if (pc) {
      pc.close()
      pcRef.current = null
    }
    setRemoteStream(null)
    setConnectionState('closed')
  }, [])

  return {
    peerConnection: pcRef.current,
    remoteStream,
    connectionState,
    createOffer,
    createAnswer,
    setRemoteDescription,
    addICECandidate,
    close,
  }
}
