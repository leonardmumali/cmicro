import React from "react";
import { Card, Row, Col, Badge, Button, Form } from "react-bootstrap";
import { FaUser, FaEdit, FaKey, FaShieldAlt } from "react-icons/fa";

const Profile = () => {
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <FaUser className="me-2" />
          My Profile
        </h2>
        <div>
          <Button variant="outline-primary" className="me-2">
            <FaEdit className="me-1" />
            Edit Profile
          </Button>
          <Button variant="outline-warning">
            <FaKey className="me-1" />
            Change Password
          </Button>
        </div>
      </div>

      <Row>
        <Col lg={8}>
          <Card className="shadow-sm mb-4">
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">
                <FaUser className="me-2" />
                Personal Information
              </h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-5">
                <FaUser size={64} className="text-muted mb-3" />
                <h4 className="text-muted">Profile Management</h4>
                <p className="text-muted">
                  This page will allow users to manage their profile with
                  features including:
                </p>
                <ul className="text-muted text-start">
                  <li>Personal information editing</li>
                  <li>Contact details management</li>
                  <li>Profile picture upload</li>
                  <li>Address and location details</li>
                  <li>Employment information</li>
                  <li>Emergency contacts</li>
                </ul>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-success text-white">
              <h5 className="mb-0">
                <FaShieldAlt className="me-2" />
                Security Settings
              </h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-4">
                <p className="text-muted">
                  Password change, two-factor authentication, and security
                  preferences will be available here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-info text-white">
              <h6 className="mb-0">Profile Summary</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  User statistics, membership details, and account summary will
                  be displayed here.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3">
            <Card.Header className="bg-warning text-dark">
              <h6 className="mb-0">Preferences</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Notification preferences, language settings, and display
                  options will be available here.
                </p>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="bg-secondary text-white">
              <h6 className="mb-0">Account Status</h6>
            </Card.Header>
            <Card.Body>
              <div className="text-center py-3">
                <p className="text-muted">
                  Account verification status, role information, and membership
                  details will be shown here.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Profile;
