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
