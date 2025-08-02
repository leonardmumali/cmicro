import React, { useState, useEffect } from "react";
import { 
  Card, Row, Col, Button, Badge, Form, InputGroup, 
  Dropdown, Modal, Alert, Spinner, Table, ButtonGroup 
} from "react-bootstrap";
import { 
  FaUsers, FaPlus, FaSearch, FaFilter, FaEye, FaEdit, 
  FaTrash, FaCalendarAlt, FaMapMarkerAlt, FaUserFriends,
  FaMoneyBillWave, FaChartLine, FaEllipsisV 
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import "./Groups.css";

const Groups = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    type: "self_help",
    description: "",
    meetingDay: "",
    meetingTime: "",
    meetingLocation: "",
    maxMembers: 30
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const response = await api.get("/api/groups");
      setGroups(response.data.groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      setError("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post("/api/groups", createForm);
      setGroups([response.data.group, ...groups]);
      setShowCreateModal(false);
      setCreateForm({
        name: "",
        type: "self_help",
        description: "",
        meetingDay: "",
        meetingTime: "",
        meetingLocation: "",
        maxMembers: 30
      });
    } catch (error) {
      console.error("Error creating group:", error);
      setError("Failed to create group");
    }
  };

  const handleDeleteGroup = async () => {
    try {
      await api.delete(`/api/groups/${selectedGroup.id}`);
      setGroups(groups.filter(g => g.id !== selectedGroup.id));
      setShowDeleteModal(false);
      setSelectedGroup(null);
    } catch (error) {
      console.error("Error deleting group:", error);
      setError("Failed to delete group");
    }
  };

  const getGroupTypeBadge = (type) => {
    const badges = {
      self_help: { variant: "primary", label: "Self Help" },
      women: { variant: "success", label: "Women" },
      youth: { variant: "warning", label: "Youth" },
      business: { variant: "info", label: "Business" }
    };
    return badges[type] || { variant: "secondary", label: type };
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: { variant: "success", label: "Active" },
      inactive: { variant: "secondary", label: "Inactive" },
      suspended: { variant: "danger", label: "Suspended" }
    };
    return badges[status] || { variant: "secondary", label: status };
  };

  const filteredGroups = groups.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !filterType || group.type === filterType;
    const matchesStatus = !filterStatus || group.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading groups...</p>
      </div>
    );
  }

  return (
    <div className="groups-container">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-2">
            <FaUsers className="me-2" />
            Groups
          </h2>
          <p className="text-muted">
            Manage your self-help groups, women groups, and youth groups
          </p>
        </div>
        {["admin", "loan_officer"].includes(user?.role) && (
          <Button variant="primary" className="btn-gradient" onClick={() => setShowCreateModal(true)}>
            <FaPlus className="me-2" />
            Create Group
          </Button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Card className="mb-4">
        <Card.Body>
          <Row>
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text>
                  <FaSearch />
                </InputGroup.Text>
                <Form.Control
                  placeholder="Search groups..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="self_help">Self Help</option>
                <option value="women">Women</option>
                <option value="youth">Youth</option>
                <option value="business">Business</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </Form.Select>
            </Col>
            <Col md={2}>
              <Button variant="outline-secondary" className="w-100">
                <FaFilter className="me-1" />
                Filter
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Groups Grid */}
      <Row>
        {filteredGroups.length === 0 ? (
          <Col>
            <Card className="text-center py-5">
              <FaUsers size={64} className="text-muted mb-3" />
              <h4 className="text-muted">No Groups Found</h4>
              <p className="text-muted">
                {searchTerm || filterType || filterStatus 
                  ? "Try adjusting your search or filters"
                  : "No groups have been created yet"
                }
              </p>
            </Card>
          </Col>
        ) : (
          filteredGroups.map((group) => {
            const typeBadge = getGroupTypeBadge(group.type);
            const statusBadge = getStatusBadge(group.status);
            
            return (
              <Col key={group.id} lg={4} md={6} className="mb-4">
                <Card className="group-card h-100">
                  <Card.Header className="d-flex justify-content-between align-items-center">
                    <h6 className="mb-0">{group.name}</h6>
                    <Dropdown>
                      <Dropdown.Toggle variant="link" size="sm">
                        <FaEllipsisV />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => navigate(`/groups/${group.id}`)}>
                          <FaEye className="me-2" />
                          View Details
                        </Dropdown.Item>
                        {["admin", "loan_officer"].includes(user?.role) && (
                          <>
                            <Dropdown.Item onClick={() => navigate(`/groups/${group.id}/edit`)}>
                              <FaEdit className="me-2" />
                              Edit Group
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item 
                              className="text-danger"
                              onClick={() => {
                                setSelectedGroup(group);
                                setShowDeleteModal(true);
                              }}
                            >
                              <FaTrash className="me-2" />
                              Delete Group
                            </Dropdown.Item>
                          </>
                        )}
                      </Dropdown.Menu>
                    </Dropdown>
                  </Card.Header>
                  <Card.Body>
                    <p className="text-muted mb-3">{group.description}</p>
                    
                    <div className="mb-3">
                      <Badge bg={typeBadge.variant} className="me-2">
                        {typeBadge.label}
                      </Badge>
                      <Badge bg={statusBadge.variant}>
                        {statusBadge.label}
                      </Badge>
                    </div>

                    <div className="group-stats">
                      <div className="stat-item">
                        <FaUserFriends className="text-primary" />
                        <span>{group.current_members}/{group.max_members} Members</span>
                      </div>
                      {group.meeting_day && (
                        <div className="stat-item">
                          <FaCalendarAlt className="text-success" />
                          <span>{group.meeting_day} {group.meeting_time}</span>
                        </div>
                      )}
                      {group.meeting_location && (
                        <div className="stat-item">
                          <FaMapMarkerAlt className="text-warning" />
                          <span>{group.meeting_location}</span>
                        </div>
                      )}
                    </div>

                    {group.leader_first_name && (
                      <div className="mt-3 pt-3 border-top">
                        <small className="text-muted">
                          Leader: {group.leader_first_name} {group.leader_last_name}
                        </small>
                      </div>
                    )}
                  </Card.Body>
                  <Card.Footer>
                    <Button 
                      variant="outline-primary" 
                      size="sm" 
                      className="w-100"
                      onClick={() => navigate(`/groups/${group.id}`)}
                    >
                      View Details
                    </Button>
                  </Card.Footer>
                </Card>
              </Col>
            );
          })
        )}
      </Row>

      {/* Create Group Modal */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Create New Group</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateGroup}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Group Name *</Form.Label>
                  <Form.Control
                    type="text"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Group Type *</Form.Label>
                  <Form.Select
                    value={createForm.type}
                    onChange={(e) => setCreateForm({...createForm, type: e.target.value})}
                    required
                  >
                    <option value="self_help">Self Help</option>
                    <option value="women">Women</option>
                    <option value="youth">Youth</option>
                    <option value="business">Business</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={createForm.description}
                onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
              />
            </Form.Group>

            <Row>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Meeting Day</Form.Label>
                  <Form.Select
                    value={createForm.meetingDay}
                    onChange={(e) => setCreateForm({...createForm, meetingDay: e.target.value})}
                  >
                    <option value="">Select Day</option>
                    <option value="monday">Monday</option>
                    <option value="tuesday">Tuesday</option>
                    <option value="wednesday">Wednesday</option>
                    <option value="thursday">Thursday</option>
                    <option value="friday">Friday</option>
                    <option value="saturday">Saturday</option>
                    <option value="sunday">Sunday</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Meeting Time</Form.Label>
                  <Form.Control
                    type="time"
                    value={createForm.meetingTime}
                    onChange={(e) => setCreateForm({...createForm, meetingTime: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Max Members</Form.Label>
                  <Form.Control
                    type="number"
                    min="5"
                    max="50"
                    value={createForm.maxMembers}
                    onChange={(e) => setCreateForm({...createForm, maxMembers: parseInt(e.target.value)})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Meeting Location</Form.Label>
              <Form.Control
                type="text"
                value={createForm.meetingLocation}
                onChange={(e) => setCreateForm({...createForm, meetingLocation: e.target.value})}
                placeholder="Enter meeting location"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Group
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Delete Group</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete the group "{selectedGroup?.name}"? 
          This action cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteGroup}>
            Delete Group
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Groups;
