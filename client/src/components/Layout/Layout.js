import React, { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Navbar, Nav, Container, Button, Dropdown } from "react-bootstrap";
import {
  FaHome,
  FaUsers,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaCreditCard,
  FaExchangeAlt,
  FaUser,
  FaCog,
  FaBars,
  FaBell,
  FaSignOutAlt,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useSocket } from "../../contexts/SocketContext";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { notifications } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/dashboard") return "Dashboard";
    if (path.startsWith("/groups")) return "Groups";
    if (path.startsWith("/meetings")) return "Meetings";
    if (path.startsWith("/loans")) return "Loans";
    if (path.startsWith("/accounts")) return "Accounts";
    if (path.startsWith("/transactions")) return "Transactions";
    if (path.startsWith("/profile")) return "Profile";
    if (path.startsWith("/users")) return "Users";
    return "Micro-Finance Banking";
  };

  return (
    <div className="d-flex">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column">
        {/* Header */}
        <Navbar
          bg="white"
          className="border-bottom shadow-sm px-3 py-2"
          expand="lg"
        >
          <Container fluid>
            <Button
              variant="link"
              className="d-lg-none p-0 me-3"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <FaBars size={20} />
            </Button>

            <Navbar.Brand className="fw-bold text-primary">
              {getPageTitle()}
            </Navbar.Brand>

            <Nav className="ms-auto">
              {/* Theme Toggle */}
              <div className="me-3 d-flex align-items-center">
                <ThemeToggle />
              </div>

              {/* Notifications */}
              <Dropdown className="me-3">
                <Dropdown.Toggle
                  variant="link"
                  className="text-decoration-none"
                >
                  <div className="position-relative">
                    <FaBell size={18} className="text-muted" />
                    {notifications.length > 0 && (
                      <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                        {notifications.length}
                      </span>
                    )}
                  </div>
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  {notifications.length === 0 ? (
                    <Dropdown.Item disabled>No new notifications</Dropdown.Item>
                  ) : (
                    notifications.slice(0, 5).map((notification, index) => (
                      <Dropdown.Item key={index}>
                        <div className="d-flex flex-column">
                          <small className="fw-bold">
                            {notification.title}
                          </small>
                          <small className="text-muted">
                            {notification.message}
                          </small>
                        </div>
                      </Dropdown.Item>
                    ))
                  )}
                </Dropdown.Menu>
              </Dropdown>

              {/* User Menu */}
              <Dropdown>
                <Dropdown.Toggle
                  variant="link"
                  className="text-decoration-none d-flex align-items-center"
                >
                  <div className="d-flex align-items-center">
                    <div
                      className="bg-primary rounded-circle d-flex align-items-center justify-content-center me-2"
                      style={{ width: "32px", height: "32px" }}
                    >
                      <FaUser size={14} className="text-white" />
                    </div>
                    <span className="d-none d-md-inline">
                      {user?.firstName} {user?.lastName}
                    </span>
                  </div>
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => navigate("/profile")}>
                    <FaUser className="me-2" />
                    Profile
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => navigate("/dashboard")}>
                    <FaHome className="me-2" />
                    Dashboard
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item onClick={handleLogout} className="text-danger">
                    <FaSignOutAlt className="me-2" />
                    Logout
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </Nav>
          </Container>
        </Navbar>

        {/* Content Area */}
        <main className="flex-grow-1 p-3">
          <div className="container-fluid">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
