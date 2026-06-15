class DragManager {
  constructor() {
    this.draggedMaterial = null;
    this.currentDragOverRoom = null;
    this.draggedCategory = null;
  }

  handleDragStart(e) {
    const materialCard = e.target.closest('.material-card');
    if (!materialCard) return;

    const materialId = materialCard.dataset.materialId;
    const category = materialCard.dataset.category;
    const categoryData = MATERIAL_CATALOG[category];
    const material = categoryData?.items.find(i => i.id === materialId);
    
    if (!material) return;

    this.draggedMaterial = material;
    this.draggedCategory = category;
    materialCard.classList.add('dragging');
    
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', JSON.stringify({ materialId, category }));
    
    const dragImage = materialCard.cloneNode(true);
    dragImage.style.position = 'absolute';
    dragImage.style.top = '-1000px';
    dragImage.style.opacity = '0.8';
    dragImage.style.transform = 'scale(0.8)';
    document.body.appendChild(dragImage);
    e.dataTransfer.setDragImage(dragImage, 100, 60);
    
    setTimeout(() => dragImage.remove(), 0);
  }

  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    
    const room = e.target.closest('.room');
    if (!room) {
      if (this.currentDragOverRoom) {
        this.currentDragOverRoom.classList.remove('drag-over');
        this.currentDragOverRoom = null;
      }
      return;
    }

    if (this.currentDragOverRoom && this.currentDragOverRoom !== room) {
      this.currentDragOverRoom.classList.remove('drag-over');
    }

    if (this.currentDragOverRoom !== room) {
      room.classList.add('drag-over');
      this.currentDragOverRoom = room;
    }
  }

  handleDragLeave(e) {
    const room = e.target.closest('.room');
    if (room && this.currentDragOverRoom === room) {
      const rect = room.getBoundingClientRect();
      const x = e.clientX;
      const y = e.clientY;
      
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        room.classList.remove('drag-over');
        this.currentDragOverRoom = null;
      }
    }
  }

  handleDrop(e, project, appState) {
    if (!this.draggedMaterial || !this.currentDragOverRoom) return;
    
    e.preventDefault();
    
    const room = this.currentDragOverRoom;
    const roomId = room.dataset.roomId;
    const roomName = room.dataset.roomName;
    
    if (!project) {
      showToast('请先选择一个项目', 'error');
      return;
    }

    const floorPlan = FLOOR_PLANS[project.floorPlanId];
    const roomData = floorPlan?.rooms.find(r => r.id === roomId);
    
    if (!roomData) {
      showToast('无法识别房间区域', 'error');
      return;
    }

    const quantity = BudgetCalculator.calculateQuantity(
      this.draggedMaterial,
      roomData.area,
      roomId,
      floorPlan
    );

    const existingPlacement = project.materialPlacements.find(
      p => p.materialId === this.draggedMaterial.id && p.roomId === roomId
    );

    if (existingPlacement) {
      appState.updateMaterialPlacement(project.id, existingPlacement.id, {
        quantity: existingPlacement.quantity + quantity
      });
      showToast(`${roomName} 已追加 ${this.draggedMaterial.name}`, 'success');
    } else {
      appState.addMaterialPlacement(project.id, {
        materialId: this.draggedMaterial.id,
        category: this.draggedCategory,
        roomId: roomId,
        quantity: quantity
      });
      showToast(`已添加 ${this.draggedMaterial.name} 到 ${roomName}`, 'success');
    }

    this.addMaterialMarker(room, this.draggedMaterial, project);
    
    room.classList.remove('drag-over');
    this.currentDragOverRoom = null;
    this.draggedMaterial = null;
    this.draggedCategory = null;

    const materialCard = document.querySelector('.material-card.dragging');
    if (materialCard) {
      materialCard.classList.remove('dragging');
    }
  }

  addMaterialMarker(room, material, project) {
    const svg = room.closest('svg');
    if (!svg) return;

    let markersGroup = svg.querySelector('.material-markers');
    if (!markersGroup) {
      markersGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      markersGroup.setAttribute('class', 'material-markers');
      svg.appendChild(markersGroup);
    }

    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
      filter.setAttribute('id', 'shadow');
      filter.setAttribute('x', '-50%');
      filter.setAttribute('y', '-50%');
      filter.setAttribute('width', '200%');
      filter.setAttribute('height', '200%');
      const feDropShadow = document.createElementNS('http://www.w3.org/2000/svg', 'feDropShadow');
      feDropShadow.setAttribute('dx', '0');
      feDropShadow.setAttribute('dy', '2');
      feDropShadow.setAttribute('stdDeviation', '3');
      feDropShadow.setAttribute('flood-opacity', '0.3');
      filter.appendChild(feDropShadow);
      defs.appendChild(filter);
      svg.insertBefore(defs, svg.firstChild);
    }

    const center = getPolygonCenter(room);
    
    const existingMarkers = markersGroup.querySelectorAll(`[data-room-id="${room.id}"]`);
    const offsetX = existingMarkers.length * 28;

    const markerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    markerGroup.setAttribute('class', 'material-marker marker-pulse');
    markerGroup.setAttribute('data-material-id', material.id);
    markerGroup.setAttribute('data-room-id', room.id);
    
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', center.x + offsetX);
    circle.setAttribute('cy', center.y);
    circle.setAttribute('r', '18');
    circle.setAttribute('fill', '#f59e0b');
    circle.setAttribute('stroke', 'white');
    circle.setAttribute('stroke-width', '3');
    circle.setAttribute('filter', 'url(#shadow)');
    
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    icon.setAttribute('x', center.x + offsetX);
    icon.setAttribute('y', center.y + 6);
    icon.setAttribute('text-anchor', 'middle');
    icon.setAttribute('font-size', '18');
    icon.textContent = this.getMaterialEmoji(material.category);
    
    markerGroup.appendChild(circle);
    markerGroup.appendChild(icon);
    markerGroup.addEventListener('click', () => {
      this.showMarkerInfo(project, material, room);
    });
    
    markersGroup.appendChild(markerGroup);
    
    markerGroup.style.transformOrigin = `${center.x + offsetX}px ${center.y}px`;
  }

  getMaterialEmoji(category) {
    const emojis = {
      flooring: '🪵',
      tile: '🔲',
      paint: '🎨',
      bathroom: '🚿',
      cabinet: '🍳'
    };
    return emojis[category] || '📦';
  }

  showMarkerInfo(project, material, room) {
    const placement = project.materialPlacements.find(
      p => p.materialId === material.id && p.roomId === room.id
    );
    
    if (!placement) return;

    const roomName = room.dataset.roomName;
    const quantity = placement.quantity;
    const cost = material.price * quantity;
    
    showToast(
      `${roomName}: ${material.name} x ${quantity}${material.unit} = ${formatCurrency(cost)}`,
      'info'
    );
  }

  clearMarkers() {
    document.querySelectorAll('.material-markers').forEach(group => {
      group.innerHTML = '';
    });
  }

  rebuildMarkers(project, svg) {
    this.clearMarkers();
    
    if (!project || !svg) return;

    const markersGroup = svg.querySelector('.material-markers');
    if (!markersGroup) return;

    const roomMarkerCounts = {};

    project.materialPlacements.forEach(placement => {
      const room = svg.getElementById(placement.roomId);
      const categoryData = MATERIAL_CATALOG[placement.category];
      const material = categoryData?.items.find(i => i.id === placement.materialId);
      
      if (!room || !material) return;

      const key = `${placement.roomId}`;
      roomMarkerCounts[key] = (roomMarkerCounts[key] || 0) + 1;

      const center = getPolygonCenter(room);
      const offsetX = (roomMarkerCounts[key] - 1) * 28;

      const markerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      markerGroup.setAttribute('class', 'material-marker marker-pulse');
      markerGroup.setAttribute('data-material-id', material.id);
      markerGroup.setAttribute('data-room-id', room.id);
      
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', center.x + offsetX);
      circle.setAttribute('cy', center.y);
      circle.setAttribute('r', '18');
      circle.setAttribute('fill', '#f59e0b');
      circle.setAttribute('stroke', 'white');
      circle.setAttribute('stroke-width', '3');
      circle.setAttribute('filter', 'url(#shadow)');
      
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      icon.setAttribute('x', center.x + offsetX);
      icon.setAttribute('y', center.y + 6);
      icon.setAttribute('text-anchor', 'middle');
      icon.setAttribute('font-size', '18');
      icon.textContent = this.getMaterialEmoji(material.category);
      
      markerGroup.appendChild(circle);
      markerGroup.appendChild(icon);
      
      markerGroup.addEventListener('click', () => {
        this.showMarkerInfo(project, material, room);
      });
      
      markersGroup.appendChild(markerGroup);
    });
  }
}
