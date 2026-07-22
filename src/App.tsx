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
