# Round QR (RR QR) - Peer-to-Peer QR Code Generator & Receiver

A modern, dynamic circular QR code generator and receiver built with React and TypeScript. Share links, photos, and files with an **animated Welcome interface**, **Send or Receive modes**, **automatic 6-digit share codes generated on creation**, and **multi-channel receiving (Camera scanner, Photo QR reader, and 6-Digit Code lookup for devices without a working camera)**.

---

## 🌟 Interactive Experience: Send or Receive

### 1. 🚀 Animated Welcome Screen
- Interactive animated hero featuring a rotating holographic gradient ring and glowing "RR" badge.
- Clean split choice between **Send & Generate QR** and **Scan & Receive Content**.

### 2. 📤 Send Mode (QR + 6-Digit Share Code)
- Create custom circular QR codes for **URLs**, **Single/Multi Images**, and **Single/Multi Document Bundles**.
- **Automatic 6-Digit Share Code**: Every generated QR code automatically generates a fresh 6-digit share code (`100000`–`999999`) so recipients who cannot scan QR codes (e.g., faulty camera) can access the exact same content.
- Real-time preview with stylized 6-digit code card `[ 4 ] [ 8 ] [ 2 ] [ 9 ] [ 1 ] [ 7 ]` and 1-click **Copy 6-Digit Code** button.
- Downloaded QR PNG automatically includes the share code in the filename (e.g. `RR-image-qr-[CODE-482917].png`).

### 3. 📥 Receive Mode (3 Convenient Ways to Open Content)
- **📷 Camera Scanner**:
  - Live viewfinder camera scanner using your device's camera.
  - Animated green laser scanline with target framing.
  - Automatically decodes Round QR codes and opens the shared content directly.
- **🖼️ Photo Selector**:
  - Upload or drop any screenshot or photo containing a QR code.
  - Client-side decoding powered by `jsQR` via HTML canvas.
  - 1-click button to open the detected content.
- **🔢 6-Digit Code (No Camera Needed)**:
  - Designed for recipients who cannot scan QR codes or have a faulty camera.
  - Enter the 6-digit share code directly on the keypad to look up and open the shared link, image, gallery, or file without scanning.
  - Displays recent transfers on the device for quick access.

---

## 📦 Supported Sharing Modes

Scanning the QR code or entering the 6-digit share code opens the shared content directly according to the sender's selected mode:

- **View-Only Image (`/view?m=v`)**: Opens a **10-second countdown window** with once-per-device restriction and anti-download protection, after which viewing permanently closes.
- **Image Download (`/view?m=e`)**: Opens the download card with the **Download Image** button.
- **File Download (`/viewfile`)**: Opens the file download card with the **Download File** button.
- **Image Gallery (`/gallery`)**: Opens the multi-image gallery with **Download All** and individual image download buttons.
- **File Bundle (`/multifile`)**: Opens the multi-document list and download buttons.
- **Link Redirect (`/r` or direct URL)**: Supports permanent links as well as 1-hour expiring redirects.

---

## 🛠️ Technologies Used

- **Frontend Framework**: React 19
- **Language**: TypeScript (Type-safe throughout)
- **Build Tool**: Vite (Lightning fast compilation and HMR)
- **QR Code Generation**: `qr-code-styling` for circular, custom-branded SVG QR codes
- **QR Code Scanning**: `jsQR` (pure JS QR decoding from camera frames and image uploads)
- **Routing**: React Router DOM (`/r`, `/view`, `/gallery`, `/viewfile`, `/multifile`)
- **Serverless Code Lookup**: Vercel Serverless Function (`/api/transfers`) with optional Upstash/Vercel KV persistence and local `localStorage` cache
- **Icons**: Lucide React
- **Cloud APIs**:
  - **ImgBB API**: For image and gallery hosting
  - **GoFile.io API**: For file and multi-file document hosting

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### Installation
1. Clone the repository or navigate to the project directory:
   ```bash
   npm install
   ```

### Running Locally
To start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:5177`.

### Building for Production
To build the optimized production version:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```
