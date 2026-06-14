using System;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SseBackend.Models;
using SseBackend.Services;

namespace SseBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class JobsController : ControllerBase
    {
        private readonly JobService _jobService;
        private readonly SseBroadcaster _broadcaster;
        private readonly JsonSerializerOptions _jsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public JobsController(JobService jobService, SseBroadcaster broadcaster)
        {
            _jobService = jobService;
            _broadcaster = broadcaster;
        }

        // GET: api/jobs
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(_jobService.GetAllJobs());
        }

        // POST: api/jobs
        [HttpPost]
        public async Task<IActionResult> Post([FromBody] CreateJobRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
            {
                return BadRequest("Job name is required.");
            }

            var job = await _jobService.CreateJobAsync(request.Name, request.Description);
            return CreatedAtAction(nameof(Get), new { id = job.Id }, job);
        }

        // DELETE: api/jobs/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var success = await _jobService.DeleteJobAsync(id);
            if (!success)
            {
                return NotFound($"Job with ID {id} not found.");
            }
            return NoContent();
        }

        // GET: api/jobs/stream
        [HttpGet("stream")]
        public async Task GetStream()
        {
            var response = Response;
            response.ContentType = "text/event-stream";
            response.Headers["Cache-Control"] = "no-cache";
            response.Headers["Connection"] = "keep-alive";
            
            // For cross-origin SSE connections, Cors middleware will set this, 
            // but setting headers explicitly ensures compatibility.
            
            // Set client retry delay to 5000ms if disconnected
            await response.WriteAsync("retry: 5000\n\n");
            await response.Body.FlushAsync();

            // Send initial state so the client receives the existing list of jobs immediately upon connecting
            var initialJobs = _jobService.GetAllJobs();
            var initialStatePayload = JsonSerializer.Serialize(initialJobs, _jsonOptions);
            await response.WriteAsync($"event: initial-state\ndata: {initialStatePayload}\n\n");
            await response.Body.FlushAsync();

            // Subscribe client to the broadcaster channel
            var channel = _broadcaster.Subscribe();
            var cancellationToken = HttpContext.RequestAborted;

            try
            {
                // Read from the channel and stream to client
                while (!cancellationToken.IsCancellationRequested)
                {
                    if (await channel.Reader.WaitToReadAsync(cancellationToken))
                    {
                        while (channel.Reader.TryRead(out var message))
                        {
                            if (!string.IsNullOrEmpty(message.EventName))
                            {
                                await response.WriteAsync($"event: {message.EventName}\n");
                            }
                            if (!string.IsNullOrEmpty(message.Id))
                            {
                                await response.WriteAsync($"id: {message.Id}\n");
                            }
                            await response.WriteAsync($"data: {message.Data}\n\n");
                            await response.Body.FlushAsync();
                        }
                    }
                }
            }
            catch (OperationCanceledException)
            {
                // Client closed the connection (standard and expected)
            }
            finally
            {
                _broadcaster.Unsubscribe(channel);
            }
        }

        public class CreateJobRequest
        {
            public string Name { get; set; } = string.Empty;
            public string? Description { get; set; }
        }
    }
}
