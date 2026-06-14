import React, { useState, useEffect, useRef } from 'react';
import './App.css';

interface Job {
  id: string;
  name: string;
  status: 'Placed' | 'InProgress' | 'Finalizing' | 'Completed' | 'Failed';
  progress: number;
  createdAt: string;
  description?: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  text: string;
  type: 'event' | 'data' | 'id' | 'meta' | 'error' | 'success' | 'comment';
}

export default function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [jobName, setJobName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const inspectorEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Helper to add custom styled log entries for the SSE Inspector
  const addLog = (text: string, type: LogEntry['type']) => {
    const newEntry: LogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      text,
      type
    };
    setLogs((prev) => [...prev.slice(-150), newEntry]); // Limit to last 150 lines
  };

  // Scroll inspector to bottom when logs change
  useEffect(() => {
    inspectorEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Establish SSE Connection
  useEffect(() => {
    const serverUrl = 'http://localhost:5074/api/jobs/stream';
    addLog(`[Client] Initializing EventSource connection to ${serverUrl}...`, 'meta');
    setConnectionStatus('connecting');

    const es = new EventSource(serverUrl);
    eventSourceRef.current = es;

    // 1. Connection opened
    es.onopen = () => {
      setConnectionStatus('connected');
      addLog(`[Protocol] Connection established (HTTP 200). Ready for server push.`, 'success');
    };

    // 2. Connection error or closed
    es.onerror = () => {
      // EventSource automatically handles reconnection. We just show that we are in a reconnecting state.
      setConnectionStatus('connecting');
      addLog(`[Protocol] Error occurred or connection closed. Browser will auto-retry...`, 'error');
    };

    // 3. Listen for "initial-state" custom event
    es.addEventListener('initial-state', (event) => {
      try {
        const data = JSON.parse(event.data);
        setJobs(data);
        addLog(`event: initial-state`, 'event');
        addLog(`data: ${JSON.stringify(data, null, 2)}`, 'data');
        addLog(`----------------------------------------`, 'comment');
      } catch (err) {
        addLog(`[Client] Error parsing initial state: ${err}`, 'error');
      }
    });

    // 4. Listen for "job-created" custom event
    es.addEventListener('job-created', (event) => {
      try {
        const job: Job = JSON.parse(event.data);
        setJobs((prev) => [job, ...prev]);
        addLog(`event: job-created`, 'event');
        if (event.lastEventId) {
          addLog(`id: ${event.lastEventId}`, 'id');
        }
        addLog(`data: ${JSON.stringify(job)}`, 'data');
        addLog(`----------------------------------------`, 'comment');
      } catch (err) {
        addLog(`[Client] Error parsing job creation: ${err}`, 'error');
      }
    });

    // 5. Listen for "job-updated" custom event
    es.addEventListener('job-updated', (event) => {
      try {
        const updatedJob: Job = JSON.parse(event.data);
        setJobs((prev) =>
          prev.map((job) => (job.id === updatedJob.id ? updatedJob : job))
        );
        addLog(`event: job-updated`, 'event');
        if (event.lastEventId) {
          addLog(`id: ${event.lastEventId}`, 'id');
        }
        addLog(`data: ${JSON.stringify(updatedJob)}`, 'data');
        addLog(`----------------------------------------`, 'comment');
      } catch (err) {
        addLog(`[Client] Error parsing job update: ${err}`, 'error');
      }
    });

    // 6. Listen for "ping" custom event (Keep-alive)
    es.addEventListener('ping', (event) => {
      try {
        const pingMessage = JSON.parse(event.data);
        addLog(`event: ping`, 'event');
        addLog(`data: "${pingMessage}"`, 'data');
        addLog(`----------------------------------------`, 'comment');
      } catch (err) {
        addLog(`[Client] Error parsing ping: ${err}`, 'error');
      }
    });

    // 7. Listen for "job-deleted" custom event
    es.addEventListener('job-deleted', (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("[SSE Debug] job-deleted event received:", data);
        
        setJobs((prev) => {
          console.log("[SSE Debug] Active jobs before deletion:", prev.map(j => j.id));
          const filtered = prev.filter((job) => job.id.toLowerCase() !== data.id.toLowerCase());
          console.log("[SSE Debug] Active jobs after deletion:", filtered.map(j => j.id));
          return filtered;
        });

        addLog(`event: job-deleted`, 'event');
        if (event.lastEventId) {
          addLog(`id: ${event.lastEventId}`, 'id');
        }
        addLog(`data: ${JSON.stringify(data)}`, 'data');
        addLog(`----------------------------------------`, 'comment');
      } catch (err) {
        console.error("[SSE Debug] Error processing job-deleted event:", err);
        addLog(`[Client] Error parsing job deletion: ${err}`, 'error');
      }
    });

    // Clean up on component unmount
    return () => {
      addLog(`[Client] Closing EventSource connection...`, 'meta');
      es.close();
    };
  }, []);

  // Submit form to create a new job on the server (POST request)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobName.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('http://localhost:5074/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: jobName,
          description: jobDescription || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      setJobName('');
      setJobDescription('');
    } catch (err) {
      addLog(`[Client] Failed to submit job request: ${err}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteJob = async (id: string) => {
    try {
      const response = await fetch(`http://localhost:5074/api/jobs/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      addLog(`[Client] Initiated delete for job #${id}.`, 'meta');
    } catch (err) {
      addLog(`[Client] Failed to delete job: ${err}`, 'error');
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div>
      <header>
        <div>
          <h1>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
            Server-Sent Events Demo
          </h1>
          <div className="subtitle">Real-Time Job Processing Board & Stream Inspector</div>
        </div>

        <div className={`connection-badge badge-${connectionStatus}`}>
          <div className="connection-dot"></div>
          {connectionStatus === 'connected' && 'Live SSE Connected'}
          {connectionStatus === 'connecting' && 'Reconnecting...'}
          {connectionStatus === 'disconnected' && 'Connection Offline'}
        </div>
      </header>

      <div className="dashboard-grid">
        {/* Left Side: Jobs Board & Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Create Job Form */}
          <div className="card">
            <h2>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v8" />
                <path d="M8 12h8" />
              </svg>
              Trigger a New Job
            </h2>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="job-name">Job Name / Task</label>
                <input
                  id="job-name"
                  type="text"
                  placeholder="e.g. Bake Margherita Pizza, Generate PDF Report"
                  value={jobName}
                  onChange={(e) => setJobName(e.target.value)}
                  required
                  disabled={connectionStatus !== 'connected'}
                />
              </div>

              <div className="form-group">
                <label htmlFor="job-desc">Description (Optional)</label>
                <textarea
                  id="job-desc"
                  rows={2}
                  placeholder="Additional details about the task..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  disabled={connectionStatus !== 'connected'}
                />
              </div>

              <button type="submit" disabled={isSubmitting || connectionStatus !== 'connected'}>
                {isSubmitting ? (
                  'Spawning Job...'
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 3 14 9-14 9V3z" />
                    </svg>
                    Submit Task via HTTP POST
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Job board listing */}
          <div className="card" style={{ flexGrow: 1 }}>
            <h2>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Active Job Dashboard
            </h2>

            <div className="jobs-list">
              {jobs.length === 0 ? (
                <div className="empty-state">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="18" x="3" y="3" rx="2" />
                    <path d="M9 17h6" />
                    <path d="M9 12h6" />
                    <path d="M9 7h4" />
                  </svg>
                  No tasks created yet. Use the form above to spawn a job!
                </div>
              ) : (
                jobs.map((job) => (
                  <div key={job.id} className="job-card">
                    <div className="job-card-header">
                      <div className="job-title-group">
                        <span className="job-id">#{job.id}</span>
                        <span className="job-name">{job.name}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className={`status-pill status-${job.status.toLowerCase()}`}>
                          {job.status === 'InProgress' ? 'In Progress' : job.status}
                        </span>
                        {(job.status === 'Completed' || job.status === 'Failed') && (
                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            className="delete-job-btn"
                            title="Delete Job"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18" />
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>

                    {job.description && (
                      <div className="job-desc">{job.description}</div>
                    )}

                    <div className="progress-container">
                      <div className="progress-track">
                        <div 
                          className="progress-bar" 
                          style={{ 
                            width: `${job.progress}%`,
                            background: job.status === 'Failed' 
                              ? 'var(--danger)' 
                              : job.status === 'Completed' 
                                ? 'var(--success)' 
                                : undefined
                          }}
                        ></div>
                      </div>
                      <span className="progress-percent">{job.progress}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side: SSE Network Inspector Console */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card inspector-card" style={{ flexGrow: 1 }}>
            <div className="inspector-header">
              <h2>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 17V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11" />
                  <path d="M12 20v-4" />
                  <path d="m9 10 3-3 3 3" />
                  <path d="m9 14 3 3 3-3" />
                </svg>
                Live SSE Protocol Inspector
              </h2>
              <div className="inspector-controls">
                <button onClick={clearLogs} className="clear-btn">
                  Clear Console
                </button>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 0, marginBottom: '1rem', fontWeight: 300 }}>
              Shows raw SSE frames pushed by the server. Note how the HTTP stream remains open and reads packet blocks sequentially.
            </p>

            <div className="inspector-body">
              {logs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '1rem 0' }}>
                  Waiting for stream activity...
                </div>
              ) : (
                logs.map((log) => {
                  let cls = '';
                  if (log.type === 'event') cls = 'line-event';
                  else if (log.type === 'data') cls = 'line-data';
                  else if (log.type === 'id') cls = 'line-id';
                  else if (log.type === 'meta') cls = 'line-meta';
                  else if (log.type === 'error') cls = 'line-error';
                  else if (log.type === 'success') cls = 'line-success';
                  else if (log.type === 'comment') cls = 'line-comment';

                  return (
                    <div key={log.id} className={`inspector-line ${cls}`}>
                      {log.type === 'meta' || log.type === 'error' || log.type === 'success' ? (
                        `[${log.timestamp}] ${log.text}`
                      ) : (
                        log.text
                      )}
                    </div>
                  );
                })
              )}
              <div ref={inspectorEndRef} />
            </div>
          </div>
        </div>
      </div>

      <footer>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.25rem', borderBottom: 'none', padding: 0 }}>
          How Server-Sent Events Work: Core Concepts Illustrated
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, fontWeight: 300 }}>
          This demo models a complete modern SSE implementation architecture. Here is what is happening under the hood:
        </p>
        <div className="edu-grid">
          <div className="edu-card">
            <h3>1. The Persistent Connection</h3>
            <p>
              When React mounts, it initializes <code>EventSource</code>. The browser requests <code>/api/jobs/stream</code>. 
              The ASP.NET server responds with <code>Content-Type: text/event-stream</code> and holds the connection open 
              indefinitely, flushing updates down the pipeline.
            </p>
          </div>
          <div className="edu-card">
            <h3>2. The text/event-stream Protocol</h3>
            <p>
              Data is pushed in plain text packets separated by double-newlines. Custom event types are prefixed with 
              <code>event: [name]</code>, IDs with <code>id: [value]</code>, and JSON payloads with <code>data: [payload]</code>. 
              Check the Protocol Inspector to view these packets.
            </p>
          </div>
          <div className="edu-card">
            <h3>3. Resiliency & Auto-Reconnect</h3>
            <p>
              SSE has built-in auto-reconnection. If you stop the ASP.NET server, the client connection status badge 
              turns yellow/red. Upon restarting the backend, the browser immediately reconnects.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
