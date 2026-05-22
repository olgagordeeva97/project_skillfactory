import { getFromStorage } from "../utils";

export function authUser(login, password, appState) {
  const users = getFromStorage("users") || [];
  const foundUser = users.find(u => u.login === login && u.password === password);
  if (foundUser) {
    appState.set("user", foundUser);
    return true;
  }
  return false;
}