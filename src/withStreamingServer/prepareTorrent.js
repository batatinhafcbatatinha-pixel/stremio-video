// One preparation lease per load. No activity unless explicitly enabled.
function prepareTorrent(options) {
    var fetcher = options.fetch || fetch;
    var token = 'prepare-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    var endpoint = options.serverURL.replace(/\/+$/, '') + '/' + options.infoHash + '/' + options.fileIdx + '/prepare';
    var stopped = false;
    var timer = null;
    var controllers = [];
    var duration = null;
    var resolveWait;
    var promise = new Promise(function(resolve) { resolveWait = resolve; });
    var notify = typeof options.onProgress === 'function' ? options.onProgress : null;

    function request(target, body) {
        var controller = typeof AbortController === 'function' ? new AbortController() : null;
        if (controller) controllers.push(controller);
        var timeout;
        var init = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
        if (controller) init.signal = controller.signal;
        var task = Promise.race([
            Promise.resolve().then(function() { return fetcher(target, init); }).then(function(response) {
                return response.json().then(function(data) {
                    if (!response.ok) throw new Error(data.error || 'preparation_unavailable');
                    return data;
                });
            }),
            new Promise(function(_, reject) {
                timeout = setTimeout(function() { if (controller) controller.abort(); reject(new Error('preparation_timeout')); }, 10000);
            })
        ]);
        function clean() {
            clearTimeout(timeout);
            var index = controllers.indexOf(controller);
            if (index !== -1) controllers.splice(index, 1);
        }
        return task.then(function(data) { clean(); return data; }, function(error) { clean(); throw error; });
    }
    function finish(cancelled) {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        controllers.slice().forEach(function(controller) { controller.abort(); });
        request(endpoint, { token: token, cancel: true }).catch(function() {});
        if (!cancelled && notify) notify(null);
        resolveWait(!cancelled);
    }
    function poll() {
        if (stopped) return;
        request(endpoint, { token: token, durationSeconds: duration }).then(function(status) {
            if (stopped) return;
            if (status.ready) { finish(false); return; }
            if (notify) notify(Object.assign({}, status, { playNow: function() { finish(false); } }));
            if (stopped) return;
            timer = setTimeout(poll, options.interval || 2000);
        }).catch(function(error) {
            if (stopped) return;
            // An older server, disk full, or network failure must not trap the viewer.
            if (!notify) return finish(false);
            notify({ error: error.message, playNow: function() { finish(false); } });
        });
    }
    if (notify) notify({ waitSeconds: null, playNow: function() { finish(false); } });
    // Probe in parallel so even a slow metadata request cannot delay lease renewal.
    request(options.serverURL.replace(/\/+$/, '') + '/hlsv2/probe?mediaURL=' + encodeURIComponent(options.mediaURL))
        .then(function(probe) {
            var seconds = probe && probe.format && probe.format.duration;
            if (typeof seconds === 'number' && isFinite(seconds) && seconds > 0) duration = seconds;
        }).catch(function() {});
    poll();
    return { promise: promise, cancel: function() { finish(true); } };
}
module.exports = prepareTorrent;
