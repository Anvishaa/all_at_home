import { Route, Routes } from 'react-router-dom';
import Layout from './Layout';
import ProtectedRoute from './ProtectedRoute';
import Home from './Home';
import Login from './Login';
import Signup from './Signup';
import Directory from './Directory';
import ProfessionalPanel from './ProfessionalPanel';
import MyBookings from './MyBookings';
import AdminPanel from './AdminPanel';
import AdminBookings from './AdminBookings';

function NotFound() {
  return (
    <div className="card narrow">
      <h2>Page not found</h2>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/directory"
          element={
            <ProtectedRoute roles={['resident']}>
              <Directory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/work"
          element={
            <ProtectedRoute roles={['professional']}>
              <ProfessionalPanel />
              <MyBookings role="professional" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminPanel />
              <AdminBookings />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
