import { Task } from "../models/Task";

export const kanbanService = {
  getTasks(userId) {
    return Task.getTasksByUser(userId);
  },

  addTask(title, status, userId) {
    if (!title.trim()) return null;
    return Task.addTask(title.trim(), status, userId);
  },

  moveTask(taskId, newStatus) {
    return Task.updateTask(taskId, { status: newStatus });
  },

  deleteTask(taskId) {
    Task.deleteTask(taskId);
  },

  updateTaskTitle(taskId, newTitle) {
    if (!newTitle.trim()) return false;
    Task.updateTask(taskId, { title: newTitle.trim() });
    return true;
  }
};