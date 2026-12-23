// src/hooks/profile/useOperations.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { tasksApi } from "@/lib/api/tasks";
import { usersApi } from "@/lib/api/users";
import type { Task, User } from "@/lib/types";
import toast from "@/lib/notifications";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useOperations(userId: number, currentUserRole: string, isSelfView: boolean) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [unassignedTasks, setUnassignedTasks] = useState<Task[]>([]);
  const [staffMembers, setStaffMembers] = useState<User[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [activeTab, setActiveTab] = useState<"pending" | "completed" | "unassigned">("pending");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const isAdmin = currentUserRole === "tenant_admin" || currentUserRole === "super_admin";

  // ✅ Helper to fetch tasks based on context
  const fetchTasksForContext = useCallback(async (): Promise<Task[]> => {
    try {
      if (isAdmin && !isSelfView) {
        return await tasksApi.getByUser(userId);
      } else {
        return await tasksApi.getMyTasks({ page_size: 100 }); // ✅ FIXED: limit → page_size
      }
    } catch (error) {
      // ✅ FIXED: catch now declares error (body logs it)
      console.error("Failed to fetch tasks for context", error);
      // Fallback to my-tasks if specific user fetch fails
      return await tasksApi.getMyTasks({ page_size: 100 }); // ✅ FIXED: limit → page_size
    }
  }, [userId, isAdmin, isSelfView]);

  // 1. Fetch Data. `silent` re-reads (live changes) keep the screen as it is.
  const fetchData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const targetTasks = await fetchTasksForContext();
        setTasks(targetTasks);
        // Keep the open task (with its latest details). With none open, pick
        // the first pending task, or else the first task.
        setSelectedTask((prev) => {
          if (prev) return targetTasks.find((t: Task) => t.id === prev.id) ?? prev;
          return targetTasks.find((t: Task) => t.status === "pending") ?? targetTasks[0] ?? null;
        });

        // Fetch admin-specific data (Unassigned Pool + Staff List)
        if (isAdmin) {
          try {
            const [pool, staff] = await Promise.all([
              tasksApi.getUnassigned({ page_size: 100 }), // ✅ FIXED: number → params object
              usersApi.list({ is_active: true }),
            ]);
            setUnassignedTasks(pool);
            setStaffMembers(staff);
          } catch (adminError) {
            console.warn("Failed to fetch admin data (pool/staff)", adminError);
            // Non-critical error, we can still show the main task list
          }
        }
      } catch (error) {
        // ✅ FIXED: catch now declares error
        console.error("Failed to fetch operations data", error);
        if (!silent) toast.error(APP_MESSAGES.tasksLoadFailed);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isAdmin, fetchTasksForContext]
  );

  useEffect(() => {
    fetchData();
  }, [userId, isSelfView, fetchData]);

  useLiveRefresh(fetchData, true, ["tasks"]);
  // ✅ REMOVED 'selectedTask' from deps to prevent infinite loops

  // 2. Actions
  const handleToggleComplete = async (taskId: number) => {
    setUpdatingId(taskId);
    try {
      // Aligned with Backend Truth: PATCH /tasks/{task_id} with TaskUpdate payload
      await tasksApi.update(taskId, {
        status: "completed",
        completed_at: new Date().toISOString(),
      });
      toast.success(APP_MESSAGES.taskCompleted);

      // Refresh list using the correct context-aware endpoint
      const updatedTasks = await fetchTasksForContext();
      setTasks(updatedTasks);

      // If the completed task was selected, clear the selection or pick the next one
      if (selectedTask?.id === taskId) {
        const nextTask = updatedTasks.find((t: Task) => t.id !== taskId && t.status === "pending") || null; // ✅ typed param
        setSelectedTask(nextTask);
      }
    } catch (error) {
      // ✅ FIXED: catch now declares error
      console.error("Failed to complete task", error);
      toast.error(APP_MESSAGES.toastFailedToUpdateTask);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignTask = async (taskId: number, targetUserId: number) => {
    setUpdatingId(taskId);
    try {
      await tasksApi.assign(taskId, targetUserId);
      toast.success(APP_MESSAGES.taskAssigned);

      // Refresh unassigned pool
      if (isAdmin) {
        const pool = await tasksApi.getUnassigned({ page_size: 100 }); // ✅ FIXED: number → params object
        setUnassignedTasks(pool);
      }

      // If the assigned task was selected, clear selection
      if (selectedTask?.id === taskId) {
        setSelectedTask(null);
      }
    } catch (error) {
      // ✅ FIXED: catch now declares error
      console.error("Failed to assign task", error);
      toast.error(APP_MESSAGES.toastFailedToAssignTask);
    } finally {
      setUpdatingId(null);
    }
  };

  return {
    tasks,
    unassignedTasks,
    staffMembers,
    selectedTask,
    setSelectedTask,
    activeTab,
    setActiveTab,
    loading,
    updatingId,
    isAdmin,
    handleToggleComplete,
    handleAssignTask,
  };
}
