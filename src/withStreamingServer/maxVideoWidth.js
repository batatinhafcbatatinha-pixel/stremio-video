// The width a video should be converted down to before it plays, or null to
// play it as it is.
//
// commandArgs.maxWidth:
//  - a number: the user's limit in pixels (old device, weak Wi-Fi), e.g. 1920
//  - 'auto': only when the device says it cannot decode the video smoothly
//    (Media Capabilities API); then 1920. Never below 1080p on its own.
//  - null / undefined: no limit (the default)
//
// The streaming server does the conversion (/hlsv2 with maxWidth), so this
// costs the device nothing; the server's machine encodes, with its hardware
// encoder when it has one.

var AUTO_WIDTH = 1920;
// A video up to this much wider than the limit plays as it is (1920 vs 2000,
// cropped scopes...): converting would cost more than it gains.
var TOLERANCE = 1.05;

var CONTENT_TYPES = {
    h264: 'video/mp4; codecs="avc1.640033"',
    hevc: 'video/mp4; codecs="hvc1.2.4.L153.B0"',
    h265: 'video/mp4; codecs="hvc1.2.4.L153.B0"',
    vp9: 'video/webm; codecs="vp09.02.51.10"',
    av1: 'video/mp4; codecs="av01.0.12M.10"'
};

function wanted(maxWidth) {
    return maxWidth === 'auto' || (typeof maxWidth === 'number' && isFinite(maxWidth) && maxWidth > 0);
}

function videoStream(probe) {
    if (!probe || !Array.isArray(probe.streams) || (probe.format && probe.format.name === 'hls')) {
        return null;
    }

    return probe.streams.filter(function(stream) {
        return stream.track === 'video' && typeof stream.width === 'number' && stream.width > 0;
    })[0] || null;
}

// true / false, or null when the device cannot tell.
function decodesSmoothly(stream) {
    var contentType = CONTENT_TYPES[stream.codec];
    if (!contentType || typeof navigator === 'undefined' || !navigator.mediaCapabilities || typeof navigator.mediaCapabilities.decodingInfo !== 'function') {
        return Promise.resolve(null);
    }

    var height = typeof stream.height === 'number' && stream.height > 0 ? stream.height : Math.round(stream.width * 9 / 16);
    var frameRate = typeof stream.frameRate === 'number' && isFinite(stream.frameRate) && stream.frameRate > 0 ? stream.frameRate : 24;
    return navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: {
            contentType: contentType,
            width: stream.width,
            height: height,
            framerate: frameRate,
            // ~0.1 bit per pixel: a typical WEB-DL (4K24 ~20 Mbit/s).
            bitrate: Math.round(stream.width * height * frameRate * 0.1)
        }
    })
        .then(function(info) {
            return !!(info && info.supported && info.smooth);
        })
        .catch(function() {
            return null;
        });
}

function even(width) {
    return Math.max(2, Math.floor(width / 2) * 2);
}

// Promise of the width to convert to, or null.
function resolve(maxWidth, probe) {
    var stream = videoStream(probe);
    if (stream === null || !wanted(maxWidth)) {
        return Promise.resolve(null);
    }

    if (maxWidth === 'auto') {
        if (stream.width <= AUTO_WIDTH * TOLERANCE) {
            return Promise.resolve(null);
        }

        return decodesSmoothly(stream).then(function(smooth) {
            return smooth === false ? AUTO_WIDTH : null;
        });
    }

    return Promise.resolve(stream.width > maxWidth * TOLERANCE ? even(maxWidth) : null);
}

module.exports = {
    wanted: wanted,
    resolve: resolve
};
