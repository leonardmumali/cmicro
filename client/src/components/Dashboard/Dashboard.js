import React, { useState, useEffect } from "react";
import { Row, Col, Card, Button, Badge, ProgressBar } from "react-bootstrap";
import {
  FaUsers,
  FaMoneyBillWave,
  FaCreditCard,
  FaCalendarAlt,
  FaChartLine,
  FaPlus,
  FaEye,
  FaArrowUp,
  FaArrowDown,
  FaComments,
  FaBell,
  FaVideo,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../utils/api";
import "./Dashboard.css";

const Dashboard = () => {
  const { user, isAdmin, isLoanOfficer, isMember } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get("/api/dashboard/overview");
      setOverview(response.data.overview);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getDashboardCards = () => {
    if (isAdmin) {
      return [
        {
          title: "Total Users",
          value: overview?.totalUsers || 0,
          icon: <FaUsers />,
          color: "primary",
          link: "/users",
          trend: "+12%",
          trendUp: true,
        },
        {
          title: "Total Groups",
          value: overview?.totalGroups || 0,
          icon: <FaUsers />,
          color: "success",
          link: "/groups",
          trend: "+8%",
          trendUp: true,
        },
        {
          title: "Active Loans",
          value: overview?.activeLoans || 0,
          icon: <FaMoneyBillWave />,
          color: "warning",
          link: "/loans",
          trend: "+15%",
          trendUp: true,
        },
        {
          title: "Total Accounts",
          value: overview?.totalAccounts || 0,
          icon: <FaCreditCard />,
          color: "info",
          link: "/accounts",
          trend: "+5%",
          trendUp: true,
        },
      ];
    } else if (isLoanOfficer) {
      return [
        {
          title: "My Groups",
          value: overview?.myGroups || 0,
          icon: <FaUsers />,
          color: "primary",
          link: "/groups",
          trend: "+3%",
          trendUp: true,
        },
        {
          title: "My Loans",
          value: overview?.myLoans || 0,
          icon: <FaMoneyBillWave />,
          color: "success",
          link: "/loans",
          trend: "+10%",
          trendUp: true,
        },
        {
          title: "Pending Loans",
          value: overview?.pendingLoans || 0,
          icon: <FaCalendarAlt />,
          color: "warning",
          link: "/loans",
          trend: "-2%",
          trendUp: false,
        },
        {
          title: "Total Amount",
          value: `KES ${(overview?.totalLoanAmount || 0).toLocaleString()}`,
          icon: <FaChartLine />,
          color: "info",
          link: "/loans",
          trend: "+18%",
          trendUp: true,
        },
      ];
    } else {
      return [
        {
          title: "My Accounts",
          value: overview?.myAccounts || 0,
          icon: <FaCreditCard />,
          color: "primary",
          link: "/accounts",
          trend: "+7%",
          trendUp: true,
        },
        {
          title: "Total Balance",
          value: `KES ${(overview?.totalBalance || 0).toLocaleString()}`,
          icon: <FaMoneyBillWave />,
          color: "success",
          link: "/accounts",
          trend: "+12%",
          trendUp: true,
        },
        {
          title: "My Loans",
          value: overview?.myLoans || 0,
          icon: <FaMoneyBillWave />,
          color: "warning",
          link: "/loans",
          trend: "-5%",
          trendUp: false,
        },
        {
          title: "My Groups",
          value: overview?.myGroups || 0,
          icon: <FaUsers />,
          color: "info",
          link: "/groups",
          trend: "+2%",
          trendUp: true,
        },
      ];
    }
  };

  const getQuickActions = () => {
    const actions = [];

    if (isAdmin || isLoanOfficer) {
      actions.push(
        {
          title: "Create Group",
          icon: <FaPlus />,
          link: "/groups/create",
          color: "primary",
          description: "Create a new group",
        },
        {
          title: "View Loans",
          icon: <FaEye />,
          link: "/loans",
          color: "success",
          description: "Manage loan applications",
        }
      );
    }

    if (isMember) {
      actions.push(
        {
          title: "Apply for Loan",
          icon: <FaPlus />,
          link: "/loans/apply",
          color: "primary",
          description: "Submit loan application",
        },
        {
          title: "View Accounts",
          icon: <FaEye />,
          link: "/accounts",
          color: "success",
          description: "Check your accounts",
        }
      );
    }

    actions.push(
      {
        title: "Live Chat",
        icon: <FaComments />,
        link: "/chat",
        color: "info",
        description: "Chat with members",
      },
      {
        title: "Video Conference",
        icon: <FaVideo />,
        link: "/video-conference",
        color: "warning",
        description: "Start a video meeting",
      },
      {
        title: "Notifications",
        icon: <FaBell />,
        link: "#",
        color: "warning",
        description: "View notifications",
      }
    );

    return actions;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Welcome Section */}
      <div className="welcome-section mb-4">
        <Row className="align-items-center">
          <Col>
            <h2 className="fw-bold text-dark mb-2">
              Welcome back, {user?.firstName}! 👋
            </h2>
            <p className="text-muted mb-0">
              Here's what's happening with your{" "}
              {isAdmin ? "banking system" : "account"} today.
            </p>
          </Col>
          <Col xs="auto">
            <Badge bg="success" className="fs-6 px-3 py-2">
              <FaBell className="me-2" />
              {overview?.notifications || 0} New Notifications
            </Badge>
          </Col>
        </Row>
      </div>

      {/* Overview Cards */}
      <Row className="mb-4">
        {getDashboardCards().map((card, index) => (
          <Col key={index} lg={3} md={6} className="mb-3">
            <Card className="dashboard-card h-100 border-0 shadow-sm">
              <Card.Body className="p-4">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div
                    className={`card-icon bg-${card.color} rounded-circle p-3`}
                  >
                    {card.icon}
                  </div>
                  <div className="text-end">
                    <small
                      className={`text-${
                        card.trendUp ? "success" : "danger"
                      } d-flex align-items-center`}
                    >
                      {card.trendUp ? (
                        <FaArrowUp size={12} />
                      ) : (
                        <FaArrowDown size={12} />
                      )}
                      <span className="ms-1">{card.trend}</span>
                    </small>
                  </div>
                </div>
                <h3 className="fw-bold mb-1">{card.value}</h3>
                <p className="text-muted mb-0">{card.title}</p>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Quick Actions */}
      <Row className="mb-4">
        <Col>
          <Card className="dashboard-card border-0 shadow-sm">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-4">
                <FaPlus className="me-2 text-primary" />
                Quick Actions
              </h5>
              <Row>
                {getQuickActions().map((action, index) => (
                  <Col key={index} lg={3} md={4} sm={6} className="mb-3">
                    <Button
                      variant={action.color}
                      className="w-100 h-100 d-flex flex-column align-items-center justify-content-center p-4"
                      href={action.link}
                      style={{ minHeight: "120px" }}
                    >
                      <div className="mb-3">{action.icon}</div>
                      <h6 className="mb-2">{action.title}</h6>
                      <small className="text-center opacity-75">
                        {action.description}
                      </small>
                    </Button>
                  </Col>
                ))}
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Recent Activity & Stats */}
      <Row>
        {/* Recent Transactions */}
        <Col lg={8} className="mb-4">
          <Card className="dashboard-card border-0 shadow-sm">
            <Card.Body className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-4">
                <h5 className="fw-bold mb-0">Recent Transactions</h5>
                <Button
                  variant="outline-primary"
                  size="sm"
                  href="/transactions"
                >
                  View All
                </Button>
              </div>
              {overview?.recentTransactions &&
              overview.recentTransactions.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Transaction</th>
                        <th>Account</th>
                        <th>Amount</th>
                        <th>Type</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentTransactions
                        .slice(0, 5)
                        .map((transaction, index) => (
                          <tr key={index}>
                            <td>
                              <strong>{transaction.transaction_number}</strong>
                            </td>
                            <td>{transaction.account_name}</td>
                            <td>
                              <span
                                className={`fw-bold ${
                                  transaction.type === "deposit" ||
                                  transaction.type === "savings"
                                    ? "text-success"
                                    : "text-danger"
                                }`}
                              >
                                {transaction.type === "deposit" ||
                                transaction.type === "savings"
                                  ? "+"
                                  : "-"}
                                KES {transaction.amount.toLocaleString()}
                              </span>
                            </td>
                            <td>
                              <Badge
                                bg={
                                  transaction.type === "deposit" ||
                                  transaction.type === "savings"
                                    ? "success"
                                    : transaction.type === "withdrawal"
                                    ? "danger"
                                    : "info"
                                }
                              >
                                {transaction.type}
                              </Badge>
                            </td>
                            <td>
                              {new Date(
                                transaction.created_at
                              ).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <FaCreditCard size={48} className="mb-3" />
                  <h6>No recent transactions</h6>
                  <p>Your transaction history will appear here</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Stats & Progress */}
        <Col lg={4} className="mb-4">
          <Card className="dashboard-card border-0 shadow-sm">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-4">Account Summary</h5>

              {isMember && (
                <>
                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Total Balance</span>
                      <span className="fw-bold text-success">
                        KES {(overview?.totalBalance || 0).toLocaleString()}
                      </span>
                    </div>
                    <ProgressBar variant="success" now={75} className="mb-3" />
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Loan Balance</span>
                      <span className="fw-bold text-warning">
                        KES {(overview?.totalRemaining || 0).toLocaleString()}
                      </span>
                    </div>
                    <ProgressBar variant="warning" now={45} className="mb-3" />
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Savings Goal</span>
                      <span className="fw-bold text-info">
                        KES {(overview?.savingsGoal || 0).toLocaleString()}
                      </span>
                    </div>
                    <ProgressBar variant="info" now={60} className="mb-3" />
                  </div>
                </>
              )}

              <div className="text-center">
                <Button variant="primary" href="/chat" className="w-100">
                  <FaComments className="me-2" />
                  Start Chatting
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
