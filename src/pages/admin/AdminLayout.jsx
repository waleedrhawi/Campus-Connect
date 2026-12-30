import { NavLink, Outlet } from "react-router-dom";

const tabs = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/events", label: "Events" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/messages", label: "Messages" },
];

export default function AdminLayout() {
  return (
    <section className="section container">
      <h1>Admin dashboard</h1>
      <nav className="pills" aria-label="Admin sections">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) => "pill" + (isActive ? " is-active" : "")}
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </section>
  );
}
