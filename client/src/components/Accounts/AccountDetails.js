import React from "react";
import { Card, Row, Col, Badge, Button } from "react-bootstrap";
import {
  FaPiggyBank,
  FaHistory,
  FaChartLine,
  FaDownload,
} from "react-icons/fa";

const AccountDetails = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaPiggyBank className="me-2" />
          Account Details
        </h2>
        <div>
          <Button variant="outline-primary" className="me-2">
            <FaDownload className="me-1" />
            Download Statement
          </Button>
          <Badge bg="info" className="fs-6">
            Coming Soon
          </Badge>
        </div>
      </div>

      <Row>
        <Col lg={8}>
          <Card className="shadow-sm mb-4">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Account Information</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaPiggyBank size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Account Details</h4>
                <p className="text-muted">
                  This page will display detailed account information including:
                </p>
                <ul className="text-muted text-start">
                  <li>Account number and type</li>
                  <li>Current balance</li>
                  <li>Interest rate and calculations</li>
                  <li>Account status</li>
                  <li>Opening date and history</li>
                  <li>Transaction limits</li>
                </ul>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-success text-white">
              <h5 className="mb-0">
                <FaHistory className="me-2" />
                Transaction History
              </h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-4">
                <p className="text-muted">
                  Detailed transaction history with filtering and search
                  capabilities will be displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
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
                  <FaDownload className="me-1" />
                  Statement
                </Button>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">
                <FaChartLine className="me-2" />
                Account Statistics
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Account performance charts and statistics will be displayed
                  here.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-warning text-dark">
              <h6 className="mb-0">Account Summary</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Key account metrics and summary information will be displayed
                  here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AccountDetails;
