# Backend Setup Guide

This document details how to install prerequisites, build, and run the ASP.NET Core Web API backend.

---

## 1. Prerequisites
To compile and run this project, you need:
- **macOS** (or Windows/Linux)
- **Homebrew** package manager (recommended for macOS)

---

## 2. What to Install
You need to install the **.NET SDK** (Software Development Kit). The project runs on .NET 10.0/9.0/8.0.

### Installation Command (via Homebrew):
```bash
brew install dotnet
```

### Verify Installation:
After installation, open a new terminal window and run:
```bash
dotnet --version
```
*Expected output: A version number such as `10.0.301` or similar.*

---

## 3. How to Run the Project

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Restore NuGet dependencies:
   ```bash
   dotnet restore
   ```

3. Build the project to verify compilation:
   ```bash
   dotnet build
   ```

4. Run the development server:
   ```bash
   dotnet run
   ```

### Expected Console Output:
Upon running, the console will output hosting logs:
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5074
info: Microsoft.Hosting.Lifetime[0]
      Application started. Press Ctrl+C to shut down.
```
*Note: The API server is now running locally at `http://localhost:5074`.*

---

## 4. API Endpoints Available
- **`GET /api/jobs`**: Returns a JSON list of all active/completed jobs.
- **`POST /api/jobs`**: Creates a new job (Request body: `{"name": "...", "description": "..."}`).
- **`DELETE /api/jobs/{id}`**: Deletes a job by its short ID.
- **`GET /api/jobs/stream`**: The Server-Sent Events endpoint (`text/event-stream`).
