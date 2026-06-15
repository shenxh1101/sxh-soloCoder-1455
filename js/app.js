const appState = new AppState();
const dragManager = new DragManager();

let currentPage = 'projects';
let currentProject = null;
let currentMaterialCategory = 'flooring';
let stagePhotos = [];

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  loadFloorPlanOptions();
  bindEvents();
  renderProjects();
  renderMaterialLibrary();
  renderSuppliers();
  setupNavigation();

  const projects = appState.projects;
  if (projects.length > 0) {
    setCurrentProject(projects[0]);
  }

  appState.subscribe(() => {
    renderProjects();
    renderSuppliers();
    if (currentProject) {
      const updated = appState.projects.find(p => p.id === currentProject.id);
      if (updated) {
        setCurrentProject(updated);
      }
    }
  });
}

function setupNavigation() {
  document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      switchPage(item.dataset.page);
    });
  });
}

function switchPage(pageName) {
  currentPage = pageName;
  document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === pageName);
  });
  document.querySelectorAll('.page').forEach(page => {
    page.classList.toggle('active', page.id === `page-${pageName}`);
  });
  updateRightPanelVisibility();
}

function updateRightPanelVisibility() {
  const panel = document.getElementById('budget-summary-panel');
  if (panel) {
    panel.style.display = (currentPage === 'budget' && currentProject) ? 'block' : 'none';
  }
}

function bindEvents() {
  document.getElementById('btn-create-project').addEventListener('click', () => showCreateProjectModal());
  document.getElementById('btn-create-project-card').addEventListener('click', () => showCreateProjectModal());
  document.getElementById('btn-save-project').addEventListener('click', handleSaveProject);

  document.getElementById('btn-add-supplier').addEventListener('click', () => showSupplierModal());
  document.getElementById('btn-save-supplier').addEventListener('click', (e) => {
    e.preventDefault();
    SupplierManager.handleFormSubmit(e, appState);
    hideModal('supplier-modal');
    showToast('供应商保存成功');
  });

  document.getElementById('btn-add-custom-item').addEventListener('click', () => showCustomItemModal());
  document.getElementById('btn-save-custom-item').addEventListener('click', handleSaveCustomItem);

  document.getElementById('btn-add-photo').addEventListener('click', () => {
    document.getElementById('stage-photo-input').click();
  });
  document.getElementById('stage-photo-input').addEventListener('change', handlePhotoUpload);

  document.getElementById('btn-save-stage').addEventListener('click', handleSaveStage);

  document.getElementById('stage-percent').addEventListener('input', (e) => {
    document.getElementById('stage-percent-value').textContent = `${e.target.value}%`;
  });

  document.getElementById('actual-materials').addEventListener('change', handleActualSpendingChange);
  document.getElementById('actual-labor').addEventListener('change', handleActualSpendingChange);

  document.getElementById('export-excel').addEventListener('click', () => {
    if (currentProject) {
      ExportManager.exportBudgetExcel(currentProject);
      showToast('预算清单已导出');
    }
  });
  document.getElementById('export-report').addEventListener('click', () => {
    if (currentProject) {
      ExportManager.exportProgressReport(currentProject);
      showToast('进度报告已导出');
    }
  });
}

function loadFloorPlanOptions() {
  const container = document.getElementById('floor-plan-options');
  container.innerHTML = Object.values(FLOOR_PLANS).map(plan => `
    <div class="floor-plan-option" data-floor-plan="${plan.id}">
      <div class="floor-plan-preview">
        <img src="${plan.svg}" alt="${plan.name}" style="width: 100%; height: 100%;">
      </div>
      <div class="floor-plan-info">
        <div class="floor-plan-name">${plan.name}</div>
        <div class="floor-plan-area">${plan.area}㎡ · ${plan.rooms.length}个区域</div>
      </div>
      <div class="floor-plan-check">✓</div>
    </div>
  `).join('');

  container.querySelectorAll('.floor-plan-option').forEach(opt => {
    opt.addEventListener('click', () => {
      container.querySelectorAll('.floor-plan-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      const planId = opt.dataset.floorPlan;
      const plan = FLOOR_PLANS[planId];
      const areaInput = document.getElementById('project-area');
      if (!areaInput.value || areaInput.value === '0') {
        areaInput.value = plan.area;
      }
    });
  });
}

function showCreateProjectModal() {
  document.getElementById('project-modal-title').textContent = '创建新项目';
  document.getElementById('project-form').reset();
  document.getElementById('project-form').dataset.mode = 'create';
  document.querySelectorAll('.floor-plan-option').forEach(o => o.classList.remove('selected'));
  document.getElementById('btn-save-project').textContent = '创建项目';
  showModal('project-modal');
}

function showEditProjectModal(project) {
  document.getElementById('project-modal-title').textContent = '编辑项目';
  document.getElementById('project-form').dataset.mode = 'edit';
  document.getElementById('project-form').dataset.projectId = project.id;
  document.getElementById('project-name').value = project.name;
  document.getElementById('project-area').value = project.area;
  document.getElementById('project-owner').value = project.owner || '';
  document.getElementById('project-phone').value = project.phone || '';

  document.querySelectorAll('.floor-plan-option').forEach(o => {
    o.classList.toggle('selected', o.dataset.floorPlan === project.floorPlanId);
  });
  document.getElementById('btn-save-project').textContent = '保存修改';
  showModal('project-modal');
}

function handleSaveProject() {
  const form = document.getElementById('project-form');
  const mode = form.dataset.mode;

  const name = document.getElementById('project-name').value.trim();
  const area = parseFloat(document.getElementById('project-area').value);
  const owner = document.getElementById('project-owner').value.trim();
  const phone = document.getElementById('project-phone').value.trim();
  const selectedPlan = document.querySelector('.floor-plan-option.selected');

  if (!name) {
    showToast('请输入项目名称', 'error');
    return;
  }
  if (!selectedPlan) {
    showToast('请选择户型', 'error');
    return;
  }
  if (!area || area <= 0) {
    showToast('请输入有效的建筑面积', 'error');
    return;
  }

  const floorPlanId = selectedPlan.dataset.floorPlan;

  const projectData = {
    name,
    area,
    owner,
    phone,
    floorPlanId
  };

  let project;
  if (mode === 'edit') {
    project = appState.updateProject(form.dataset.projectId, projectData);
    showToast('项目已更新');
  } else {
    project = appState.createProject(projectData);
    showToast('项目创建成功');
  }

  hideModal('project-modal');
  setCurrentProject(project);
  switchPage('budget');
}

function renderProjects() {
  const container = document.getElementById('project-list');
  const projects = appState.projects;

  const createCard = container.querySelector('.create-project-card');
  container.innerHTML = '';

  if (createCard) {
    container.appendChild(createCard);
  }

  if (projects.length === 0) {
    return;
  }

  projects.forEach(project => {
    const plan = FLOOR_PLANS[project.floorPlanId];
    const progress = appState.getOverallProgress(project.id);
    const totalBudget = BudgetCalculator.getBudgetBreakdown(project).totalBudget;
    const totalDelay = ProgressManager.calculateTotalDelay(project);

    const card = document.createElement('div');
    card.className = `project-card ${currentProject && currentProject.id === project.id ? 'active' : ''}`;
    card.innerHTML = `
      <div class="project-header">
        <h4 class="project-name">${project.name}</h4>
        <span class="badge ${progress === 100 ? 'badge-success' : 'badge-accent'}">${progress}%</span>
      </div>
      <div class="project-info">
        <span class="project-info-item">${plan.name} · ${project.area}㎡</span>
        <span class="project-info-item">${formatCurrency(totalBudget)}</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar-fill ${progress === 100 ? 'progress-bar-success' : ''}" style="width: ${progress}%"></div>
      </div>
      ${totalDelay > 0 ? `<div class="project-delay">⚠️ 延期 ${totalDelay} 天</div>` : ''}
      <div class="project-actions">
        <button class="btn btn-secondary btn-sm" data-action="edit">编辑</button>
        <button class="btn btn-danger btn-sm" data-action="delete">删除</button>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.dataset.action === 'edit') {
        e.stopPropagation();
        showEditProjectModal(project);
      } else if (e.target.dataset.action === 'delete') {
        e.stopPropagation();
        if (confirm(`确定要删除项目"${project.name}"吗？此操作不可恢复。`)) {
          appState.deleteProject(project.id);
          if (currentProject && currentProject.id === project.id) {
            currentProject = null;
            document.getElementById('current-project-name').textContent = '请选择项目';
          }
          showToast('项目已删除');
        }
      } else {
        setCurrentProject(project);
        showToast(`已切换到项目: ${project.name}`);
      }
    });

    container.appendChild(card);
  });
}

function setCurrentProject(project) {
  currentProject = project;
  document.getElementById('current-project-name').textContent = project.name;
  document.getElementById('floor-plan-title').textContent = `${FLOOR_PLANS[project.floorPlanId].name}平面图`;
  document.getElementById('floor-plan-area-badge').textContent = `建筑面积: ${project.area} ㎡`;

  renderFloorPlan();
  renderBudgetSummary();
  renderProgressBoard();
  renderExportPage();
  updateRightPanelVisibility();
}

function renderMaterialLibrary() {
  const tabsContainer = document.getElementById('material-tabs');
  tabsContainer.innerHTML = Object.entries(MATERIAL_CATALOG).map(([key, cat]) => `
    <div class="material-tab ${key === currentMaterialCategory ? 'active' : ''}" data-category="${key}">
      <span>${cat.icon}</span>
      <span>${cat.name}</span>
    </div>
  `).join('');

  tabsContainer.querySelectorAll('.material-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentMaterialCategory = tab.dataset.category;
      tabsContainer.querySelectorAll('.material-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderMaterialCards();
    });
  });

  renderMaterialCards();
}

function renderMaterialCards() {
  const grid = document.getElementById('material-grid');
  const category = MATERIAL_CATALOG[currentMaterialCategory];

  grid.innerHTML = category.items.map(item => {
    const supplierName = getSupplierNameForMaterial(currentMaterialCategory);
    return `
      <div class="material-card" draggable="true" data-category="${currentMaterialCategory}" data-material-id="${item.id}">
        <div class="material-card-header">
          <span class="material-card-icon">${category.icon}</span>
          <span class="material-card-name">${item.name}</span>
        </div>
        <div class="material-card-spec">${item.spec}</div>
        <div class="material-card-price">${formatCurrency(item.price)}/${item.unit}</div>
        ${supplierName ? `<div class="material-card-supplier">供应商: ${supplierName}</div>` : ''}
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.material-card').forEach(card => {
    card.addEventListener('dragstart', (e) => dragManager.handleDragStart(e));
  });
}

function getSupplierNameForMaterial(categoryKey) {
  const categoryName = MATERIAL_CATALOG[categoryKey].name;
  const supplier = appState.suppliers.find(s => 
    s.materials && s.materials.includes(categoryName)
  );
  return supplier ? supplier.name : null;
}

function renderFloorPlan() {
  if (!currentProject) return;

  const container = document.getElementById('floor-plan-container');
  const plan = FLOOR_PLANS[currentProject.floorPlanId];

  fetch(plan.svg)
    .then(res => res.text())
    .then(svgContent => {
      container.innerHTML = svgContent;
      const svg = container.querySelector('svg');
      if (svg) {
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');

        svg.querySelectorAll('.room').forEach(room => {
          const roomId = room.id;
          const roomData = plan.rooms.find(r => r.id === roomId);

          if (roomData) {
            room.dataset.roomId = roomId;
            room.dataset.roomName = roomData.name;
            room.dataset.area = roomData.area;

            room.addEventListener('dragover', dragManager.handleDragOver);
            room.addEventListener('dragleave', dragManager.handleDragLeave);
            room.addEventListener('drop', (e) => dragManager.handleDrop(e, currentProject, appState));
          }
        });

        dragManager.rebuildMarkers(currentProject, svg);
      }

      document.getElementById('room-info').style.display = 'flex';
      updateRoomMaterialsInfo();
    });
}

function updateRoomMaterialsInfo() {
  if (!currentProject) return;

  const placements = currentProject.materialPlacements || [];
  const roomMaterials = {};

  placements.forEach(p => {
    if (!roomMaterials[p.roomId]) {
      roomMaterials[p.roomId] = [];
    }
    const category = MATERIAL_CATALOG[p.category];
    const material = category.items.find(i => i.id === p.materialId);
    if (material) {
      roomMaterials[p.roomId].push(material.name);
    }
  });

  const info = Object.entries(roomMaterials).map(([roomId, materials]) => {
    const plan = FLOOR_PLANS[currentProject.floorPlanId];
    const room = plan.rooms.find(r => r.id === roomId);
    return `<span class="badge badge-secondary">${room.name}: ${materials.join(', ')}</span>`;
  }).join(' ');

  document.getElementById('room-materials-info').innerHTML = info;
}

function renderBudgetSummary() {
  if (!currentProject) return;

  const breakdown = BudgetCalculator.getBudgetBreakdown(currentProject);

  document.getElementById('total-budget-amount').textContent = formatCurrency(breakdown.totalBudget);
  document.getElementById('material-budget').textContent = formatCurrency(breakdown.materialTotal);
  document.getElementById('labor-budget').textContent = formatCurrency(breakdown.laborTotal);
  document.getElementById('custom-budget').textContent = formatCurrency(breakdown.customTotal);

  const actualMaterials = parseFloat(currentProject.actualSpending?.materials || 0);
  const actualLabor = parseFloat(currentProject.actualSpending?.labor || 0);
  const actualCustom = breakdown.customItems.reduce((sum, item) => sum + (item.actual || 0), 0);
  const totalActual = actualMaterials + actualLabor + actualCustom;

  document.getElementById('total-actual').textContent = formatCurrency(totalActual);

  document.getElementById('actual-materials').value = currentProject.actualSpending?.materials || '';
  document.getElementById('actual-labor').value = currentProject.actualSpending?.labor || '';

  renderBudgetTable(breakdown, actualMaterials, actualLabor, actualCustom);
  renderCustomItems();
}

function renderBudgetTable(breakdown, actualMaterials, actualLabor, actualCustom) {
  const tbody = document.getElementById('budget-table-body');

  const rows = [
    { name: '材料费', budget: breakdown.materialTotal, actual: actualMaterials },
    { name: '人工费', budget: breakdown.laborTotal, actual: actualLabor },
    ...breakdown.customItems.map(item => ({
      name: item.name,
      budget: item.budget,
      actual: item.actual || 0
    }))
  ];

  tbody.innerHTML = rows.map(row => {
    const diff = row.actual - row.budget;
    const isOver = diff > 0;
    return `
      <tr class="${isOver ? 'budget-over' : ''}">
        <td>${row.name}</td>
        <td>${formatCurrency(row.budget)}</td>
        <td>${formatCurrency(row.actual)}</td>
        <td class="${isOver ? 'text-danger' : 'text-success'}">
          ${isOver ? '+' : ''}${formatCurrency(diff)}
        </td>
      </tr>
    `;
  }).join('');

  const totalBudget = breakdown.totalBudget;
  const totalActual = actualMaterials + actualLabor + actualCustom;
  const totalDiff = totalActual - totalBudget;

  document.getElementById('total-budget-cell').textContent = formatCurrency(totalBudget);
  document.getElementById('total-actual-cell').textContent = formatCurrency(totalActual);
  document.getElementById('total-diff-cell').textContent = `${totalDiff > 0 ? '+' : ''}${formatCurrency(totalDiff)}`;
  document.getElementById('total-diff-cell').className = totalDiff > 0 ? 'text-danger' : 'text-success';
}

function renderCustomItems() {
  const container = document.getElementById('custom-items-list');
  const items = currentProject.customItems || [];

  if (items.length === 0) {
    container.innerHTML = '<p class="text-center" style="color: var(--color-text-muted); padding: var(--spacing-4);">暂无自定义项目</p>';
    return;
  }

  container.innerHTML = items.map(item => {
    const diff = (item.actual || 0) - item.budget;
    return `
      <div class="custom-item">
        <div class="custom-item-header">
          <span class="custom-item-name">${item.name}</span>
          <div class="custom-item-actions">
            <button class="btn-icon" data-action="edit" data-id="${item.id}" title="编辑">✏️</button>
            <button class="btn-icon" data-action="delete" data-id="${item.id}" title="删除">🗑️</button>
          </div>
        </div>
        <div class="custom-item-values">
          <span>预算: ${formatCurrency(item.budget)}</span>
          <span>实际: ${formatCurrency(item.actual || 0)}</span>
          <span class="${diff > 0 ? 'text-danger' : 'text-success'}">
            差额: ${diff > 0 ? '+' : ''}${formatCurrency(diff)}
          </span>
        </div>
        ${item.remark ? `<div class="custom-item-remark">${item.remark}</div>` : ''}
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-icon').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const action = e.currentTarget.dataset.action;
      const itemId = e.currentTarget.dataset.id;
      const item = items.find(i => i.id === itemId);

      if (action === 'edit') {
        showCustomItemModal(item);
      } else if (action === 'delete') {
        if (confirm(`确定要删除"${item.name}"吗？`)) {
          appState.deleteCustomItem(currentProject.id, itemId);
          showToast('已删除');
        }
      }
    });
  });
}

function showCustomItemModal(item = null) {
  const form = document.getElementById('custom-item-form');
  form.reset();

  if (item) {
    document.getElementById('custom-item-id').value = item.id;
    document.getElementById('custom-item-name').value = item.name;
    document.getElementById('custom-item-budget').value = item.budget;
    document.getElementById('custom-item-actual').value = item.actual || '';
    document.getElementById('custom-item-remark').value = item.remark || '';
  } else {
    document.getElementById('custom-item-id').value = '';
  }

  showModal('custom-item-modal');
}

function handleSaveCustomItem() {
  const itemId = document.getElementById('custom-item-id').value;
  const name = document.getElementById('custom-item-name').value.trim();
  const budget = parseFloat(document.getElementById('custom-item-budget').value);
  const actual = parseFloat(document.getElementById('custom-item-actual').value) || 0;
  const remark = document.getElementById('custom-item-remark').value.trim();

  if (!name) {
    showToast('请输入项目名称', 'error');
    return;
  }
  if (!budget || budget < 0) {
    showToast('请输入有效的预算金额', 'error');
    return;
  }

  const customItem = { name, budget, actual, remark };

  if (itemId) {
    appState.updateCustomItem(currentProject.id, itemId, customItem);
    showToast('自定义项目已更新');
  } else {
    appState.addCustomItem(currentProject.id, customItem);
    showToast('自定义项目已添加');
  }

  hideModal('custom-item-modal');
}

function handleActualSpendingChange() {
  if (!currentProject) return;

  const materials = parseFloat(document.getElementById('actual-materials').value) || 0;
  const labor = parseFloat(document.getElementById('actual-labor').value) || 0;

  appState.updateActualSpending(currentProject.id, { materials, labor });
}

function renderProgressBoard() {
  if (!currentProject) {
    document.getElementById('progress-empty-state').style.display = 'flex';
    document.getElementById('stage-timeline').style.display = 'none';
    return;
  }

  const overallProgress = appState.getOverallProgress(currentProject.id);
  document.getElementById('overall-progress-badge').textContent = `总体进度: ${overallProgress}%`;

  document.getElementById('progress-empty-state').style.display = 'none';
  document.getElementById('stage-timeline').style.display = 'block';

  const timeline = document.getElementById('stage-timeline');
  timeline.innerHTML = currentProject.stages.map(stage => {
    const status = ProgressManager.getStageStatus(stage);
    const delayDays = ProgressManager.calculateDelayDays(stage);
    const statusConfig = {
      'pending': { icon: '⏳', label: '未开始', class: 'pending' },
      'in-progress': { icon: '🔨', label: '进行中', class: 'in-progress' },
      'completed': { icon: '✅', label: '已完成', class: 'completed' },
      'delayed': { icon: '⚠️', label: '延期', class: 'delayed' }
    }[status];

    return `
      <div class="stage-card ${statusConfig.class}" data-stage-id="${stage.id}">
        <div class="stage-header">
          <div class="stage-icon">${statusConfig.icon}</div>
          <div class="stage-title-section">
            <h4 class="stage-name">${stage.name}</h4>
            <span class="badge ${statusConfig.class === 'delayed' ? 'badge-danger' : 'badge-' + statusConfig.class}">
              ${statusConfig.label}
              ${delayDays > 0 ? ` · 延期${delayDays}天` : ''}
            </span>
          </div>
          <span class="stage-percent">${stage.percent}%</span>
        </div>

        <div class="stage-dates">
          <div class="stage-dates-planned">
            <strong>计划:</strong> ${stage.plannedDays}天
            ${stage.plannedStart ? `(${formatDate(stage.plannedStart)} - ${formatDate(stage.plannedEnd)})` : ''}
          </div>
          ${stage.actualStart ? `
          <div class="stage-dates-actual ${delayDays > 0 ? 'delayed' : ''}">
            <strong>实际:</strong> ${formatDate(stage.actualStart)} - ${stage.actualEnd ? formatDate(stage.actualEnd) : '进行中'}
          </div>
          ` : ''}
        </div>

        <div class="progress-bar-container">
          <div class="progress-bar-fill" style="width: ${stage.percent}%"></div>
        </div>

        ${stage.photos && stage.photos.length > 0 ? `
        <div class="stage-photos-preview">
          ${stage.photos.map((photo, idx) => `
            <div class="stage-photo-thumb" style="background-image: url('${photo}')"></div>
          `).join('')}
        </div>
        ` : ''}

        <button class="btn btn-secondary btn-sm stage-edit-btn" data-stage-id="${stage.id}">
          📝 编辑进度
        </button>
      </div>
    `;
  }).join('');

  timeline.querySelectorAll('.stage-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const stageId = btn.dataset.stageId;
      const stage = currentProject.stages.find(s => s.id === stageId);
      showStageModal(stage);
    });
  });

  timeline.querySelectorAll('.stage-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (!e.target.closest('.stage-edit-btn')) {
        const stageId = card.dataset.stageId;
        const stage = currentProject.stages.find(s => s.id === stageId);
        showStageModal(stage);
      }
    });
  });
}

function showStageModal(stage) {
  document.getElementById('stage-modal-title').textContent = `编辑: ${stage.name}`;
  document.getElementById('stage-id').value = stage.id;
  document.getElementById('stage-start').value = stage.actualStart || '';
  document.getElementById('stage-end').value = stage.actualEnd || '';
  document.getElementById('stage-percent').value = stage.percent;
  document.getElementById('stage-percent-value').textContent = `${stage.percent}%`;

  stagePhotos = [...(stage.photos || [])];
  renderStagePhotos();

  showModal('stage-modal');
}

function renderStagePhotos() {
  const container = document.getElementById('stage-photos');

  if (stagePhotos.length === 0) {
    container.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; padding: var(--spacing-4);">暂无照片</p>';
    return;
  }

  container.innerHTML = stagePhotos.map((photo, idx) => `
    <div class="stage-photo-item">
      <img src="${photo}" alt="现场照片 ${idx + 1}">
      <button class="stage-photo-remove" data-index="${idx}">×</button>
    </div>
  `).join('');

  container.querySelectorAll('.stage-photo-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      stagePhotos.splice(idx, 1);
      renderStagePhotos();
    });
  });
}

function handlePhotoUpload(e) {
  const files = Array.from(e.target.files);
  const remainingSlots = 3 - stagePhotos.length;

  if (files.length > remainingSlots) {
    showToast(`最多只能上传3张照片，还可以上传${remainingSlots}张`, 'error');
    return;
  }

  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (event) => {
      stagePhotos.push(event.target.result);
      renderStagePhotos();
    };
    reader.readAsDataURL(file);
  });

  e.target.value = '';
}

function handleSaveStage() {
  const stageId = document.getElementById('stage-id').value;
  const actualStart = document.getElementById('stage-start').value || null;
  const actualEnd = document.getElementById('stage-end').value || null;
  const percent = parseInt(document.getElementById('stage-percent').value);

  if (actualStart && actualEnd && new Date(actualEnd) < new Date(actualStart)) {
    showToast('结束日期不能早于开始日期', 'error');
    return;
  }

  appState.updateStageProgress(currentProject.id, stageId, {
    actualStart,
    actualEnd,
    percent,
    photos: stagePhotos
  });

  hideModal('stage-modal');
  showToast('进度已更新');
}

function renderSuppliers() {
  const container = document.getElementById('supplier-list');
  SupplierManager.renderSupplierList(container, appState.suppliers, {
    onEdit: (supplier) => {
      showSupplierModal(supplier);
    },
    onDelete: (supplierId) => {
      if (confirm('确定要删除此供应商吗？')) {
        appState.deleteSupplier(supplierId);
        showToast('供应商已删除');
      }
    }
  });
}

function showSupplierModal(supplier = null) {
  const form = document.getElementById('supplier-form');
  form.reset();

  if (supplier) {
    document.getElementById('supplier-modal-title').textContent = '编辑供应商';
    document.getElementById('supplier-id').value = supplier.id;
    document.getElementById('supplier-name').value = supplier.name;
    document.getElementById('supplier-contact').value = supplier.contact;
    document.getElementById('supplier-phone').value = supplier.phone;
    document.getElementById('supplier-materials').value = supplier.materials || '';
    document.getElementById('supplier-address').value = supplier.address || '';
  } else {
    document.getElementById('supplier-modal-title').textContent = '添加供应商';
    document.getElementById('supplier-id').value = '';
  }

  showModal('supplier-modal');
}

function renderExportPage() {
  const emptyState = document.getElementById('export-empty-state');
  const exportGrid = document.getElementById('export-grid');

  if (currentProject) {
    emptyState.style.display = 'none';
    exportGrid.style.display = 'grid';
  } else {
    emptyState.style.display = 'flex';
    exportGrid.style.display = 'none';
  }
}
