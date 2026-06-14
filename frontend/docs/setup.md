# Frontend Setup Guide

This document details how to install dependencies, run the development server, and build the React + TypeScript frontend.

---

## 1. Prerequisites
To run the React application, you need:
- **Node.js** (v18.0.0 or higher recommended)
- **npm** (v9.0.0 or higher, comes bundled with Node.js)

Verify your installation by running:
```bash
node --version
npm --version
```

---

## 2. What to Install
The project uses package dependencies defined in `package.json` (such as React, Vite, and TypeScript compilers).

### Installation Command:
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
This will download packages into a local `node_modules` folder.

---

## 3. Running the Project

### Running in Development Mode:
To run the server with hot module reloading (HMR) and live CSS updates, run:
```bash
npm run dev
```

#### Expected Console Output:
```
  VITE v8.0.16  ready in 150 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```
*Note: Open `http://localhost:5173` in your browser to interact with the application.*

---

## 4. Additional Commands

### Build for Production:
Creates an optimized, compressed compilation of your application in the `dist` folder:
```bash
npm run build
```

### Preview Production Build:
Boots up a local server to test the production bundle locally:
```bash
npm run preview
```
