class ProgressManager {
  static getStageStatus(stage) {
    if (stage.percent >= 100) {
      return 'completed';
    }
    
    if (stage.actualStart || stage.percent > 0) {
      const actualDays = this.calculateActualDays(stage);
      if (actualDays > stage.plannedDays && stage.percent < 100) {
        return 'delayed';
      }
      return 'in-progress';
    }
    
    return 'pending';
  }

  static calculateActualDays(stage) {
    if (!stage.actualStart) return 0;
    
    const endDate = stage.actualEnd ? new Date(stage.actualEnd) : new Date();
    const startDate = new Date(stage.actualStart);
    
    const diffTime = Math.abs(endDate - startDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return stage.actualEnd ? diffDays + 1 : diffDays;
  }

  static calculateDelayDays(stage) {
    const actualDays = this.calculateActualDays(stage);
    if (actualDays <= stage.plannedDays) return 0;
    return actualDays - stage.plannedDays;
  }

  static getStageStatusText(stage) {
    const status = this.getStageStatus(stage);
    const texts = {
      'pending': '未开始',
      'in-progress': '进行中',
      'completed': '已完成',
      'delayed': '已延期'
    };
    return texts[status] || '未知';
  }

  static canEditStage(project, stageIndex) {
    if (stageIndex === 0) return true;
    
    const previousStage = project.stages[stageIndex - 1];
    return previousStage.percent >= 100;
  }

  static getNextStage(project) {
    for (let i = 0; i < project.stages.length; i++) {
      if (project.stages[i].percent < 100) {
        return project.stages[i];
      }
    }
    return null;
  }

  static calculateTotalPlannedDays(project) {
    return project.stages.reduce((sum, s) => sum + s.plannedDays, 0);
  }

  static calculateTotalActualDays(project) {
    const completedStages = project.stages.filter(s => s.actualStart && s.actualEnd);
    if (completedStages.length === 0) return 0;
    
    const allStartDates = completedStages.map(s => new Date(s.actualStart));
    const allEndDates = completedStages.map(s => new Date(s.actualEnd));
    
    const earliestStart = new Date(Math.min(...allStartDates));
    const latestEnd = new Date(Math.max(...allEndDates));
    
    const diffTime = Math.abs(latestEnd - earliestStart);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }

  static calculateTotalDelay(project) {
    return project.stages.reduce((sum, s) => sum + this.calculateDelayDays(s), 0);
  }
}
