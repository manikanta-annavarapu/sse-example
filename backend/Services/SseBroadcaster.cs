using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Channels;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace SseBackend.Services
{
    public record SseMessage(string Data, string? EventName = null, string? Id = null);

    public class SseBroadcaster
    {
        private readonly List<Channel<SseMessage>> _subscribers = new();
        private readonly ILogger<SseBroadcaster> _logger;

        public SseBroadcaster(ILogger<SseBroadcaster> logger)
        {
            _logger = logger;
        }

        public Channel<SseMessage> Subscribe()
        {
            var channel = Channel.CreateBounded<SseMessage>(new BoundedChannelOptions(100)
            {
                SingleWriter = false, // Background tasks and controllers can write
                SingleReader = true,  // Each connection is read by a single HTTP thread
                FullMode = BoundedChannelFullMode.DropOldest
            });

            lock (_subscribers)
            {
                _subscribers.Add(channel);
                _logger.LogInformation("New SSE client subscribed. Active connections: {Count}", _subscribers.Count);
            }

            return channel;
        }

        public void Unsubscribe(Channel<SseMessage> channel)
        {
            lock (_subscribers)
            {
                _subscribers.Remove(channel);
                _logger.LogInformation("SSE client disconnected. Active connections: {Count}", _subscribers.Count);
            }
        }

        public async Task BroadcastAsync(string data, string? eventName = null, string? id = null)
        {
            var message = new SseMessage(data, eventName, id);
            List<Channel<SseMessage>> activeSubs;

            lock (_subscribers)
            {
                activeSubs = _subscribers.ToList();
            }

            if (activeSubs.Count == 0) return;

            _logger.LogDebug("Broadcasting message (Event: {Event}) to {Count} clients.", eventName ?? "message", activeSubs.Count);

            foreach (var sub in activeSubs)
            {
                try
                {
                    // Write to channel asynchronously
                    await sub.Writer.WriteAsync(message);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send message to an SSE subscriber channel.");
                }
            }
        }
    }
}
