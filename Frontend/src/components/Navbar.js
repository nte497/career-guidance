// src/components/Navbar.js
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  const handleDashboard = () => {
    if (user) {
      navigate(`/${user.role}`);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        {/* Logo/Brand */}
        <Link 
          to="/" 
          className="navbar-brand"
        >
          Career Platform
        </Link>

        {/* Navigation Links */}
        <div className="navbar-nav">
          <Link 
            to="/" 
            className="navbar-link"
          >
            Home
          </Link>
          
          {!user ? (
            <>
              <Link 
                to="/login" 
                className="navbar-link"
              >
                Login
              </Link>
              
              <Link 
                to="/register" 
                className="navbar-link"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              <button
                onClick={handleDashboard}
                className="btn-nav"
              >
                My Dashboard
              </button>
              
              <span className="navbar-welcome">
                Welcome, {user.name}
              </span>
              
              <button
                onClick={handleLogout}
                className="btn-nav"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;