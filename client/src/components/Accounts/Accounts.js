import React from "react";
import { Card, Row, Col, Badge, Button } from "react-bootstrap";
import { FaPiggyBank, FaPlus, FaSearch, FaFilter } from "react-icons/fa";

const Accounts = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaPiggyBank className="me-2" />
          My Accounts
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
          <Button variant="success">
            <FaPlus className="me-1" />
            New Account
          </Button>
        </div>
      </div>

      <Row>
        <Col md={8}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Account Overview</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaPiggyBank size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Accounts Management</h4>
                <p className="text-muted">
                  This page will display all user accounts with features
                  including:
                </p>
                <ul className="text-muted text-start">
                  <li>Individual savings accounts</li>
                  <li>Group savings accounts</li>
                  <li>Account balances and history</li>
                  <li>Transaction summaries</li>
                  <li>Account statements</li>
                  <li>Interest calculations</li>
                </ul>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">Quick Actions</h6>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button variant="outline-success" size="sm">
                  <FaPiggyBank className="me-1" />
                  Deposit
                </Button>
                <Button variant="outline-warning" size="sm">
                  Withdraw
                </Button>
                <Button variant="outline-info" size="sm">
                  Transfer
                </Button>
                <Button variant="outline-secondary" size="sm">
                  Statement
                </Button>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">Account Summary</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Total balance and account statistics will be displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Accounts;
