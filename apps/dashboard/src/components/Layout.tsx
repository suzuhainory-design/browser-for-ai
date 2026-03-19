import { Outlet, NavLink } from 'react-router-dom';

export default function Layout() {
  const navItems = [
    { to: '/tasks', label: 'Tasks' },
    { to: '/approvals', label: 'Approvals' },
    { to: '/logs', label: 'Audit Log' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-mimo-dark text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <h1 className="text-xl font-bold tracking-tight">Mimo</h1>
              <nav className="flex space-x-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-xs text-white/50">V0.1 Prototype</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      <footer className="bg-gray-100 border-t py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-gray-500">
          Mimo AI Browser Runtime V0.1
        </div>
      </footer>
    </div>
  );
}
