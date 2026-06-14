# Server-Sent Events (SSE) Practical Demo

This project is an end-to-end practical demonstration designed to illustrate the mechanics of **Server-Sent Events (SSE)**. It models a **Real-Time Job/Order Processing Board** using an **ASP.NET Core Web API** backend and a **React + TypeScript** frontend.

---

## 📂 Project Structure & Documentation

The repository is divided into two main components, each containing its own `docs` folder with guides on architecture and setup:

### 1. Backend API (`/backend`)
Built with .NET Core to store tasks in-memory, simulate progress updates in a background service, and stream events to clients.
- 📄 **[Backend Architecture & Protocol Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/docs/README.md)**: Explains the internal structure of models, services, controllers, and the SSE packet structure.
- 📄 **[Backend Setup & Run Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/docs/setup.md)**: Details prerequisites, NuGet packages, installation, and build/run commands.

### 2. React Client (`/frontend`)
Built with React, Vite, and TypeScript to connect to the stream, render dynamic cards with progress bars, and inspect raw packet lines.
- 📄 **[Frontend Architecture & Listeners Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/docs/README.md)**: Explains React state handling, `EventSource` event listeners, and deletion sync.
- 📄 **[Frontend Setup & Run Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/docs/setup.md)**: Details Node.js/npm requirements, package installation, and development servers.

### 3. AI Agent Persona Configurations (`/.github/agents`)
Context and instruction files designed for future AI agents working on this codebase.
- 🤖 **[Backend Agent Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/.github/agents/backend.agent.md)**: Outlines compiler tools, architecture references, and SSE streaming patterns.
- 🤖 **[Frontend Agent Guide](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/.github/agents/frontend.agent.md)**: Outlines React hooks, EventSource event listeners, and styling constraints.

---

## ⚡ Quick Start: Running the Project

To run the complete demo locally, open two terminal windows:

### Terminal 1: Run the Backend
```bash
cd backend
dotnet run
```
*The API will start listening at `http://localhost:5074`.*

### Terminal 2: Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
*The React app will start at `http://localhost:5173`. Open it in your browser.*

---

## 🔍 Key SSE Concepts Demonstrated
- **Connection Badge**: A visual badge showing `Connected` / `Reconnecting` states in real time.
- **Auto-Reconnection**: The browser automatically retries to connect every 5 seconds if the backend goes down (using the `retry: 5000` header directive).
- **Keep-Alive Pings**: Server sends periodic `ping` packets to ensure connections are kept open by network proxies.
- **Custom Events**: Handles multiple event types (`initial-state`, `job-created`, `job-updated`, `job-deleted`, `ping`) using event-specific listeners.
- **Real-Time Deletion Sync**: Deleting a job from one browser tab triggers an SSE broadcast that removes it from all active client tabs simultaneously.
- **Protocol Inspector**: A UI terminal displaying raw server-pushed packets as they travel over the HTTP connection.
