## 1. 架构设计

本项目为纯前端单页应用，采用原生HTML/CSS/JavaScript开发，无需后端服务。所有数据持久化存储于浏览器localStorage，导出功能通过前端生成文件实现。

```mermaid
graph TD
    A["浏览器渲染层"] --> B["HTML结构层"]
    A --> C["CSS样式层"]
    A --> D["JavaScript逻辑层"]
    D --> D1["状态管理模块"]
    D --> D2["拖拽交互模块"]
    D --> D3["预算计算模块"]
    D --> D4["进度管理模块"]
    D --> D5["导出模块"]
    D --> D6["数据持久化模块"]
    D6 --> E["localStorage"]
    D5 --> F["Excel生成 (SheetJS)"]
    D5 --> G["HTML报告生成"]
```

## 2. 技术描述

- **前端技术栈**：原生 HTML5 + CSS3 + ES6+ JavaScript
- **状态管理**：自定义状态管理类，实现数据响应式更新
- **拖拽实现**：HTML5 Drag & Drop API + 自定义拖拽反馈
- **Excel导出**：SheetJS (xlsx) 第三方库（CDN引入）
- **数据存储**：浏览器 localStorage
- **图片处理**：FileReader API 实现本地图片预览
- **图表展示**：原生Canvas实现进度条和对比图表

### 2.1 第三方依赖
| 库名 | 用途 | 引入方式 |
|------|------|----------|
| SheetJS (xlsx) | Excel文件生成导出 | CDN |
| Noto Sans SC | 正文字体 | Google Fonts |
| Noto Serif SC | 标题字体 | Google Fonts |

## 3. 数据模型

### 3.1 数据实体关系

```mermaid
erDiagram
    PROJECT ||--o{ MATERIAL_PLACEMENT : contains
    PROJECT ||--o{ CUSTOM_ITEM : contains
    PROJECT ||--o{ STAGE_PROGRESS : contains
    MATERIAL_CATALOG ||--o{ MATERIAL_ITEM : contains
    MATERIAL_ITEM ||--o{ MATERIAL_PLACEMENT : placed_as
    SUPPLIER ||--o{ MATERIAL_ITEM : supplies
    FLOOR_PLAN ||--|| PROJECT : "belongs to"
    
    PROJECT {
        string id PK
        string name
        string floorPlanType
        number area
        string ownerName
        string phone
        date createdAt
    }
    
    FLOOR_PLAN {
        string type PK
        string name
        number defaultArea
        string svgPath
        json rooms
    }
    
    MATERIAL_CATALOG {
        string id PK
        string name
        string icon
    }
    
    MATERIAL_ITEM {
        string id PK
        string catalogId FK
        string name
        string spec
        number unitPrice
        string unit
        string supplierId FK
    }
    
    MATERIAL_PLACEMENT {
        string id PK
        string projectId FK
        string materialId FK
        string roomId
        number quantity
        number actualCost
    }
    
    CUSTOM_ITEM {
        string id PK
        string projectId FK
        string name
        number budgetCost
        number actualCost
        string remark
    }
    
    STAGE_PROGRESS {
        string id PK
        string projectId FK
        string stageName
        number plannedDays
        date actualStart
        date actualEnd
        number percentComplete
        json photos
    }
    
    SUPPLIER {
        string id PK
        string name
        string contact
        string phone
        string address
        string materialTypes
    }
```

### 3.2 数据结构定义

#### 3.2.1 户型预设数据
```javascript
const FLOOR_PLANS = [
  {
    type: 'studio',
    name: '一居室',
    defaultArea: 60,
    rooms: [
      { id: 'living', name: '客厅', area: 20 },
      { id: 'bedroom', name: '卧室', area: 15 },
      { id: 'kitchen', name: '厨房', area: 8 },
      { id: 'bathroom', name: '卫生间', area: 5 }
    ]
  },
  {
    type: 'two-bedroom',
    name: '两居室',
    defaultArea: 90,
    rooms: [
      { id: 'living', name: '客厅', area: 25 },
      { id: 'bedroom1', name: '主卧', area: 18 },
      { id: 'bedroom2', name: '次卧', area: 12 },
      { id: 'kitchen', name: '厨房', area: 10 },
      { id: 'bathroom', name: '卫生间', area: 6 }
    ]
  },
  {
    type: 'three-bedroom',
    name: '三居室',
    defaultArea: 120,
    rooms: [
      { id: 'living', name: '客厅', area: 35 },
      { id: 'bedroom1', name: '主卧', area: 20 },
      { id: 'bedroom2', name: '次卧', area: 15 },
      { id: 'bedroom3', name: '书房', area: 12 },
      { id: 'kitchen', name: '厨房', area: 12 },
      { id: 'bathroom1', name: '主卫', area: 6 },
      { id: 'bathroom2', name: '客卫', area: 5 }
    ]
  }
];
```

#### 3.2.2 材料库预设数据
```javascript
const MATERIAL_CATALOG = {
  flooring: {
    name: '地板',
    icon: '🪵',
    items: [
      { id: 'f1', name: '实木地板', spec: '810×125×18mm', unitPrice: 280, unit: '㎡' },
      { id: 'f2', name: '复合地板', spec: '1215×195×12mm', unitPrice: 150, unit: '㎡' },
      { id: 'f3', name: '强化地板', spec: '1200×200×8mm', unitPrice: 85, unit: '㎡' }
    ]
  },
  tile: {
    name: '瓷砖',
    icon: '🔲',
    items: [
      { id: 't1', name: '抛光砖', spec: '800×800mm', unitPrice: 120, unit: '㎡' },
      { id: 't2', name: '仿古砖', spec: '600×600mm', unitPrice: 180, unit: '㎡' },
      { id: 't3', name: '瓷片', spec: '300×600mm', unitPrice: 95, unit: '㎡' },
      { id: 't4', name: '马赛克', spec: '30×30mm', unitPrice: 320, unit: '㎡' }
    ]
  },
  paint: {
    name: '油漆',
    icon: '🎨',
    items: [
      { id: 'p1', name: '乳胶漆', spec: '5L/桶', unitPrice: 380, unit: '桶' },
      { id: 'p2', name: '硅藻泥', spec: '20kg/袋', unitPrice: 280, unit: '袋' },
      { id: 'p3', name: '艺术漆', spec: '5L/桶', unitPrice: 680, unit: '桶' }
    ]
  },
  bathroom: {
    name: '卫浴',
    icon: '🚿',
    items: [
      { id: 'b1', name: '坐便器', spec: '节水型', unitPrice: 1280, unit: '套' },
      { id: 'b2', name: '淋浴花洒', spec: '恒温三功能', unitPrice: 890, unit: '套' },
      { id: 'b3', name: '浴室柜', spec: '80cm挂墙式', unitPrice: 2180, unit: '套' },
      { id: 'b4', name: '淋浴房', spec: '90×90cm', unitPrice: 3200, unit: '套' }
    ]
  },
  cabinet: {
    name: '橱柜',
    icon: '🍳',
    items: [
      { id: 'c1', name: '地柜', spec: '颗粒板柜体', unitPrice: 1200, unit: 'm' },
      { id: 'c2', name: '吊柜', spec: '多层板柜体', unitPrice: 980, unit: 'm' },
      { id: 'c3', name: '石英石台面', spec: '20mm厚', unitPrice: 850, unit: 'm' }
    ]
  }
};
```

#### 3.2.3 施工阶段预设
```javascript
const CONSTRUCTION_STAGES = [
  { id: 'plumbing', name: '水电改造', plannedDays: 7, color: '#3b82f6' },
  { id: 'masonry', name: '泥瓦工程', plannedDays: 12, color: '#f59e0b' },
  { id: 'carpentry', name: '木工制作', plannedDays: 10, color: '#8b5cf6' },
  { id: 'painting', name: '油漆工程', plannedDays: 8, color: '#ec4899' },
  { id: 'installation', name: '安装工程', plannedDays: 6, color: '#10b981' }
];
```

#### 3.2.4 人工费单价
```javascript
const LABOR_COST = {
  perSquareMeter: 350  // 每平方米人工费
};
```

## 4. 目录结构

```
d:\code\TraeProjects\1455\
├── index.html              # 主入口文件
├── css/
│   ├── styles.css          # 主样式文件
│   ├── variables.css       # CSS变量定义
│   ├── animations.css      # 动画样式
│   └── responsive.css      # 响应式样式
├── js/
│   ├── app.js              # 应用入口
│   ├── state.js            # 状态管理
│   ├── data.js             # 预设数据
│   ├── drag.js             # 拖拽交互
│   ├── budget.js           # 预算计算
│   ├── progress.js         # 进度管理
│   ├── export.js           # 导出功能
│   ├── supplier.js         # 供应商管理
│   ├── storage.js          # 数据持久化
│   └── utils.js            # 工具函数
├── assets/
│   └── floor-plans/        # 户型SVG图
└── .trae/
    └── documents/          # 项目文档
        ├── PRD.md
        └── Technical-Architecture.md
```

## 5. 核心模块设计

### 5.1 状态管理模块 (state.js)
```javascript
class AppState {
  constructor() {
    this.projects = [];
    this.currentProjectId = null;
    this.suppliers = [];
    this.listeners = [];
  }
  
  subscribe(listener) { /* 订阅状态变化 */ }
  notify() { /* 通知所有订阅者 */ }
  createProject(data) { /* 创建新项目 */ }
  updateProject(id, data) { /* 更新项目 */ }
  deleteProject(id) { /* 删除项目 */ }
  get currentProject() { /* 获取当前项目 */ }
}
```

### 5.2 拖拽交互模块 (drag.js)
- 实现HTML5 Drag & Drop API封装
- 处理材料卡片的dragstart/dragend事件
- 处理平面图区域的dragover/drop事件
- 计算放置区域面积，自动计算材料用量

### 5.3 预算计算模块 (budget.js)
- 材料预算：Σ(单价 × 数量)
- 人工费：建筑面积 × 350元/㎡
- 自定义项目：用户手动输入
- 总预算 = 材料预算 + 人工费 + 自定义项目预算
- 对比分析：(实际支出 - 预算) / 预算 × 100%

### 5.4 导出模块 (export.js)
- Excel导出：使用SheetJS生成xlsx文件，包含材料明细、费用汇总、对比分析
- HTML报告：生成独立HTML文件，包含项目信息、各阶段进度、照片展示

## 6. 关键交互流程

### 6.1 材料拖拽放置流程
1. 用户在材料库按住材料卡片 → 触发dragstart
2. 拖拽经过平面图区域 → 触发dragover，区域高亮
3. 释放到指定房间 → 触发drop
4. 系统读取房间面积 → 自动计算所需材料数量
5. 添加到预算清单 → 更新总预算显示
6. 平面图显示材料标记 → 完成拖拽

### 6.2 工期对比计算
1. 用户填写实际开始/结束日期
2. 计算实际工期 = 结束日期 - 开始日期
3. 计算延期天数 = 实际工期 - 计划工期
4. 若延期天数 > 0 → 标红显示 + 警告动效
5. 更新总进度百分比 → 进度条动画更新
