# OASIS Agent Service Setup

## Quick Start

The agent service is ready to deploy! Here's how to get it running:

### 1. Install Dependencies

```bash
cd /Users/maxgershfield/OASIS_CLEAN/oportal-repo
pip install -r requirements-agent.txt
```

### 2. Run the Service

```bash
python oasis-agent-service.py
```

The service will start on `http://localhost:8080`

### 3. Test the Service

```bash
curl -X POST http://localhost:8080/api/agent/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "How do I mint an NFT?", "avatar_id": "test"}'
```

### 4. Update NFT with Agent Endpoint

Once deployed, update the "Foreign Relations" NFT metadata with your deployed endpoint URL:

```javascript
// If deploying to a server, update the endpoint:
AgentEndpoint: "https://your-server.com/api/agent/chat"

// For local development:
AgentEndpoint: "http://localhost:8080/api/agent/chat"
```

## Current Configuration

- **Agent Avatar ID**: `336c3b0d-2e5c-497a-bcfe-7cc70d92f835`
- **Agent Username**: `oasis_codebase_agent`
- **Agent Endpoint** (in NFT): `http://localhost:8080/api/agent/chat`
- **NFT ID**: `721a6a5e-a7d1-4b26-b5b8-e6ee02a33be1` (Foreign Relations)

## Next Steps: Add RAG

To add full RAG (Retrieval Augmented Generation) capability:

1. Install additional dependencies:
```bash
pip install langchain openai chromadb
```

2. Update `oasis-agent-service.py` to:
   - Load and index the OASIS codebase
   - Use vector search for better answers
   - Reference actual code files in responses

See `Docs/NFT_AGENT_CODEBASE_KNOWLEDGE_GUIDE.md` for full RAG implementation details.

## Deployment Options

- **Local**: Run `python oasis-agent-service.py`
- **Docker**: Create Dockerfile and deploy to container
- **Cloud**: Deploy to AWS, GCP, Azure, Railway, etc.
- **OASIS Hosting**: Future option for OASIS-managed hosting
