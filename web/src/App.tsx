import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RequestList from './pages/RequestList';
import NewRequest from './pages/NewRequest';
import RequestDetail from './pages/RequestDetail';
import ApprovalDashboard from './pages/ApprovalDashboard';
import FormBuilder from './pages/FormBuilder';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="requests" element={<RequestList />} />
            <Route path="requests/new" element={<NewRequest />} />
            <Route path="requests/:id" element={<RequestDetail />} />
            <Route path="approvals" element={<ApprovalDashboard />} />
            <Route path="form-builder" element={<FormBuilder />} />
            <Route path="form-builder/:id" element={<FormBuilder />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
