const STORAGE_KEYS = {
  PROJECTS: 'decoration_projects',
  SUPPLIERS: 'decoration_suppliers',
  CURRENT_PROJECT: 'decoration_current_project'
};

class StorageManager {
  static get(key) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (e) {
      console.error('Error reading from localStorage:', e);
      return null;
    }
  }

  static set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Error writing to localStorage:', e);
      return false;
    }
  }

  static remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      console.error('Error removing from localStorage:', e);
      return false;
    }
  }

  static getProjects() {
    return this.get(STORAGE_KEYS.PROJECTS) || [];
  }

  static saveProjects(projects) {
    return this.set(STORAGE_KEYS.PROJECTS, projects);
  }

  static getSuppliers() {
    const suppliers = this.get(STORAGE_KEYS.SUPPLIERS);
    if (!suppliers || suppliers.length === 0) {
      this.set(STORAGE_KEYS.SUPPLIERS, DEFAULT_SUPPLIERS);
      return DEFAULT_SUPPLIERS;
    }
    return suppliers;
  }

  static saveSuppliers(suppliers) {
    return this.set(STORAGE_KEYS.SUPPLIERS, suppliers);
  }

  static getCurrentProjectId() {
    return this.get(STORAGE_KEYS.CURRENT_PROJECT);
  }

  static setCurrentProjectId(projectId) {
    return this.set(STORAGE_KEYS.CURRENT_PROJECT, projectId);
  }

  static clearCurrentProjectId() {
    return this.remove(STORAGE_KEYS.CURRENT_PROJECT);
  }

  static clearAll() {
    this.remove(STORAGE_KEYS.PROJECTS);
    this.remove(STORAGE_KEYS.SUPPLIERS);
    this.remove(STORAGE_KEYS.CURRENT_PROJECT);
  }
}
