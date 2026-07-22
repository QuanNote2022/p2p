import type { SignalingData } from '../types/webrtc'

export function encodeSignalingData(data: SignalingData): string {
  const json = JSON.stringify(data)
  const base64 = btoa(unescape(encodeURIComponent(json)))
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeSignalingData(encoded: string): SignalingData {
  let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const pad = base64.length % 4
  if (pad) {
    base64 += '='.repeat(4 - pad)
  }
  const json = decodeURIComponent(escape(atob(base64)))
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
