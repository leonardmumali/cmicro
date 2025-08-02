import React from "react";
import { Card, Row, Col, Button } from "react-bootstrap";
import { FaExchangeAlt, FaFilter, FaDownload, FaSearch } from "react-icons/fa";

const Transactions = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaExchangeAlt className="me-2" />
          Transactions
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
            <FaDownload className="me-1" />
            Export
          </Button>
        </div>
      </div>

      <Row>
        <Col md={8}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Transaction History</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaExchangeAlt size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Transaction Management</h4>
                <p className="text-muted">
                  This page will display all financial transactions with
                  features including:
                </p>
                <ul className="text-muted text-start">
                  <li>Deposits and withdrawals</li>
                  <li>Transfers between accounts</li>
                  <li>Loan payments and disbursements</li>
                  <li>Group savings contributions</li>
                  <li>Transaction status tracking</li>
                  <li>Detailed transaction records</li>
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
                  <FaExchangeAlt className="me-1" />
                  New Transaction
                </Button>
                <Button variant="outline-info" size="sm">
                  <FaDownload className="me-1" />
                  Download Report
                </Button>
                <Button variant="outline-warning" size="sm">
                  <FaFilter className="me-1" />
                  Advanced Filter
                </Button>
                <Button variant="outline-secondary" size="sm">
                  <FaSearch className="me-1" />
                  Search History
                </Button>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">Transaction Summary</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Transaction statistics, filters, and summary information will
                  be displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Transactions;
