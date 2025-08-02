import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";

// Layout Components
import Layout from "./components/Layout/Layout";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";

// Dashboard Components
import Dashboard from "./components/Dashboard/Dashboard";

// Group Components
import Groups from "./components/Groups/Groups";
import GroupDetails from "./components/Groups/GroupDetails";
import CreateGroup from "./components/Groups/CreateGroup";

// Meeting Components
import Meetings from "./components/Meetings/Meetings";
import MeetingDetails from "./components/Meetings/MeetingDetails";
import CreateMeeting from "./components/Meetings/CreateMeeting";

// Loan Components
import Loans from "./components/Loans/Loans";
import LoanDetails from "./components/Loans/LoanDetails";
import ApplyLoan from "./components/Loans/ApplyLoan";

// Account Components
import Accounts from "./components/Accounts/Accounts";
import AccountDetails from "./components/Accounts/AccountDetails";

// Transaction Components
import Transactions from "./components/Transactions/Transactions";

// Chat Components
import ChatInterface from "./components/Chat/ChatInterface";

// Video Conference Components
import VideoConference from "./components/VideoConference/VideoConference";

// User Components
import Profile from "./components/Profile/Profile";
import Users from "./components/Users/Users";

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  const { user } = useAuth();

  return (
    <div className="App">
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register />}
        />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Dashboard */}
          <Route path="dashboard" element={<Dashboard />} />

          {/* Groups */}
          <Route path="groups" element={<Groups />} />
          <Route path="groups/create" element={<CreateGroup />} />
          <Route path="groups/:id" element={<GroupDetails />} />

          {/* Meetings */}
          <Route path="meetings" element={<Meetings />} />
          <Route path="meetings/create" element={<CreateMeeting />} />
          <Route path="meetings/:id" element={<MeetingDetails />} />

          {/* Loans */}
          <Route path="loans" element={<Loans />} />
          <Route path="loans/apply" element={<ApplyLoan />} />
          <Route path="loans/:id" element={<LoanDetails />} />

          {/* Accounts */}
          <Route path="accounts" element={<Accounts />} />
          <Route path="accounts/:id" element={<AccountDetails />} />

          {/* Transactions */}
          <Route path="transactions" element={<Transactions />} />

          {/* Chat */}
          <Route path="chat" element={<ChatInterface />} />

          {/* Video Conference */}
          <Route path="video-conference" element={<VideoConference />} />

          {/* Profile */}
          <Route path="profile" element={<Profile />} />

          {/* Admin Routes */}
          <Route
            path="users"
            element={
              <ProtectedRoute allowedRoles={["admin", "loan_officer"]}>
                <Users />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </div>
  );
}

export default App;
