import { BaseModel } from "./BaseModel";
import { addToStorage, getFromStorage, updateStorage } from "../utils";

export class Task extends BaseModel {
  constructor(title, status, userId) {
    super();
    this.title = title;
    this.status = status;
    this.userId = userId;
    this.storageKey = "tasks";
  }

  static getAllTasks() {
    return getFromStorage("tasks") || [];
  }

  static getTasksByUser(userId) {
    const all = Task.getAllTasks();
    return all.filter(task => task.userId === userId);
  }

  static addTask(title, status, userId) {
    const newTask = new Task(title, status, userId);
    addToStorage(newTask, "tasks");
    return newTask;
  }

  static updateTask(taskId, updatedFields) {
    const tasks = Task.getAllTasks();
    const index = tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updatedFields };
      updateStorage("tasks", tasks);
      return tasks[index];
    }
    return null;
  }

  static deleteTask(taskId) {
    const tasks = Task.getAllTasks();
    const filtered = tasks.filter(t => t.id !== taskId);
    updateStorage("tasks", filtered);
  }
}