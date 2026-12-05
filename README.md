# HireTrail

Job application tracker: Kanban board, notes, resumes with PDF export, analytics, dark mode.

## Backend
```
cd backend
npm install
cp .env.example .env      # fill in DB values + JWT_SECRET
npm run db:init
npm run dev               # http://localhost:5000
```

## Frontend
```
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```
Without RESEND_API_KEY the email verification link is printed in the backend terminal.
