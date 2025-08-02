import React from "react";
import { Card, Button } from "react-bootstrap";
import { FaCalendarAlt } from "react-icons/fa";

const Meetings = () => {
  return (
    <div className="fade-in">
      <Card className="dashboard-card">
        <Card.Body className="text-center py-5">
          <div
            className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{ width: "80px", height: "80px" }}
          >
            <FaCalendarAlt size={32} className="text-muted" />
          </div>
          <h4 className="text-muted mb-3">Meetings Management</h4>
          <p className="text-muted mb-4">
            Schedule and manage weekly group meetings with attendance tracking
            and savings collection.
          </p>
          <Button variant="primary" className="btn-gradient">
            Coming Soon
          </Button>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Meetings;
