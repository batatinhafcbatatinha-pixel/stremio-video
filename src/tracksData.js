// serverUrl: the streaming server in use (on a TV it runs on another
// machine, so 127.0.0.1 is the TV itself). Defaults to the local one.
module.exports = function(url, cb, serverUrl) {
    var base = typeof serverUrl === 'string' && serverUrl.length > 0 ? serverUrl.replace(/\/+$/, '') : 'http://127.0.0.1:11470';
    fetch(base + '/tracks/'+encodeURIComponent(url)).then(function(resp) {
        return resp.json();
    }).then(function(tracks) {
        var audioTracks = tracks.filter(function(el) { return (el || {}).type === 'audio'; });
        var subsTracks = tracks.filter(function(el) { return (el || {}).type === 'text'; });
        cb({ audio: audioTracks, subs: subsTracks });
    }).catch(function(err) {
        // eslint-disable-next-line no-console
        console.error(err);
        cb(false);
    });
};
