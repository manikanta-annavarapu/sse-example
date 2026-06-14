# Frontend Architecture: Simple Guide

The frontend is built with **React**, **TypeScript**, and **Vite**. Its primary responsibility is to open a persistent connection to the backend, display a dashboard of tasks in progress, and allow developers to inspect the raw incoming SSE stream frames.

---

## 1. How the Code is Structured

Here is a simplified view of the frontend files:

```
frontend/
│
├── src/
│   ├── App.css                # Cleared to avoid conflicts
│   ├── index.css              # Theme tokens, styles, and card layouts
│   ├── main.tsx               # Entry point mounting our React App
│   └── App.tsx                # core connection logic and dashboard UI
│
├── docs/
│   └── README.md              # This file
│
└── package.json               # Node packages
```

---

## 2. File-by-File Breakdown

### 📂 Src
* **[main.tsx](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/src/main.tsx)**
  - Configures React `StrictMode` and mounts `App` into the DOM.
* **[index.css](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/src/index.css)**
  - Implements a modern dark theme using Slate and Indigo colors.
  - Implements CSS transition rules for progress bars, glow animations for connection status indicators, and a terminal layout style for the inspector.
  - Fixes layout squashing inside scrollable containers by using `flex-shrink: 0` on card containers.
* **[App.tsx](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/src/App.tsx)**
  - Manages frontend state: `jobs` (array of tasks), `connectionStatus` ( badge state), and `logs` (inspector logs).
  - Handles the `EventSource` lifecycle inside a `useEffect` hook.

---

## 3. How the SSE Connection Works in React

SSE is consumed in the browser using the native `EventSource` API.

```typescript
// 1. Establish the connection
const es = new EventSource('http://localhost:5074/api/jobs/stream');

// 2. Default events
es.onopen = () => setConnectionStatus('connected');
es.onerror = () => setConnectionStatus('connecting'); // Auto-reconnect in action

// 3. Custom Event Listeners
es.addEventListener('initial-state', (e) => {
  const jobsList = JSON.parse(e.data);
  setJobs(jobsList);
});

es.addEventListener('job-updated', (e) => {
  const updatedJob = JSON.parse(e.data);
  setJobs((prev) => prev.map(job => job.id === updatedJob.id ? updatedJob : job));
});

// 4. Clean up connection on unmount
return () => es.close();
```

---

## 4. How the Deletion Flow Syncs in Real-Time

Unlike standard web applications where deleting an item only updates the screen of the user who clicked delete, this project uses **reactive synchronization**:

```
[User Clicks Delete] 
         │
         ▼
 1. HTTP DELETE /api/jobs/{id}  ──> Sent to API controller
                                          │
                                          ▼
 2. Backend removes job & Broadcasts  ──> SseBroadcaster.BroadcastAsync(...)
                                          │
                                          ▼
 3. All Clients receive Event   ─────> es.addEventListener('job-deleted')
                                          │
                                          ▼
 4. State updates instantly     ─────> setJobs(jobs.filter(j => j.id !== id))
```
This showcases the power of Server-Sent Events, where all active tabs or connected users immediately see the item disappear simultaneously!
