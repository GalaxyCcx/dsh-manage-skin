// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { hasBlackMatte, knockoutNearBlack } from '../src/client/prepare-image.ts'

function rgba(width: number, height: number, fill: [number, number, number, number]): ImageData {
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = fill[0]
    pixels[i + 1] = fill[1]
    pixels[i + 2] = fill[2]
    pixels[i + 3] = fill[3]
  }
  return { width, height, data: pixels } as ImageData
}

describe('prepare-image', () => {
  it('detects a black-sheet cutout and knocks out the matte', () => {
    const sheet = rgba(8, 8, [0, 0, 0, 255])
    sheet.data[4 * (3 * 8 + 3)] = 40
    sheet.data[4 * (3 * 8 + 3) + 1] = 80
    sheet.data[4 * (3 * 8 + 3) + 2] = 200
    expect(hasBlackMatte(sheet)).toBe(true)
    knockoutNearBlack(sheet.data)
    expect(sheet.data[3]).toBe(0)
    expect(sheet.data[4 * (3 * 8 + 3) + 3]).toBe(255)
  })

  it('leaves a palace-like frame with bright borders alone', () => {
    const palace = rgba(8, 8, [180, 160, 90, 255])
    expect(hasBlackMatte(palace)).toBe(false)
  })
})
