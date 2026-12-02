import { useState, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from '../shared/components/Navbar';
import { Toast } from '../shared/components/Toast';
import type { ToastNotification } from '../shared/types/toast';
import HomePage from '../features/home/pages/HomePage';
import ClientPage from '../features/clients/pages/ClientPage';
import AgrochemicalPage from '../features/agrochemicals/pages/AgrochemicalPage';
import ApplicationPage from '../features/applications/pages/ApplicationPage';
import ProductPage from '../features/products/pages/ProductPage';
import OrdersPage from '../features/orders/pages/OrdersPage';
import AgrochemicalsDashboardPage from '../features/analytics/pages/AgrochemicalsDashboardPage';
import GeneralDashboardPage from '../features/analytics/pages/GeneralDashboardPage';
import LoginPage from '../features/auth/pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from '../shared/components/ProtectedRoute';
import { AuthProvider } from './providers/AuthProvider';

export function App() {
  const [accessDeniedToast, setAccessDeniedToast] = useState<ToastNotification | null>(null);

  useEffect(() => {
    const handleAccessDenied = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string; path?: string }>;
      const message =
        customEvent.detail?.message ||
        'Acceso denegado: no dispone de permisos suficientes para este recurso.';
      setAccessDeniedToast({
        type: 'error',
        message,
      });
    };

    window.addEventListener('avsa-access-denied', handleAccessDenied);
    return () => {
      window.removeEventListener('avsa-access-denied', handleAccessDenied);
    };
  }, []);

  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
        <Toast
          notification={accessDeniedToast}
          onClose={() => setAccessDeniedToast(null)}
        />
        <Navbar />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomePage />} />
            <Route
              path="/clients"
              element={
                <ProtectedRoute>
                  <ClientPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agrochemicals"
              element={
                <ProtectedRoute>
                  <AgrochemicalPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applications"
              element={
                <ProtectedRoute>
                  <ApplicationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <ProductPage />
                </ProtectedRoute>
              }
            />
            <Route path="/productos" element={<Navigate to="/products" replace />} />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/agrochemicals"
              element={
                <ProtectedRoute>
                  <AgrochemicalsDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/agroquimicos"
              element={<Navigate to="/dashboard/agrochemicals" replace />}
            />
            <Route
              path="/dashboard/clients"
              element={
                <ProtectedRoute>
                  <GeneralDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/clientes"
              element={<Navigate to="/dashboard/clients" replace />}
            />
            <Route
              path="/dashboard/products"
              element={
                <ProtectedRoute>
                  <GeneralDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/productos"
              element={<Navigate to="/dashboard/products" replace />}
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <GeneralDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>© 2026 AVSA Agroquímicos. Sistema Fitosanitario Reactivo.</span>
            <span className="font-mono text-slate-600">API configurada por entorno</span>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}

export default App;
