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
