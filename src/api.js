const BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "campusconnect.token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token
    ? localStorage.setItem(TOKEN_KEY, token)
    : localStorage.removeItem(TOKEN_KEY);

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

async function request(path, { method = "GET", body } = {}) {
  const token = getToken();
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Please try again in a moment.");
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onSessionExpired();
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  if (data === null) throw new Error("Unexpected response from the server.");
  return data;
}

const get = (path) => request(path);
const post = (path, body) => request(path, { method: "POST", body });
const put = (path, body) => request(path, { method: "PUT", body });
const patch = (path, body) => request(path, { method: "PATCH", body });
const del = (path) => request(path, { method: "DELETE" });
const id = encodeURIComponent;

export const signup = (values) => post("/auth/signup", values);
export const login = (values) => post("/auth/login", values);
export const getMe = () => get("/auth/me");
export const updateMe = (values) => patch("/auth/me", values);

export const getEvents = () => get("/events");
export const getEvent = (eventId) => get(`/events/${id(eventId)}`);
export const getCategories = () => get("/categories");
export const sendContact = (values) => post("/contact", values);

export const registerForEvent = (eventId) => post("/registrations", { eventId });
export const getMyRegistrations = () => get("/registrations/mine");
export const cancelRegistration = (regId) => del(`/registrations/${id(regId)}`);

export const getStats = () => get("/admin/stats");
export const getAllEvents = () => get("/admin/events");
export const createEvent = (values) => post("/events", values);
export const updateEvent = (eventId, values) =>
  put(`/events/${id(eventId)}`, values);
export const deleteEvent = (eventId) => del(`/events/${id(eventId)}`);
export const getAttendees = (eventId) =>
  get(`/events/${id(eventId)}/registrations`);
export const setCheckedIn = (regId, checkedIn) =>
  patch(`/registrations/${id(regId)}`, { checkedIn });
export const getUsers = () => get("/admin/users");
export const setUserRole = (userId, role) =>
  patch(`/admin/users/${id(userId)}`, { role });
export const deleteUser = (userId) => del(`/admin/users/${id(userId)}`);
export const getMessages = () => get("/admin/messages");
export const setMessageRead = (messageId, isRead) =>
  patch(`/admin/messages/${id(messageId)}`, { isRead });
export const deleteMessage = (messageId) =>
  del(`/admin/messages/${id(messageId)}`);
