class BudgetCalculator {
  static calculateMaterialBudget(project) {
    if (!project || !project.materialPlacements) return 0;
    
    return project.materialPlacements.reduce((total, placement) => {
      const category = MATERIAL_CATALOG[placement.category];
      const material = category?.items.find(i => i.id === placement.materialId);
      if (!material) return total;
      return total + (material.price * placement.quantity);
    }, 0);
  }

  static calculateLaborBudget(project) {
    if (!project) return 0;
    return project.area * LABOR_COST.perSquareMeter;
  }

  static calculateCustomBudget(project) {
    if (!project || !project.customItems) return 0;
    
    return project.customItems.reduce((total, item) => {
      return total + (item.budget || 0);
    }, 0);
  }

  static calculateTotalBudget(project) {
    return this.calculateMaterialBudget(project) +
           this.calculateLaborBudget(project) +
           this.calculateCustomBudget(project);
  }

  static getBudgetBreakdown(project) {
    const materialTotal = this.calculateMaterialBudget(project);
    const laborTotal = this.calculateLaborBudget(project);
    const customItems = project.customItems || [];
    const customTotal = this.calculateCustomBudget(project);
    const totalBudget = materialTotal + laborTotal + customTotal;

    return {
      materialTotal,
      laborTotal,
      customTotal,
      totalBudget,
      customItems
    };
  }

  static getMaterialBudgetDetails(project) {
    if (!project || !project.materialPlacements) return [];

    const details = project.materialPlacements.map(placement => {
      const category = MATERIAL_CATALOG[placement.category];
      const material = category?.items.find(i => i.id === placement.materialId);
      const floorPlan = FLOOR_PLANS[project.floorPlanId];
      const room = floorPlan?.rooms.find(r => r.id === placement.roomId);
      
      if (!material) return null;

      const budgetCost = material.price * placement.quantity;
      const actualCost = placement.actualCost || 0;
      const difference = actualCost - budgetCost;
      const isOverBudget = actualCost > budgetCost;

      return {
        id: placement.id,
        category: category?.name || '未知',
        materialName: material.name,
        materialSpec: material.spec,
        roomName: room?.name || '未知区域',
        quantity: placement.quantity,
        unit: material.unit,
        unitPrice: material.price,
        budgetCost,
        actualCost,
        difference,
        isOverBudget
      };
    }).filter(Boolean);

    return details;
  }

  static getCustomBudgetDetails(project) {
    if (!project || !project.customItems) return [];

    return project.customItems.map(item => ({
      id: item.id,
      name: item.name,
      budgetCost: item.budget || 0,
      actualCost: item.actual || 0,
      difference: (item.actual || 0) - (item.budget || 0),
      isOverBudget: (item.actual || 0) > (item.budget || 0),
      remark: item.remark || ''
    }));
  }

  static calculateQuantity(material, area, roomId, floorPlan) {
    if (material.fixed) {
      return 1;
    }

    if (material.unit === 'm' && material.defaultLength) {
      return material.defaultLength;
    }

    if (material.unit === '桶' || material.unit === '袋') {
      const coverage = material.coverage || 40;
      return Math.ceil(area / coverage);
    }

    return area;
  }
}
