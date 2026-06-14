using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SseBackend.Models;

namespace SseBackend.Services
{
    public class JobSimulationService : BackgroundService
    {
        private readonly JobService _jobService;
        private readonly SseBroadcaster _broadcaster;
        private readonly ILogger<JobSimulationService> _logger;
        private readonly Random _random = new();

        public JobSimulationService(JobService jobService, SseBroadcaster broadcaster, ILogger<JobSimulationService> logger)
        {
            _jobService = jobService;
            _broadcaster = broadcaster;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Job Simulation Service started.");

            // We also broadcast periodic "ping" events to all connected clients to keep connections alive
            // and verify that the SSE link is still active.
            var pingTimer = 0;

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // Delay for 1.5 seconds per simulation step
                    await Task.Delay(1500, stoppingToken);
                    pingTimer += 1500;

                    // Send a ping message every 15 seconds
                    if (pingTimer >= 15000)
                    {
                        pingTimer = 0;
                        await _broadcaster.BroadcastAsync(
                            $"\"Keep-alive ping at {DateTime.UtcNow:HH:mm:ss}\"", 
                            "ping"
                        );
                        _logger.LogDebug("Sent periodic SSE keep-alive ping.");
                    }

                    // Process active jobs
                    var activeJobs = _jobService.GetActiveJobs().ToList();
                    foreach (var job in activeJobs)
                    {
                        var currentProgress = job.Progress;
                        var nextProgress = currentProgress;
                        var nextStatus = job.Status;

                        if (job.Status == JobStatus.Placed)
                        {
                            nextStatus = JobStatus.InProgress;
                            nextProgress = _random.Next(10, 20);
                        }
                        else if (job.Status == JobStatus.InProgress)
                        {
                            nextProgress += _random.Next(15, 25);
                            if (nextProgress >= 90)
                            {
                                nextProgress = 90;
                                nextStatus = JobStatus.Finalizing;
                            }
                        }
                        else if (job.Status == JobStatus.Finalizing)
                        {
                            nextProgress = 100;
                            // 10% chance of failing the job for visual/demonstrative diversity
                            nextStatus = _random.Next(1, 10) == 1 ? JobStatus.Failed : JobStatus.Completed;
                        }

                        await _jobService.UpdateJobProgressAsync(job.Id, nextProgress, nextStatus);
                        _logger.LogInformation("Job {JobId} updated: Status={Status}, Progress={Progress}%", job.Id, nextStatus, nextProgress);
                    }
                }
                catch (OperationCanceledException)
                {
                    // Clean exit on shutdown
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred in Job Simulation loop.");
                }
            }

            _logger.LogInformation("Job Simulation Service stopped.");
        }
    }
}
