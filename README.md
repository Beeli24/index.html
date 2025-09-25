# SaaS Stores - Starter (MERN)

This project is a starter *platform-as-a-service* for launching multi-store shops.  
It includes a backend (Node + Express + MongoDB) and a simple frontend (React + Vite).  
Features:
- User registration & login
- Automatic store creation per user
- Plans (free, monthly, yearly) with product limits
- Product CRUD (with plan limits enforced)
- Payment placeholders for PayPal & Stripe (you must connect real keys)
- Simple Arabic/English toggle on frontend

## Quick local run

### Backend
1. cd backend
2. copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`
3. npm install
4. npm run dev
Backend runs on `http://localhost:5000`

### Frontend
1. cd frontend
2. npm install
3. npm run dev
Frontend runs on `http://localhost:5173` (Vite)

### Notes
- Payment endpoints are placeholders. Connect PayPal / Stripe in `backend/server.js`.
- For production deploy: use Vercel for frontend and Render/Railway for backend, and MongoDB Atlas for DB.

