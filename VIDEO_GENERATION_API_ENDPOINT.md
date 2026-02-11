# Video Generation API Endpoint

## Overview
This document describes the backend API endpoint needed to support video generation in the OASIS Portal NFT Mint Studio.

## Endpoint
**POST** `/api/video/generate`

## Request Body
```json
{
  "mode": "text-to-video" | "image-to-video",
  "prompt": "string (required for text-to-video, optional for image-to-video)",
  "imageUrl": "string (required for image-to-video)",
  "model": "ltx-2-fast" | "ltx-2-pro",
  "duration": number (1-20 seconds),
  "resolution": "string (e.g., '1920x1080')",
  "aspectRatio": "string (e.g., '16:9')",
  "fps": number (default: 24)
}
```

## Response
```json
{
  "isError": false,
  "result": {
    "videoBase64": "string (base64 encoded MP4)",
    "videoUrl": "string (optional, if video is uploaded to IPFS)"
  },
  "message": "Video generated successfully"
}
```

## Implementation Notes

### Option 1: Direct MCP Tool Call
The endpoint should call the MCP `ltx_generate_video` tool:

```csharp
[HttpPost("generate")]
public async Task<IActionResult> GenerateVideo([FromBody] VideoGenerationRequest request)
{
    // Call MCP tool: ltx_generate_video
    // For text-to-video:
    //   - Use generateVideoWithLTX method from OASISClient
    // For image-to-video:
    //   - Use generateVideoFromImageWithLTX method from OASISClient
    
    // The MCP client is already set up in MCP/src/clients/oasisClient.ts
    // You'll need to expose this through a C# wrapper or call the MCP server directly
}
```

### Option 2: Direct LTX API Call
Alternatively, call the LTX.io API directly from the backend:

```csharp
[HttpPost("generate")]
public async Task<IActionResult> GenerateVideo([FromBody] VideoGenerationRequest request)
{
    var ltxApiUrl = "https://api.ltx.io/v1"; // Check actual LTX API URL
    var ltxApiToken = Configuration["LTX:ApiToken"]; // From appsettings.json
    
    HttpClient client = new HttpClient();
    client.DefaultRequestHeaders.Authorization = 
        new AuthenticationHeaderValue("Bearer", ltxApiToken);
    
    var payload = new
    {
        prompt = request.Prompt,
        model = request.Model ?? "ltx-2-fast",
        duration = request.Duration ?? 5,
        resolution = request.Resolution ?? "1920x1080",
        aspect_ratio = request.AspectRatio ?? "16:9",
        fps = request.Fps ?? 24
    };
    
    if (request.Mode == "image-to-video" && !string.IsNullOrEmpty(request.ImageUrl))
    {
        payload.image_uri = request.ImageUrl;
    }
    
    var endpoint = request.Mode == "image-to-video" 
        ? $"{ltxApiUrl}/image-to-video" 
        : $"{ltxApiUrl}/text-to-video";
    
    var response = await client.PostAsJsonAsync(endpoint, payload);
    var videoBytes = await response.Content.ReadAsByteArrayAsync();
    var videoBase64 = Convert.ToBase64String(videoBytes);
    
    return Ok(new OASISResult
    {
        IsError = false,
        Result = new { videoBase64 = videoBase64 },
        Message = "Video generated successfully"
    });
}
```

## Required Configuration

Add to `appsettings.json`:
```json
{
  "LTX": {
    "ApiToken": "your-ltx-api-token",
    "ApiUrl": "https://api.ltx.io/v1"
  }
}
```

## Error Handling

The endpoint should handle:
- Missing or invalid API token
- Invalid request parameters
- LTX API errors
- Network timeouts (video generation can take several minutes)

## Testing

Test the endpoint with:
```bash
curl -X POST https://api.oasisweb4.com/api/video/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "mode": "text-to-video",
    "prompt": "A serene sunset over mountains",
    "model": "ltx-2-fast",
    "duration": 5,
    "resolution": "1920x1080",
    "aspectRatio": "16:9"
  }'
```
