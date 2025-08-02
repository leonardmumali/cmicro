import React from "react";
import { Card, Row, Col, Badge, Button } from "react-bootstrap";
import {
  FaUsers,
  FaPlus,
  FaSearch,
  FaFilter,
  FaUserEdit,
} from "react-icons/fa";

const Users = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaUsers className="me-2" />
          User Management
        </h2>
        <div>
          <Button variant="outline-primary" className="me-2">
            <FaSearch className="me-1" />
            Search
          </Button>
          <Button variant="outline-secondary" className="me-2">
            <FaFilter className="me-1" />
            Filter
          </Button>
          <Button variant="success" className="me-2">
            <FaPlus className="me-1" />
            Add User
          </Button>
          <Badge bg="info" className="fs-6">
            Coming Soon
          </Badge>
        </div>
      </div>

      <Row>
        <Col lg={9}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">User Directory</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaUsers size={64} className="text-muted mb-3" />
                <h4 className="text-muted">User Management</h4>
                <p className="text-muted">
                  This page will allow administrators and loan officers to
                  manage users with features including:
                </p>
                <ul className="text-muted text-start">
                  <li>User listing and search</li>
                  <li>Role assignment and management</li>
                  <li>User status updates</li>
                  <li>Account activation/deactivation</li>
                  <li>User statistics and reports</li>
                  <li>Bulk user operations</li>
                </ul>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={3}>
          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">Quick Actions</h6>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button variant="outline-success" size="sm">
                  <FaPlus className="me-1" />
                  Add User
                </Button>
                <Button variant="outline-primary" size="sm">
                  <FaUserEdit className="me-1" />
                  Edit User
                </Button>
                <Button variant="outline-warning" size="sm">
                  <FaUsers className="me-1" />
                  Assign Role
                </Button>
                <Button variant="outline-info" size="sm">
                  <FaFilter className="me-1" />
                  Filter Users
                </Button>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">User Statistics</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  User count by role, active users, and registration statistics
                  will be displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-warning text-dark">
              <h6 className="mb-0">Filters</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Filter by role, status, registration date, and other criteria
                  will be available here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Users;
