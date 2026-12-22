import { ToastProvider } from './components/toast';
import { StoreProvider } from './lib/store';
import { UIProvider, useUI } from './lib/nav';
import { LocaleProvider } from './lib/locale';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CommandPalette } from './components/layout/CommandPalette';
import { OrderDrawer } from './components/orders/OrderDrawer';
import { CustomerDrawer } from './components/CustomerDrawer';
import { ProductModal } from './components/ProductModal';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductsPage } from './pages/ProductsPage';
import { CustomersPage } from './pages/CustomersPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';

function Shell() {
  const { page } = useUI();

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {page === 'dashboard' && <DashboardPage />}
          {page === 'orders' && <OrdersPage />}
          {page === 'products' && <ProductsPage />}
          {page === 'customers' && <CustomersPage />}
          {page === 'analytics' && <AnalyticsPage />}
          {page === 'settings' && <SettingsPage />}
        </main>
        <footer className="mx-auto w-full max-w-[1440px] px-4 py-6 text-xs text-ink-3 sm:px-6 lg:px-8">
          Maison Ocre · Console boutique · Données de démonstration
        </footer>
      </div>

      <CommandPalette />
      <OrderDrawer />
      <CustomerDrawer />
      <ProductModal />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <StoreProvider>
        <UIProvider>
          <LocaleProvider>
            <Shell />
          </LocaleProvider>
        </UIProvider>
      </StoreProvider>
    </ToastProvider>
  );
}
