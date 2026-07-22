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
