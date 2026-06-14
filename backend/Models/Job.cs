using System;
using System.Text.Json.Serialization;

namespace SseBackend.Models
{
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum JobStatus
    {
        Placed,
        InProgress,
        Finalizing,
        Completed,
        Failed
    }

    public class Job
    {
        public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8]; // Short 8-char ID
        public string Name { get; set; } = string.Empty;
        public JobStatus Status { get; set; } = JobStatus.Placed;
        public int Progress { get; set; } = 0; // 0 to 100
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? Description { get; set; }
    }
}
