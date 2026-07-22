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
  return (
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    'RTCPeerConnection' in window &&
    'RTCSessionDescription' in window
  )
}
