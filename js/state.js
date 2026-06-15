class AppState {
  constructor() {
    this.projects = StorageManager.getProjects();
    this.suppliers = StorageManager.getSuppliers();
    this.currentProjectId = StorageManager.getCurrentProjectId();
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(listener => listener(this));
  }

  get currentProject() {
    return this.projects.find(p => p.id === this.currentProjectId) || null;
  }

  createProject(projectData) {
    const floorPlan = FLOOR_PLANS[projectData.floorPlanId];
    if (!floorPlan) {
      throw new Error('Invalid floor plan id');
    }

    const stages = CONSTRUCTION_STAGES.map(stage => ({
      id: stage.id,
      name: stage.name,
      plannedDays: stage.plannedDays,
      color: stage.color,
      icon: stage.icon,
      plannedStart: null,
      plannedEnd: null,
      actualStart: null,
      actualEnd: null,
      percent: 0,
      photos: []
    }));

    const project = {
      id: generateId(),
      name: projectData.name,
      floorPlanId: projectData.floorPlanId,
      area: projectData.area || floorPlan.area,
      owner: projectData.owner || '',
      phone: projectData.phone || '',
      createdAt: new Date().toISOString(),
      materialPlacements: [],
      customItems: [],
      stages: stages,
      actualSpending: {
        materials: 0,
        labor: 0
      }
    };

    this.projects.push(project);
    this.saveProjects();
    this.notify();
    return project;
  }

  updateProject(projectId, updates) {
    const index = this.projects.findIndex(p => p.id === projectId);
    if (index !== -1) {
      this.projects[index] = { ...this.projects[index], ...updates };
      this.saveProjects();
      this.notify();
      return this.projects[index];
    }
    return null;
  }

  deleteProject(projectId) {
    this.projects = this.projects.filter(p => p.id !== projectId);
    if (this.currentProjectId === projectId) {
      this.currentProjectId = null;
      StorageManager.clearCurrentProjectId();
    }
    this.saveProjects();
    this.notify();
  }

  setCurrentProject(projectId) {
    this.currentProjectId = projectId;
    StorageManager.setCurrentProjectId(projectId);
    this.notify();
  }

  addMaterialPlacement(projectId, placement) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const newPlacement = {
        id: generateId(),
        ...placement
      };
      project.materialPlacements.push(newPlacement);
      this.saveProjects();
      this.notify();
      return newPlacement;
    }
    return null;
  }

  updateMaterialPlacement(projectId, placementId, updates) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const index = project.materialPlacements.findIndex(p => p.id === placementId);
      if (index !== -1) {
        project.materialPlacements[index] = { ...project.materialPlacements[index], ...updates };
        this.saveProjects();
        this.notify();
        return project.materialPlacements[index];
      }
    }
    return null;
  }

  removeMaterialPlacement(projectId, placementId) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      project.materialPlacements = project.materialPlacements.filter(p => p.id !== placementId);
      this.saveProjects();
      this.notify();
    }
  }

  addCustomItem(projectId, item) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const newItem = {
        id: generateId(),
        ...item
      };
      project.customItems.push(newItem);
      this.saveProjects();
      this.notify();
      return newItem;
    }
    return null;
  }

  updateCustomItem(projectId, itemId, updates) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const index = project.customItems.findIndex(i => i.id === itemId);
      if (index !== -1) {
        project.customItems[index] = { ...project.customItems[index], ...updates };
        this.saveProjects();
        this.notify();
        return project.customItems[index];
      }
    }
    return null;
  }

  deleteCustomItem(projectId, itemId) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      project.customItems = project.customItems.filter(i => i.id !== itemId);
      this.saveProjects();
      this.notify();
    }
  }

  updateStageProgress(projectId, stageId, updates) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const stage = project.stages.find(s => s.id === stageId);
      if (stage) {
        Object.assign(stage, updates);
        this.saveProjects();
        this.notify();
        return stage;
      }
    }
    return null;
  }

  updateActualSpending(projectId, spending) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      project.actualSpending = {
        ...project.actualSpending,
        ...spending
      };
      this.saveProjects();
      this.notify();
      return project.actualSpending;
    }
    return null;
  }

  addStagePhoto(projectId, stageId, photoData) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const stage = project.stages.find(s => s.id === stageId);
      if (stage && stage.photos.length < 3) {
        stage.photos.push(photoData);
        this.saveProjects();
        this.notify();
        return true;
      }
    }
    return false;
  }

  removeStagePhoto(projectId, stageId, photoIndex) {
    const project = this.projects.find(p => p.id === projectId);
    if (project) {
      const stage = project.stages.find(s => s.id === stageId);
      if (stage) {
        stage.photos.splice(photoIndex, 1);
        this.saveProjects();
        this.notify();
        return true;
      }
    }
    return false;
  }

  addSupplier(supplierData) {
    const supplier = {
      id: generateId(),
      ...supplierData
    };
    this.suppliers.push(supplier);
    StorageManager.saveSuppliers(this.suppliers);
    this.notify();
    return supplier;
  }

  updateSupplier(supplierId, updates) {
    const index = this.suppliers.findIndex(s => s.id === supplierId);
    if (index !== -1) {
      this.suppliers[index] = { ...this.suppliers[index], ...updates };
      StorageManager.saveSuppliers(this.suppliers);
      this.notify();
      return this.suppliers[index];
    }
    return null;
  }

  deleteSupplier(supplierId) {
    this.suppliers = this.suppliers.filter(s => s.id !== supplierId);
    StorageManager.saveSuppliers(this.suppliers);
    this.notify();
  }

  saveProjects() {
    StorageManager.saveProjects(this.projects);
  }

  getOverallProgress(projectId) {
    const project = this.projects.find(p => p.id === projectId);
    if (!project) return 0;
    
    const totalDays = project.stages.reduce((sum, s) => sum + s.plannedDays, 0);
    const weightedProgress = project.stages.reduce((sum, s) => {
      return sum + (s.plannedDays * s.percent / 100);
    }, 0);
    
    return Math.round((weightedProgress / totalDays) * 100);
  }

  getMaterialById(materialId) {
    for (const category of Object.values(MATERIAL_CATALOG)) {
      const item = category.items.find(i => i.id === materialId);
      if (item) return item;
    }
    return null;
  }

  getFloorPlan(project) {
    return FLOOR_PLANS[project.floorPlanId];
  }
}
