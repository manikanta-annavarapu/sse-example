# Server-Sent Events (SSE) Practical Demo

This project is an end-to-end practical demonstration designed to illustrate the mechanics of **Server-Sent Events (SSE)**. It models a **Real-Time Job/Order Processing Board** using an **ASP.NET Core Web API** backend and a **React + TypeScript** frontend.

---

## 📂 Project Structure & Documentation

The repository is divided into two main components, each containing its own `docs` folder with guides on architecture and setup:

### 1. Backend API (`/backend`)
Built with .NET Core to store tasks in-memory, simulate progress updates in a background service, and stream events to clients.
- 📄 **[Backend Architecture & Protocol Guide](./backend/docs/README.md)** | _Local click: [README.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/docs/README.md)_: Explains the internal structure of models, services, controllers, and the SSE packet structure.
- 📄 **[Backend Setup & Run Guide](./backend/docs/setup.md)** | _Local click: [setup.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/backend/docs/setup.md)_: Details prerequisites, NuGet packages, installation, and build/run commands.

### 2. React Client (`/frontend`)
Built with React, Vite, and TypeScript to connect to the stream, render dynamic cards with progress bars, and inspect raw packet lines.
- 📄 **[Frontend Architecture & Listeners Guide](./frontend/docs/README.md)** | _Local click: [README.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/docs/README.md)_: Explains React state handling, `EventSource` event listeners, and deletion sync.
- 📄 **[Frontend Setup & Run Guide](./frontend/docs/setup.md)** | _Local click: [setup.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/frontend/docs/setup.md)_: Details Node.js/npm requirements, package installation, and development servers.

### 3. AI Agent Persona Configurations (`/.github/agents`)
Context and instruction files designed for future AI agents working on this codebase.
- 🤖 **[Backend Agent Guide](./.github/agents/backend.agent.md)** | _Local click: [backend.agent.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/.github/agents/backend.agent.md)_: Outlines compiler tools, architecture references, and SSE streaming patterns.
- 🤖 **[Frontend Agent Guide](./.github/agents/frontend.agent.md)** | _Local click: [frontend.agent.md](file:///Users/maniamanlo/Documents/GitHubRepos/sse-example/.github/agents/frontend.agent.md)_: Outlines React hooks, EventSource event listeners, and styling constraints.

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

## 📚 In-Depth Learning References

To understand Server-Sent Events deeply, consult these authoritative references:

1. **[MDN Web Docs - Server-Sent Events API](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)**:
   The comprehensive starting point for understanding SSE in the browser, outlining the `EventSource` interface, properties, and event handlers.
   
2. **[MDN Web Docs - Using Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)**:
   A practical guide detail-mapping client-side subscription syntax and the underlying `text/event-stream` server data format.

3. **[web.dev - Stream Updates with Server-Sent Events](https://web.dev/articles/eventsource)**:
   An excellent overview detailing when to use SSE over polling or WebSockets, detailing cross-origin CORS rules, security headers, and connection management.

4. **[WHATWG HTML Living Standard - Server-Sent Events Specification](https://html.spec.whatwg.org/multipage/server-sent-events.html)**:
   The official W3C / WHATWG standard specification detailing connection retry behaviors, standard field parsers (`event`, `data`, `id`, `retry`), and browser streaming requirements.
