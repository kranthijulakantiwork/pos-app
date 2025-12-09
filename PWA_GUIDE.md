# PWA Usage Guide

## 📱 Installation Instructions

### Desktop (Chrome, Edge, Brave)

1. **Visit the app** in your browser
2. Look for the **install icon** (⊕) in the address bar
3. Click the icon and select **"Install"**
4. The app will open in a standalone window
5. Find the app icon on your desktop or in your applications folder

**Alternative method:**

- Click the three-dot menu (⋮) → **"Install Food Truck POS..."**

### Mobile (iOS - Safari)

1. **Open the app** in Safari
2. Tap the **Share button** (□↑) at the bottom
3. Scroll down and tap **"Add to Home Screen"**
4. Customize the name if desired
5. Tap **"Add"**
6. The app icon will appear on your home screen

### Mobile (Android - Chrome)

1. **Visit the app** in Chrome
2. Tap the three-dot menu (⋮)
3. Select **"Add to Home screen"** or **"Install app"**
4. Confirm the installation
5. The app will appear in your app drawer

---

## 🔌 Offline Functionality

### What Works Offline

✅ **Full App Access**

- Navigate between all pages
- View previously loaded content
- Access cached orders and products

✅ **Create & Manage Orders**

- Add items to cart
- Create new orders
- View order history
- Update order status

✅ **Data Persistence**

- All data stored in IndexedDB
- Changes queued for sync
- No data loss when offline

✅ **Product Catalog**

- Browse all products
- View product details
- Check inventory status

### What Requires Connection

❌ **Sync Operations**

- Syncing orders to server
- Fetching latest product updates
- Real-time inventory updates
- Print job processing (if remote)

### Automatic Sync

When you go back online:

1. **Automatic detection** - App detects connection
2. **Queue processing** - Pending changes sync automatically
3. **Conflict resolution** - Server conflicts handled gracefully
4. **Notification** - You'll see sync status updates

---

## 🔄 Service Worker Updates

### How Updates Work

1. **Background check** - App checks for updates every minute
2. **Download** - New version downloads in background
3. **Notification** - Update prompt appears when ready
4. **User choice** - Update now or later

### Update Notification

When an update is available, you'll see:

- 🎉 **Update Available** notification (bottom-right)
- **"Update Now"** button - Applies update immediately
- **"Later"** button - Dismisses notification (update on next reload)

### Manual Update Check

1. Open **Chrome DevTools** (F12)
2. Go to **Application** tab
3. Click **Service Workers**
4. Click **"Update"** button

---

## 🧪 Testing Offline Mode

### Chrome DevTools Method

1. Open **DevTools** (F12)
2. Go to **Network** tab
3. Change throttling dropdown to **"Offline"**
4. Test app functionality
5. Set back to **"Online"** when done

### Real Offline Test

1. **Disconnect** from WiFi/mobile data
2. Try navigating the app
3. Create a test order
4. **Reconnect** to internet
5. Verify order syncs automatically

---

## 🐛 Troubleshooting

### Service Worker Not Registering

**Symptoms:**

- No install prompt
- App doesn't work offline
- Console shows registration errors

**Solutions:**

1. **Check HTTPS** - PWAs require HTTPS (except localhost)
2. **Clear cache** - DevTools → Application → Clear storage
3. **Unregister old SW** - DevTools → Application → Service Workers → Unregister
4. **Hard refresh** - Ctrl+Shift+R (Cmd+Shift+R on Mac)

### App Not Installing

**Symptoms:**

- No install icon in address bar
- Install option not in menu

**Solutions:**

1. **Check browser support** - Use Chrome, Edge, or Safari
2. **Verify manifest** - DevTools → Application → Manifest
3. **Check icons** - Ensure 192x192 and 512x512 icons exist
4. **Try incognito** - Test in private browsing mode

### Offline Mode Not Working

**Symptoms:**

- App shows blank page offline
- "No internet" error appears

**Solutions:**

1. **Visit pages while online first** - Pages must be cached
2. **Check service worker** - DevTools → Application → Service Workers
3. **Verify cache** - DevTools → Application → Cache Storage
4. **Rebuild app** - `npm run build` and redeploy

### Sync Queue Not Processing

**Symptoms:**

- Orders not syncing when online
- Sync queue growing

**Solutions:**

1. **Check console** - Look for API errors
2. **Verify network** - Ensure stable connection
3. **Check API endpoints** - Verify `/api/orders` is accessible
4. **Clear queue manually** - Use browser storage inspector

### Update Not Applying

**Symptoms:**

- Old version still running
- Update notification keeps appearing

**Solutions:**

1. **Click "Update Now"** - Don't just dismiss
2. **Close all tabs** - Ensure no other instances running
3. **Force update** - DevTools → Application → Service Workers → Skip waiting
4. **Clear cache** - Hard refresh after update

---

## 📊 Cache Management

### View Cached Data

1. Open **DevTools** (F12)
2. Go to **Application** tab
3. Expand **Cache Storage**
4. View different cache types:
   - `static-js-assets`
   - `static-style-assets`
   - `static-image-assets`
   - `apis`
   - `next-data`

### Clear Cache

**Via DevTools:**

1. Application → Storage
2. Click **"Clear site data"**
3. Confirm

**Via Code:**

```javascript
// In browser console
caches.keys().then((names) => {
  names.forEach((name) => caches.delete(name));
});
```

### Cache Limits

- **Images**: 64 entries, 24 hours
- **JS/CSS**: 32 entries, 24 hours
- **API responses**: 16 entries, 24 hours
- **Fonts**: 4 entries, 1 week

---

## 🔐 Security Notes

### HTTPS Requirement

- PWAs **require HTTPS** in production
- `localhost` works without HTTPS for development
- Use Let's Encrypt for free SSL certificates

### Data Privacy

- All data stored **locally** in IndexedDB
- No data sent to server until sync
- Clear browser data to remove all local data

### Permissions

The app may request:

- **Notifications** - For update alerts (optional)
- **Storage** - For offline data (required)

---

## 📈 Performance Tips

### Optimize Offline Experience

1. **Visit all pages while online** - Pre-cache content
2. **Keep app updated** - Install updates promptly
3. **Monitor storage** - Clear old data periodically
4. **Stable connection** - Sync on WiFi when possible

### Best Practices

- **Regular syncs** - Don't accumulate too many offline changes
- **Update frequently** - Keep service worker current
- **Test offline** - Verify functionality before going offline
- **Monitor queue** - Check sync queue size regularly

---

## 🆘 Support

### Check Service Worker Status

```javascript
// In browser console
navigator.serviceWorker.getRegistration().then((reg) => {
  console.log("SW Status:", reg?.active?.state);
  console.log("SW Scope:", reg?.scope);
});
```

### Check Cache Status

```javascript
// In browser console
caches.keys().then((names) => {
  console.log("Active caches:", names);
  names.forEach((name) => {
    caches.open(name).then((cache) => {
      cache.keys().then((keys) => {
        console.log(`${name}: ${keys.length} items`);
      });
    });
  });
});
```

### Check Online Status

```javascript
// In browser console
console.log("Online:", navigator.onLine);
```

---

## 📝 Development Notes

### Disable PWA in Development

PWA is **automatically disabled** in development mode (`npm run dev`). This prevents caching issues during development.

### Enable PWA in Development

Edit `next.config.mjs`:

```javascript
disable: false, // Change from: process.env.NODE_ENV === 'development'
```

⚠️ **Warning:** This can cause caching issues. Clear cache frequently.

### Production Build

```bash
npm run build
npm start
```

Service worker is only generated in production builds.

---

## 🎯 Quick Reference

| Feature              | Status | Notes              |
| -------------------- | ------ | ------------------ |
| Offline browsing     | ✅     | All pages cached   |
| Offline orders       | ✅     | Syncs when online  |
| Auto-sync            | ✅     | Detects connection |
| Update notifications | ✅     | User-controlled    |
| Install prompt       | ✅     | Browser-dependent  |
| Push notifications   | ❌     | Not implemented    |
| Background sync      | ✅     | Via sync queue     |
| Offline fallback     | ✅     | Custom page        |

---

**Version:** 1.0.0  
**Last Updated:** December 2025  
**Compatibility:** Chrome 90+, Edge 90+, Safari 14+, Firefox 90+
