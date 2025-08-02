import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  Row,
  Col,
  Button,
  Badge,
  Modal,
  Form,
  ButtonGroup,
} from "react-bootstrap";
import {
  FaVideo,
  FaVideoSlash,
  FaMicrophone,
  FaMicrophoneSlash,
  FaPhone,
  FaPhoneSlash,
  FaUsers,
} from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useSocket } from "../../contexts/SocketContext";
import "./VideoConference.css";

const VideoConference = () => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [isInCall, setIsInCall] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [participants, setParticipants] = useState([]);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState("");

  const localVideoRef = useRef();
  const remoteVideosRef = useRef({});
  const peerConnections = useRef({});

  useEffect(() => {
    if (socket && isConnected) {
      socket.on("room-created", handleRoomCreated);
      socket.on("user-joined-room", handleUserJoinedRoom);
      socket.on("user-left-room", handleUserLeftRoom);
      socket.on("offer", handleOffer);
      socket.on("answer", handleAnswer);
      socket.on("ice-candidate", handleIceCandidate);
    }

    return () => {
      if (socket) {
        socket.off("room-created");
        socket.off("user-joined-room");
        socket.off("user-left-room");
        socket.off("offer");
        socket.off("answer");
        socket.off("ice-candidate");
      }
    };
  }, [socket, isConnected]);

  const handleRoomCreated = (data) => {
    setRoomId(data.roomId);
    setIsInCall(true);
    setParticipants([
      { id: user.id, name: `${user.firstName} ${user.lastName}` },
    ]);
  };

  const handleUserJoinedRoom = (data) => {
    setParticipants((prev) => [...prev, data.user]);
    createPeerConnection(data.user.id);
  };

  const handleUserLeftRoom = (data) => {
    setParticipants((prev) => prev.filter((p) => p.id !== data.userId));
    if (peerConnections.current[data.userId]) {
      peerConnections.current[data.userId].close();
      delete peerConnections.current[data.userId];
    }
    setRemoteStreams((prev) => {
      const newStreams = { ...prev };
      delete newStreams[data.userId];
      return newStreams;
    });
  };

  const handleOffer = async (data) => {
    const peerConnection = createPeerConnection(data.from);
    try {
      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(data.offer)
      );
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      socket.emit("answer", {
        to: data.from,
        answer,
        roomId: roomId,
      });
    } catch (error) {
      console.error("Error handling offer:", error);
    }
  };

  const handleAnswer = async (data) => {
    const peerConnection = peerConnections.current[data.from];
    if (peerConnection) {
      try {
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );
      } catch (error) {
        console.error("Error handling answer:", error);
      }
    }
  };

  const handleIceCandidate = async (data) => {
    const peerConnection = peerConnections.current[data.from];
    if (peerConnection) {
      try {
        await peerConnection.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      } catch (error) {
        console.error("Error adding ICE candidate:", error);
      }
    }
  };

  const createPeerConnection = (userId) => {
    const peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    peerConnection.ontrack = (event) => {
      setRemoteStreams((prev) => ({
        ...prev,
        [userId]: event.streams[0],
      }));
    };

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          to: userId,
          candidate: event.candidate,
          roomId: roomId,
        });
      }
    };

    if (localStream) {
      localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
      });
    }

    peerConnections.current[userId] = peerConnection;
    return peerConnection;
  };

  const startLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error("Error accessing media devices:", error);
      return null;
    }
  };

  const createRoom = async () => {
    const stream = await startLocalStream();
    if (stream) {
      socket.emit("create-room");
    }
  };

  const joinRoom = async () => {
    const stream = await startLocalStream();
    if (stream) {
      socket.emit("join-room", { roomId: joinRoomId });
      setRoomId(joinRoomId);
      setIsInCall(true);
    }
  };

  const leaveRoom = () => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    Object.values(peerConnections.current).forEach((pc) => pc.close());
    peerConnections.current = {};
    socket.emit("leave-room", { roomId });
    setIsInCall(false);
    setRoomId("");
    setParticipants([]);
    setRemoteStreams({});
    setLocalStream(null);
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  if (!isInCall) {
    return (
      <div className="video-conference-container">
        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-primary text-white">
            <h5 className="mb-0">
              <FaVideo className="me-2" />
              Video Conference
            </h5>
          </Card.Header>
          <Card.Body className="p-4">
            <Row className="text-center">
              <Col md={6}>
                <Card className="h-100 border-0 shadow-sm">
                  <Card.Body className="p-4">
                    <FaVideo size={48} className="text-primary mb-3" />
                    <h5>Create a Meeting</h5>
                    <p className="text-muted">
                      Start a new video conference room
                    </p>
                    <Button
                      variant="primary"
                      onClick={createRoom}
                      className="w-100"
                    >
                      Create Meeting
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="h-100 border-0 shadow-sm">
                  <Card.Body className="p-4">
                    <FaUsers size={48} className="text-success mb-3" />
                    <h5>Join a Meeting</h5>
                    <p className="text-muted">
                      Join an existing video conference
                    </p>
                    <Button
                      variant="success"
                      onClick={() => setShowJoinModal(true)}
                      className="w-100"
                    >
                      Join Meeting
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Modal show={showJoinModal} onHide={() => setShowJoinModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Join Meeting</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>Meeting ID</Form.Label>
                <Form.Control
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value)}
                  placeholder="Enter meeting ID"
                />
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowJoinModal(false)}>
              Cancel
            </Button>
            <Button variant="success" onClick={joinRoom}>
              Join Meeting
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    );
  }

  return (
    <div className="video-conference-container">
      <div className="video-grid">
        {/* Local Video */}
        <div className="video-item">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="video-element"
          />
          <div className="video-overlay">
            <Badge bg="primary">You</Badge>
            {!isVideoEnabled && (
              <div className="video-disabled">
                <FaVideoSlash size={24} />
              </div>
            )}
          </div>
        </div>

        {/* Remote Videos */}
        {Object.entries(remoteStreams).map(([userId, stream]) => (
          <div key={userId} className="video-item">
            <video
              ref={(el) => {
                if (el) {
                  el.srcObject = stream;
                  remoteVideosRef.current[userId] = el;
                }
              }}
              autoPlay
              playsInline
              className="video-element"
            />
            <div className="video-overlay">
              <Badge bg="secondary">
                {participants.find((p) => p.id === userId)?.name || "Unknown"}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      <div className="video-controls">
        <ButtonGroup>
          <Button
            variant={isAudioEnabled ? "primary" : "danger"}
            onClick={toggleAudio}
          >
            {isAudioEnabled ? <FaMicrophone /> : <FaMicrophoneSlash />}
          </Button>
          <Button
            variant={isVideoEnabled ? "primary" : "danger"}
            onClick={toggleVideo}
          >
            {isVideoEnabled ? <FaVideo /> : <FaVideoSlash />}
          </Button>
          <Button variant="danger" onClick={leaveRoom}>
            <FaPhoneSlash />
          </Button>
        </ButtonGroup>
      </div>

      <div className="participants-panel">
        <h6>Participants ({participants.length})</h6>
        {participants.map((participant) => (
          <div key={participant.id} className="participant-item">
            {participant.name}
          </div>
        ))}
      </div>

      <div className="room-info">
        <Badge bg="success">Room: {roomId}</Badge>
      </div>
    </div>
  );
};

export default VideoConference;
