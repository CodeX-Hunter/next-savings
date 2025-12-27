import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { PiggyBank, ShieldCheck, LogOut, History, Home, Menu, X } from 'lucide-react';

import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import Login from './pages/Login';
import Updates from './pages/Updates';

// Create a separate component for the main app content
function AppContent({ isAdmin, setIsAdmin }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAdmin(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const handleLogoClick = () => {
    navigate('/');
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      {/* Navbar */}
      <nav className="bg-gradient-to-r from-emerald-600 to-teal-600 text-purple-500 shadow-lg sticky top-0 z-50">
        <div className="px-3 py-2.5">
          <div className="flex justify-between items-center">
            {/* Logo/Brand - Clickable */}
            <button 
              onClick={handleLogoClick}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <div className="bg-white/20 p-1 rounded-lg">
                {/* <PiggyBank size={18} className="text-blue-600" /> */}
                <img className=' w-8' src="/next-savings-logo.svg" alt="Next Savings Logo" />
              </div>
              <div className="flex flex-col mx-auto">
                <p className="text-sm font-bold leading-tight ">Next Savings</p>
                <p className="text-gray-400 text-[10px] leading-tight">Finance 2026</p>
              </div>
            </button>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-3">
              <Link 
                to="/" 
                className="flex items-center gap-1 text-white/90 hover:text-white transition text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-white/10"
              >
                <Home size={14} />
                Overview
              </Link>
              
              <Link 
                to="/updates" 
                className="flex items-center gap-1 text-white/90 hover:text-white transition text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-white/10"
              >
                <History size={14} />
                History
              </Link>

              {isAdmin ? (
                <div className="flex items-center gap-2">
                  <Link 
                    to="/admin" 
                    className="flex items-center gap-1 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                  >
                    <ShieldCheck size={14} />
                    Admin
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-1 text-red-200 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition"
                    title="Logout"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <Link 
                  to="/login" 
                  className="flex items-center gap-1 bg-white text-emerald-600 hover:bg-emerald-50 px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  <ShieldCheck size={14} />
                  Login
                </Link>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-lg hover:bg-white/10 transition"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-3 pb-1 border-t border-white/20 pt-3 animate-in fade-in">
              <div className="flex flex-col gap-1">
                <Link 
                  to="/" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-white/90 hover:text-white transition font-medium px-3 py-2 rounded-lg hover:bg-white/10 text-sm"
                >
                  <Home size={16} />
                  Overview
                </Link>
                
                <Link 
                  to="/updates" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-white/90 hover:text-white transition font-medium px-3 py-2 rounded-lg hover:bg-white/10 text-sm"
                >
                  <History size={16} />
                  History
                </Link>

                {isAdmin ? (
                  <>
                    <Link 
                      to="/admin" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                    >
                      <ShieldCheck size={16} />
                      Admin Panel
                    </Link>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-2 text-red-200 hover:text-white hover:bg-white/10 px-3 py-2 rounded-lg transition text-left text-sm"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </>
                ) : (
                  <Link 
                    to="/login" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 bg-white text-emerald-600 hover:bg-emerald-50 px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    <ShieldCheck size={16} />
                    Admin Login
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Page Content */}
      <main className="px-3 py-3">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/updates" element={<Updates />} />
          <Route path="/login" element={<Login setIsAdmin={setIsAdmin} />} />
          <Route path="/admin" element={isAdmin ? <AdminPanel /> : <Navigate to="/login" />} />
        </Routes>
      </main>

      {/* Footer - Mobile Optimized */}
      <footer className="mt-6 px-3 py-4 border-t border-gray-200 bg-white">
        <div className="text-center text-gray-600 text-xs">
          <p className="font-medium">© 2024 Next Savings</p>
          <p className="text-gray-400 mt-0.5 text-[10px]">Secure financial tracking platform</p>
          <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
              System Active
            </span>
            <span>v1.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Main App component
function App() {
  const [isAdmin, setIsAdmin] = useState(() => {
    // Check localStorage on initial render
    return !!localStorage.getItem('token');
  });

  return (
    <Router>
      <Toaster 
        position="top-center"
        toastOptions={{ 
          duration: 3000,
          style: {
            background: '#fff',
            color: '#374151',
            borderRadius: '10px',
            border: '1px solid #e5e7eb',
            padding: '10px 14px',
            fontSize: '13px',
            fontWeight: '500',
          }
        }} 
      />
      <AppContent isAdmin={isAdmin} setIsAdmin={setIsAdmin} />
    </Router>
  );
}

export default App;