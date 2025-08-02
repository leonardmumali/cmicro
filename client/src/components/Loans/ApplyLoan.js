import React from "react";
import { Card, Row, Col, Badge, Form, Button } from "react-bootstrap";
import {
  FaHandshake,
  FaCalculator,
  FaFileAlt,
  FaCheckCircle,
} from "react-icons/fa";

const ApplyLoan = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaHandshake className="me-2" />
          Apply for Loan
        </h2>
        <Badge bg="info" className="fs-6">
          Coming Soon
        </Badge>
      </div>

      <Row>
        <Col lg={8}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">
                <FaFileAlt className="me-2" />
                Loan Application Form
              </h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaHandshake size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Loan Application</h4>
                <p className="text-muted">
                  This form will allow users to apply for loans with features
                  including:
                </p>
                <ul className="text-muted text-start">
                  <li>Loan amount selection</li>
                  <li>Purpose specification</li>
                  <li>Repayment period selection</li>
                  <li>Interest rate calculation</li>
                  <li>Document upload</li>
                  <li>Terms and conditions</li>
                </ul>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">
                <FaCalculator className="me-2" />
                Loan Calculator
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Interactive loan calculator will help users estimate monthly
                  payments and total interest.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">
                <FaCheckCircle className="me-2" />
                Eligibility Check
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Real-time eligibility checking based on group membership,
                  savings history, and credit score.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-warning text-dark">
              <h6 className="mb-0">Requirements</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  List of required documents and eligibility criteria will be
                  displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ApplyLoan;
