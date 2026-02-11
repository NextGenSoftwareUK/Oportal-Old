/**
 * Notification System for OASIS Portal
 * Displays toast-style notifications in the top-right corner
 */

const notificationState = {
    notifications: [],
    container: null
};

/**
 * Initialize notification system
 */
function initNotifications() {
    // Create notification container if it doesn't exist
    if (!notificationState.container) {
        const container = document.createElement('div');
        container.id = 'notification-container';
        container.className = 'notification-container';
        document.body.appendChild(container);
        notificationState.container = container;
    }
}

/**
 * Show a notification
 * @param {Object} options - Notification options
 * @param {string} options.title - Notification title
 * @param {string} options.message - Notification message
 * @param {string} options.type - Notification type: 'success', 'error', 'info', 'warning'
 * @param {number} options.duration - Auto-dismiss duration in ms (default: 5000)
 * @param {string} options.imageUrl - Optional image URL to display
 * @param {Object} options.data - Optional additional data (e.g., NFT details)
 */
function showNotification(options) {
    initNotifications();
    
    const {
        title,
        message,
        type = 'info',
        duration = 5000,
        imageUrl = null,
        data = null
    } = options;

    const notificationId = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const notification = {
        id: notificationId,
        title,
        message,
        type,
        imageUrl,
        data,
        timestamp: Date.now()
    };

    notificationState.notifications.push(notification);
    renderNotification(notification);
    
    // Auto-dismiss after duration
    if (duration > 0) {
        setTimeout(() => {
            dismissNotification(notificationId);
        }, duration);
    }

    return notificationId;
}

/**
 * Render a notification element
 */
function renderNotification(notification) {
    const { id, title, message, type, imageUrl, data } = notification;
    
    const notificationEl = document.createElement('div');
    notificationEl.id = id;
    notificationEl.className = `notification notification-${type}`;
    
    // Icon based on type
    let icon = 'ℹ️';
    if (type === 'success') icon = '✓';
    else if (type === 'error') icon = '✕';
    else if (type === 'warning') icon = '⚠';
    
    // Build notification content
    let content = `
        <div class="notification-content">
            <div class="notification-icon">${icon}</div>
            <div class="notification-body">
                <div class="notification-title">${escapeHtml(title)}</div>
                <div class="notification-message">${escapeHtml(message)}</div>
    `;
    
    // Add NFT image if available
    if (imageUrl) {
        content += `
            <div class="notification-image">
                <img src="${escapeHtml(imageUrl)}" alt="NFT" onerror="this.style.display='none'" />
            </div>
        `;
    }
    
    // Add NFT details if available
    if (data && data.nftTokenAddress) {
        content += `
            <div class="notification-details">
                <div class="notification-detail-item">
                    <span class="detail-label">Token:</span>
                    <code class="detail-value">${escapeHtml(data.nftTokenAddress.substring(0, 8) + '...' + data.nftTokenAddress.substring(data.nftTokenAddress.length - 8))}</code>
                </div>
        `;
        if (data.mintTransactionHash) {
            content += `
                <div class="notification-detail-item">
                    <span class="detail-label">Tx:</span>
                    <code class="detail-value">${escapeHtml(data.mintTransactionHash.substring(0, 8) + '...' + data.mintTransactionHash.substring(data.mintTransactionHash.length - 8))}</code>
                </div>
            `;
        }
        content += `</div>`;
    }
    
    content += `
            </div>
            <button class="notification-close" onclick="dismissNotification('${id}')" aria-label="Close">×</button>
        </div>
    `;
    
    notificationEl.innerHTML = content;
    
    // Add click handler to view NFT if data available
    if (data && data.nftTokenAddress) {
        notificationEl.style.cursor = 'pointer';
        notificationEl.addEventListener('click', () => {
            // Switch to NFTs tab and refresh gallery
            if (typeof switchTab === 'function') {
                switchTab('nfts');
            }
            if (typeof loadNFTs === 'function') {
                setTimeout(() => loadNFTs(), 500);
            }
            dismissNotification(id);
        });
    }
    
    notificationState.container.appendChild(notificationEl);
    
    // Trigger animation
    setTimeout(() => {
        notificationEl.classList.add('notification-visible');
    }, 10);
}

/**
 * Dismiss a notification
 */
function dismissNotification(notificationId) {
    const notificationEl = document.getElementById(notificationId);
    if (notificationEl) {
        notificationEl.classList.add('notification-dismissing');
        setTimeout(() => {
            notificationEl.remove();
            notificationState.notifications = notificationState.notifications.filter(n => n.id !== notificationId);
        }, 300);
    }
}

/**
 * Show NFT mint success notification
 */
function showNFTMintNotification(nftData) {
    const nft = nftData.web3NFTs && nftData.web3NFTs.length > 0 ? nftData.web3NFTs[0] : nftData;
    
    const title = nft.title || nft.symbol || 'NFT Minted';
    const message = `Your NFT "${title}" has been successfully minted!`;
    const imageUrl = nft.imageUrl || nft.image || null;
    
    const data = {
        nftTokenAddress: nft.nftTokenAddress || nft.tokenAddress,
        mintTransactionHash: nft.mintTransactionHash || nft.transactionHash,
        sendNFTTransactionHash: nft.sendNFTTransactionHash,
        sendToAddress: nft.sendToAddressAfterMinting
    };
    
    return showNotification({
        title: '🎨 NFT Minted Successfully',
        message,
        type: 'success',
        duration: 8000, // Longer duration for NFT notifications
        imageUrl,
        data
    });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotifications);
} else {
    initNotifications();
}

// Export functions to global scope
window.showNotification = showNotification;
window.showNFTMintNotification = showNFTMintNotification;
window.dismissNotification = dismissNotification;
