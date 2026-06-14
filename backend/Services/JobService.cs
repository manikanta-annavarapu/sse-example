using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using SseBackend.Models;

namespace SseBackend.Services
{
    public class JobService
    {
        private readonly ConcurrentDictionary<string, Job> _jobs = new();
        private readonly SseBroadcaster _broadcaster;
        private readonly JsonSerializerOptions _jsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public JobService(SseBroadcaster broadcaster)
        {
            _broadcaster = broadcaster;
        }

        public IEnumerable<Job> GetAllJobs()
        {
            return _jobs.Values.OrderByDescending(j => j.CreatedAt);
        }

        public Job? GetJob(string id)
        {
            _jobs.TryGetValue(id, out var job);
            return job;
        }

        public async Task<Job> CreateJobAsync(string name, string? description = null)
        {
            var job = new Job
            {
                Name = name,
                Description = description,
                Status = JobStatus.Placed,
                Progress = 0
            };

            _jobs[job.Id] = job;

            // Broadcast job-created event
            var payload = JsonSerializer.Serialize(job, _jsonOptions);
            await _broadcaster.BroadcastAsync(payload, "job-created", job.Id);

            return job;
        }

        public async Task<bool> UpdateJobProgressAsync(string id, int progress, JobStatus status)
        {
            if (!_jobs.TryGetValue(id, out var job))
            {
                return false;
            }

            job.Progress = Math.Clamp(progress, 0, 100);
            job.Status = status;

            // Broadcast job-updated event
            var payload = JsonSerializer.Serialize(job, _jsonOptions);
            await _broadcaster.BroadcastAsync(payload, "job-updated", job.Id);

            return true;
        }

        public async Task<bool> DeleteJobAsync(string id)
        {
            if (_jobs.TryRemove(id, out _))
            {
                // Broadcast job-deleted event
                var payload = JsonSerializer.Serialize(new { id }, _jsonOptions);
                await _broadcaster.BroadcastAsync(payload, "job-deleted", id);
                return true;
            }
            return false;
        }

        public IEnumerable<Job> GetActiveJobs()
        {
            return _jobs.Values.Where(j => j.Status == JobStatus.Placed || j.Status == JobStatus.InProgress || j.Status == JobStatus.Finalizing);
        }
    }
}
