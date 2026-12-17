import { Edit, OfficeBuilding, Notebook, Document, Brush, Picture, Monitor, House, DataBoard, Tools, ToiletPaper, KnifeFork, Suitcase } from '@element-plus/icons-vue'
export const catIcons = {
  stationery: Edit, 'office-supplies': OfficeBuilding, 'notebook-and-form': Notebook,
  'paper-and-sticker': Document, color: Brush, 'art-supplies': Picture, 'it-products': Monitor,
  'furniture-and-decorative-products': House, 'presentation-equipment': DataBoard, 'safety-mechanic-tools': Tools,
  'mk-household-supplies': ToiletPaper, 'mk-kitchen-dining': KnifeFork, 'mk-office-supplies': Suitcase,
}
// สีประจำแต่ละชั้น (floor) บนหน้าแรก
export const catColors = {
  stationery: ['#ff7a00', '#ff2a3d'], 'office-supplies': ['#2b7cff', '#5b3dff'], 'notebook-and-form': ['#00b578', '#00a2c7'],
  'paper-and-sticker': ['#ff5fa2', '#ff2a3d'], color: ['#ffb300', '#ff6a00'], 'art-supplies': ['#8a5cff', '#e14bff'],
  'it-products': ['#1f2d3d', '#3b5bdb'], 'furniture-and-decorative-products': ['#a0673a', '#d9822b'],
  'presentation-equipment': ['#0aa1dd', '#2b7cff'], 'safety-mechanic-tools': ['#5c6b7a', '#2f3b47'],
  'mk-household-supplies': ['#00b2a9', '#0a84ff'], 'mk-kitchen-dining': ['#ff8a00', '#e64a19'], 'mk-office-supplies': ['#4f46e5', '#0ea5e9'],
}
