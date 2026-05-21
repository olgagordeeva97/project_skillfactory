import { BaseModel } from "./BaseModel";
import { getFromStorage, addToStorage } from "../utils";

export class User extends BaseModel {
  constructor(login, password, role = 'user') {   // добавляем role
    super();
    this.login = login;
    this.password = password;
    this.role = role;                             // сохраняем роль
    this.storageKey = "users";
  }

  get hasAccess() {
    let users = getFromStorage(this.storageKey);
    if (users.length == 0) return false;
    for (let user of users) {
      if (user.login == this.login && user.password == this.password)
        return true;
    }
    return false;
  }

  static save(user) {
    try {
      addToStorage(user, user.storageKey);
      return true;
    } catch (e) {
      throw new Error(e);
    }
  }

  static getAll() {
    return getFromStorage('users') || [];
  }

  static deleteById(userId) {
    let users = this.getAll();
    users = users.filter(u => u.id != userId);
    localStorage.setItem('users', JSON.stringify(users));

    return users;
  }
}
