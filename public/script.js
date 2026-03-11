// Initialize Socket.IO with explicit configuration
const socket = io({
  transports: ["websocket", "polling"],
  upgrade: true,
  rememberUpgrade: true,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  timeout: 20000,
  forceNew: false
});
let currentRoom = null;
let username = "User" + Math.floor(Math.random() * 1000);
let messageCount = 0;
let localStream = null;
let peerConnections = {}; // Store peer connections for each user
let isVoiceEnabled = false;
let mySocketId = null;
let isAdmin = false;
let isVideoPaused = false;
let currentVideoElement = null;

// Helper function to check if URL is a direct video file
function isDirectVideoFile(url) {
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.ogv', '.avi', '.mov', '.wmv', '.flv', '.mkv', '.m4v'];
  const urlLower = url.toLowerCase();
  // Check if URL ends with a video extension (before query params)
  const urlWithoutQuery = urlLower.split('?')[0];
  return videoExtensions.some(ext => urlWithoutQuery.endsWith(ext));
}

// Helper function to normalize video URL for embedding
function normalizeVideoUrl(url) {
  // Handle YouTube URLs - convert watch URLs to embed format
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    // If already an embed URL, return as is
    if (url.includes('/embed/')) {
      return url.includes('enablejsapi') ? url : url + (url.includes('?') ? '&' : '?') + 'enablejsapi=1';
    }
    // Convert watch URL to embed
    if (url.includes('watch?v=')) {
      const videoId = url.split('watch?v=')[1].split('&')[0];
      return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}`;
    }
    // Handle youtu.be short links
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}`;
    }
  }
  
  // For any other URL, return as is (supports any embeddable iframe URL)
  return url;
}

// Get my socket ID
socket.on("connect", () => {
  mySocketId = socket.id;
  console.log("Connected to server, socket ID:", mySocketId);
  
  // If already in a room, rejoin on reconnect
  if (currentRoom) {
    console.log("Reconnecting to room:", currentRoom);
    socket.emit("joinRoom", { roomId: currentRoom, username });
  }
});

socket.on("requestRejoin", () => {
  if (currentRoom) {
    console.log("Server requested rejoin for room:", currentRoom);
    socket.emit("joinRoom", { roomId: currentRoom, username });
  }
});

socket.on("disconnect", () => {
  console.log("Disconnected from server");
});

socket.on("connect_error", (error) => {
  console.error("Connection error:", error);
});

socket.on("reconnect", (attemptNumber) => {
  console.log("Reconnected after", attemptNumber, "attempts");
  if (currentRoom) {
    socket.emit("joinRoom", { roomId: currentRoom, username });
  }
});

// Check if room ID is in URL parameters
function getRoomIdFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('room');
}

// Join room
function joinRoom(roomId) {
  if (!roomId || !roomId.trim()) {
    alert("Please enter a room name!");
    return;
  }
  
  currentRoom = roomId.trim();
  console.log("Joining room:", currentRoom, "as user:", username);
  
  // Ensure socket is connected
  if (!socket.connected) {
    console.log("Socket not connected, waiting...");
    socket.once("connect", () => {
      socket.emit("joinRoom", { roomId: currentRoom, username });
    });
    socket.connect();
  } else {
    socket.emit("joinRoom", { roomId: currentRoom, username });
  }
  
  document.getElementById("setup").style.display = "none";
  document.getElementById("room").style.display = "flex";
  document.getElementById("currentRoomName").textContent = currentRoom;
  
  // Update URL without reload
  const newUrl = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(currentRoom)}`;
  window.history.pushState({ room: currentRoom }, '', newUrl);
  
  // Update invite link
  updateInviteLink();
  
  // Periodically sync room state (helps with serverless functions)
  const syncInterval = setInterval(() => {
    if (currentRoom && socket.connected) {
      socket.emit("syncRoomState", { roomId: currentRoom });
    }
  }, 10000); // Sync every 10 seconds
  
  // Store interval ID to clear on leave
  if (window.roomSyncInterval) {
    clearInterval(window.roomSyncInterval);
  }
  window.roomSyncInterval = syncInterval;
  
  // Focus on video URL input
  setTimeout(() => {
    document.getElementById("videoUrl").focus();
  }, 100);
}

document.getElementById("joinBtn").onclick = () => {
  const roomId = document.getElementById("roomId").value.trim();
  joinRoom(roomId);
};

// Auto-join if room ID is in URL
window.addEventListener("DOMContentLoaded", () => {
  const urlRoomId = getRoomIdFromUrl();
  if (urlRoomId) {
    document.getElementById("roomId").value = urlRoomId;
    joinRoom(urlRoomId);
  }
});

// Allow Enter key to join room
document.getElementById("roomId").addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    document.getElementById("joinBtn").click();
  }
});

// Load video (admin only)
function loadVideo(url) {
  const videoPlayer = document.getElementById("videoPlayer");
  const videoPlayerIframe = document.getElementById("videoPlayerIframe");
  const placeholder = videoPlayer.parentElement.querySelector(".player-placeholder");
  
  // Check if it's a direct video file
  const isDirectVideo = isDirectVideoFile(url);
  
  if (isDirectVideo) {
    // Use HTML5 video player for direct video files
    videoPlayer.src = url;
    videoPlayer.style.display = "block";
    videoPlayerIframe.style.display = "none";
    currentVideoElement = videoPlayer;
    videoPlayer.load();
  } else {
    // Use iframe for embeddable URLs (YouTube, Vimeo, etc.)
    const embedUrl = normalizeVideoUrl(url);
    videoPlayerIframe.src = embedUrl;
    videoPlayerIframe.style.display = "block";
    videoPlayer.style.display = "none";
    currentVideoElement = videoPlayerIframe;
  }
  
  // Hide placeholder
  if (placeholder) {
    placeholder.style.display = "none";
  }
}

document.getElementById("loadVideo").onclick = () => {
  if (!isAdmin) {
    alert("Only admin can load videos!");
    return;
  }
  
  const url = document.getElementById("videoUrl").value.trim();
  if (!url) {
    alert("Please paste a video link!");
    return;
  }
  
  // Load locally first
  loadVideo(url);
  
  // Send to server to broadcast to all users
  const isDirectVideo = isDirectVideoFile(url);
  const embedUrl = isDirectVideo ? url : normalizeVideoUrl(url);
  socket.emit("loadVideo", { 
    roomId: currentRoom, 
    videoUrl: embedUrl, 
    isDirectVideo 
  });
};

// Allow Enter key to load video
document.getElementById("videoUrl").addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    document.getElementById("loadVideo").click();
  }
});

// Send chat message
function sendMessage() {
  const chatInput = document.getElementById("chatInput");
  const message = chatInput.value.trim();
  if (!message || !currentRoom) return;
  
  chatInput.value = "";
  socket.emit("chatMessage", { roomId: currentRoom, message, user: username });
}

document.getElementById("chatInput").addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    sendMessage();
  }
});

document.getElementById("sendBtn").onclick = sendMessage;

// Receive chat messages
socket.on("chatMessage", ({ message, user }) => {
  const messagesContainer = document.getElementById("messages");
  const msgDiv = document.createElement("div");
  msgDiv.className = "message";
  
  const userSpan = document.createElement("div");
  userSpan.className = "message-user";
  userSpan.textContent = user;
  
  const textSpan = document.createElement("div");
  textSpan.className = "message-text";
  textSpan.textContent = message;
  
  msgDiv.appendChild(userSpan);
  msgDiv.appendChild(textSpan);
  messagesContainer.appendChild(msgDiv);
  
  // Update message count
  messageCount++;
  document.getElementById("messageCount").textContent = messageCount;
  
  // Auto scroll to bottom
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
});

// User list management
function updateUserList(users) {
  const usersList = document.getElementById("usersList");
  const userCount = document.getElementById("userCount");
  
  usersList.innerHTML = "";
  userCount.textContent = users.length;
  
  users.forEach(user => {
    const isCurrentUser = user.socketId === mySocketId;
    const userItem = document.createElement("div");
    userItem.className = `user-item ${isCurrentUser ? 'current-user' : ''} ${user.isMuted ? 'muted' : ''}`;
    
    const avatar = document.createElement("div");
    avatar.className = "user-avatar";
    avatar.textContent = user.username.charAt(0).toUpperCase();
    
    const nameContainer = document.createElement("div");
    nameContainer.className = "user-name";
    nameContainer.style.display = "flex";
    nameContainer.style.alignItems = "center";
    nameContainer.style.gap = "8px";
    
    const name = document.createElement("span");
    name.textContent = user.username + (isCurrentUser ? " (You)" : "");
    
    if (user.isAdmin) {
      const adminBadge = document.createElement("span");
      adminBadge.className = "user-admin-badge";
      adminBadge.textContent = "👑 Admin";
      nameContainer.appendChild(name);
      nameContainer.appendChild(adminBadge);
    } else {
      nameContainer.appendChild(name);
    }
    
    const indicator = document.createElement("div");
    indicator.className = "user-indicator";
    
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "4px";
    
    // Only admin can mute other users
    if (isAdmin && !isCurrentUser) {
      const muteBtn = document.createElement("button");
      muteBtn.className = `user-mute-btn ${user.isMuted ? 'muted' : ''}`;
      muteBtn.textContent = user.isMuted ? "🔇" : "🔊";
      muteBtn.title = user.isMuted ? "Unmute user" : "Mute user";
      muteBtn.onclick = () => {
        if (user.isMuted) {
          socket.emit("unmuteUser", { roomId: currentRoom, targetSocketId: user.socketId });
        } else {
          socket.emit("muteUser", { roomId: currentRoom, targetSocketId: user.socketId });
        }
      };
      actions.appendChild(muteBtn);
    }
    
    userItem.appendChild(avatar);
    userItem.appendChild(nameContainer);
    userItem.appendChild(indicator);
    if (actions.children.length > 0) {
      userItem.appendChild(actions);
    }
    
    usersList.appendChild(userItem);
  });
}

socket.on("userListUpdate", (users) => {
  console.log("Received userListUpdate:", users);
  updateUserList(users);
  
  // Clean up connections for users who left
  Object.keys(peerConnections).forEach(socketId => {
    const userStillInRoom = users.some(u => u.socketId === socketId);
    if (!userStillInRoom && peerConnections[socketId]) {
      peerConnections[socketId].close();
      delete peerConnections[socketId];
    }
  });
  
  // If voice is enabled, establish connections with new users
  if (isVoiceEnabled && localStream) {
    users.forEach(user => {
      if (user.socketId !== mySocketId && !peerConnections[user.socketId]) {
        // Only create connection if the other user might also have voice enabled
        // We'll create both ways, so whoever enables first initiates
        createPeerConnection(user.socketId, true);
      }
    });
  }
  
  // Periodically sync room state (helps with Vercel serverless)
  if (currentRoom) {
    setTimeout(() => {
      socket.emit("syncRoomState", { roomId: currentRoom });
    }, 5000);
  }
});

// Voice Chat WebRTC Functions
async function startVoiceChat() {
  try {
    // Request microphone access
    localStream = await navigator.mediaDevices.getUserMedia({ 
      audio: true,
      video: false 
    });
    
    isVoiceEnabled = true;
    document.getElementById("toggleVoiceChat").classList.add("active");
    document.getElementById("voiceIcon").textContent = "🎤";
    document.getElementById("voiceStatus").textContent = "Voice On";
    
    // Get current user list and establish connections with existing users
    socket.emit("getUserList", { roomId: currentRoom });
    
  } catch (error) {
    console.error("Error accessing microphone:", error);
    alert("Failed to access microphone. Please check permissions.");
    isVoiceEnabled = false;
  }
}

async function stopVoiceChat() {
  isVoiceEnabled = false;
  document.getElementById("toggleVoiceChat").classList.remove("active");
  document.getElementById("voiceIcon").textContent = "🎤";
  document.getElementById("voiceStatus").textContent = "Voice Off";
  
  // Stop local stream
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }
  
  // Close all peer connections
  Object.keys(peerConnections).forEach(socketId => {
    if (peerConnections[socketId]) {
      peerConnections[socketId].close();
      delete peerConnections[socketId];
    }
  });
}

async function createPeerConnection(targetSocketId, isInitiator) {
  if (peerConnections[targetSocketId]) {
    return; // Connection already exists
  }
  
  const configuration = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ]
  };
  
  const peerConnection = new RTCPeerConnection(configuration);
  peerConnections[targetSocketId] = peerConnection;
  
  // Add local stream tracks
  if (localStream) {
    localStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });
  }
  
  // Handle incoming remote stream
  peerConnection.ontrack = (event) => {
    const audio = new Audio();
    audio.srcObject = event.streams[0];
    audio.autoplay = true;
    audio.volume = 1.0;
  };
  
  // Handle ICE candidates
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit("voiceIceCandidate", {
        roomId: currentRoom,
        candidate: event.candidate,
        targetId: targetSocketId
      });
    }
  };
  
  // Handle connection state changes
  peerConnection.onconnectionstatechange = () => {
    if (peerConnection.connectionState === "disconnected" || 
        peerConnection.connectionState === "failed" ||
        peerConnection.connectionState === "closed") {
      delete peerConnections[targetSocketId];
    }
  };
  
  // If initiator, create offer
  if (isInitiator) {
    try {
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      
      socket.emit("voiceOffer", {
        roomId: currentRoom,
        offer: offer,
        targetId: targetSocketId
      });
    } catch (error) {
      console.error("Error creating offer:", error);
      delete peerConnections[targetSocketId];
    }
  }
}

// Voice chat button
document.getElementById("toggleVoiceChat").onclick = async () => {
  if (!isVoiceEnabled) {
    await startVoiceChat();
  } else {
    await stopVoiceChat();
  }
};

// Handle incoming WebRTC signaling
socket.on("voiceOffer", async ({ offer, fromId }) => {
  if (!isVoiceEnabled || !localStream) return;
  
  await createPeerConnection(fromId, false);
  const peerConnection = peerConnections[fromId];
  
  try {
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    
    socket.emit("voiceAnswer", {
      roomId: currentRoom,
      answer: answer,
      targetId: fromId
    });
  } catch (error) {
    console.error("Error handling offer:", error);
  }
});

socket.on("voiceAnswer", async ({ answer, fromId }) => {
  const peerConnection = peerConnections[fromId];
  if (peerConnection) {
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error("Error handling answer:", error);
    }
  }
});

socket.on("voiceIceCandidate", async ({ candidate, fromId }) => {
  const peerConnection = peerConnections[fromId];
  if (peerConnection) {
    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error("Error adding ICE candidate:", error);
    }
  }
});

// Admin status handler
socket.on("adminStatus", ({ isAdmin: adminStatus }) => {
  isAdmin = adminStatus;
  
  if (isAdmin) {
    document.getElementById("adminBadge").style.display = "flex";
    document.getElementById("videoUrl").disabled = false;
    document.getElementById("loadVideo").disabled = false;
    document.getElementById("adminVideoControls").style.display = "flex";
    document.getElementById("videoUrl").placeholder = "Paste video link or embed URL here...";
  } else {
    document.getElementById("adminBadge").style.display = "none";
    document.getElementById("videoUrl").disabled = true;
    document.getElementById("loadVideo").disabled = true;
    document.getElementById("adminVideoControls").style.display = "none";
    document.getElementById("videoUrl").placeholder = "Only admin can load videos";
  }
});

// Error handler
socket.on("error", ({ message }) => {
  alert(message);
});

// Video loaded handler (broadcast from admin)
socket.on("videoLoaded", ({ videoUrl, isDirectVideo }) => {
  loadVideo(videoUrl);
});

// Video action handlers (synchronization)
socket.on("videoAction", ({ action, time }) => {
  // Don't sync admin's own actions
  if (isAdmin) return;
  
  const videoInfo = getActiveVideoElement();
  if (!videoInfo) return;
  
  const { element, type } = videoInfo;
  
  if (type === "video") {
    // HTML5 video player
    if (action === "play") {
      element.play().catch(err => console.log("Play failed:", err));
      isVideoPaused = false;
    } else if (action === "pause") {
      element.pause();
      isVideoPaused = true;
    } else if (action === "seek") {
      element.currentTime = time;
    }
  } else if (type === "iframe") {
    // Iframe video (YouTube, Vimeo, etc.)
    try {
      if (element.src && element.src.includes("youtube.com")) {
        if (action === "pause") {
          element.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
          isVideoPaused = true;
        } else if (action === "play") {
          element.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
          isVideoPaused = false;
        } else if (action === "seek") {
          element.contentWindow.postMessage(`{"event":"command","func":"seekTo","args":[${time},true]}`, '*');
        }
      }
    } catch (e) {
      console.log("Iframe control error:", e);
    }
  }
});

// Initialize video control buttons
function initializeVideoControls() {
  const playPauseBtn = document.getElementById("playPauseBtn");
  const seekBackBtn = document.getElementById("seekBackBtn");
  const seekForwardBtn = document.getElementById("seekForwardBtn");
  
  if (playPauseBtn) {
    playPauseBtn.onclick = handlePlayPause;
  }
  
  if (seekBackBtn) {
    seekBackBtn.onclick = handleSeekBack;
  }
  
  if (seekForwardBtn) {
    seekForwardBtn.onclick = handleSeekForward;
  }
}

// Get current active video element
function getActiveVideoElement() {
  const videoPlayer = document.getElementById("videoPlayer");
  const videoPlayerIframe = document.getElementById("videoPlayerIframe");
  
  // Check if HTML5 video is active
  if (videoPlayer && videoPlayer.style.display !== "none" && videoPlayer.src) {
    return { element: videoPlayer, type: "video" };
  }
  
  // Check if iframe is active
  if (videoPlayerIframe && videoPlayerIframe.style.display !== "none" && videoPlayerIframe.src) {
    return { element: videoPlayerIframe, type: "iframe" };
  }
  
  // Fallback to currentVideoElement
  if (currentVideoElement) {
    return { 
      element: currentVideoElement, 
      type: currentVideoElement.tagName === "VIDEO" ? "video" : "iframe" 
    };
  }
  
  return null;
}

// Handle play/pause button
function handlePlayPause() {
  if (!isAdmin || !currentRoom) {
    console.log("Not admin or no room");
    return;
  }
  
  const videoInfo = getActiveVideoElement();
  if (!videoInfo) {
    console.log("No active video element");
    return;
  }
  
  const { element, type } = videoInfo;
  const btn = document.getElementById("playPauseBtn");
  
  if (type === "video") {
    // HTML5 video player
    if (element.paused) {
      element.play().then(() => {
        isVideoPaused = false;
        btn.innerHTML = "<span>⏸️ Pause</span>";
        socket.emit("videoAction", { roomId: currentRoom, action: "play", time: element.currentTime });
      }).catch(err => {
        console.error("Error playing video:", err);
      });
    } else {
      element.pause();
      isVideoPaused = true;
      btn.innerHTML = "<span>▶️ Play</span>";
      socket.emit("videoAction", { roomId: currentRoom, action: "pause", time: element.currentTime });
    }
  } else if (type === "iframe") {
    // Iframe video (YouTube, Vimeo, etc.)
    try {
      if (isVideoPaused) {
        // Try YouTube API first
        if (element.src && element.src.includes("youtube.com")) {
          element.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
        }
        isVideoPaused = false;
        btn.innerHTML = "<span>⏸️ Pause</span>";
        socket.emit("videoAction", { roomId: currentRoom, action: "play", time: 0 });
      } else {
        // Try YouTube API first
        if (element.src && element.src.includes("youtube.com")) {
          element.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
        }
        isVideoPaused = true;
        btn.innerHTML = "<span>▶️ Play</span>";
        socket.emit("videoAction", { roomId: currentRoom, action: "pause", time: 0 });
      }
    } catch (e) {
      console.error("Error controlling iframe video:", e);
    }
  }
}

// Handle seek back button
function handleSeekBack() {
  if (!isAdmin || !currentRoom) return;
  
  const videoInfo = getActiveVideoElement();
  if (!videoInfo) return;
  
  const { element, type } = videoInfo;
  
  if (type === "video") {
    // HTML5 video player
    element.currentTime = Math.max(0, element.currentTime - 10);
    socket.emit("videoAction", { roomId: currentRoom, action: "seek", time: element.currentTime });
  } else if (type === "iframe") {
    // Iframe video
    try {
      if (element.src && element.src.includes("youtube.com")) {
        element.contentWindow.postMessage('{"event":"command","func":"seekBy","args":[-10]}', '*');
      }
    } catch (e) {
      console.error("Error seeking iframe video:", e);
    }
  }
}

// Handle seek forward button
function handleSeekForward() {
  if (!isAdmin || !currentRoom) return;
  
  const videoInfo = getActiveVideoElement();
  if (!videoInfo) return;
  
  const { element, type } = videoInfo;
  
  if (type === "video") {
    // HTML5 video player
    element.currentTime += 10;
    socket.emit("videoAction", { roomId: currentRoom, action: "seek", time: element.currentTime });
  } else if (type === "iframe") {
    // Iframe video
    try {
      if (element.src && element.src.includes("youtube.com")) {
        element.contentWindow.postMessage('{"event":"command","func":"seekBy","args":[10]}', '*');
      }
    } catch (e) {
      console.error("Error seeking iframe video:", e);
    }
  }
}

// Update play button state when video state changes
function updatePlayButtonState() {
  const btn = document.getElementById("playPauseBtn");
  if (!btn || !isAdmin) return;
  
  const videoInfo = getActiveVideoElement();
  
  if (videoInfo && videoInfo.type === "video") {
    const videoElement = videoInfo.element;
    if (videoElement.paused) {
      btn.innerHTML = "<span>▶️ Play</span>";
      isVideoPaused = true;
    } else {
      btn.innerHTML = "<span>⏸️ Pause</span>";
      isVideoPaused = false;
    }
  }
}

// Initialize all controls when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  initializeVideoControls();
  
  const videoPlayer = document.getElementById("videoPlayer");
  if (videoPlayer) {
    videoPlayer.addEventListener("play", () => {
      updatePlayButtonState();
    });
    
    videoPlayer.addEventListener("pause", () => {
      updatePlayButtonState();
    });
    
    videoPlayer.addEventListener("loadedmetadata", () => {
      updatePlayButtonState();
    });
  }
});

// Also initialize if DOMContentLoaded already fired
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeVideoControls);
} else {
  initializeVideoControls();
}

// Handle user mute status
socket.on("userMuted", ({ muted }) => {
  if (muted && localStream) {
    localStream.getAudioTracks().forEach(track => {
      track.enabled = false;
    });
  } else if (!muted && localStream) {
    localStream.getAudioTracks().forEach(track => {
      track.enabled = true;
    });
  }
});

// Invite functionality
function updateInviteLink() {
  if (!currentRoom) return;
  
  const roomLink = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(currentRoom)}`;
  const roomLinkInput = document.getElementById("roomLinkInput");
  const roomCodeDisplay = document.getElementById("roomCodeDisplay");
  
  if (roomLinkInput) {
    roomLinkInput.value = roomLink;
  }
  
  if (roomCodeDisplay) {
    roomCodeDisplay.textContent = currentRoom.toUpperCase();
  }
}

function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showNotification("Copied to clipboard!");
    }).catch(err => {
      console.error("Failed to copy:", err);
      fallbackCopy(text);
    });
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.select();
  try {
    document.execCommand('copy');
    showNotification("Copied to clipboard!");
  } catch (err) {
    console.error("Fallback copy failed:", err);
    alert("Failed to copy. Please copy manually: " + text);
  }
  document.body.removeChild(textArea);
}

function showNotification(message) {
  // Create a simple notification
  const notification = document.createElement("div");
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--success);
    color: white;
    padding: 16px 24px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 10000;
    animation: slideInRight 0.3s ease;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = "slideOutRight 0.3s ease";
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 2000);
}

// Invite modal controls
document.getElementById("inviteBtn").onclick = () => {
  updateInviteLink();
  document.getElementById("inviteModal").style.display = "flex";
};

document.getElementById("closeInviteModal").onclick = () => {
  document.getElementById("inviteModal").style.display = "none";
};

// Close modal when clicking outside
document.getElementById("inviteModal").onclick = (e) => {
  if (e.target.id === "inviteModal") {
    document.getElementById("inviteModal").style.display = "none";
  }
};

// Copy link button
document.getElementById("copyLinkBtn").onclick = () => {
  const link = document.getElementById("roomLinkInput").value;
  copyToClipboard(link);
};

// Copy room code button
document.getElementById("copyRoomCode").onclick = () => {
  const roomCode = document.getElementById("roomCodeDisplay").textContent;
  copyToClipboard(roomCode);
};

// Share buttons
document.getElementById("shareWhatsApp").onclick = () => {
  const link = document.getElementById("roomLinkInput").value;
  const message = encodeURIComponent(`Join me in WatchTogether room: ${currentRoom}\n${link}`);
  window.open(`https://wa.me/?text=${message}`, '_blank');
};

document.getElementById("shareEmail").onclick = () => {
  const link = document.getElementById("roomLinkInput").value;
  const subject = encodeURIComponent(`Join me in WatchTogether room: ${currentRoom}`);
  const body = encodeURIComponent(`Join me in this WatchTogether room!\n\nRoom: ${currentRoom}\n\nLink: ${link}`);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
};

document.getElementById("shareTelegram").onclick = () => {
  const link = document.getElementById("roomLinkInput").value;
  const message = encodeURIComponent(`Join me in WatchTogether room: ${currentRoom}\n${link}`);
  window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${message}`, '_blank');
};

// Cleanup on disconnect
socket.on("disconnect", () => {
  stopVoiceChat();
});
