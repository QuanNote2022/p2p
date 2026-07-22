# P2P Video Call Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a serverless P2P video calling app with text chat using WebRTC, React, and TypeScript.

**Architecture:** Pure browser-based WebRTC peer-to-peer connection. Signaling (SDP offer/answer + ICE candidates) is exchanged manually via URL sharing. Media streams use DTLS/SRTP encryption. Text chat uses WebRTC DataChannel. No server required.

**Tech Stack:** React 18, TypeScript, Vite, WebRTC native APIs (no third-party WebRTC libraries)

## Global Constraints

- Framework: React 18 + TypeScript (strict mode)
- Build: Vite 5+
- No third-party WebRTC or signaling libraries — use only browser native APIs
- Signaling via URL hash (base64-encoded SDP/ICE)
- Public STUN server: `stun:stun.l.google.com:19302`
- Must run on HTTPS or localhost (WebRTC secure context requirement)
- All function signatures and types must match the design doc exactly
- TDD for pure utility functions (signaling, room)
- Components/hooks: build with clear interfaces, manual browser testing for WebRTC flows

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `.gitignore`
- Create: `src/main.tsx`
- Create: `src/vite-env.d.ts`

**Interfaces:**
- Produces: Vite + React + TypeScript dev environment

- [ ] **Step 1: Initialize npm project and install dependencies**

Run:
```bash
cd /d/OneDrive/Desktop/P2P
npm init -y
npm install react react-dom
npm install -D typescript @types/react @types/react-dom vite @vitejs/plugin-react
```

Expected: `node_modules` created, `package.json` updated with dependencies.

- [ ] **Step 2: Create package.json scripts**

Overwrite `package.json`:
```json
{
  "name": "p2p-video-call",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.3",
    "vite": "^5.4.0"
  }
}
```

- [ ] **Step 3: Create tsconfig.json**

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 4: Create tsconfig.node.json**

Create `tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 5: Create vite.config.ts**

Create `vite.config.ts`:
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
})
```

- [ ] **Step 6: Create index.html**

Create `index.html`:
```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>P2P 视频通话</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Create src/vite-env.d.ts**

Create `src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />
```

- [ ] **Step 8: Create src/main.tsx**

Create `src/main.tsx`:
```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './App.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 9: Create .gitignore**

Create `.gitignore`:
```
node_modules
dist
dist-ssr
*.local
.DS_Store
```

- [ ] **Step 10: Create minimal App.tsx and App.css**

Create `src/App.tsx`:
```tsx
function App() {
  return <div>P2P Video Call — 初始化中...</div>
}

export default App
```

Create `src/App.css`:
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #1a1a2e;
  color: #eee;
  min-height: 100vh;
}
```

- [ ] **Step 11: Verify dev server starts**

Run:
```bash
npm run dev
```

Expected: Vite dev server starts on http://localhost:5173 (output shows local URL)

- [ ] **Step 12: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold Vite + React + TypeScript project"
```

---

## Task 2: Type Definitions

**Files:**
- Create: `src/types/webrtc.ts`

**Interfaces:**
- Produces: `ChatMessage`, `CallRole`, `SignalingData`, `PeerConnectionState` types used by all later tasks

- [ ] **Step 1: Create type definitions**

Create `src/types/webrtc.ts`:
```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add src/types/webrtc.ts
git commit -m "feat(types): add WebRTC and chat type definitions"
```

---

## Task 3: Room Code Utility

**Files:**
- Create: `src/utils/room.ts`
- Test: `src/utils/room.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `generateRoomCode(): string`, `isValidRoomCode(code: string): boolean`

- [ ] **Step 1: Write the failing test**

Create `src/utils/room.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { generateRoomCode, isValidRoomCode } from './room'

describe('room', () => {
  it('generates a 6-character alphanumeric code', () => {
    const code = generateRoomCode()
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
  })

  it('generates unique codes', () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateRoomCode()))
    expect(codes.size).toBe(100)
  })

  it('validates correct format', () => {
    expect(isValidRoomCode('ABC123')).toBe(true)
    expect(isValidRoomCode('XYZ999')).toBe(true)
  })

  it('rejects invalid format', () => {
    expect(isValidRoomCode('abc123')).toBe(false) // lowercase
    expect(isValidRoomCode('ABC12')).toBe(false)  // too short
    expect(isValidRoomCode('ABC1234')).toBe(false) // too long
    expect(isValidRoomCode('ABC-12')).toBe(false) // special chars
    expect(isValidRoomCode('')).toBe(false)
  })
})
```

- [ ] **Step 2: Install vitest and run test to verify it fails**

Run:
```bash
npm install -D vitest
npx vitest run src/utils/room.test.ts
```

Expected: FAIL — `room.ts` does not exist

- [ ] **Step 3: Add vitest config to vite.config.ts**

Modify `vite.config.ts`:
```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: Add test script to package.json**

Modify `package.json` scripts to add:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Write minimal implementation**

Create `src/utils/room.ts`:
```ts
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ROOM_CODE_LENGTH = 6

export function generateRoomCode(): string {
  const array = new Uint32Array(ROOM_CODE_LENGTH)
  crypto.getRandomValues(array)
  return Array.from(array, (n) => ROOM_CODE_CHARS[n % ROOM_CODE_CHARS.length]).join('')
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code)
}
```

- [ ] **Step 6: Run test to verify it passes**

Run:
```bash
npx vitest run src/utils/room.test.ts
```

Expected: PASS — all 4 tests pass

- [ ] **Step 7: Commit**

```bash
git add src/utils/room.ts src/utils/room.test.ts vite.config.ts package.json
git commit -m "feat(utils): add room code generation and validation"
```

---

## Task 4: Signaling Encode/Decode

**Files:**
- Create: `src/utils/signaling.ts`
- Test: `src/utils/signaling.test.ts`

**Interfaces:**
- Consumes: `SignalingData` from `types/webrtc.ts`
- Produces: `encodeSignalingData(data: SignalingData): string`, `decodeSignalingData(encoded: string): SignalingData`, `buildSignalingUrl(baseUrl: string, data: SignalingData): string`, `parseSignalingUrl(url: string): SignalingData`

- [ ] **Step 1: Write the failing test**

Create `src/utils/signaling.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import {
  encodeSignalingData,
  decodeSignalingData,
  buildSignalingUrl,
  parseSignalingUrl,
} from './signaling'
import type { SignalingData } from '../types/webrtc'

describe('signaling', () => {
  const sampleData: SignalingData = {
    offer: { type: 'offer', sdp: 'v=0\r\ns=-\r\n' },
    candidates: [
      { candidate: 'candidate:1 1 UDP 2130706431 192.168.1.1 8080 typ host', sdpMid: '0', sdpMLineIndex: 0 },
    ],
  }

  it('encodes and decodes signaling data correctly', () => {
    const encoded = encodeSignalingData(sampleData)
    const decoded = decodeSignalingData(encoded)
    expect(decoded).toEqual(sampleData)
  })

  it('produces URL-safe base64 string', () => {
    const encoded = encodeSignalingData(sampleData)
    expect(encoded).toBe(encodeURIComponent(encoded))
  })

  it('builds a valid URL with hash', () => {
    const url = buildSignalingUrl('https://example.com', sampleData)
    expect(url).toContain('#signal=')
    expect(url.startsWith('https://example.com#signal=')).toBe(true)
  })

  it('parses signaling data from URL', () => {
    const url = buildSignalingUrl('https://example.com', sampleData)
    const parsed = parseSignalingUrl(url)
    expect(parsed).toEqual(sampleData)
  })

  it('round-trips through URL', () => {
    const url = buildSignalingUrl('http://localhost:5173', sampleData)
    const parsed = parseSignalingUrl(url)
    const reEncoded = encodeSignalingData(parsed)
    expect(decodeSignalingData(reEncoded)).toEqual(sampleData)
  })

  it('handles empty candidates', () => {
    const data: SignalingData = { candidates: [] }
    const encoded = encodeSignalingData(data)
    const decoded = decodeSignalingData(encoded)
    expect(decoded).toEqual(data)
  })

  it('handles answer data', () => {
    const data: SignalingData = {
      answer: { type: 'answer', sdp: 'v=0\r\ns=-\r\n' },
      candidates: [],
    }
    const url = buildSignalingUrl('http://localhost:5173', data)
    expect(parseSignalingUrl(url)).toEqual(data)
  })

  it('throws on invalid encoded data', () => {
    expect(() => decodeSignalingData('!!!invalid!!!')).toThrow()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:
```bash
npx vitest run src/utils/signaling.test.ts
```

Expected: FAIL — `signaling.ts` does not exist

- [ ] **Step 3: Write implementation**

Create `src/utils/signaling.ts`:
```ts
import type { SignalingData } from '../types/webrtc'

export function encodeSignalingData(data: SignalingData): string {
  const json = JSON.stringify(data)
  return btoa(unescape(encodeURIComponent(json)))
}

export function decodeSignalingData(encoded: string): SignalingData {
  const json = decodeURIComponent(escape(atob(encoded)))
  return JSON.parse(json) as SignalingData
}

export function buildSignalingUrl(baseUrl: string, data: SignalingData): string {
  const encoded = encodeSignalingData(data)
  return `${baseUrl}#signal=${encoded}`
}

export function parseSignalingUrl(url: string): SignalingData {
  const hashIndex = url.indexOf('#signal=')
  if (hashIndex === -1) {
    throw new Error('URL 中未找到信令数据')
  }
  const encoded = url.slice(hashIndex + '#signal='.length)
  return decodeSignalingData(encoded)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:
```bash
npx vitest run src/utils/signaling.test.ts
```

Expected: PASS — all 8 tests pass

- [ ] **Step 5: Commit**

```bash
git add src/utils/signaling.ts src/utils/signaling.test.ts
git commit -m "feat(utils): add signaling encode/decode for URL-based SDP exchange"
```

---

## Task 5: Media Utilities

**Files:**
- Create: `src/utils/media.ts`

**Interfaces:**
- Produces: `getLocalMediaStream()`, `stopMediaStream()`, `toggleAudio()`, `toggleVideo()`, `isSecureContext()`

- [ ] **Step 1: Create media utilities**

Create `src/utils/media.ts`:
```ts
export async function getLocalMediaStream(
  constraints: MediaStreamConstraints = { video: true, audio: true },
): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('当前浏览器不支持媒体设备访问')
  }
  return navigator.mediaDevices.getUserMedia(constraints)
}

export function stopMediaStream(stream: MediaStream): void {
  stream.getTracks().forEach((track) => track.stop())
}

export function toggleAudio(stream: MediaStream, enabled: boolean): void {
  stream.getAudioTracks().forEach((track) => {
    track.enabled = enabled
  })
}

export function toggleVideo(stream: MediaStream, enabled: boolean): void {
  stream.getVideoTracks().forEach((track) => {
    track.enabled = enabled
  })
}

export function isSecureContext(): boolean {
  return window.isSecureContext
}

export function isWebRTCSupported(): boolean {
  return !!(
    navigator.mediaDevices?.getUserMedia &&
    window.RTCPeerConnection &&
    window.RTCSessionDescription
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/media.ts
git commit -m "feat(utils): add media stream utilities"
```

---

## Task 6: usePeerConnection Hook

**Files:**
- Create: `src/hooks/usePeerConnection.ts`

**Interfaces:**
- Consumes: `SignalingData`, `PeerConnectionState` from `types/webrtc.ts`
- Produces: `UsePeerConnectionReturn` with: `peerConnection`, `remoteStream`, `connectionState`, `createOffer()`, `createAnswer()`, `setRemoteDescription()`, `addICECandidate()`, `close()`

- [ ] **Step 1: Write the hook**

Create `src/hooks/usePeerConnection.ts`:
```ts
import { useState, useRef, useCallback, useEffect } from 'react'
import type { SignalingData, PeerConnectionState, ChatMessage } from '../types/webrtc'
import { stopMediaStream } from '../utils/media'

const STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

interface UsePeerConnectionOptions {
  localStream: MediaStream | null
  onICECandidate: (candidate: RTCIceCandidateInit) => void
  onRemoteStream: (stream: MediaStream) => void
  onDataChannel: (channel: RTCDataChannel) => void
  onConnectionStateChange: (state: PeerConnectionState) => void
}

export function usePeerConnection({
  localStream,
  onICECandidate,
  onRemoteStream,
  onDataChannel,
  onConnectionStateChange,
}: UsePeerConnectionOptions) {
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [connectionState, setConnectionState] = useState<PeerConnectionState>('new')

  const createPeerConnection = useCallback((): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: STUN_SERVERS })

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
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    return pc.localDescription!.toJSON()
  }, [createPeerConnection])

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
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/usePeerConnection.ts
git commit -m "feat(hooks): add usePeerConnection hook for WebRTC management"
```

---

## Task 7: useDataChannel Hook

**Files:**
- Create: `src/hooks/useDataChannel.ts`

**Interfaces:**
- Consumes: `ChatMessage` from `types/webrtc.ts`
- Produces: `UseDataChannelReturn` with: `messages`, `sendMessage()`, `isOpen`

- [ ] **Step 1: Write the hook**

Create `src/hooks/useDataChannel.ts`:
```ts
import { useState, useRef, useCallback, useEffect } from 'react'
import type { ChatMessage } from '../types/webrtc'

export function useDataChannel(dataChannel: RTCDataChannel | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const channelRef = useRef<RTCDataChannel | null>(null)

  useEffect(() => {
    if (!dataChannel) return
    channelRef.current = dataChannel

    const handleOpen = () => setIsOpen(true)
    const handleClose = () => setIsOpen(false)
    const handleMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as ChatMessage
        setMessages((prev) => [...prev, msg])
      } catch {
        // ignore malformed messages
      }
    }

    dataChannel.addEventListener('open', handleOpen)
    dataChannel.addEventListener('close', handleClose)
    dataChannel.addEventListener('message', handleMessage)

    if (dataChannel.readyState === 'open') {
      setIsOpen(true)
    }

    return () => {
      dataChannel.removeEventListener('open', handleOpen)
      dataChannel.removeEventListener('close', handleClose)
      dataChannel.removeEventListener('message', handleMessage)
      channelRef.current = null
    }
  }, [dataChannel])

  const sendMessage = useCallback((text: string) => {
    const channel = channelRef.current
    if (!channel || channel.readyState !== 'open') return

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'local',
      text,
      timestamp: Date.now(),
    }

    channel.send(JSON.stringify({ ...message, sender: 'remote' }))
    setMessages((prev) => [...prev, message])
  }, [])

  return { messages, sendMessage, isOpen }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/useDataChannel.ts
git commit -m "feat(hooks): add useDataChannel hook for text chat"
```

---

## Task 8: VideoPlayer Component

**Files:**
- Create: `src/components/VideoPlayer.tsx`

**Interfaces:**
- Produces: `<VideoPlayer stream={MediaStream | null} muted={boolean} label={string} />`

- [ ] **Step 1: Write the component**

Create `src/components/VideoPlayer.tsx`:
```tsx
import { useEffect, useRef } from 'react'

interface VideoPlayerProps {
  stream: MediaStream | null
  muted?: boolean
  label?: string
}

export function VideoPlayer({ stream, muted = false, label }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: '8px',
          background: '#000',
        }}
      />
      {label && (
        <span
          style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            background: 'rgba(0,0,0,0.6)',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
          }}
        >
          {label}
        </span>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/VideoPlayer.tsx
git commit -m "feat(components): add VideoPlayer component"
```

---

## Task 9: CallControls Component

**Files:**
- Create: `src/components/CallControls.tsx`

**Interfaces:**
- Produces: `<CallControls onHangup={} onToggleAudio={} onToggleVideo={} isAudioEnabled={boolean} isVideoEnabled={boolean} />`

- [ ] **Step 1: Write the component**

Create `src/components/CallControls.tsx`:
```tsx
interface CallControlsProps {
  onHangup: () => void
  onToggleAudio: () => void
  onToggleVideo: () => void
  isAudioEnabled: boolean
  isVideoEnabled: boolean
}

export function CallControls({
  onHangup,
  onToggleAudio,
  onToggleVideo,
  isAudioEnabled,
  isVideoEnabled,
}: CallControlsProps) {
  const buttonStyle = {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: '16px',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <button
        style={{ ...buttonStyle, background: isAudioEnabled ? '#374151' : '#dc2626' }}
        onClick={onToggleAudio}
        title={isAudioEnabled ? '关闭麦克风' : '开启麦克风'}
      >
        {isAudioEnabled ? '🎤' : '🔇'}
      </button>
      <button
        style={{ ...buttonStyle, background: isVideoEnabled ? '#374151' : '#dc2626' }}
        onClick={onToggleVideo}
        title={isVideoEnabled ? '关闭摄像头' : '开启摄像头'}
      >
        {isVideoEnabled ? '📹' : '🚫'}
      </button>
      <button
        style={{ ...buttonStyle, background: '#dc2626', width: '56px', height: '56px' }}
        onClick={onHangup}
        title="挂断"
      >
        📞
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/CallControls.tsx
git commit -m "feat(components): add CallControls component"
```

---

## Task 10: ChatPanel Component

**Files:**
- Create: `src/components/ChatPanel.tsx`

**Interfaces:**
- Consumes: `ChatMessage` from `types/webrtc.ts`
- Produces: `<ChatPanel messages={ChatMessage[]} onSendMessage={(text: string) => void} isOpen={boolean} />`

- [ ] **Step 1: Write the component**

Create `src/components/ChatPanel.tsx`:
```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ChatPanel.tsx
git commit -m "feat(components): add ChatPanel component"
```

---

## Task 11: Home Page

**Files:**
- Create: `src/pages/Home.tsx`

**Interfaces:**
- Produces: `<Home />` — landing page with "create call" and "join call" options

- [ ] **Step 1: Write the page**

Create `src/pages/Home.tsx`:
```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Home.tsx
git commit -m "feat(pages): add Home page with create/join options"
```

---

## Task 12: CallRoom Page (Caller Flow)

**Files:**
- Create: `src/pages/CallRoom.tsx`

**Interfaces:**
- Consumes: `CallRole`, `ChatMessage`, `PeerConnectionState` from `types/webrtc.ts`
- Consumes: `usePeerConnection`, `useDataChannel` hooks
- Consumes: `VideoPlayer`, `CallControls`, `ChatPanel` components
- Produces: `<CallRoom role={CallRole} initialUrl={string} />` — the main call interface

- [ ] **Step 1: Write the CallRoom page**

Create `src/pages/CallRoom.tsx`:
```tsx
import { useState, useCallback, useRef, useEffect } from 'react'
import type { CallRole, ChatMessage, PeerConnectionState } from '../types/webrtc'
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

  const dataChannelRef = useRef<RTCDataChannel | null>(null)
  const candidatesRef = useRef<RTCIceCandidateInit[]>([])
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([])

  const handleICECandidate = useCallback((candidate: RTCIceCandidateInit) => {
    candidatesRef.current.push(candidate)
    // Update share URL with accumulated candidates
    if (role === 'caller' && shareUrl) {
      const baseUrl = window.location.origin + window.location.pathname
      const data = {
        offer: parseSignalingUrl(shareUrl).offer,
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
    dataChannelRef.current = channel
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
    onConnectionStateChange: handleConnectionStateChange,
  })

  const { messages, sendMessage, isOpen: isDataChannelOpen } = useDataChannel(dataChannelRef.current)

  // Initialize media and start connection
  useEffect(() => {
    let stream: MediaStream | null = null

    async function init() {
      try {
        stream = await getLocalMediaStream()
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
            const data = { answer, candidates: [] }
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
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/CallRoom.tsx
git commit -m "feat(pages): add CallRoom page with full call flow"
```

---

## Task 13: App Routing and Integration

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

**Interfaces:**
- Consumes: `Home`, `CallRoom` pages
- Produces: Root `<App />` with state-based routing

- [ ] **Step 1: Rewrite App.tsx**

Modify `src/App.tsx`:
```tsx
import { useState } from 'react'
import { Home } from './pages/Home'
import { CallRoom } from './pages/CallRoom'
import type { CallRole } from './types/webrtc'

type AppView = 'home' | 'call'

interface CallState {
  role: CallRole
  roomCode: string
  signalUrl?: string
}

function App() {
  const [view, setView] = useState<AppView>('home')
  const [callState, setCallState] = useState<CallState | null>(null)

  const handleCreateCall = (roomCode: string) => {
    setCallState({ role: 'caller', roomCode })
    setView('call')
  }

  const handleJoinCall = (url: string) => {
    const roomCode = url.match(/room=([A-Z0-9]+)/)?.[1] || 'UNKNOWN'
    setCallState({ role: 'callee', roomCode, signalUrl: url })
    setView('call')
  }

  const handleLeave = () => {
    setCallState(null)
    setView('home')
  }

  if (view === 'call' && callState) {
    return (
      <CallRoom
        role={callState.role}
        roomCode={callState.roomCode}
        initialSignalUrl={callState.signalUrl}
        onLeave={handleLeave}
      />
    )
  }

  return <Home onCreateCall={handleCreateCall} onJoinCall={handleJoinCall} />
}

export default App
```

- [ ] **Step 2: Update App.css**

Modify `src/App.css`:
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: #1a1a2e;
  color: #eee;
  min-height: 100vh;
}

#root {
  min-height: 100vh;
}

button:hover {
  opacity: 0.9;
}

button:active {
  transform: scale(0.97);
}

input::placeholder {
  color: #666;
}
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm run build
```

Expected: Build succeeds with no TypeScript errors

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/App.css
git commit -m "feat(app): wire up routing between Home and CallRoom"
```

---

## Task 14: Final Verification

**Files:**
- No new files — verification only

- [ ] **Step 1: Run all tests**

Run:
```bash
npm test
```

Expected: All tests pass (room + signaling)

- [ ] **Step 2: Run production build**

Run:
```bash
npm run build
```

Expected: Build succeeds, `dist/` folder created

- [ ] **Step 3: Start dev server and manual smoke test**

Run:
```bash
npm run dev
```

Expected: App loads at http://localhost:5173, Home page shows "发起通话" and "加入" buttons

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: final verification and cleanup"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Project scaffolding → Task 1
- ✅ Type definitions → Task 2
- ✅ Room code generation → Task 3
- ✅ Signaling encode/decode → Task 4
- ✅ Media utilities → Task 5
- ✅ usePeerConnection hook → Task 6
- ✅ useDataChannel hook → Task 7
- ✅ VideoPlayer component → Task 8
- ✅ CallControls component → Task 9
- ✅ ChatPanel component → Task 10
- ✅ Home page → Task 11
- ✅ CallRoom page → Task 12
- ✅ App routing → Task 13
- ✅ Error handling → Tasks 5, 11, 12
- ✅ Security (secure context check) → Tasks 5, 11

**Placeholder scan:** No TBDs, no "implement later", no vague references ✅

**Type consistency:** `ChatMessage`, `CallRole`, `SignalingData`, `PeerConnectionState` defined in Task 2 and used consistently across all later tasks. Hook return types match component props ✅