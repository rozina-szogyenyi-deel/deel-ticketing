import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard',    label: 'Dashboard',          icon: '◉' },
  { to: '/requests',     label: 'Requests',            icon: '☰' },
  { to: '/approvals',    label: 'Pending Approvals',   icon: '✓' },
  { to: '/form-builder', label: 'Form Builder',        icon: '⊞', adminOnly: true },
];

export default function Layout() {
  const { user, allUsers, switchUser } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 bg-gray-900 flex flex-col">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-gray-700">
          <span className="text-white font-bold text-lg tracking-tight">Deel Ticketing</span>
          <p className="text-gray-400 text-xs mt-0.5">HR Request Management</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'hr_admin').map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-deel-blue text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User switcher (dev only) */}
        <div className="px-3 py-4 border-t border-gray-700">
          <p className="text-xs text-gray-500 mb-2 px-1">Active User (dev)</p>
          <select
            value={user?.id ?? ''}
            onChange={(e) => switchUser(e.target.value)}
            className="w-full bg-gray-800 text-gray-300 text-xs rounded-lg px-3 py-2 border border-gray-600 focus:outline-none"
          >
            {allUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
          <div />
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/requests/new')}
              className="btn-primary text-xs"
            >
              + New Request
            </button>
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-deel-blue text-white text-xs font-bold flex items-center justify-center">
                  {user.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <span className="text-sm text-gray-700">{user.name}</span>
              </div>
            )}
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
