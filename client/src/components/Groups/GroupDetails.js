import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Card,
  Row,
  Col,
  Button,
  Badge,
  Table,
  ProgressBar,
  Tabs,
  Tab,
  Alert,
  Spinner,
  Modal,
  Form,
} from "react-bootstrap";
import {
  FaUsers,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaUserFriends,
  FaMoneyBillWave,
  FaEdit,
  FaTrash,
  FaPlus,
  FaArrowLeft,
  FaUser,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../utils/api";

const GroupDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchGroupDetails();
  }, [id]);

  const fetchGroupDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/groups/${id}`);
      setGroup(response.data.group);
      setMembers(response.data.members);
    } catch (error) {
      console.error("Error fetching group details:", error);
      setError("Failed to load group details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading group details...</p>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-5">
        <Alert variant="danger">Group not found</Alert>
        <Button onClick={() => navigate("/groups")}>
          <FaArrowLeft className="me-2" />
          Back to Groups
        </Button>
      </div>
    );
  }

  return (
    <div className="group-details-container">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <Button
            variant="outline-secondary"
            onClick={() => navigate("/groups")}
            className="mb-3"
          >
            <FaArrowLeft className="me-2" />
            Back to Groups
          </Button>
          <h2 className="fw-bold text-dark mb-2">
            <FaUsers className="me-2" />
            {group.name}
          </h2>
          <div className="d-flex gap-2 mb-2">
            <Badge bg="primary">{group.type}</Badge>
            <Badge bg="success">{group.status}</Badge>
          </div>
        </div>
        <div className="d-flex gap-2">
          {["admin", "loan_officer"].includes(user?.role) && (
            <>
              <Button variant="outline-primary">
                <FaEdit className="me-2" />
                Edit Group
              </Button>
              <Button variant="outline-danger">
                <FaTrash className="me-2" />
                Delete Group
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* Group Overview */}
      <Row className="mb-4">
        <Col lg={8}>
          <Card className="mb-4">
            <Card.Header>
              <h5 className="mb-0">Group Information</h5>
            </Card.Header>
            <Card.Body>
              <p className="text-muted mb-4">{group.description}</p>

              <Row>
                <Col md={6}>
                  <div className="d-flex align-items-center mb-3">
                    <FaCalendarAlt className="text-primary me-2" />
                    <div>
                      <strong>Meeting Schedule:</strong>
                      <p className="mb-0">
                        {group.meeting_day
                          ? `${group.meeting_day} ${group.meeting_time || ""}`
                          : "Not scheduled"}
                      </p>
                    </div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="d-flex align-items-center mb-3">
                    <FaMapMarkerAlt className="text-success me-2" />
                    <div>
                      <strong>Location:</strong>
                      <p className="mb-0">
                        {group.meeting_location || "Not specified"}
                      </p>
                    </div>
                  </div>
                </Col>
              </Row>

              <Row>
                <Col md={6}>
                  <div className="d-flex align-items-center mb-3">
                    <FaUser className="text-warning me-2" />
                    <div>
                      <strong>Group Leader:</strong>
                      <p className="mb-0">
                        {group.leader_first_name
                          ? `${group.leader_first_name} ${group.leader_last_name}`
                          : "Not assigned"}
                      </p>
                    </div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="d-flex align-items-center mb-3">
                    <FaUser className="text-info me-2" />
                    <div>
                      <strong>Loan Officer:</strong>
                      <p className="mb-0">
                        {group.officer_first_name
                          ? `${group.officer_first_name} ${group.officer_last_name}`
                          : "Not assigned"}
                      </p>
                    </div>
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="mb-4">
            <Card.Header>
              <h6 className="mb-0">Group Statistics</h6>
            </Card.Header>
            <Card.Body>
              <div className="d-flex align-items-center mb-3">
                <FaUserFriends className="text-primary me-2" />
                <div>
                  <strong>
                    {group.current_members}/{group.max_members}
                  </strong>
                  <p className="mb-0 text-muted">Members</p>
                </div>
              </div>

              <ProgressBar
                now={(group.current_members / group.max_members) * 100}
                className="my-3"
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Members Table */}
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Group Members ({members.length})</h5>
          {["admin", "loan_officer"].includes(user?.role) && (
            <Button variant="primary" size="sm">
              <FaPlus className="me-2" />
              Add Member
            </Button>
          )}
        </Card.Header>
        <Card.Body>
          <Table responsive>
            <thead>
              <tr>
                <th>Member</th>
                <th>Join Date</th>
                <th>Savings</th>
                <th>Loans</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>
                    <div className="d-flex align-items-center">
                      <div
                        className="bg-light rounded-circle d-flex align-items-center justify-content-center me-2"
                        style={{ width: "32px", height: "32px" }}
                      >
                        <FaUser size={12} />
                      </div>
                      <div>
                        <div className="fw-bold">
                          {member.first_name} {member.last_name}
                        </div>
                        <small className="text-muted">{member.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{new Date(member.join_date).toLocaleDateString()}</td>
                  <td>KES {member.savings_balance?.toLocaleString() || 0}</td>
                  <td>KES {member.loan_balance?.toLocaleString() || 0}</td>
                  <td>
                    <Badge
                      bg={
                        member.member_status === "active"
                          ? "success"
                          : "secondary"
                      }
                    >
                      {member.member_status}
                    </Badge>
                  </td>
                  <td>
                    {["admin", "loan_officer"].includes(user?.role) && (
                      <Button variant="outline-danger" size="sm">
                        <FaTrash />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
};

export default GroupDetails;
