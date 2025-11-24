# MongoDB Atlas Setup Guide

## Overview
This application now connects to MongoDB Atlas (cloud MongoDB) instead of local MongoDB.

## Step-by-Step Setup

### 1. Create MongoDB Atlas Account
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up for a free account
3. Create a new project

### 2. Create a Cluster
1. Click "Build a Cluster"
2. Choose the **Free** tier (M0)
3. Select your region (closest to your location)
4. Click "Create Cluster"
5. Wait for cluster to be created (5-10 minutes)

### 3. Create Database User
1. In Atlas, go to **Database Access** (left sidebar)
2. Click **Add New Database User**
3. Choose **Password** authentication
4. Set username: `dashbuser` (or your preferred username)
5. Set a strong password (copy it - you'll need it)
6. Built-in Roles: Select **readWriteAnyDatabase**
7. Click **Add User**

### 4. Whitelist IP Address
1. Go to **Network Access** (left sidebar)
2. Click **Add IP Address**
3. Click **Add Current IP Address** (for your machine)
   - OR manually add `0.0.0.0/0` to allow all IPs (less secure, but easier for testing)
4. Click **Confirm**

### 5. Get Connection String
1. Go to **Databases** (left sidebar)
2. Click **Connect** on your cluster
3. Choose **Drivers**
4. Select **Python** driver
5. Copy the connection string that looks like:
   ```
   mongodb+srv://username:password@cluster-name.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
   ```

### 6. Update `.env` Files

#### Backend `.env` (backend/.env)
```
MONGO_URI=mongodb+srv://dashbuser:YOUR_PASSWORD@your-cluster-name.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
DATABASE_NAME=dashblocal
```

**Replace:**
- `dashbuser` → your database username
- `YOUR_PASSWORD` → your database password (URL encode special characters!)
- `your-cluster-name` → your cluster name (from Atlas)

#### Frontend `.env` (src/.env) - Already configured
```
VITE_API_BASE_URL=http://localhost:8008
MONGO_URI=mongodb+srv://dashbuser:YOUR_PASSWORD@your-cluster-name.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
DATABASE_NAME=dashblocal
```

### 7. Special Characters in Password
If your password contains special characters (@, %, #, etc.), URL encode them:
- `@` → `%40`
- `%` → `%25`
- `#` → `%23`
- `:` → `%3A`

Example: If password is `Pass@123#`, use `Pass%40123%23`

### 8. Test Connection
Run the backend:
```bash
cd backend
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8008
```

If you see connection errors, check:
- Username and password are correct
- IP address is whitelisted
- Database name is correct
- MONGO_URI is properly formatted

### 9. Verify in MongoDB Atlas
1. Go to **Databases** → your cluster
2. Click **Browse Collections**
3. You should see collections being created as you use the app:
   - `patients`
   - `users`
   - `appointments`
   - `patients_seen`
   - `doc_submissions`
   - `visit_history`

## Common Issues & Solutions

### "Connection timeout"
- **Cause**: IP not whitelisted
- **Solution**: Add your IP in Network Access or use 0.0.0.0/0

### "Authentication failed"
- **Cause**: Wrong username/password
- **Solution**: Double-check credentials in Atlas → Database Access

### "Connection refused"
- **Cause**: MONGO_URI format is wrong
- **Solution**: Copy the connection string directly from Atlas and update only username/password

### "SyntaxError: invalid character"
- **Cause**: Special characters in password not URL encoded
- **Solution**: Use the URL-encoded version of your password

## Environment Variables Explained

```
MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/?retryWrites=true&w=majority&appName=dashblocal
                       ^^^^  ^^^^^^^^     ^^^^^^^^^^^^^^
                       user  password     cluster name
```

- **retryWrites=true**: Automatically retry writes if they fail
- **w=majority**: Acknowledge write after majority of replicas
- **appName=dashblocal**: App identifier in MongoDB logs

## Switching Back to Local MongoDB

If you want to use local MongoDB again:

### backend/.env
```
MONGO_URI=mongodb://localhost:27017
DATABASE_NAME=chakra_hospital
```

Then run: `mongod` (if MongoDB is installed locally)

## Security Best Practices

1. ✅ Use strong passwords (min 12 characters, mix of uppercase, lowercase, numbers, symbols)
2. ✅ Don't commit `.env` files to Git
3. ✅ Use database users with limited permissions (not admin)
4. ✅ Whitelist only necessary IPs (not 0.0.0.0/0 in production)
5. ✅ Use separate databases for dev/staging/production
6. ✅ Enable MongoDB Atlas IP Access List for production

## Next Steps

1. ✅ Create MongoDB Atlas account
2. ✅ Create cluster and user
3. ✅ Whitelist your IP
4. ✅ Update backend/.env with connection string
5. ✅ Run backend and test
6. ✅ Run frontend and test the full app

You're all set! 🚀
