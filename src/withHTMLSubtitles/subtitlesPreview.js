// Builds the extraSubtitlesPreview list: every cue that starts and ends inside
// [currentTime - interval, currentTime + interval].
//
// The result is identical to
//   Object.values(cuesByTime).flat().filter(inWindow).map(toPreviewCue)
// (same cues, same order, including a cue once per time bucket it spans), but it
// only visits the buckets that can hold such a cue instead of flattening the whole
// track on every time update.
//
// A cue sits in the buckets t with startTime <= t < endTime (only its startTime
// bucket when endTime <= startTime). A cue that passes the filter therefore sits in
// buckets with startInterval <= t <= endInterval + maxInversion, where maxInversion
// is the largest startTime - endTime of the track (0 for well-formed subtitles).

var maxInversions = typeof WeakMap === 'function' ? new WeakMap() : null;

function computeMaxInversion(cuesByTime) {
    var maxInversion = 0;
    for (var i = 0; i < cuesByTime.times.length; i++) {
        var cues = cuesByTime[cuesByTime.times[i]];
        for (var j = 0; j < cues.length; j++) {
            var inversion = cues[j].startTime - cues[j].endTime;
            if (inversion > maxInversion) {
                maxInversion = inversion;
            }
        }
    }

    return maxInversion;
}

function getMaxInversion(cuesByTime) {
    if (maxInversions === null) {
        return computeMaxInversion(cuesByTime);
    }

    var maxInversion = maxInversions.get(cuesByTime);
    if (maxInversion === undefined) {
        maxInversion = computeMaxInversion(cuesByTime);
        maxInversions.set(cuesByTime, maxInversion);
    }

    return maxInversion;
}

// Index of the first element >= value (array.length if there is none).
function lowerBound(array, value) {
    var left = 0;
    var right = array.length;
    while (left < right) {
        var middle = (left + right) >>> 1;
        if (array[middle] < value) {
            left = middle + 1;
        } else {
            right = middle;
        }
    }

    return left;
}

function getPreview(cuesByTime, currentTime, interval) {
    var startInterval = currentTime - interval;
    var endInterval = currentTime + interval;
    var lastBucketTime = endInterval + getMaxInversion(cuesByTime);
    var times = cuesByTime.times;
    var preview = [];
    for (var i = lowerBound(times, startInterval); i < times.length && times[i] <= lastBucketTime; i++) {
        var cues = cuesByTime[times[i]];
        for (var j = 0; j < cues.length; j++) {
            var cue = cues[j];
            if (cue.startTime >= startInterval && cue.endTime <= endInterval) {
                preview.push({
                    startTime: cue.startTime,
                    endTime: cue.endTime,
                    text: cue.text,
                    isCurrent: cue.startTime <= currentTime && cue.endTime >= currentTime
                });
            }
        }
    }

    return preview;
}

module.exports = {
    getPreview: getPreview
};
