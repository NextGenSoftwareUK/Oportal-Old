# API Integration Method Comparison

## Overview
This document compares how different AI generation APIs are integrated in the OASIS system.

## Comparison Table

| API | Method | Response Type | Authentication | Polling | Timeout |
|-----|--------|---------------|----------------|---------|---------|
| **Glif.app** | Direct HTTP POST | `imageUrl` (string) | Bearer Token | ❌ No | 2 minutes |
| **Nano Banana** | Async with Task Polling | `imageUrl` (string) | Bearer Token | ✅ Yes (6s intervals) | 3 minutes |
| **LTX.io** | Direct HTTP POST | `videoBase64` (binary) | Bearer Token | ❌ No | 5-10 minutes |

## Detailed Comparison

### 1. Glif.app (Image Generation)
```typescript
// Direct synchronous call
POST https://simple-api.glif.app
Headers: Authorization: Bearer {token}
Body: { id: workflowId, inputs: { input1: prompt } }
Response: { output: "https://..." } // Image URL
```

**Characteristics:**
- ✅ Simple, direct API call
- ✅ Returns image URL immediately
- ✅ Fast (usually < 30 seconds)
- ❌ Requires workflow ID selection

### 2. Nano Banana (Image Generation)
```typescript
// Step 1: Submit task
POST https://api.nanobananaapi.ai/api/v1/nanobanana/generate-pro
Response: { data: { taskId: "..." } }

// Step 2: Poll for completion (every 6 seconds)
GET https://api.nanobananaapi.ai/api/v1/common/get-task-details?taskId={taskId}
Response: { data: { status: "completed", imageUrl: "..." } }
```

**Characteristics:**
- ✅ Supports reference images (up to 8)
- ✅ Higher quality output
- ⚠️ Requires async polling (more complex)
- ⚠️ Slower (polling adds delay)

### 3. LTX.io (Video Generation)
```typescript
// Direct synchronous call (but longer timeout)
POST https://api.ltx.video/v1/text-to-video
Headers: Authorization: Bearer {token}
Body: { prompt, model, duration, resolution, aspect_ratio, fps }
Response: MP4 binary data (arraybuffer)
```

**Characteristics:**
- ✅ Simple, direct API call (like Glif)
- ✅ Returns video directly (no polling needed)
- ✅ Supports both text-to-video and image-to-video
- ⚠️ Longer generation time (minutes, not seconds)
- ⚠️ Returns binary data (base64), not URL

## Backend Implementation Pattern

All three follow the **same pattern** in the backend:

1. **Read API token** from environment variable or OASIS_DNA.json
2. **Validate request** parameters
3. **Call external API** using HttpClient
4. **Handle response** (URL for images, base64 for video)
5. **Return OASISResult** with standardized format

### Example: VideoController (LTX)
```csharp
// Same pattern as AIController (OpenAI) and others
string apiToken = Environment.GetEnvironmentVariable("LTX_API_TOKEN");
_httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {apiToken}");
var response = await _httpClient.PostAsync(endpoint, content);
```

## Key Differences

### Response Handling
- **Glif/Nano Banana**: Return `imageUrl` → Frontend displays image
- **LTX**: Return `videoBase64` → Frontend converts to blob/URL for video player

### Timeout Settings
- **Glif**: 2 minutes (images are fast)
- **Nano Banana**: 3 minutes (with polling overhead)
- **LTX**: 10 minutes (videos take longer to generate)

### Complexity
- **Glif**: Simplest (direct call, URL response)
- **LTX**: Simple (direct call, binary response)
- **Nano Banana**: More complex (requires polling logic)

## Conclusion

**Yes, LTX uses the same method as Glif** - both are direct synchronous API calls with Bearer token authentication. The main differences are:
- LTX returns binary data (video) instead of a URL (image)
- LTX has a longer timeout (videos take longer)
- LTX supports two modes (text-to-video and image-to-video)

The backend implementation follows the exact same pattern as other external API integrations (OpenAI, Glif, etc.).
