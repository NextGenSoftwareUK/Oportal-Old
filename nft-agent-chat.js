/**
 * NFT Agent Chat Component
 * Chat interface for NFTs that have linked AI agents
 */

const nftAgentChatState = {
    currentNFT: null,
    messages: [],
    loading: false,
    agentEndpoint: null
};

/**
 * Initialize NFT Agent Chat
 */
function initNFTAgentChat() {
    // Will be called when NFT with agent is selected
}

/**
 * Check if NFT has an agent linked
 */
function nftHasAgent(nft) {
    // Check multiple possible locations for agent metadata
    const hasAgent = !!(nft.metaData?.AgentId || 
                        nft.metaData?.AgentEndpoint ||
                        nft.metaData?.agentId ||
                        nft.metaData?.agentEndpoint ||
                        nft.metaData?.AgentName ||
                        nft.metaData?.agentName ||
                        nft.MetaData?.AgentId ||
                        nft.MetaData?.AgentEndpoint ||
                        nft.MetaData?.agentId ||
                        nft.MetaData?.agentEndpoint);
    
    if (hasAgent) {
        console.log('[NFT Agent Chat] NFT has agent:', {
            nftId: nft.id,
            title: nft.title,
            metaData: nft.metaData,
            MetaData: nft.MetaData
        });
    }
    
    return hasAgent;
}

/**
 * Get agent endpoint from NFT
 */
function getAgentEndpoint(nft) {
    // Check various possible metadata keys
    // Default to localhost:8081 if agent exists but no endpoint specified
    const endpoint = nft.metaData?.AgentEndpoint || 
                    nft.metaData?.agentEndpoint ||
                    nft.metaData?.AgentCard?.connection?.endpoint ||
                    nft.MetaData?.AgentEndpoint ||
                    nft.MetaData?.agentEndpoint ||
                    nft.MetaData?.AgentCard?.connection?.endpoint;
    
    // If NFT has agent but no endpoint, use default
    if (!endpoint && nftHasAgent(nft)) {
        console.log('[NFT Agent Chat] Agent detected but no endpoint, using default');
        return 'http://localhost:8081/api/agent/chat';
    }
    
    return endpoint || null;
}

/**
 * Show agent chat for an NFT
 */
function showNFTAgentChat(nft) {
    if (!nftHasAgent(nft)) {
        console.warn('NFT does not have an agent linked');
        return;
    }

    const agentEndpoint = getAgentEndpoint(nft);
    if (!agentEndpoint) {
        console.warn('NFT has agent but no endpoint configured');
        return;
    }

    nftAgentChatState.currentNFT = nft;
    nftAgentChatState.agentEndpoint = agentEndpoint;
    nftAgentChatState.messages = [];

    // Create chat modal
    const modal = document.createElement('div');
    modal.id = 'nft-agent-chat-modal';
    modal.className = 'modal-overlay';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 1rem;
    `;

    modal.innerHTML = `
        <div style="
            background: var(--bg-primary, #1a1a1a);
            border-radius: 12px;
            width: 100%;
            max-width: 600px;
            max-height: 80vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        ">
            <!-- Header -->
            <div style="
                padding: 1.5rem;
                border-bottom: 1px solid var(--border-color, #333);
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <div>
                    <h3 style="
                        margin: 0;
                        color: var(--text-primary, #fff);
                        font-size: 1.25rem;
                        font-weight: 600;
                    ">💬 Chat with OASIS Assistant</h3>
                    <p style="
                        margin: 0.25rem 0 0 0;
                        color: var(--text-secondary, #999);
                        font-size: 0.875rem;
                    ">Ask questions about the OASIS codebase</p>
                </div>
                <button onclick="closeNFTAgentChat()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary, #999);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                    line-height: 1;
                ">×</button>
            </div>

            <!-- Messages -->
            <div id="nft-agent-chat-messages" style="
                flex: 1;
                overflow-y: auto;
                padding: 1.5rem;
                display: flex;
                flex-direction: column;
                gap: 1rem;
                min-height: 300px;
                max-height: 400px;
            ">
                <div class="agent-message" style="
                    background: var(--bg-secondary, #2a2a2a);
                    padding: 1rem;
                    border-radius: 8px;
                    color: var(--text-primary, #fff);
                    max-width: 80%;
                    align-self: flex-start;
                ">
                    <div style="
                        font-weight: 600;
                        margin-bottom: 0.5rem;
                        color: var(--text-primary, #fff);
                        font-size: 0.875rem;
                    ">OASIS Assistant</div>
                    <div style="
                        color: var(--text-secondary, #ccc);
                        font-size: 0.9375rem;
                        line-height: 1.5;
                    ">
                        Hello! I'm your OASIS Codebase Assistant. I can help you understand the OASIS codebase, APIs, architecture, and implementation details. What would you like to know?
                    </div>
                </div>
            </div>

            <!-- Input -->
            <div style="
                padding: 1.5rem;
                border-top: 1px solid var(--border-color, #333);
            ">
                <div style="display: flex; gap: 0.75rem;">
                    <input 
                        type="text" 
                        id="nft-agent-chat-input" 
                        placeholder="Ask about OASIS codebase..."
                        style="
                            flex: 1;
                            padding: 0.75rem 1rem;
                            background: var(--bg-secondary, #2a2a2a);
                            border: 1px solid var(--border-color, #333);
                            border-radius: 8px;
                            color: var(--text-primary, #fff);
                            font-size: 0.9375rem;
                            outline: none;
                        "
                        onkeypress="if(event.key === 'Enter') sendAgentMessage()"
                    >
                    <button 
                        onclick="sendAgentMessage()" 
                        id="nft-agent-send-btn"
                        style="
                            padding: 0.75rem 1.5rem;
                            background: var(--accent-color, #3b82f6);
                            color: white;
                            border: none;
                            border-radius: 8px;
                            font-weight: 500;
                            cursor: pointer;
                            font-size: 0.9375rem;
                        "
                    >Send</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeNFTAgentChat();
        }
    });

    // Focus input
    setTimeout(() => {
        const input = document.getElementById('nft-agent-chat-input');
        if (input) input.focus();
    }, 100);
}

/**
 * Close agent chat
 */
function closeNFTAgentChat() {
    const modal = document.getElementById('nft-agent-chat-modal');
    if (modal) {
        modal.remove();
    }
    nftAgentChatState.currentNFT = null;
    nftAgentChatState.messages = [];
    nftAgentChatState.agentEndpoint = null;
}

/**
 * Send message to agent
 */
async function sendAgentMessage() {
    const input = document.getElementById('nft-agent-chat-input');
    const sendBtn = document.getElementById('nft-agent-send-btn');
    const messagesContainer = document.getElementById('nft-agent-chat-messages');

    if (!input || !input.value.trim()) return;

    const question = input.value.trim();
    input.value = '';
    
    // Disable input while processing
    input.disabled = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending...';

    // Add user message to UI
    addChatMessage('user', question);

    // Show loading indicator
    const loadingId = addChatMessage('agent', 'Thinking...', true);

    try {
        // Get auth token
        refreshNFTGalleryAuth();
        const authToken = nftGalleryState.authToken || 
                         (typeof authStore !== 'undefined' && authStore.getAuthToken ? authStore.getAuthToken() : null) ||
                         (localStorage.getItem('oasis_auth') ? JSON.parse(localStorage.getItem('oasis_auth')).token : null);

        // Call agent endpoint
        const response = await fetch(nftAgentChatState.agentEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
            },
            body: JSON.stringify({
                question: question,
                avatar_id: nftGalleryState.avatarId,
                nft_id: nftAgentChatState.currentNFT?.id,
                context: {
                    nft_symbol: nftAgentChatState.currentNFT?.symbol,
                    nft_title: nftAgentChatState.currentNFT?.title
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Agent service returned ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        // Remove loading message
        removeChatMessage(loadingId);

        // Add agent response
        addChatMessage('agent', data.answer || data.message || 'I received your question but could not generate a response.');

        // Store message in state
        nftAgentChatState.messages.push({
            role: 'user',
            content: question
        });
        nftAgentChatState.messages.push({
            role: 'agent',
            content: data.answer || data.message
        });

    } catch (error) {
        console.error('Error calling agent:', error);
        
        // Remove loading message
        removeChatMessage(loadingId);
        
        // Show error message
        addChatMessage('agent', `Sorry, I encountered an error: ${error.message}. Please make sure the agent service is running and accessible.`);
    } finally {
        // Re-enable input
        input.disabled = false;
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send';
        input.focus();
    }
}

/**
 * Add chat message to UI
 */
function addChatMessage(role, content, isLoading = false) {
    const messagesContainer = document.getElementById('nft-agent-chat-messages');
    if (!messagesContainer) return null;

    const messageId = `msg-${Date.now()}-${Math.random()}`;
    const isUser = role === 'user';

    const messageDiv = document.createElement('div');
    messageDiv.id = messageId;
    messageDiv.className = `${role}-message`;
    messageDiv.style.cssText = `
        background: ${isUser ? 'var(--accent-color, #3b82f6)' : 'var(--bg-secondary, #2a2a2a)'};
        padding: 1rem;
        border-radius: 8px;
        color: ${isUser ? 'white' : 'var(--text-primary, #fff)'};
        max-width: 80%;
        align-self: ${isUser ? 'flex-end' : 'flex-start'};
        ${isLoading ? 'opacity: 0.7;' : ''}
    `;

    if (!isUser) {
        messageDiv.innerHTML = `
            <div style="
                font-weight: 600;
                margin-bottom: 0.5rem;
                color: var(--text-primary, #fff);
                font-size: 0.875rem;
            ">OASIS Assistant</div>
            <div style="
                color: ${isUser ? 'white' : 'var(--text-secondary, #ccc)'};
                font-size: 0.9375rem;
                line-height: 1.5;
                white-space: pre-wrap;
            ">${escapeHtml(content)}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div style="
                color: white;
                font-size: 0.9375rem;
                line-height: 1.5;
                white-space: pre-wrap;
            ">${escapeHtml(content)}</div>
        `;
    }

    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    return messageId;
}

/**
 * Remove chat message
 */
function removeChatMessage(messageId) {
    const message = document.getElementById(messageId);
    if (message) {
        message.remove();
    }
}

/**
 * Refresh auth (reuse from nft-gallery.js)
 */
function refreshNFTGalleryAuth() {
    if (typeof refreshNFTGalleryAuth === 'function') {
        // Use the function from nft-gallery.js if available
        return;
    }
    // Fallback implementation
    if (typeof authStore !== 'undefined' && authStore.getAuthToken) {
        nftGalleryState.authToken = authStore.getAuthToken();
        nftGalleryState.avatarId = authStore.getAvatarId();
    }
}

/**
 * Escape HTML
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Export functions
if (typeof window !== 'undefined') {
    window.showNFTAgentChat = showNFTAgentChat;
    window.closeNFTAgentChat = closeNFTAgentChat;
    window.sendAgentMessage = sendAgentMessage;
    window.nftHasAgent = nftHasAgent;
    window.nftAgentChatState = nftAgentChatState;
}
