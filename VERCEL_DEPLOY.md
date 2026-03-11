# 🚀 Deploy to Vercel - Step by Step Guide

## What is Vercel?

Vercel is a free hosting platform (now owned by the Next.js team) that makes deploying apps super easy. It's great for Node.js apps and supports WebSockets for real-time features!

## ⚠️ Important Note

**For Socket.IO/WebSocket apps, Vercel works best with their Platform mode** (not serverless). The free tier has some limitations but works great for testing!

---

## 📝 Step 1: Create GitHub Repository

1. **Create a new repository on GitHub:**
   - Go to [github.com](https://github.com) and sign in
   - Click **"New"** or **"+"** → **"New repository"**
   - Name it: `watchtogether` (or any name)
   - Make it **Public** (required for free Vercel)
   - Click **"Create repository"**

2. **Push your code to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit - WatchTogether app"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/watchtogether.git
   git push -u origin main
   ```
   (Replace `YOUR_USERNAME` with your GitHub username)

---

## 🚀 Step 2: Deploy to Vercel

### Option A: Using Vercel Dashboard (Easiest)

1. **Sign up for Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click **"Sign Up"**
   - Choose **"Continue with GitHub"** (easiest)
   - Authorize Vercel to access your GitHub

2. **Import your project:**
   - After signing in, click **"Add New"** → **"Project"**
   - You'll see your GitHub repositories
   - Find `watchtogether` and click **"Import"**

3. **Configure project:**
   - **Framework Preset:** Keep as default or select "Other"
   - **Root Directory:** Leave as `.` (current directory)
   - **Build Command:** Leave empty (or `npm install`)
   - **Output Directory:** Leave empty
   - **Install Command:** `npm install`

4. **Environment Variables (Optional):**
   - Add if needed:
     - `NODE_ENV` = `production`
     - `PORT` = `3000` (Vercel handles this automatically)

5. **Deploy:**
   - Click **"Deploy"**
   - Wait 2-3 minutes for deployment
   - ✅ **Your app is live!**

6. **Get your URL:**
   - After deployment, you'll get a URL like:
   - `https://watchtogether-abc123.vercel.app`
   - Share this URL with friends!

---

### Option B: Using Vercel CLI (Advanced)

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Login:**
   ```bash
   vercel login
   ```

3. **Deploy:**
   ```bash
   vercel
   ```

4. **Follow the prompts:**
   - Link to existing project? → **No**
   - Project name? → `watchtogether`
   - Directory? → `./`
   - Deploy now? → **Yes**

5. **Your app will be live at:** `https://watchtogether.vercel.app`

---

## 🔧 Step 3: Configure Custom Domain (Optional)

1. **In Vercel Dashboard:**
   - Go to your project
   - Click **"Settings"** → **"Domains"**
   - Enter your domain: `xyz.com`
   - Follow DNS configuration instructions
   - Vercel provides free SSL automatically!

---

## 🎯 Step 4: Test Your Deployment

1. **Visit your Vercel URL:**
   - `https://your-app.vercel.app`
   - Should show your app!

2. **Create a room:**
   - Enter a room name
   - Click "Join Room"

3. **Share with friends:**
   - Click "Invite" button
   - Copy the link
   - Share with friends!

4. **Test multiple rooms:**
   - Open in different browsers
   - Create different rooms
   - Both should work independently!

---

## 🔍 Troubleshooting

### App not working?

1. **Check deployment logs:**
   - Go to Vercel Dashboard
   - Click on your project
   - Go to **"Deployments"** tab
   - Click on the latest deployment
   - Check **"Logs"** for errors

2. **Check build logs:**
   - Look for any error messages
   - Common issues:
     - Missing dependencies → Run `npm install` locally first
     - Port errors → Vercel handles port automatically

### Socket.IO not connecting?

1. **Check Vercel Functions:**
   - Vercel should handle WebSocket connections
   - If issues, check function logs

2. **Check browser console:**
   - Open browser DevTools (F12)
   - Look for WebSocket connection errors

---

## 📊 Vercel Free Tier Limits

✅ **Free Tier Includes:**
- Unlimited deployments
- Free SSL certificates
- Custom domains
- Global CDN
- 100GB bandwidth/month
- Serverless functions (with limits)

⚠️ **Limitations:**
- Function execution timeout: 60 seconds (for free tier)
- WebSocket connections may need Platform mode
- Cold starts on serverless functions

💡 **For Socket.IO apps:** Vercel works, but for better performance with many concurrent connections, consider upgrading to Pro ($20/month) or using Railway/Render.

---

## 🎉 You're All Set!

Your WatchTogether app is now live on Vercel! Share the URL with friends and start watching videos together!

**Next Steps:**
1. Test the app thoroughly
2. Share the link with friends
3. Monitor usage in Vercel dashboard
4. Upgrade if you need more resources

---

## 🆘 Need Help?

- **Vercel Docs:** [vercel.com/docs](https://vercel.com/docs)
- **Vercel Support:** [vercel.com/support](https://vercel.com/support)
- **Check logs:** Vercel Dashboard → Project → Deployments → Logs

---

**Happy Watching! 🎬**

