import React from "react";
import { Card, Button } from "react-bootstrap";
import { FaPlus } from "react-icons/fa";

const CreateGroup = () => {
  return (
    <div className="fade-in">
      <Card className="dashboard-card">
        <Card.Body className="text-center py-5">
          <div
            className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{ width: "80px", height: "80px" }}
          >
            <FaPlus size={32} className="text-muted" />
          </div>
          <h4 className="text-muted mb-3">Create New Group</h4>
          <p className="text-muted mb-4">
            Create new self-help groups, women groups, youth groups, or business
            groups.
          </p>
          <Button variant="primary" className="btn-gradient">
            Coming Soon
          </Button>
        </Card.Body>
      </Card>
    </div>
  );
};

export default CreateGroup;
