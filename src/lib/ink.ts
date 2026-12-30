/** Red, green and blue parts of a #hex colour. */
export const rgb = (hex: string) => {
  const h = hex.replace('#', ''), f = h.length === 3 ? [...h].map(c => c + c).join('') : h;
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16) || 0) as [number, number, number];
};
const light = (hex: string) => { const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** White or dark text, whichever reads better on this colour. */
export const inkOn = (hex: string) => (1.05 / (light(hex) + 0.05) >= 3.6 ? '#ffffff' : '#1b1d36');
