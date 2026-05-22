export const getFromStorage = function (key) {
  return JSON.parse(localStorage.getItem(key) || "[]");
};

export const addToStorage = function (obj, key) {
  const storageData = getFromStorage(key);
  storageData.push(obj);
  localStorage.setItem(key, JSON.stringify(storageData));
};

export const updateStorage = function (key, newArray) {
  localStorage.setItem(key, JSON.stringify(newArray));
};

export const clearStorage = function (key) {
  localStorage.removeItem(key);
};

export const generateTestUser = function (User) {
  localStorage.clear();
  const admin = new User("admin", "admin123", "admin");
  User.save(admin);
  const regular = new User("user", "user123", "user");
  User.save(regular);
};

export const getCurrentUser = () => {
  const userJson = localStorage.getItem("currentUser");
  return userJson ? JSON.parse(userJson) : null;
};

export const setCurrentUser = (user) => {
  if (user) {
    localStorage.setItem("currentUser", JSON.stringify(user));
  } else {
    localStorage.removeItem("currentUser");
  }
};