import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';

// Each page is its own small chunk: the first visit downloads only what the
// user needs, which matters on slow and expensive mobile connections.
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const FindDoctors = lazy(() => import('./pages/FindDoctors'));
const BookAppointment = lazy(() => import('./pages/BookAppointment'));
const MyAppointments = lazy(() => import('./pages/MyAppointments'));
const DoctorAvailability = lazy(() => import('./pages/DoctorAvailability'));
const Reports = lazy(() => import('./pages/Reports'));
const Prescriptions = lazy(() => import('./pages/Prescriptions'));
const WritePrescription = lazy(() => import('./pages/WritePrescription'));
const VideoRoom = lazy(() => import('./pages/VideoRoom'));
const SymptomChecker = lazy(() => import('./pages/SymptomChecker'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Help = lazy(() => import('./pages/Help'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

        {/* Doctors, availability and appointment booking */}
        <Route path="doctors" element={<FindDoctors />} />
        <Route path="doctors/:doctorId/book" element={<ProtectedRoute roles={['patient']}><BookAppointment /></ProtectedRoute>} />
        <Route path="appointments" element={<ProtectedRoute roles={['patient', 'doctor']}><MyAppointments /></ProtectedRoute>} />
        <Route path="doctor/availability" element={<ProtectedRoute roles={['doctor']}><DoctorAvailability /></ProtectedRoute>} />

        {/* Video rooms, reports and digital prescriptions */}
        <Route path="appointments/:appointmentId/video" element={<ProtectedRoute roles={['patient', 'doctor']}><VideoRoom /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute roles={['patient', 'doctor']}><Reports /></ProtectedRoute>} />
        <Route path="prescriptions" element={<ProtectedRoute roles={['patient', 'doctor']}><Prescriptions /></ProtectedRoute>} />
        <Route path="prescriptions/new" element={<ProtectedRoute roles={['doctor']}><WritePrescription /></ProtectedRoute>} />
        <Route path="prescriptions/:id/edit" element={<ProtectedRoute roles={['doctor']}><WritePrescription /></ProtectedRoute>} />

        {/* Public symptom checker, admin console and help centre */}
        <Route path="symptom-checker" element={<SymptomChecker />} />
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
        <Route path="help" element={<Help />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
