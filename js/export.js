class ExportManager {
  static exportBudgetExcel(project) {
    if (typeof XLSX === 'undefined') {
      showToast('导出功能需要加载SheetJS库', 'error');
      return;
    }

    const wb = XLSX.utils.book_new();
    
    const materialDetails = BudgetCalculator.getMaterialBudgetDetails(project);
    const customDetails = BudgetCalculator.getCustomBudgetDetails(project);
    const breakdown = BudgetCalculator.getBudgetBreakdown(project);
    const floorPlan = FLOOR_PLANS[project.floorPlanId];

    const actualMaterials = parseFloat(project.actualSpending?.materials || 0);
    const actualLabor = parseFloat(project.actualSpending?.labor || 0);
    const actualCustom = customDetails.reduce((sum, item) => sum + item.actualCost, 0);
    
    const totalActual = actualMaterials + actualLabor + actualCustom;
    const diffMaterials = actualMaterials - breakdown.materialTotal;
    const diffLabor = actualLabor - breakdown.laborTotal;
    const diffCustom = actualCustom - breakdown.customTotal;
    const diffTotal = totalActual - breakdown.totalBudget;

    const projectInfo = [
      ['装修项目预算清单'],
      [],
      ['项目名称', project.name],
      ['户型', floorPlan?.name || ''],
      ['建筑面积', `${project.area} ㎡`],
      ['业主姓名', project.owner || ''],
      ['联系电话', project.phone || ''],
      ['创建日期', formatDate(project.createdAt)],
      []
    ];

    const summaryData = [
      ['预算汇总'],
      [],
      ['费用类别', '预算金额', '实际支出', '差额'],
      ['材料费', breakdown.materialTotal, actualMaterials, diffMaterials],
      ['人工费', breakdown.laborTotal, actualLabor, diffLabor],
      ['自定义项目', breakdown.customTotal, actualCustom, diffCustom],
      [],
      ['合计', breakdown.totalBudget, totalActual, diffTotal]
    ];

    const materialData = [
      [],
      ['材料明细'],
      [],
      ['类别', '材料名称', '规格', '使用区域', '数量', '单位', '单价', '预算金额']
    ];

    materialDetails.forEach(item => {
      materialData.push([
        item.category,
        item.materialName,
        item.materialSpec,
        item.roomName,
        item.quantity,
        item.unit,
        item.unitPrice,
        item.budgetCost
      ]);
    });

    const customData = [
      [],
      ['自定义项目'],
      [],
      ['项目名称', '预算金额', '实际支出', '差额', '备注']
    ];

    customDetails.forEach(item => {
      customData.push([
        item.name,
        item.budgetCost,
        item.actualCost,
        item.difference,
        item.remark
      ]);
    });

    const allData = [...projectInfo, ...summaryData, ...materialData, ...customData];
    
    const ws = XLSX.utils.aoa_to_sheet(allData);
    
    ws['!cols'] = [
      { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 8 },
      { wch: 8 }, { wch: 10 }, { wch: 15 }, { wch: 15 }
    ];
    
    XLSX.utils.book_append_sheet(wb, ws, '预算清单');
    
    const fileName = `${project.name}_预算清单_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
    
    showToast('预算清单已导出', 'success');
  }

  static formatDifference(amount) {
    if (amount > 0) {
      return `+${formatCurrency(amount)}`;
    } else if (amount < 0) {
      return `-${formatCurrency(Math.abs(amount))}`;
    }
    return formatCurrency(0);
  }

  static exportProgressReport(project) {
    const floorPlan = FLOOR_PLANS[project.floorPlanId];
    const overallProgress = appState.getOverallProgress(project.id);
    const totalPlannedDays = ProgressManager.calculateTotalPlannedDays(project);
    const totalActualDays = ProgressManager.calculateTotalActualDays(project);
    const totalDelay = ProgressManager.calculateTotalDelay(project);

    const stagesHtml = project.stages.map((stage, index) => {
      const status = ProgressManager.getStageStatus(stage);
      const statusText = ProgressManager.getStageStatusText(stage);
      const actualDays = ProgressManager.calculateActualDays(stage);
      const delayDays = ProgressManager.calculateDelayDays(stage);
      const statusClass = status === 'delayed' ? 'delayed' : status;
      
      const photosHtml = stage.photos && stage.photos.length > 0 
        ? `<div class="report-photos">
             <h4>现场照片</h4>
             <div class="report-photo-grid">
               ${stage.photos.map(photo => `<img src="${photo}" alt="现场照片" />`).join('')}
             </div>
           </div>`
        : '';

      return `
        <div class="report-stage stage-${statusClass}">
          <div class="report-stage-header">
            <span class="stage-icon">${stage.icon}</span>
            <h3>${stage.name}</h3>
            <span class="stage-badge status-${statusClass}">${statusText}</span>
          </div>
          <div class="report-progress">
            <div class="report-progress-bar">
              <div class="report-progress-fill" style="width: ${stage.percent}%; background: ${stage.color};"></div>
            </div>
            <span class="report-progress-text">${stage.percent}%</span>
          </div>
          <div class="report-info-grid">
            <div class="report-info-item">
              <span class="label">计划工期</span>
              <span class="value">${stage.plannedDays} 天</span>
            </div>
            <div class="report-info-item">
              <span class="label">实际工期</span>
              <span class="value ${delayDays > 0 ? 'delayed' : ''}">${actualDays} 天</span>
            </div>
            <div class="report-info-item">
              <span class="label">开始日期</span>
              <span class="value">${formatDate(stage.actualStart) || '-'}</span>
            </div>
            <div class="report-info-item">
              <span class="label">结束日期</span>
              <span class="value">${formatDate(stage.actualEnd) || '-'}</span>
            </div>
            ${delayDays > 0 ? `
            <div class="report-info-item full-width delayed">
              <span class="label">延期天数</span>
              <span class="value">${delayDays} 天</span>
            </div>` : ''}
          </div>
          ${photosHtml}
        </div>
      `;
    }).join('');

    const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.name} - 施工进度报告</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Noto Sans SC', -apple-system, sans-serif;
      line-height: 1.6;
      color: #1e293b;
      background: #f8fafc;
      padding: 40px 20px;
    }
    .report-container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
      overflow: hidden;
    }
    .report-header {
      background: linear-gradient(135deg, #1e3a5f 0%, #2d4a6f 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .report-header h1 {
      font-size: 32px;
      margin-bottom: 20px;
      font-family: 'Noto Serif SC', serif;
    }
    .report-project-info {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      padding: 30px 40px;
      background: #f1f5f9;
    }
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .info-item .label {
      font-size: 12px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .info-item .value {
      font-size: 18px;
      font-weight: 600;
      color: #1e293b;
    }
    .report-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 20px;
      padding: 30px 40px;
      border-bottom: 1px solid #e2e8f0;
    }
    .summary-card {
      text-align: center;
      padding: 20px;
      background: #f8fafc;
      border-radius: 8px;
    }
    .summary-card .number {
      font-size: 36px;
      font-weight: 700;
      color: #1e3a5f;
      margin-bottom: 4px;
    }
    .summary-card .label {
      font-size: 12px;
      color: #64748b;
    }
    .summary-card.delayed .number {
      color: #ef4444;
    }
    .report-stages {
      padding: 30px 40px;
    }
    .report-stages h2 {
      font-size: 24px;
      margin-bottom: 24px;
      color: #1e3a5f;
      font-family: 'Noto Serif SC', serif;
    }
    .report-stage {
      margin-bottom: 24px;
      padding: 24px;
      border-radius: 8px;
      border: 2px solid #e2e8f0;
      transition: all 0.3s ease;
    }
    .report-stage.stage-completed {
      border-color: #10b981;
      background: rgba(16, 185, 129, 0.03);
    }
    .report-stage.stage-in-progress {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.03);
    }
    .report-stage.stage-delayed {
      border-color: #ef4444;
      background: rgba(239, 68, 68, 0.03);
    }
    .report-stage-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .stage-icon {
      font-size: 28px;
    }
    .report-stage-header h3 {
      flex: 1;
      font-size: 18px;
      color: #1e293b;
    }
    .stage-badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }
    .stage-badge.status-pending {
      background: #f1f5f9;
      color: #64748b;
    }
    .stage-badge.status-in-progress {
      background: rgba(59, 130, 246, 0.1);
      color: #3b82f6;
    }
    .stage-badge.status-completed {
      background: rgba(16, 185, 129, 0.1);
      color: #10b981;
    }
    .stage-badge.status-delayed {
      background: rgba(239, 68, 68, 0.1);
      color: #ef4444;
    }
    .report-progress {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .report-progress-bar {
      flex: 1;
      height: 8px;
      background: #e2e8f0;
      border-radius: 4px;
      overflow: hidden;
    }
    .report-progress-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    .report-progress-text {
      font-weight: 600;
      font-size: 14px;
      min-width: 50px;
      text-align: right;
    }
    .report-info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .report-info-item {
      display: flex;
      justify-content: space-between;
      padding: 8px 12px;
      background: white;
      border-radius: 6px;
    }
    .report-info-item.full-width {
      grid-column: 1 / -1;
    }
    .report-info-item .label {
      color: #64748b;
      font-size: 13px;
    }
    .report-info-item .value {
      font-weight: 600;
      color: #1e293b;
    }
    .report-info-item .value.delayed {
      color: #ef4444;
    }
    .report-info-item.delayed {
      background: rgba(239, 68, 68, 0.05);
    }
    .report-photos {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
    }
    .report-photos h4 {
      font-size: 14px;
      margin-bottom: 12px;
      color: #64748b;
    }
    .report-photo-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .report-photo-grid img {
      width: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 6px;
    }
    .report-footer {
      padding: 30px 40px;
      text-align: center;
      color: #94a3b8;
      font-size: 12px;
      border-top: 1px solid #e2e8f0;
    }
    @media print {
      body { background: white; padding: 0; }
      .report-container { box-shadow: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header">
      <h1>${project.name} - 施工进度报告</h1>
      <p style="opacity: 0.8;">报告生成时间：${new Date().toLocaleString('zh-CN')}</p>
    </div>
    
    <div class="report-project-info">
      <div class="info-item">
        <span class="label">项目名称</span>
        <span class="value">${project.name}</span>
      </div>
      <div class="info-item">
        <span class="label">户型</span>
        <span class="value">${floorPlan?.name || '-'}</span>
      </div>
      <div class="info-item">
        <span class="label">建筑面积</span>
        <span class="value">${project.area} ㎡</span>
      </div>
      <div class="info-item">
        <span class="label">业主</span>
        <span class="value">${project.owner || '-'}</span>
      </div>
    </div>
    
    <div class="report-summary">
      <div class="summary-card">
        <div class="number">${overallProgress}%</div>
        <div class="label">总体进度</div>
      </div>
      <div class="summary-card">
        <div class="number">${totalPlannedDays}</div>
        <div class="label">计划总工期</div>
      </div>
      <div class="summary-card">
        <div class="number">${totalActualDays}</div>
        <div class="label">实际工期</div>
      </div>
      <div class="summary-card ${totalDelay > 0 ? 'delayed' : ''}">
        <div class="number">${totalDelay}</div>
        <div class="label">${totalDelay > 0 ? '延期天数' : '提前天数'}</div>
      </div>
    </div>
    
    <div class="report-stages">
      <h2>各阶段进度</h2>
      ${stagesHtml}
    </div>
    
    <div class="report-footer">
      <p>本报告由装修预算与施工进度管理系统自动生成</p>
      <p>生成时间：${new Date().toLocaleString('zh-CN')}</p>
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}_施工进度报告_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('施工进度报告已导出', 'success');
  }
}
