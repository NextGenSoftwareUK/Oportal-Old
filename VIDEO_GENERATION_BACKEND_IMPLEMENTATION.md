# Video Generation Backend Implementation

## ✅ Implementation Complete

The video generation endpoint has been successfully implemented in the backend and linked to the LTX.io API (which the MCP tool also uses).

## Endpoint Details

**POST** `/api/video/generate`

### Request Body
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

### Response
```json
{
  "isError": false,
  "result": {
    "videoBase64": "string (base64 encoded MP4)",
    "videoUrl": null,
    "mode": "text-to-video",
    "duration": 5,
    "resolution": "1920x1080"
  },
  "message": "Video generated successfully"
}
```

## Configuration

### Option 1: Environment Variable (Recommended)
Set the `LTX_API_TOKEN` environment variable:
```bash
export LTX_API_TOKEN="your-ltx-api-token"
```

### Option 2: OASIS_DNA.json (Optional)
Add LTX configuration to `OASIS_DNA.json`:
```json
{
  "OASIS": {
    "AI": {
      "LTX": {
        "ApiToken": "your-ltx-api-token",
        "ApiUrl": "https://api.ltx.video/v1"
      }
    }
  }
}
```

The endpoint will:
1. First check `OASIS_DNA.json` for LTX configuration
2. Fall back to `LTX_API_TOKEN` environment variable if not found in DNA

## Implementation Details

### Location
- **File**: `ONODE/NextGenSoftware.OASIS.API.ONODE.WebAPI/Controllers/VideoController.cs`
- **Method**: `GenerateVideo`
- **Route**: `[HttpPost("generate")]`

### Features
- ✅ Text-to-video generation
- ✅ Image-to-video generation
- ✅ Configurable model (LTX-2 Fast or Pro)
- ✅ Customizable duration, resolution, aspect ratio, and FPS
- ✅ Base64 encoded video response
- ✅ Error handling with timeout support (10 minutes)
- ✅ Authentication required (uses `[Authorize]` attribute)

### How It Works
1. Frontend calls `/api/video/generate` with video generation parameters
2. Backend validates the request
3. Backend calls LTX.io API directly (same as MCP tool)
4. Backend receives MP4 video bytes
5. Backend converts to base64 and returns to frontend
6. Frontend displays preview and allows user to use as NFT asset

## Testing

### Using curl
```bash
curl -X POST https://api.oasisweb4.com/api/video/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "mode": "text-to-video",
    "prompt": "A serene sunset over mountains",
    "model": "ltx-2-fast",
    "duration": 5,
    "resolution": "1920x1080",
    "aspectRatio": "16:9"
  }'
```

### Using the Portal
1. Navigate to NFT Mint Studio
2. Go to Assets step
3. Click "Text to Video" or "Image to Video"
4. Fill in the form and click "Generate Video"
5. Preview the video and click "Use This Video"

## Notes

- The endpoint calls LTX.io API directly, which is functionally equivalent to the MCP tool
- Video generation can take several minutes, so a 10-minute timeout is set
- The video is returned as base64, which can be large. Consider uploading to IPFS for production use
- Authentication is required - users must be logged in to generate videos

## Future Enhancements

- [ ] Automatically upload generated videos to IPFS/Pinata
- [ ] Add video generation queue for long-running tasks
- [ ] Add progress tracking for video generation
- [ ] Add video generation history/management
