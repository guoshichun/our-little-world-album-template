/** Abstract stand-in. No people, no photographs. */
export function placeholderSvg(id, caption = "示例") {
  const seed = parseInt(String(id).replace(/[^0-9a-f]/gi, "").slice(0, 2) || "1", 16);
  const hue = [24, 16, 34, 8][seed % 4];
  const label = String(caption || "示例").replace(/[<>&"]/g, "").slice(0, 40);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" role="img" aria-label="${label}">
  <rect width="1200" height="900" fill="hsl(${hue} 28% 88%)"/>
  <circle cx="910" cy="220" r="150" fill="hsl(${hue} 24% 76%)"/>
  <rect x="140" y="560" width="460" height="18" rx="9" fill="hsl(${hue} 18% 64%)"/>
  <rect x="140" y="604" width="280" height="18" rx="9" fill="hsl(${hue} 14% 72%)"/>
  <text x="140" y="190" fill="#704c3e" font-family="Georgia, serif" font-size="52">${label}</text>
  <text x="140" y="248" fill="#75695f" font-family="Arial, sans-serif" font-size="24">虚构插画 · 不是照片</text>
</svg>`;
}
