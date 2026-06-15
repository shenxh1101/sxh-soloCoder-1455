class SupplierManager {
  static renderSupplierList(container, suppliers, callbacks = {}) {
    const { onEdit, onDelete } = callbacks;
    
    if (suppliers.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🏢</div>
          <div class="empty-state-title">暂无供应商</div>
          <div class="empty-state-description">点击上方按钮添加第一个供应商</div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="supplier-grid">
        ${suppliers.map(supplier => this.supplierCardHtml(supplier)).join('')}
      </div>
    `;

    container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        const supplierId = btn.dataset.supplierId;
        const supplier = suppliers.find(s => s.id === supplierId);
        
        if (action === 'edit' && onEdit) {
          onEdit(supplier);
        } else if (action === 'delete' && onDelete) {
          onDelete(supplierId);
        }
      });
    });
  }

  static supplierCardHtml(supplier) {
    const materials = supplier.materials || supplier.materialTypes || '';
    return `
      <div class="supplier-card animate-fade-in-up">
        <div class="supplier-header">
          <div class="supplier-avatar">${supplier.name.charAt(0)}</div>
          <div>
            <div class="supplier-name">${supplier.name}</div>
            <div class="supplier-material">${materials}</div>
          </div>
        </div>
        <div class="supplier-info">
          <div class="supplier-info-item">
            <span class="supplier-info-icon">👤</span>
            <span>联系人：${supplier.contact}</span>
          </div>
          <div class="supplier-info-item">
            <span class="supplier-info-icon">📞</span>
            <span>电话：${supplier.phone}</span>
          </div>
          ${supplier.address ? `
          <div class="supplier-info-item">
            <span class="supplier-info-icon">📍</span>
            <span>地址：${supplier.address}</span>
          </div>
          ` : ''}
        </div>
        <div class="supplier-actions">
          <button class="btn btn-secondary btn-sm" data-action="edit" data-supplier-id="${supplier.id}">
            ✏️ 编辑
          </button>
          <button class="btn btn-danger btn-sm" data-action="delete" data-supplier-id="${supplier.id}">
            🗑️ 删除
          </button>
        </div>
      </div>
    `;
  }

  static handleFormSubmit(e, appState) {
    e.preventDefault();
    
    const materialsValue = document.getElementById('supplier-materials').value.trim();
    const formData = {
      name: document.getElementById('supplier-name').value.trim(),
      contact: document.getElementById('supplier-contact').value.trim(),
      phone: document.getElementById('supplier-phone').value.trim(),
      address: document.getElementById('supplier-address').value.trim(),
      materials: materialsValue
    };

    const errors = validateForm(formData, ['name', 'contact', 'phone', 'materials']);
    if (Object.keys(errors).length > 0) {
      showToast('请填写所有必填项', 'error');
      return;
    }

    const supplierId = document.getElementById('supplier-id').value;
    
    if (supplierId) {
      appState.updateSupplier(supplierId, formData);
    } else {
      appState.addSupplier(formData);
    }
  }

  static getSuppliersByMaterialType(materialType, suppliers) {
    return suppliers.filter(s => {
      const materials = s.materials || s.materialTypes || '';
      return materials.includes(materialType);
    });
  }
}
