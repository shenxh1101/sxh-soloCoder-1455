const FLOOR_PLANS = {
  studio: {
    id: 'studio',
    name: '一居室',
    area: 60,
    svg: 'assets/floor-plans/studio.svg',
    rooms: [
      { id: 'living', name: '客厅', area: 20 },
      { id: 'bedroom', name: '卧室', area: 15 },
      { id: 'kitchen', name: '厨房', area: 8 },
      { id: 'bathroom', name: '卫生间', area: 5 }
    ]
  },
  'two-bedroom': {
    id: 'two-bedroom',
    name: '两居室',
    area: 90,
    svg: 'assets/floor-plans/two-bedroom.svg',
    rooms: [
      { id: 'living', name: '客厅', area: 25 },
      { id: 'bedroom1', name: '主卧', area: 18 },
      { id: 'bedroom2', name: '次卧', area: 12 },
      { id: 'kitchen', name: '厨房', area: 10 },
      { id: 'bathroom', name: '卫生间', area: 6 }
    ]
  },
  'three-bedroom': {
    id: 'three-bedroom',
    name: '三居室',
    area: 120,
    svg: 'assets/floor-plans/three-bedroom.svg',
    rooms: [
      { id: 'living', name: '客厅', area: 35 },
      { id: 'bedroom1', name: '主卧', area: 20 },
      { id: 'bedroom2', name: '次卧', area: 15 },
      { id: 'study', name: '书房', area: 12 },
      { id: 'kitchen', name: '厨房', area: 12 },
      { id: 'bathroom1', name: '主卫', area: 6 },
      { id: 'bathroom2', name: '客卫', area: 5 }
    ]
  }
};

const MATERIAL_CATALOG = {
  flooring: {
    name: '地板',
    icon: '🪵',
    items: [
      { id: 'f1', name: '实木地板', spec: '810×125×18mm', price: 280, unit: '㎡', category: 'flooring' },
      { id: 'f2', name: '复合地板', spec: '1215×195×12mm', price: 150, unit: '㎡', category: 'flooring' },
      { id: 'f3', name: '强化地板', spec: '1200×200×8mm', price: 85, unit: '㎡', category: 'flooring' }
    ]
  },
  tile: {
    name: '瓷砖',
    icon: '🔲',
    items: [
      { id: 't1', name: '抛光砖', spec: '800×800mm', price: 120, unit: '㎡', category: 'tile' },
      { id: 't2', name: '仿古砖', spec: '600×600mm', price: 180, unit: '㎡', category: 'tile' },
      { id: 't3', name: '瓷片', spec: '300×600mm', price: 95, unit: '㎡', category: 'tile' },
      { id: 't4', name: '马赛克', spec: '30×30mm', price: 320, unit: '㎡', category: 'tile' }
    ]
  },
  paint: {
    name: '油漆',
    icon: '🎨',
    items: [
      { id: 'p1', name: '乳胶漆', spec: '5L/桶', price: 380, unit: '桶', category: 'paint', coverage: 40 },
      { id: 'p2', name: '硅藻泥', spec: '20kg/袋', price: 280, unit: '袋', category: 'paint', coverage: 15 },
      { id: 'p3', name: '艺术漆', spec: '5L/桶', price: 680, unit: '桶', category: 'paint', coverage: 30 }
    ]
  },
  bathroom: {
    name: '卫浴',
    icon: '🚿',
    items: [
      { id: 'b1', name: '坐便器', spec: '节水型', price: 1280, unit: '套', category: 'bathroom', fixed: true },
      { id: 'b2', name: '淋浴花洒', spec: '恒温三功能', price: 890, unit: '套', category: 'bathroom', fixed: true },
      { id: 'b3', name: '浴室柜', spec: '80cm挂墙式', price: 2180, unit: '套', category: 'bathroom', fixed: true },
      { id: 'b4', name: '淋浴房', spec: '90×90cm', price: 3200, unit: '套', category: 'bathroom', fixed: true }
    ]
  },
  cabinet: {
    name: '橱柜',
    icon: '🍳',
    items: [
      { id: 'c1', name: '地柜', spec: '颗粒板柜体', price: 1200, unit: 'm', category: 'cabinet', defaultLength: 3.5 },
      { id: 'c2', name: '吊柜', spec: '多层板柜体', price: 980, unit: 'm', category: 'cabinet', defaultLength: 2.5 },
      { id: 'c3', name: '石英石台面', spec: '20mm厚', price: 850, unit: 'm', category: 'cabinet', defaultLength: 3.5 }
    ]
  }
};

const CONSTRUCTION_STAGES = [
  { id: 'plumbing', name: '水电改造', plannedDays: 7, color: '#3b82f6', icon: '⚡' },
  { id: 'masonry', name: '泥瓦工程', plannedDays: 12, color: '#f59e0b', icon: '🧱' },
  { id: 'carpentry', name: '木工制作', plannedDays: 10, color: '#8b5cf6', icon: '🪚' },
  { id: 'painting', name: '油漆工程', plannedDays: 8, color: '#ec4899', icon: '🖌️' },
  { id: 'installation', name: '安装工程', plannedDays: 6, color: '#10b981', icon: '🔧' }
];

const LABOR_COST = {
  perSquareMeter: 350
};

const DEFAULT_SUPPLIERS = [
  {
    id: 's1',
    name: '优品建材',
    contact: '张经理',
    phone: '13800138001',
    address: '北京市朝阳区建材城A座101',
    materials: '地板,瓷砖'
  },
  {
    id: 's2',
    name: '家饰美居',
    contact: '李女士',
    phone: '13800138002',
    address: '北京市海淀区建材路25号',
    materials: '油漆,卫浴'
  },
  {
    id: 's3',
    name: '金牌橱柜',
    contact: '王师傅',
    phone: '13800138003',
    address: '北京市丰台区家具城B区',
    materials: '橱柜'
  }
];
