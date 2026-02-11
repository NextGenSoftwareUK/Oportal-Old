# OASIS Portal - Quick Start Guide

## 🚀 Build Complete!

The portal has been successfully built. All files are in the `dist/` directory.

---

## Local Testing

### Option 1: Python HTTP Server (Recommended)

```bash
cd dist
python3 -m http.server 8080
```

Then open: **http://localhost:8080/portal.html**

### Option 2: Node.js Server

```bash
cd oportal-repo
node simple-server.js
```

Then open: **http://localhost:8080/portal**

### Option 3: Using npm

```bash
cd oportal-repo
npm run dev
```

Then open: **http://localhost:8080/portal.html**

---

## Access Points

### Main Portal
- **URL:** http://localhost:8080/portal.html
- **Features:** Dashboard, Wallets, NFTs, STAR, etc.

### Content Verification Platform
- **URL:** http://localhost:8080/content-verification.html
- **Features:** Verify content, view verified items, public checker

---

## Features Available

✅ **Portal Dashboard** - Overview and stats  
✅ **Content Verification** - NEW! Verify content authenticity  
✅ **Avatar Management** - Profile and settings  
✅ **Wallet Management** - Multi-chain wallets  
✅ **NFT Mint Studio** - Mint NFTs on any chain  
✅ **Cross-Chain Bridge** - Bridge tokens  
✅ **Data Management** - Holons and providers  
✅ **Oracle Service** - Custom oracle feeds  
✅ **Telegram Gamification** - Telegram integration  
✅ **Developer Tools** - OAPPs and API management  
✅ **STAR Dashboard** - STAR features  
✅ **Quest & Mission System** - Game features  
✅ **GeoNFT Interface** - Location-based NFTs  

---

## Authentication

The portal requires OASIS authentication:

1. Click "Login" in the portal
2. Enter your OASIS credentials
3. Or register a new avatar

**Note:** Make sure the OASIS API is running and accessible.

---

## API Configuration

The portal automatically detects the API URL:
- **Local:** `https://localhost:5004` (when on localhost)
- **Production:** `https://api.oasisplatform.world`

You can modify this in `api/oasisApi.js` if needed.

---

## Troubleshooting

### Portal doesn't load
- Check browser console for errors
- Verify API is running
- Check CORS settings

### Authentication fails
- Verify API endpoint is correct
- Check if API is accessible
- Verify credentials

### Content Verification doesn't work
- Ensure you're logged in
- Check avatar ID is loaded
- Verify NFT API endpoints

---

## Next Steps

1. ✅ **Test locally** - Run server and test features
2. ⏭️ **Deploy** - Deploy to hosting service
3. ⏭️ **Configure** - Set up production API URLs
4. ⏭️ **Test** - Test all features thoroughly

---

**Status:** ✅ Ready to Use!
