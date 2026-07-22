export type CallRole = 'caller' | 'callee'

export interface ChatMessage {
  id: string
  sender: 'local' | 'remote'
  text: string
  timestamp: number
}

export interface SignalingData {
  offer?: RTCSessionDescriptionInit
  answer?: RTCSessionDescriptionInit
  candidates: RTCIceCandidateInit[]
}

export type PeerConnectionState =
  | 'new'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'failed'
  | 'closed'
