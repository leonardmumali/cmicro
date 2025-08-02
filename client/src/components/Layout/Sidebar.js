import React from "react";
import { Nav, Navbar } from "react-bootstrap";
import { NavLink } from "react-router-dom";
import {
  FaHome,
  FaUsers,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaCreditCard,
  FaExchangeAlt,
  FaUser,
  FaTimes,
  FaComments,
  FaVideo,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";

const Sidebar = ({ isOpen, onToggle }) => {
  const { user, isAdmin, isLoanOfficer, isGroupLeader, isMember } = useAuth();

  const getNavItems = () => {
    const items = [
      {
        path: "/dashboard",
        icon: <FaHome />,
        label: "Dashboard",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/groups",
        icon: <FaUsers />,
        label: "Groups",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/meetings",
        icon: <FaCalendarAlt />,
        label: "Meetings",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/loans",
        icon: <FaMoneyBillWave />,
        label: "Loans",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/accounts",
        icon: <FaCreditCard />,
        label: "Accounts",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/transactions",
        icon: <FaExchangeAlt />,
        label: "Transactions",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/chat",
        icon: <FaComments />,
        label: "Live Chat",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/video-conference",
        icon: <FaVideo />,
        label: "Video Conference",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
      {
        path: "/profile",
        icon: <FaUser />,
        label: "Profile",
        roles: ["admin", "loan_officer", "group_leader", "member"],
      },
    ];

    // Add admin-only items
    if (isAdmin) {
      items.push({
        path: "/users",
        icon: <FaUsers />,
        label: "Users",
        roles: ["admin"],
      });
    }

    return items.filter((item) => item.roles.includes(user?.role));
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="d-lg-none position-fixed w-100 h-100 bg-dark bg-opacity-50"
          style={{ zIndex: 1040, top: 0, left: 0 }}
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div
        className={`sidebar position-fixed d-flex flex-column flex-shrink-0 p-3 ${
          isOpen ? "show" : ""
        }`}
        style={{
          width: "280px",
          zIndex: 1050,
          top: 0,
          left: 0,
          height: "100vh",
        }}
      >
        {/* Header */}
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div className="d-flex align-items-center">
            <div
              className="bg-white rounded-circle d-flex align-items-center justify-content-center me-3"
              style={{ width: "40px", height: "40px" }}
            >
              <FaHome size={20} className="text-primary" />
            </div>
            <div>
              <h6 className="mb-0 text-white fw-bold">Micro-Finance</h6>
              <small className="text-white-50">Banking System</small>
            </div>
          </div>
          <button
            className="btn btn-link text-white d-lg-none p-0"
            onClick={onToggle}
          >
            <FaTimes size={20} />
          </button>
        </div>

        {/* User Info */}
        <div className="mb-4 p-3 bg-white bg-opacity-10 rounded">
          <div className="d-flex align-items-center">
            <div
              className="bg-white rounded-circle d-flex align-items-center justify-content-center me-3"
              style={{ width: "48px", height: "48px" }}
            >
              <FaUser size={20} className="text-primary" />
            </div>
            <div>
              <h6 className="mb-0 text-white">
                {user?.firstName} {user?.lastName}
              </h6>
              <small className="text-white-50 capitalize">
                {user?.role?.replace("_", " ")}
              </small>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <Nav className="flex-column">
          {getNavItems().map((item, index) => (
            <NavLink
              key={index}
              to={item.path}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center ${isActive ? "active" : ""}`
              }
              onClick={() => {
                // Close sidebar on mobile after navigation
                if (window.innerWidth < 992) {
                  onToggle();
                }
              }}
            >
              {item.icon}
              <span className="ms-3">{item.label}</span>
            </NavLink>
          ))}
        </Nav>

        {/* Footer */}
        <div className="mt-auto">
          <div className="text-center text-white-50">
            <small>© 2024 Micro-Finance Banking</small>
          </div>
        </div>
      </div>

      {/* Spacer for desktop */}
      <div className="d-none d-lg-block" style={{ width: "280px" }} />
    </>
  );
};

export default Sidebar;
