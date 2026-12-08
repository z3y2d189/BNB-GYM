import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import Membership from './pages/Membership';
import Trainers from './pages/Trainers';
import Contact from './pages/Contact';
import Store from './pages/Store';
import Checkout from './pages/Checkout';
import AuthPage from './pages/AuthPage';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AccountStatus from './pages/AccountStatus';
import Dashboard from './pages/Dashboard';
import TrainerDashboard from './pages/TrainerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AccountProfile from './pages/AccountProfile';
import NutritionProfile from './pages/NutritionProfile';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/membership" element={<Membership />} />
        <Route path="/trainers" element={<Trainers />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/store" element={<Store />} />
        <Route path="/checkout/:planId" element={<Checkout />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/account/pending" element={<AccountStatus status="pending" />} />
        <Route path="/account/rejected" element={<AccountStatus status="rejected" />} />
        <Route path="/account/suspended" element={<AccountStatus status="suspended" />} />
        <Route path="/account/profile" element={<ProtectedRoute><AccountProfile /></ProtectedRoute>} />
        <Route path="/nutrition" element={<ProtectedRoute roles={['member']}><NutritionProfile /></ProtectedRoute>} />
        <Route
          path="/dashboard"
          element={(
            <ProtectedRoute roles={['member']}>
              <Dashboard />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/trainer/dashboard"
          element={(
            <ProtectedRoute roles={['trainer']}>
              <TrainerDashboard />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/dashboard"
          element={(
            <ProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          )}
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
