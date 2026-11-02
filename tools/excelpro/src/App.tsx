import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '@shared/auth/useAuth';
import { useSubscription } from '@shared/subscriptions/useSubscription';
import { LoadingScreen } from './components/LoadingScreen';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ToolsPage } from './pages/ToolsPage';
import { ToolDetailPage } from './pages/ToolDetailPage';
import { ProcessPage } from './pages/ProcessPage';
import { PricingPage } from './pages/PricingPage';
import { AccountPage } from './pages/AccountPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  const { user, loading: authLoading, checkAuth } = useAuth();
  const { subscription, loading: subLoading, checkSubscription } = useSubscription();
  const location = useLocation();
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      await checkAuth();
      if (user) {
        await checkSubscription();
      }
      setInitialLoad(false);
    };
    initialize();
  }, [checkAuth, checkSubscription, user]);

  if (initialLoad || authLoading || (user && subLoading)) {
    return <LoadingScreen />;
  }

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Layout />}>
          {/* Public Routes */}
          <Route index element={<HomePage />} />
          <Route path="tools" element={<ToolsPage />} />
          <Route path="tools/:category" element={<ToolsPage />} />
          <Route path="tool/:toolId" element={<ToolDetailPage />} />
          <Route path="pricing" element={<PricingPage />} />
          
          {/* Protected Routes */}
          <Route 
            path="process/:toolId" 
            element={user ? <ProcessPage /> : <Navigate to="/login" state={{ from: location }} replace />}
          />
          <Route 
            path="account" 
            element={user ? <AccountPage /> : <Navigate to="/login" state={{ from: location }} replace />}
          />
          
          {/* Login */}
          <Route path="login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
          
          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export default App;
