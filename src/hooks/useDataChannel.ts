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
