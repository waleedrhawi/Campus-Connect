export const formatDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const spotsLeft = (e) => Math.max(0, e.capacity - e.registered);

export const formatTimestamp = (iso) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value.trim());
