import { RouterProvider } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { router } from './routes/AppRoutes';

/*
 * Providers are scoped by area: storefront providers (settings, customer auth,
 * cart) live in MainLayout; the admin auth provider lives in AdminRoot. The two
 * sessions never share state or tokens.
 */
export default function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
