import party from '../../assets/animated-emoji/1f389.webp'
import applause from '../../assets/animated-emoji/1f44f.webp'
import thumbsUp from '../../assets/animated-emoji/1f44d.webp'
import sparkles from '../../assets/animated-emoji/2728.webp'
import rocket from '../../assets/animated-emoji/1f680.webp'
import hundred from '../../assets/animated-emoji/1f4af.webp'
import lightBulb from '../../assets/animated-emoji/1f4a1.webp'
import water from '../../assets/animated-emoji/1f4a7.webp'
import seedling from '../../assets/animated-emoji/1f331.webp'
import hotDrink from '../../assets/animated-emoji/2615.webp'
import brain from '../../assets/animated-emoji/1f9e0.webp'
import alarmClock from '../../assets/animated-emoji/23f0.webp'
import strength from '../../assets/animated-emoji/1f4aa.webp'
import target from '../../assets/animated-emoji/1f3af.webp'
import star from '../../assets/animated-emoji/1f31f.webp'

// Google Noto Emoji animations, licensed CC BY 4.0.
export const animatedEmoji = [
  ['🌱', 'Seedling', seedling],
  ['💧', 'Water drop', water],
  ['🎯', 'Target', target],
  ['💪', 'Strength', strength],
  ['🧠', 'Brain', brain],
  ['💡', 'Light bulb', lightBulb],
  ['⏰', 'Alarm clock', alarmClock],
  ['☕', 'Hot drink', hotDrink],
  ['🚀', 'Rocket', rocket],
  ['💯', 'Hundred points', hundred],
  ['👍', 'Thumbs up', thumbsUp],
  ['👏', 'Clapping hands', applause],
  ['🎉', 'Party popper', party],
  ['✨', 'Sparkles', sparkles],
  ['🌟', 'Glowing star', star],
]

export const emojiAnimations = new Map(animatedEmoji.map(([symbol, , image]) => [symbol, image]))
