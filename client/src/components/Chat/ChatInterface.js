import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  Row,
  Col,
  ListGroup,
  Form,
  Button,
  Badge,
  Tab,
  Nav,
  InputGroup,
  Dropdown,
} from "react-bootstrap";
import {
  FaComments,
  FaUserFriends,
  FaPaperPlane,
  FaEllipsisV,
  FaSearch,
  FaCircle,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useSocket } from "../../contexts/SocketContext";
import api from "../../utils/api";
import "./ChatInterface.css";

const ChatInterface = () => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [activeTab, setActiveTab] = useState("group");
  const [messages, setMessages] = useState([]);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [groups, setGroups] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    fetchGroups();
    fetchMembers();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, privateMessages]);

  useEffect(() => {
    if (socket) {
      // Group chat events
      socket.on("group-message", (data) => {
        if (
          selectedChat?.type === "group" &&
          selectedChat?.id === data.groupId
        ) {
          setMessages((prev) => [...prev, data]);
        }
      });

      // Private message events
      socket.on("private-message", (data) => {
        if (
          selectedChat?.type === "private" &&
          (selectedChat?.id === data.senderId ||
            selectedChat?.id === data.receiverId)
        ) {
          setPrivateMessages((prev) => [...prev, data]);
        }
      });

      // User online/offline events
      socket.on("user-online", (userId) => {
        setMembers((prev) =>
          prev.map((member) =>
            member.id === userId ? { ...member, isOnline: true } : member
          )
        );
      });

      socket.on("user-offline", (userId) => {
        setMembers((prev) =>
          prev.map((member) =>
            member.id === userId ? { ...member, isOnline: false } : member
          )
        );
      });

      return () => {
        socket.off("group-message");
        socket.off("private-message");
        socket.off("user-online");
        socket.off("user-offline");
      };
    }
  }, [socket, selectedChat]);

  const fetchGroups = async () => {
    try {
      const response = await api.get("/api/groups");
      setGroups(response.data.groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await api.get("/api/users");
      setMembers(response.data.users.filter((u) => u.id !== user.id));
    } catch (error) {
      console.error("Error fetching members:", error);
    }
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedChat) return;

    const messageData = {
      content: newMessage,
      timestamp: new Date().toISOString(),
      senderId: user.id,
      senderName: `${user.firstName} ${user.lastName}`,
    };

    if (activeTab === "group" && selectedChat.type === "group") {
      socket.emit("send-group-message", {
        ...messageData,
        groupId: selectedChat.id,
      });
    } else if (activeTab === "private" && selectedChat.type === "private") {
      socket.emit("send-private-message", {
        ...messageData,
        receiverId: selectedChat.id,
      });
    }

    setNewMessage("");
  };

  const handleChatSelect = (chat) => {
    setSelectedChat(chat);
    if (chat.type === "group") {
      // Load group messages
      fetchGroupMessages(chat.id);
    } else {
      // Load private messages
      fetchPrivateMessages(chat.id);
    }
  };

  const fetchGroupMessages = async (groupId) => {
    try {
      const response = await api.get(`/api/chat/group/${groupId}/messages`);
      setMessages(response.data.messages);
    } catch (error) {
      console.error("Error fetching group messages:", error);
    }
  };

  const fetchPrivateMessages = async (userId) => {
    try {
      const response = await api.get(`/api/chat/private/${userId}/messages`);
      setPrivateMessages(response.data.messages);
    } catch (error) {
      console.error("Error fetching private messages:", error);
    }
  };

  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredMembers = members.filter((member) =>
    `${member.firstName} ${member.lastName}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  return (
    <div className="chat-container">
      <Row className="h-100">
        {/* Chat Sidebar */}
        <Col md={4} className="chat-sidebar">
          <Card className="h-100 border-0 shadow-sm">
            <Card.Header className="bg-primary text-white">
              <div className="d-flex align-items-center justify-content-between">
                <h6 className="mb-0">
                  <FaComments className="me-2" />
                  Live Chat
                </h6>
                <Badge bg={isConnected ? "success" : "danger"}>
                  {isConnected ? "Online" : "Offline"}
                </Badge>
              </div>
            </Card.Header>

            <Card.Body className="p-0">
              <Tab.Container
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k)}
              >
                <Nav variant="tabs" className="border-0">
                  <Nav.Item>
                    <Nav.Link eventKey="group" className="border-0">
                      <FaComments className="me-2" />
                      Groups
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="private" className="border-0">
                      <FaUserFriends className="me-2" />
                      Private
                    </Nav.Link>
                  </Nav.Item>
                </Nav>

                <Tab.Content className="h-100">
                  {/* Search */}
                  <div className="p-3 border-bottom">
                    <InputGroup>
                      <InputGroup.Text>
                        <FaSearch />
                      </InputGroup.Text>
                      <Form.Control
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </InputGroup>
                  </div>

                  {/* Chat List */}
                  <div className="chat-list">
                    <Tab.Pane eventKey="group" className="h-100">
                      <ListGroup variant="flush">
                        {filteredGroups.map((group) => (
                          <ListGroup.Item
                            key={group.id}
                            action
                            className={`chat-item ${
                              selectedChat?.id === group.id &&
                              selectedChat?.type === "group"
                                ? "active"
                                : ""
                            }`}
                            onClick={() =>
                              handleChatSelect({ ...group, type: "group" })
                            }
                          >
                            <div className="d-flex align-items-center">
                              <div className="chat-avatar bg-primary rounded-circle me-3">
                                {group.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-grow-1">
                                <h6 className="mb-0">{group.name}</h6>
                                <small className="text-muted">
                                  {group.current_members} members
                                </small>
                              </div>
                            </div>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                    </Tab.Pane>

                    <Tab.Pane eventKey="private" className="h-100">
                      <ListGroup variant="flush">
                        {filteredMembers.map((member) => (
                          <ListGroup.Item
                            key={member.id}
                            action
                            className={`chat-item ${
                              selectedChat?.id === member.id &&
                              selectedChat?.type === "private"
                                ? "active"
                                : ""
                            }`}
                            onClick={() =>
                              handleChatSelect({ ...member, type: "private" })
                            }
                          >
                            <div className="d-flex align-items-center">
                              <div className="position-relative">
                                <div className="chat-avatar bg-secondary rounded-circle me-3">
                                  {member.firstName.charAt(0).toUpperCase()}
                                </div>
                                {member.isOnline && (
                                  <FaCircle
                                    className="position-absolute text-success"
                                    style={{
                                      bottom: "0",
                                      right: "8px",
                                      fontSize: "12px",
                                    }}
                                  />
                                )}
                              </div>
                              <div className="flex-grow-1">
                                <h6 className="mb-0">
                                  {member.firstName} {member.lastName}
                                </h6>
                                <small className="text-muted">
                                  {member.isOnline ? "Online" : "Offline"}
                                </small>
                              </div>
                            </div>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                    </Tab.Pane>
                  </div>
                </Tab.Content>
              </Tab.Container>
            </Card.Body>
          </Card>
        </Col>

        {/* Chat Messages */}
        <Col md={8} className="chat-messages">
          <Card className="h-100 border-0 shadow-sm">
            {selectedChat ? (
              <>
                <Card.Header className="bg-light">
                  <div className="d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center">
                      <div className="chat-avatar bg-primary rounded-circle me-3">
                        {selectedChat.type === "group"
                          ? selectedChat.name.charAt(0).toUpperCase()
                          : selectedChat.firstName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h6 className="mb-0">
                          {selectedChat.type === "group"
                            ? selectedChat.name
                            : `${selectedChat.firstName} ${selectedChat.lastName}`}
                        </h6>
                        <small className="text-muted">
                          {selectedChat.type === "group"
                            ? `${selectedChat.current_members} members`
                            : selectedChat.isOnline
                            ? "Online"
                            : "Offline"}
                        </small>
                      </div>
                    </div>
                    <Dropdown>
                      <Dropdown.Toggle variant="link" className="text-muted">
                        <FaEllipsisV />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item>Clear Chat</Dropdown.Item>
                        <Dropdown.Item>Mute Notifications</Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </div>
                </Card.Header>

                <Card.Body className="chat-messages-body p-0">
                  <div className="messages-container">
                    {(activeTab === "group" ? messages : privateMessages).map(
                      (message, index) => (
                        <div
                          key={index}
                          className={`message ${
                            message.senderId === user.id ? "sent" : "received"
                          }`}
                        >
                          <div className="message-content">
                            <div className="message-header">
                              <strong>{message.senderName}</strong>
                              <small className="text-muted ms-2">
                                {new Date(
                                  message.timestamp
                                ).toLocaleTimeString()}
                              </small>
                            </div>
                            <div className="message-text">
                              {message.content}
                            </div>
                          </div>
                        </div>
                      )
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </Card.Body>

                <Card.Footer className="bg-light">
                  <Form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                  >
                    <InputGroup>
                      <Form.Control
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) =>
                          e.key === "Enter" && handleSendMessage()
                        }
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={!newMessage.trim()}
                      >
                        <FaPaperPlane />
                      </Button>
                    </InputGroup>
                  </Form>
                </Card.Footer>
              </>
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100">
                <div className="text-center text-muted">
                  <FaComments size={48} className="mb-3" />
                  <h5>Select a chat to start messaging</h5>
                  <p>Choose from groups or private conversations</p>
                </div>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ChatInterface;
