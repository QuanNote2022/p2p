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
