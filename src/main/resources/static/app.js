const connectOverlay = document.getElementById('connect-overlay');
const connectBtn = document.getElementById('connect-btn');
const nameInput = document.getElementById('name-input');
const connectLoader = document.getElementById('connect-loader');

const chatInputArea = document.getElementById('chat-input-area');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const messageContainer = document.getElementById('message-container');

const disconnectBar = document.getElementById('disconnect-bar');
const disconnectBtn = document.getElementById('disconnect-btn');

const connPill = document.getElementById('conn-pill');
const connText = document.getElementById('conn-text');
const displayName = document.getElementById('display-name');
const myAvatar = document.getElementById('my-avatar');

let stompClient = null;
let username = null;
// Default avatars map to a random seed using DiceBear
const avatarBaseUrl = 'https://api.dicebear.com/7.x/avataaars/svg?seed=';

function updateConnectionUI(connected) {
    if (connected) {
        connectOverlay.classList.add('hidden');
        chatInputArea.classList.remove('hidden');
        disconnectBar.classList.remove('hidden');
        
        connPill.classList.add('connected');
        connText.textContent = 'Connected';
        
        messageInput.focus();
    } else {
        connectOverlay.classList.remove('hidden');
        chatInputArea.classList.add('hidden');
        disconnectBar.classList.add('hidden');
        
        connPill.classList.remove('connected');
        connText.textContent = 'Disconnected';
        
        // Reset loader
        connectLoader.style.display = 'none';
        connectBtn.style.display = 'block';
    }
}

function connect() {
    username = nameInput.value.trim();
    if (!username) {
        nameInput.classList.add('error');
        setTimeout(() => nameInput.classList.remove('error'), 1000);
        return;
    }

    // Show loading
    connectBtn.style.display = 'none';
    connectLoader.style.display = 'block';

    // Update profile
    displayName.textContent = username;
    myAvatar.src = `${avatarBaseUrl}${encodeURIComponent(username)}`;

    const socket = new SockJS('/ws');
    stompClient = Stomp.over(socket);
    stompClient.debug = null; // Disable debug to keep console clean

    stompClient.connect({}, function (frame) {
        updateConnectionUI(true);
        
        stompClient.subscribe('/topic/public', function (message) {
            onMessageReceived(JSON.parse(message.body));
        });

        // Tell the server we joined
        stompClient.send("/app/chat.addUser",
            {},
            JSON.stringify({sender: username, type: 'JOIN'})
        );

    }, function(error) {
        showSystemAlert('Connection Failed! Ensure the backend is running and reachable.');
        updateConnectionUI(false);
    });
}

function disconnect() {
    if (stompClient !== null) {
        stompClient.send("/app/chat.addUser", {}, JSON.stringify({sender: username, type: 'LEAVE'}));
        stompClient.disconnect();
    }
    updateConnectionUI(false);
}

function sendMessage() {
    const content = messageInput.value.trim();

    if (content && stompClient) {
        const chatMessage = {
            sender: username,
            content: content,
            type: 'CHAT'
        };

        stompClient.send("/app/chat.sendMessage", {}, JSON.stringify(chatMessage));
        messageInput.value = '';
    }
}

function onMessageReceived(payload) {
    if (payload.type === 'JOIN') {
        if(payload.sender !== username) {
            showSystemAlert(`${payload.sender} joined the room.`);
        }
    } else if (payload.type === 'LEAVE') {
        showSystemAlert(`${payload.sender} left the room.`);
    } else {
        const isMe = payload.sender === username;
        appendMessage(payload.sender, payload.content, isMe ? 'sent' : 'received');
    }
}

function appendMessage(sender, content, type) {
    const messageEl = document.createElement('div');
    messageEl.classList.add('message', type);
    
    // Add sender info
    const senderEl = document.createElement('div');
    senderEl.classList.add('sender');
    senderEl.textContent = sender;
    messageEl.appendChild(senderEl);

    // Add content bubble
    const contentEl = document.createElement('div');
    contentEl.classList.add('content');
    contentEl.textContent = content;
    messageEl.appendChild(contentEl);

    messageContainer.appendChild(messageEl);
    scrollToBottom();
}

function showSystemAlert(text) {
    const sysEl = document.createElement('div');
    sysEl.classList.add('message', 'system-alert');
    sysEl.textContent = text;
    messageContainer.appendChild(sysEl);
    scrollToBottom();
}

function scrollToBottom() {
    messageContainer.scrollTo({
        top: messageContainer.scrollHeight,
        behavior: 'smooth'
    });
}

// Event Listeners
connectBtn.addEventListener('click', connect);

nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') connect();
});

disconnectBtn.addEventListener('click', disconnect);

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

// Enable/Disable send button based on input
messageInput.addEventListener('input', () => {
    if (messageInput.value.trim().length > 0) {
        sendBtn.removeAttribute('disabled');
        sendBtn.style.opacity = '1';
    } else {
        sendBtn.setAttribute('disabled', 'true');
        sendBtn.style.opacity = '0.5';
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Initial UI state setup
    sendBtn.setAttribute('disabled', 'true');
    sendBtn.style.opacity = '0.5';
});

// Let's add loader CSS dynamically for ease
const style = document.createElement('style');
style.innerHTML = `
.loader-spinner {
  width: 24px;
  height: 24px;
  margin: 0 auto;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: #fff;
  animation: spin 1s ease-in-out infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.error { border-color: #ef4444 !important; box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.1) !important; }
`;
document.head.appendChild(style);
