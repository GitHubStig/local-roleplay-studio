import { describe, expect, it } from 'vitest'
import { musicCredits } from './music'

describe('musicCredits', () => {
  it("gives each licence's link once, and none for a model that asks for none", () => {
    expect(musicCredits(['ACE Music V1 Flash', 'ACE-Step 1.5', 'ACE Music V1 Flash'])).toEqual([
      { text: 'ACE Music', href: 'https://acemusic.ai' },
    ])
    expect(musicCredits(['ACE-Step 1.5'])).toEqual([])
  })
})
