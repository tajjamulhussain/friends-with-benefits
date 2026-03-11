# 🚂 Deploy to Railway.app - Best for Socket.IO

## Why Railway for Socket.IO?

✅ **Persistent connections** - Full server support  
✅ **Shared state** - Works perfectly with Socket.IO  
✅ **Free tier** - $5 credit/month  
✅ **Easy setup** - Auto-detects Node.js  
✅ **No 404 errors** - Proper WebSocket support  

---

## Step 1: Push to GitHub

1. **Push your code to GitHub** (if not already):
   ```bash
   git add .
   git commit -m "Ready for Railway deployment"
   git push
   ```

---

## Step 2: Deploy to Railway

1. **Go to [railway.app](https://railway.app)**
   - Click "Sign Up" (free)
   - Sign up with GitHub (easiest)

2. **Create New Project:**
   - Click **"New Project"**
   - Select **"Deploy from GitHub repo"**
   - Select your `watchtogether` repository

3. **Railway Auto-Detects:**
   - Railway automatically detects Node.js
   - Auto-runs `npm install`
   - Auto-starts with `npm start`
   - No configuration needed!

4. **Wait for Deployment:**
   - Takes 2-3 minutes
   - Railway builds and deploys automatically

5. **Get Your URL:**
   - Railway gives you a URL like: `https://watchtogether-production.up.railway.app`
   - Click on the URL to open your app!

---

## Step 3: Add Custom Domain (Optional)

1. **In Railway Dashboard:**
   - Go to your project
   - Click **"Settings"** tab
   - Scroll to **"Domains"**
   - Click **"Generate Domain"** (free Railway domain)
   - Or add your custom domain: `xyz.com`
   - Follow DNS instructions

---

## That's It! 🎉

Your app is now live on Railway with:
- ✅ Persistent Socket.IO connections
- ✅ Shared room state
- ✅ Multiple rooms working
- ✅ Users can see each other
- ✅ No 404 errors!

---

## Testing

1. **Open your Railway URL**
2. **Create a room** in one browser
3. **Share the invite link** with a friend
4. **They join** - you both see each other!
5. **Works perfectly!** ✅

---

## Railway vs Vercel

| Feature | Vercel | Railway |
|---------|--------|---------|
| Socket.IO Support | ⚠️ Limited | ✅ Full |
| Persistent Connections | ❌ No | ✅ Yes |
| WebSocket Support | ⚠️ Difficult | ✅ Native |
| Free Tier | ✅ Yes | ✅ $5/month |
| Setup | Easy | Very Easy |

**For Socket.IO apps, Railway is the better choice!**

---

## Need Help?

- **Railway Docs:** [docs.railway.app](https://docs.railway.app)
- **Railway Discord:** [discord.gg/railway](https://discord.gg/railway)
- **Check logs:** Railway Dashboard → Deployments → Logs

---

**Railway will fix your Socket.IO 404 issues! 🚂**

