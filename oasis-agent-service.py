#!/usr/bin/env python3
"""
OASIS Codebase Agent Service
Simple agent service that can answer questions about the OASIS codebase.
This is a basic implementation - can be enhanced with RAG later.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
from pathlib import Path

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests

# Basic knowledge base (can be replaced with RAG later)
CODEBASE_KNOWLEDGE = {
    "oasis_api": {
        "description": "OASIS API provides 500+ endpoints for avatars, NFTs, wallets, karma, data management, and more.",
        "endpoints": {
            "avatars": "/api/avatar/*",
            "nfts": "/api/nft/*",
            "wallets": "/api/wallet/*",
            "karma": "/api/karma/*",
            "data": "/api/data/*"
        }
    },
    "star_api": {
        "description": "STAR API provides 500+ endpoints for missions, quests, celestial bodies, OAPPs, and templates.",
        "endpoints": {
            "missions": "/api/missions/*",
            "quests": "/api/quests/*",
            "celestial": "/api/celestial/*",
            "oapps": "/api/oapps/*"
        }
    },
    "nft_system": {
        "description": "OASIS NFT system supports cross-chain NFTs, GeoNFTs, x402 revenue sharing, and agent linking.",
        "features": ["Cross-chain support", "GeoNFTs", "x402 revenue sharing", "Agent linking", "Metadata storage"]
    },
    "agent_system": {
        "description": "A2A (Agent-to-Agent) protocol enables AI agents to communicate and share capabilities.",
        "features": ["Agent registration", "Capability discovery", "SERV service registry", "NFT linking"]
    }
}

@app.route('/api/agent/chat', methods=['POST'])
def chat():
    """Handle chat requests from NFT holders"""
    try:
        data = request.json
        question = data.get('question', '').lower()
        avatar_id = data.get('avatar_id')
        nft_id = data.get('nft_id')
        
        if not question:
            return jsonify({
                "error": "Question is required"
            }), 400
        
        # Simple keyword-based responses (can be enhanced with RAG)
        answer = generate_answer(question)
        
        return jsonify({
            "answer": answer,
            "sources": ["OASIS Codebase Knowledge Base"],
            "avatar_id": avatar_id,
            "nft_id": nft_id
        })
        
    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500

def generate_answer(question):
    """Generate answer based on question (simple implementation)"""
    
    # Check for keywords and provide relevant information
    if any(word in question for word in ['nft', 'token', 'mint']):
        return """OASIS NFT System:
        
- **Cross-Chain Support**: Mint NFTs on Solana, Ethereum, Polygon, and more
- **GeoNFTs**: Place NFTs at real-world coordinates for AR/VR experiences
- **x402 Revenue Sharing**: Enable automatic payment distribution to NFT holders
- **Agent Linking**: Link AI agents to NFTs for additional utility
- **Metadata Storage**: Store metadata on-chain or off-chain (IPFS, MongoDB)

Key endpoints:
- `POST /api/nft/mint-nft` - Mint a new NFT
- `GET /api/nft/load-all-nfts-for_avatar/{avatarId}` - Get all NFTs for an avatar
- `POST /api/nft/place-geo-nft` - Place NFT at coordinates
- `POST /api/nft/send-nft` - Transfer NFT to another wallet"""
    
    elif any(word in question for word in ['api', 'endpoint', 'route']):
        return """OASIS API Endpoints:

**OASIS API** (500+ endpoints):
- Avatars: `/api/avatar/*` - Create, authenticate, update avatars
- NFTs: `/api/nft/*` - Mint, send, load NFTs
- Wallets: `/api/wallet/*` - Create wallets, send transactions
- Karma: `/api/karma/*` - Reputation system
- Data: `/api/data/*` - Holons, file storage, search

**STAR API** (500+ endpoints):
- Missions: `/api/missions/*` - Mission management
- Quests: `/api/quests/*` - Quest system
- Celestial: `/api/celestial/*` - Stars, planets, moons
- OAPPs: `/api/oapps/*` - OASIS Applications

Base URL: `https://localhost:5004` (local) or `https://api.oasisweb4.com` (production)"""
    
    elif any(word in question for word in ['agent', 'a2a', 'ai']):
        return """OASIS Agent System (A2A Protocol):

**Agent Registration**:
1. Register agent avatar: `POST /api/avatar/register` (avatarType: "Agent")
2. Authenticate: `POST /api/avatar/authenticate`
3. Register capabilities: `POST /api/a2a/agent/capabilities`
4. Register as SERV service: `POST /api/a2a/agent/register-service`

**Agent Features**:
- Capability discovery via SERV infrastructure
- Agent-to-Agent communication (JSON-RPC 2.0)
- NFT linking (agents can be represented as NFTs)
- Service registry for agent discovery

**Linking Agent to NFT**:
Store `AgentId` and `AgentEndpoint` in NFT metadata to enable chat functionality."""
    
    elif any(word in question for word in ['holon', 'data', 'storage']):
        return """OASIS Holon System:

**Holons** are universal data containers that work across all platforms:
- Parent-child relationships (infinite nesting)
- Cross-platform compatibility
- Real-time synchronization
- Version control and history

**Storage Providers**:
- MongoDB, Neo4j, SQLite (databases)
- IPFS, Holochain (decentralized)
- LocalFile, Blockchain (on-chain)

**Key Endpoints**:
- `POST /api/data/save-holon` - Save/create holon
- `GET /api/data/load-holon/{id}` - Load holon
- `POST /api/data/search-holons` - Search holons
- `GET /api/data/load-holons-for-parent/{parentId}` - Get child holons"""
    
    elif any(word in question for word in ['wallet', 'transaction', 'send']):
        return """OASIS Wallet System:

**Multi-Chain Support**:
- Solana, Ethereum, Polygon, Arbitrum, Base, and more
- Automatic wallet creation for avatars
- Cross-chain transactions

**Key Endpoints**:
- `GET /api/wallet/avatar/{avatarId}/wallets` - Get all wallets
- `POST /api/wallet/avatar/{avatarId}/create-wallet` - Create wallet
- `POST /api/wallet/send-token` - Send tokens
- `GET /api/wallet/transaction/{hash}` - Get transaction details"""
    
    elif any(word in question for word in ['karma', 'reputation']):
        return """OASIS Karma System:

**Karma Types**:
- Positive: HelpOthers, BeAHero, ShareKnowledge, etc.
- Negative: HarmOthers, SpreadMisinformation, etc.

**Key Endpoints**:
- `GET /api/karma/{avatarId}` - Get karma score
- `POST /api/karma/add` - Add positive karma
- `POST /api/karma/remove` - Remove karma (negative)
- `GET /api/karma/stats/{avatarId}` - Get karma statistics"""
    
    else:
        return """I'm the OASIS Codebase Assistant! I can help you understand:

- **OASIS API**: 500+ endpoints for avatars, NFTs, wallets, karma, data
- **STAR API**: 500+ endpoints for missions, quests, celestial bodies, OAPPs
- **NFT System**: Cross-chain NFTs, GeoNFTs, x402 revenue sharing
- **Agent System**: A2A protocol, agent registration, capability discovery
- **Holon System**: Universal data containers with parent-child relationships
- **Wallet System**: Multi-chain wallet management and transactions
- **Karma System**: Reputation and reward system

Ask me specific questions like:
- "How do I mint an NFT?"
- "What are the OASIS API endpoints?"
- "How do agents work in OASIS?"
- "What is a holon?"

I can provide detailed information about any of these topics!"""

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8081))  # Changed to 8081 to avoid conflict
    print(f"🚀 OASIS Agent Service starting on http://0.0.0.0:{port}")
    print(f"📡 Endpoint: http://localhost:{port}/api/agent/chat")
    app.run(host='0.0.0.0', port=port, debug=True)
