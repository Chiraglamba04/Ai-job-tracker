import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { applicationsAPI } from '../utils/api';
import { useAuth } from './AuthContext';

const ApplicationContext = createContext(null);

export const KANBAN_COLUMNS = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

export const ApplicationProvider = ({ children }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { isAuthenticated } = useAuth();

  // Load applications if authenticated
  const fetchApplications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await applicationsAPI.getAll();
      setApplications(data.applications);
    } catch (err) {
      setError(err.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // CREATE NEW APPLICATION
  const createApplication = async (appData) => {
    setError(null);
    try {
      const data = await applicationsAPI.create(appData);
      setApplications((prev) => [...prev, data.application]);
      return data.application;
    } catch (err) {
      setError(err.message || 'Failed to create application.');
      throw err;
    }
  };

  // UPDATE APPLICATION (DETAILS OR SCORE INTEGRATIONS)
  const updateApplication = async (id, appData) => {
    setError(null);
    try {
      const data = await applicationsAPI.update(id, appData);
      setApplications((prev) =>
        prev.map((app) => (app.id === parseInt(id) ? data.application : app))
      );
      return data.application;
    } catch (err) {
      setError(err.message || 'Failed to update application.');
      throw err;
    }
  };

  // DELETE APPLICATION
  const deleteApplication = async (id) => {
    setError(null);
    try {
      await applicationsAPI.delete(id);
      setApplications((prev) => prev.filter((app) => app.id !== parseInt(id)));
    } catch (err) {
      setError(err.message || 'Failed to delete application.');
      throw err;
    }
  };

  // OPTIMISTIC KANBAN MOVE & DRAG-AND-DROP ORDERING
  const moveApplicationOptimistic = async (activeId, targetStatus, newIndex) => {
    const numericActiveId = parseInt(activeId);
    
    // 1. Capture original state for rollback
    const originalApps = [...applications];
    
    // 2. Compute local reordering
    // Filter out active app, place it in new status at correct index, update column_orders
    const activeApp = applications.find(a => a.id === numericActiveId);
    if (!activeApp) return;

    // Filter other applications
    let updatedList = applications.filter(a => a.id !== numericActiveId);

    // Get apps in target column and sort them by current order
    const targetColApps = updatedList
      .filter(a => a.status === targetStatus)
      .sort((a, b) => a.column_order - b.column_order);

    // Insert activeApp into targetColApps at newIndex
    const insertIndex = Math.max(0, Math.min(newIndex, targetColApps.length));
    targetColApps.splice(insertIndex, 0, { ...activeApp, status: targetStatus });

    // Update column_order values for all apps in target column
    const reorderedTargetCol = targetColApps.map((app, index) => ({
      ...app,
      column_order: index
    }));

    // Update column_order values for the source column if it changed
    let reorderedSourceCol = [];
    if (activeApp.status !== targetStatus) {
      const sourceColApps = updatedList
        .filter(a => a.status === activeApp.status)
        .sort((a, b) => a.column_order - b.column_order);
      
      reorderedSourceCol = sourceColApps.map((app, index) => ({
        ...app,
        column_order: index
      }));
    }

    // Combine everything back together
    const finalApps = originalApps.map(app => {
      // If it belongs to target column reordering
      const inTarget = reorderedTargetCol.find(t => t.id === app.id);
      if (inTarget) return inTarget;

      // If it belongs to source column reordering
      if (activeApp.status !== targetStatus) {
        const inSource = reorderedSourceCol.find(s => s.id === app.id);
        if (inSource) return inSource;
      }

      // If it is the active app itself (handled above, but double safety)
      if (app.id === numericActiveId) {
        return { ...activeApp, status: targetStatus, column_order: insertIndex };
      }

      return app;
    });

    // 3. Update state optimistically
    setApplications(finalApps);

    // 4. Send API request to backend in background
    try {
      const itemsToSync = finalApps
        .filter(a => a.status === targetStatus || (activeApp.status !== targetStatus && a.status === activeApp.status))
        .map(a => ({
          id: a.id,
          status: a.status,
          column_order: a.column_order
        }));

      await applicationsAPI.reorder(itemsToSync);
    } catch (err) {
      console.error('DND drag sync failure, rolling back UI:', err.message);
      // Rollback to original on failure
      setApplications(originalApps);
      setError('DND Sync failed. Reverting board state.');
    }
  };

  const value = {
    applications,
    loading,
    error,
    fetchApplications,
    createApplication,
    updateApplication,
    deleteApplication,
    moveApplicationOptimistic,
  };

  return <ApplicationContext.Provider value={value}>{children}</ApplicationContext.Provider>;
};

export const useApplications = () => {
  const context = useContext(ApplicationContext);
  if (!context) {
    throw new Error('useApplications must be used within an ApplicationProvider');
  }
  return context;
};
