// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

// Components
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import InstituteDashboard from './pages/InstituteDashboard';
import CompanyDashboard from './pages/CompanyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/student/*"
                element={
                  <ProtectedRoute role="student">
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/institute/*"
                element={
                  <ProtectedRoute role="institute">
                    <InstituteDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/company/*"
                element={
                  <ProtectedRoute role="company">
                    <CompanyDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
          <ToastContainer position="bottom-right" />
        </div>
      </Router>
    </AuthProvider>
  );
}

// ✅ Protected Route Component
const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (user.role !== role) {
    return <Navigate to={`/${user.role}`} />;
  }

  return children;
};

// ✅ Home Component
const Home = () => {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={`/${user.role}`} />;
  }

  const institutions = [
    { id: 1, name: 'Limkokwing University', description: 'Creative technology university offering innovative programs' },
    { id: 2, name: 'National University of Lesotho', description: 'Premier public university with diverse academic programs' },
    { id: 3, name: 'Lerotholi Polytechnic', description: 'Technical and vocational education institution' },
    { id: 4, name: 'Center Of Accounts Studies', description: 'Specialized accounting and business education' },
    { id: 5, name: 'Roma College Of Nursing', description: 'Healthcare and nursing education programs' },
    { id: 6, name: 'Botho University', description: 'Private university with technology and business focus' },
  ];

  return (
    <div className="home-container">
      {/* Hero Section */}
      <div className="hero-section py-4">
        <div className="hero-content max-w-4xl mx-auto text-center px-4">
          <div className="hero-text">
            <h1 className="hero-title text-3xl md:text-4xl font-bold">Career Guidance Platform</h1>
            <p className="hero-description text-gray-700 mt-4 text-lg md:text-xl">
              Discover higher learning institutions in Lesotho, apply for courses, and connect with employment opportunities after graduation.
            </p>
          </div>
        </div>
      </div>

      {/* Institutions Grid Section */}
      <div className="institutions-section">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">
              Featured Institutions
            </h2>
            <p className="section-subtitle text-gray-600 text-lg">
              Explore educational opportunities and career pathways in Lesotho
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {institutions.map((institution) => (
              <div key={institution.id} className="institution-card">
                <div className="institution-icon">
                  <div className="icon-background">
                    <svg className="icon" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 14l9-5-9-5-9 5 9 5z" />
                      <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                    </svg>
                  </div>
                </div>
                <div className="institution-content">
                  <h3 className="institution-name">{institution.name}</h3>
                  <p className="institution-description">{institution.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ✅ Footer Component
const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-row">
          <div className="footer-brand">
            <span className="footer-title">Career Guidance Platform</span>
            <span className="footer-separator">•</span>
            <span className="footer-description">
              Connecting students with higher education institutions and career opportunities in Lesotho
            </span>
          </div>

          <div className="footer-social">
            <a href="#" className="social-link" aria-label="Facebook">
              <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd"/>
              </svg>
            </a>
            <a href="#" className="social-link" aria-label="Twitter">
              <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84"/>
              </svg>
            </a>
            <a href="#" className="social-link" aria-label="LinkedIn">
              <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" clipRule="evenodd"/>
              </svg>
            </a>
          </div>

          <div className="footer-legal">
            <span className="footer-copyright">© 2025 Career Guidance Platform</span>
            <span className="footer-separator">•</span>
            <a href="/privacy" className="legal-link">Privacy Policy</a>
            <span className="footer-separator">•</span>
            <a href="/terms" className="legal-link">Terms of Service</a>
            <span className="footer-separator">•</span>
            <a href="/cookies" className="legal-link">Cookie Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default App;