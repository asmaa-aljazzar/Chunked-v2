import flame from '../../assets/animated-emoji/1f525.webp'
import strength from '../../assets/animated-emoji/1f4aa.webp'
import target from '../../assets/animated-emoji/1f3af.webp'
import star from '../../assets/animated-emoji/1f31f.webp'

// Google Noto Emoji animations, licensed CC BY 4.0.
export const animatedEmoji = [
  ['🔥', 'Fire', flame],
  ['💪', 'Strength', strength],
  ['🎯', 'Target', target],
  ['🌟', 'Glowing star', star],
]

export const emojiAnimations = new Map(animatedEmoji.map(([symbol, , image]) => [symbol, image]))
