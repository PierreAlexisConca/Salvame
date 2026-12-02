import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Users,
  FlaskConical,
  ClipboardList,
  Package,
  Home,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  LogIn,
  ShoppingCart,
  LayoutDashboard,
  BarChart3,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/authContext';

interface NavLinkItem {
  name: string;
  path: string;
  icon: LucideIcon;
}

// Módulos operativos principales (en una sola fila, sin duplicidades)
const operationalLinks: NavLinkItem[] = [
  { name: 'Inicio', path: '/', icon: Home },
  { name: 'Agroquímicos', path: '/agrochemicals', icon: FlaskConical },
  { name: 'Aplicaciones', path: '/applications', icon: ClipboardList },
  { name: 'Productos', path: '/products', icon: Package },
  { name: 'Clientes', path: '/clients', icon: Users },
  { name: 'Pedidos', path: '/orders', icon: ShoppingCart },
];

// Opciones del menú desplegable Dashboards
const dashboardDropdownItems: NavLinkItem[] = [
  { name: 'Dashboard General', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Dashboard Agroquímicos', path: '/dashboard/agrochemicals', icon: BarChart3 },
  { name: 'Dashboard Clientes', path: '/dashboard/clients', icon: Users },
  { name: 'Dashboard Productos', path: '/dashboard/products', icon: Package },
];

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isActive = (path: string) => location.pathname === path;
  const isDashboardActive = location.pathname.startsWith('/dashboard');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Cierra el dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDashboardOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Cierra menús con la tecla Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (dashboardOpen) {
          setDashboardOpen(false);
        }
        if (mobileMenuOpen) {
          event.preventDefault();
          setMobileMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dashboardOpen, mobileMenuOpen]);

  // Manejo de hover suave para el dropdown de Dashboards
  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setDashboardOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setDashboardOpen(false);
    }, 150);
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* 1. Izquierda: Logo y nombre */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-900/30 group-hover:scale-105 transition-transform duration-200">
              <Sprout className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-base font-bold bg-gradient-to-r from-emerald-400 to-teal-200 bg-clip-text text-transparent">
                AVSA Agro
              </span>
              <span className="block text-[9px] text-slate-400 font-mono tracking-wider uppercase">
                Sistema de Control
              </span>
            </div>
          </Link>

          {/* 2 y 3. Centro: Módulos operativos + Menú desplegable Dashboards */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Navegación principal">
            {operationalLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm shadow-emerald-950'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {link.name}
                </Link>
              );
            })}

            {/* Menú desplegable "Dashboards ▾" */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                onClick={() => setDashboardOpen((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    setDashboardOpen((prev) => !prev);
                  }
                }}
                aria-haspopup="true"
                aria-expanded={dashboardOpen}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  isDashboardActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm shadow-emerald-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <LayoutDashboard className={`w-4 h-4 ${isDashboardActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>Dashboards</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    dashboardOpen ? 'rotate-180 text-emerald-400' : 'text-slate-400'
                  }`}
                />
              </button>

              {dashboardOpen && (
                <div
                  role="menu"
                  aria-orientation="vertical"
                  className="absolute left-0 mt-1.5 w-60 rounded-xl bg-slate-900 border border-slate-800 shadow-xl shadow-slate-950/60 py-1.5 z-50 animate-fade-in focus:outline-none"
                >
                  <div className="px-3 py-1.5 text-[10px] uppercase font-mono font-semibold tracking-wider text-slate-500 border-b border-slate-800/80 mb-1">
                    Vistas Analíticas
                  </div>
                  {dashboardDropdownItems.map((item) => {
                    const ItemIcon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        role="menuitem"
                        onClick={() => setDashboardOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg mx-1.5 transition-colors ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/20'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                        }`}
                      >
                        <ItemIcon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* 4. Derecha: Información del usuario / rol */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="font-medium text-slate-200">{user.name}</span>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión del usuario actual"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm shadow-emerald-950 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sesión
              </Link>
            )}
          </div>

          {/* Botón hamburguesa móvil */}
          <div className="lg:hidden">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-menu"
          aria-label="Navegación móvil"
          className="lg:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-4 space-y-1 max-h-[calc(100vh-4rem)] overflow-y-auto"
        >
          <div className="px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-slate-500">
            Módulos Operativos
          </div>
          {operationalLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? 'bg-emerald-500/10 text-emerald-400 font-semibold' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {link.name}
              </Link>
            );
          })}

          <div className="pt-2 px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-slate-500 border-t border-slate-800/80">
            Dashboards Analíticos
          </div>
          {dashboardDropdownItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? 'bg-emerald-500/10 text-emerald-400 font-semibold' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}

          <div className="pt-3 border-t border-slate-800">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300 font-medium">{user.name}</span>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center gap-1.5 text-xs text-rose-400 hover:underline"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Cerrar Sesión
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sesión
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
