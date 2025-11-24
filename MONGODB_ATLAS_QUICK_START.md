# Quick MongoDB Atlas Connection Checklist

## ✅ What I Did For You

1. ✅ Updated **frontend/.env** with MongoDB Atlas URI template
2. ✅ Updated **backend/.env** with MongoDB Atlas URI template
3. ✅ Backend `database.py` already reads from environment variables
4. ✅ Created detailed setup guide: `MONGODB_ATLAS_SETUP.md`

## 🔧 What You Need To Do

### Step 1: Get Your MongoDB Atlas Connection String
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create account → Create cluster → Create user → Get connection string
3. Connection string format:
   ```
   mongodb+srv://username:password@cluster-name.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
   ```

### Step 2: Update backend/.env
File: `backend/.env`

Find this:
```
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-name>.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
DATABASE_NAME=dashblocal
```

Replace with your actual values:
```
MONGO_URI=mongodb+srv://dashbuser:myPassword123@mycluster-abc123.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
DATABASE_NAME=dashblocal
```

### Step 3: Update frontend/.env (if needed)
File: `src/.env`

For development, just update these lines if you have them:
```
MONGO_URI=mongodb+srv://dashbuser:myPassword123@mycluster-abc123.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
DATABASE_NAME=dashblocal
```

### Step 4: Restart Backend
```bash
cd backend
python main.py
```

### Step 5: Verify Connection
- Check if backend starts without errors
- Go to MongoDB Atlas → Databases → Browse Collections
- You should see your app creating collections like `patients`, `users`, etc.

## ⚠️ Important Reminders

- **Never commit `.env` files to Git!** ✗
- **Use strong passwords** (min 12 chars with mixed case + symbols) ✓
- **Whitelist your IP** in MongoDB Atlas Network Access ✓
- **URL encode special characters** in password (@, %, #, :, etc.) ✓

## 🆘 Troubleshooting

| Error | Solution |
|-------|----------|
| Connection timeout | Whitelist your IP in MongoDB Atlas Network Access |
| Authentication failed | Check username and password are correct |
| Invalid MONGO_URI | Copy connection string directly from MongoDB Atlas |
| Special char issues | URL encode password special characters |

## 📚 Full Setup Guide
See: `MONGODB_ATLAS_SETUP.md` for complete step-by-step instructions

## 🚀 Ready?
1. Create MongoDB Atlas account
2. Update `backend/.env` with your connection string
3. Restart backend
4. Test the app!
