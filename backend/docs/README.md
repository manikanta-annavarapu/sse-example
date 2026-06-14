# Backend Architecture: Simple Guide

This backend is built with **ASP.NET Core** and compiles under **.NET 10.0**. Its purpose is to manage tasks ("jobs"), simulate their progress in the background, and stream those updates to client browsers in real time using **Server-Sent Events (SSE)**.

---

## 1. How the Code is Structured

Here is a simplified view of the backend files:

```
backend/
│
├── Models/
│   └── Job.cs                 # What a task looks like (Id, Name, Status, Progress)
│
├── Services/
│   ├── SseBroadcaster.cs      # The SSE Connection Hub (handles subscribers)
│   ├── JobService.cs          # The In-Memory Database (stores jobs in RAM)
│   └── JobSimulationService.cs# The Background Worker (moves progress 0% -> 100%)
│
├── Controllers/
│   └── JobsController.cs      # The API gates (creates, deletes, and streams jobs)
│
└── Program.cs                 # The App Setup (configures CORS, routing, and DI)
```

---

## 2. File-by-File Breakdown

### 📂 Models
* **[Job.cs](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/Models/Job.cs)**
  - Defines what a **Job** contains (a short 8-character ID, Name, description, Progress percentage, and Status).
  - The status is a simple state machine: `Placed` ➔ `InProgress` ➔ `Finalizing` ➔ `Completed` (or `Failed`).

### 📂 Services
* **[SseBroadcaster.cs](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/Services/SseBroadcaster.cs)**
  - This is the **SSE dispatcher**. When a browser connects, the broadcaster creates a private message pipeline (`Channel`) for it.
  - When the server broadcasts an event, it writes it to all active subscriber channels.
  - It handles client joins and departures cleanly without blocking the server.
* **[JobService.cs](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/Services/JobService.cs)**
  - Acts as our temporary, thread-safe database using a `ConcurrentDictionary`.
  - When a job is added, updated, or deleted, it saves it in memory and immediately calls `SseBroadcaster` to alert everyone.
* **[JobSimulationService.cs](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/Services/JobSimulationService.cs)**
  - A background process that runs continuously.
  - Every 1.5 seconds, it increments the progress of active jobs (e.g. 0% to 20%, 50% to 75%) and marks them completed or failed.
  - Every 15 seconds, it broadcasts a keep-alive `ping` event to prevent network routers from closing idle connections.

### 📂 Controllers
* **[JobsController.cs](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/Controllers/JobsController.cs)**
  - `POST /api/jobs`: Creates a job and starts the simulation.
  - `DELETE /api/jobs/{id}`: Deletes a job and triggers a delete broadcast.
  - `GET /api/jobs/stream`: The **SSE pipeline**. It sets the persistent connection headers and streams events (`initial-state`, `job-created`, `job-updated`, `job-deleted`, `ping`) down the stream until the browser disconnects.

---

## 3. The Server-Sent Events (SSE) Protocol

SSE is simply an open HTTP request where the server writes data line-by-line and does not close the connection. The messages follow a strict text format:

```http
event: [eventName]           <-- Custom event identifier
id: [messageId]               <-- Optional event ID (used for sync)
data: [JSON string]           <-- The actual data payload
\n\n                          <-- Double newlines to mark the end of packet
```

### Example Log from the Stream:
```
retry: 5000

event: initial-state
data: [{"id":"d115","name":"Pizza","status":"Completed"}]

event: job-created
data: {"id":"21a0","name":"Margherita","status":"Placed"}
```
- `retry: 5000` tells the browser: *"If you lose connection, wait 5 seconds and automatically try to reconnect."*
