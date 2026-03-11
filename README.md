# 🎬 WatchTogether

Watch videos together in real-time with friends! A synchronized video watching platform with voice chat, text chat, and admin controls.

## ✨ Features

- 🎥 **Synchronized Video Watching** - Watch any video together in real-time
- 💬 **Text Chat** - Chat with friends while watching
- 🎤 **Voice Chat** - Free WebRTC voice communication
- 👑 **Admin Controls** - Admin can control video playback and mute users
- 📤 **Easy Invitations** - Share room links via WhatsApp, Email, Telegram
- 👥 **User List** - See who's in the room
- 🔒 **Room-based** - Multiple rooms work simultaneously

## 🚀 Quick Start (Local)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open in browser:**
   ```
   http://localhost:3000
   ```

For development with auto-reload:
```bash
npm run dev
```

## 🌐 Free Deployment Options

### Option 1: Render.com (Recommended - Easiest)

1. **Sign up** at [render.com](https://render.com) (free tier available)

2. **Create New Web Service:**
   - Connect your GitHub repository
   - Or use "Public Git repository" and paste your repo URL

3. **Configure:**
   - **Name:** watchtogether (or any name)
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `NODE_ENV` = `production`
     - `PORT` = `10000` (Render assigns this automatically)

4. **Deploy:** Click "Create Web Service"

5. **Get your URL:** Render will give you a URL like `https://watchtogether.onrender.com`

**Note:** Free tier sleeps after 15 minutes of inactivity but wakes up automatically.

---

### Option 2: Railway.app

1. **Sign up** at [railway.app](https://railway.app)

2. **New Project** → **Deploy from GitHub repo**

3. **Railway auto-detects** Node.js and uses `railway.json`

4. **Add Environment Variable:**
   - `PORT` = `3000` (Railway assigns port automatically)

5. **Deploy** - Railway automatically deploys on git push

**Free tier:** $5 credit/month

---

### Option 3: Fly.io

1. **Install Fly CLI:**
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login:**
   ```bash
   fly auth login
   ```

3. **Launch:**
   ```bash
   fly launch
   ```

4. **Follow prompts** - Fly.io will detect Node.js

**Free tier:** 3 shared-cpu-1x VMs

---

### Option 4: Heroku (Classic)

1. **Install Heroku CLI**

2. **Login:**
   ```bash
   heroku login
   ```

3. **Create app:**
   ```bash
   heroku create watchtogether-app
   ```

4. **Deploy:**
   ```bash
   git push heroku main
   ```

**Note:** Heroku free tier has limitations. Consider alternatives above.

---

## 📝 Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment mode (development/production)

## 🏗️ Project Structure

```
watchtogether/
├── server.js          # Express + Socket.IO server
├── package.json       # Dependencies
├── public/           # Frontend files
│   ├── index.html    # Main HTML
│   ├── script.js     # Client-side JavaScript
│   └── style.css     # Styles
├── render.yaml       # Render.com config
├── Procfile          # Heroku config
└── railway.json      # Railway.app config
```

## 🔧 How It Works

1. **User creates/joins room** - First user becomes admin
2. **Admin loads video** - Video is broadcast to all room members
3. **Admin controls** - Play/pause/seek synced to all users
4. **Voice chat** - Peer-to-peer WebRTC connections
5. **Multiple rooms** - Each room operates independently

## 🎯 Usage

1. **Create a room** - Enter a room name and click "Join Room"
2. **Share the link** - Click "Invite" button and share with friends
3. **Load a video** - Admin pastes video URL (YouTube, direct video files, etc.)
4. **Watch together** - Admin controls playback, all sync automatically

## 🛠️ Technologies

- **Backend:** Node.js, Express, Socket.IO
- **Frontend:** Vanilla JavaScript, HTML5, CSS3
- **Real-time:** WebSocket (Socket.IO)
- **Voice Chat:** WebRTC (Peer-to-peer)
- **Hosting:** Render.com / Railway.app / Fly.io

## 📄 License

ISC

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

---

**Made with ❤️ for watching together**


