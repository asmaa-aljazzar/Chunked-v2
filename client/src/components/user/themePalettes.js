export const builtInPalettes = {
  light: { primary: '#3f6e5d', background: '#f6f5eb', surface: '#fffefb', text: '#253a30', accent: '#d9a38f' },
  dark: { primary: '#d1b87c', background: '#17241e', surface: '#22332a', text: '#f3f0e7', accent: '#dda994' },
}

function blend(color, target, weight) {
  const channels = color.match(/[0-9a-f]{2}/gi).map((value) => Number.parseInt(value, 16))
  const targetChannels = target.match(/[0-9a-f]{2}/gi).map((value) => Number.parseInt(value, 16))
  return `#${channels.map((value, index) => Math.round(value * (1 - weight) + targetChannels[index] * weight)
    .toString(16).padStart(2, '0')).join('')}`
}

function createDarkPalette(light) {
  return {
    primary: blend(light.primary, '#FFFFFF', 0.58),
    background: blend(light.background, '#17241E', 0.88),
    surface: blend(light.surface, '#22332A', 0.86),
    text: blend(light.text, '#F3F0E7', 0.9),
    accent: blend(light.accent, '#FFFFFF', 0.4),
  }
}

function createLightPalette(dark) {
  return {
    primary: blend(dark.primary, '#000000', 0.42),
    background: blend(dark.background, '#FFFFFF', 0.92),
    surface: blend(dark.surface, '#FFFFFF', 0.96),
    text: blend(dark.text, '#000000', 0.78),
    accent: blend(dark.accent, '#000000', 0.42),
  }
}

export function resolveThemePalette(theme, mode) {
  const palette = theme?.[`${mode}_colors`]
  if (palette) return palette

  const otherPalette = mode === 'dark'
    ? theme?.light_colors ?? theme?.colors
    : theme?.dark_colors ?? theme?.colors

  if (!otherPalette) return builtInPalettes[mode]
  return mode === 'dark' ? createDarkPalette(otherPalette) : createLightPalette(otherPalette)
}
