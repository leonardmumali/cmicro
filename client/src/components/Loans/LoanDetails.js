import React from "react";
import { Card, Row, Col, Badge } from "react-bootstrap";
import {
  FaFileInvoiceDollar,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaChartLine,
} from "react-icons/fa";

const LoanDetails = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaFileInvoiceDollar className="me-2" />
          Loan Details
        </h2>
        <Badge bg="info" className="fs-6">
          Coming Soon
        </Badge>
      </div>

      <Row>
        <Col md={8}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Loan Information</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaFileInvoiceDollar size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Loan Details Page</h4>
                <p className="text-muted">
                  This page will display detailed information about a specific
                  loan including:
                </p>
                <ul className="text-muted text-start">
                  <li>Loan amount and terms</li>
                  <li>Payment schedule</li>
                  <li>Payment history</li>
                  <li>Interest calculations</li>
                  <li>Loan status and progress</li>
                </ul>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">
                <FaMoneyBillWave className="me-2" />
                Quick Actions
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Payment options and loan management tools will be available
                  here.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-warning text-dark">
              <h6 className="mb-0">
                <FaChartLine className="me-2" />
                Loan Progress
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Visual progress indicators and statistics will be displayed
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

export default LoanDetails;
