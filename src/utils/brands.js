// แบรนด์หลักที่พบในชื่อสินค้า — ใช้ทำโซนแบรนด์และตัวกรอง
export const BRANDS = [
  { key: 'elephant', name: 'ตราช้าง', en: 'Elephant', re: /ตราช้าง|elephant/i, color: '#e60012' },
  { key: 'quantum', name: 'Quantum', en: 'Quantum', re: /quantum|ควอนตั้ม/i, color: '#0057b8' },
  { key: 'masterart', name: 'Master Art', en: 'Master Art', re: /master\s?art|มาสเตอร์อาร์ต/i, color: '#00a0e9' },
  { key: 'tokai', name: 'โตไก', en: 'Tokai', re: /โตไก|tokai/i, color: '#5b4636' },
  { key: 'elfen', name: 'Elfen', en: 'Elfen', re: /elfen|เอลเฟ่น/i, color: '#7b2ff7' },
  { key: 'uni', name: 'Uni', en: 'Mitsubishi Uni', re: /\buni\b|uni-?ball|uniball|mitsubishi/i, color: '#d6001c' },
  { key: 'renaissance', name: 'Renaissance', en: 'Renaissance', re: /renaissance/i, color: '#b8860b' },
  { key: 'liquitex', name: 'Liquitex', en: 'Liquitex', re: /liquitex/i, color: '#222' },
  { key: 'winsor', name: 'Winsor & Newton', en: 'Winsor & Newton', re: /winsor/i, color: '#003b5c' },
  { key: 'lefranc', name: 'Lefranc Bourgeois', en: 'Lefranc Bourgeois', re: /lefranc/i, color: '#8b1e3f' },
  { key: 'illumix', name: 'Illumix', en: 'Illumix', re: /illumix/i, color: '#00b388' },
  { key: 'logitech', name: 'Logitech', en: 'Logitech', re: /logitech/i, color: '#00b8fc' },
  { key: 'fabriano', name: 'Fabriano', en: 'Fabriano', re: /fabriano/i, color: '#1d3c6e' },
  { key: 'cross', name: 'Cross', en: 'Cross', re: /\bcross\b/i, color: '#333' },
  { key: 'sheaffer', name: 'Sheaffer', en: 'Sheaffer', re: /sheaffer/i, color: '#0b2545' },
  { key: 'niimbot', name: 'NIIMBOT', en: 'NIIMBOT', re: /niimbot/i, color: '#1e88e5' },
  { key: 'brother', name: 'Brother', en: 'Brother', re: /brother/i, color: '#0b3d91' },
  { key: 'horse', name: 'ตราม้า', en: 'Horse', re: /ตราม้า|\bhorse\b/i, color: '#c8102e' },
]
export const brandOf = (name) => BRANDS.find((b) => b.re.test(name))?.key || ''
export const brandByKey = Object.fromEntries(BRANDS.map((b) => [b.key, b]))
