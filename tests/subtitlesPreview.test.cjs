const { test } = require('node:test');
const assert = require('node:assert/strict');
const binarySearchUpperBound = require('../src/withHTMLSubtitles/binarySearchUpperBound');
const { getPreview } = require('../src/withHTMLSubtitles/subtitlesPreview');

// Same bucketing as subtitlesParser's onflush.
function buildCuesByTime(cues) {
    const cuesByTime = {};
    for (const cue of cues) {
        cuesByTime[cue.startTime] = cuesByTime[cue.startTime] || [];
        cuesByTime[cue.endTime] = cuesByTime[cue.endTime] || [];
    }
    cuesByTime.times = Object.keys(cuesByTime).map((time) => parseInt(time, 10)).sort((t1, t2) => t1 - t2);
    for (const cue of cues) {
        cuesByTime[cue.startTime].push(cue);
        const startTimeIndex = binarySearchUpperBound(cuesByTime.times, cue.startTime);
        for (let j = startTimeIndex + 1; j < cuesByTime.times.length; j++) {
            if (cue.endTime <= cuesByTime.times[j]) break;
            cuesByTime[cuesByTime.times[j]].push(cue);
        }
    }
    for (const time of cuesByTime.times) {
        cuesByTime[time].sort((c1, c2) => c1.startTime - c2.startTime || c1.endTime - c2.endTime);
    }
    return cuesByTime;
}

// The previous inline implementation in withHTMLSubtitles.
function referencePreview(cuesByTime, currentTime, interval) {
    const startInterval = currentTime - interval;
    const endInterval = currentTime + interval;
    return Object.values(cuesByTime).flat().filter((cue) => cue.startTime >= startInterval && cue.endTime <= endInterval).map(({ startTime, endTime, text }) => ({
        startTime,
        endTime,
        text,
        isCurrent: startTime <= currentTime && endTime >= currentTime
    }));
}

function randomCues(random, count, { overlaps, malformed }) {
    const cues = [];
    let time = Math.floor(random() * 5000);
    for (let i = 0; i < count; i++) {
        const startTime = time;
        let endTime = startTime + 500 + Math.floor(random() * 6000);
        if (malformed && random() < 0.05) endTime = startTime - Math.floor(random() * 4000);
        if (malformed && random() < 0.05) endTime = startTime;
        cues.push({ startTime, endTime, text: 'cue ' + i, top: false });
        time += overlaps && random() < 0.3 ? Math.floor(random() * 1000) : 1000 + Math.floor(random() * 5000);
    }
    return cues;
}

function seededRandom(seed) {
    return function() {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
    };
}

test('matches the previous implementation on random tracks', () => {
    const random = seededRandom(42);
    for (let round = 0; round < 60; round++) {
        const cues = randomCues(random, 50 + Math.floor(random() * 400), { overlaps: round % 2 === 0, malformed: round % 3 === 0 });
        const cuesByTime = buildCuesByTime(cues);
        const last = cuesByTime.times[cuesByTime.times.length - 1];
        const interval = [300000, 20000, 1000][round % 3];
        for (let k = 0; k < 40; k++) {
            const currentTime = Math.floor(random() * (last + 2 * interval)) - interval;
            assert.deepEqual(getPreview(cuesByTime, currentTime, interval), referencePreview(cuesByTime, currentTime, interval));
        }
    }
});

test('handles a window outside every cue', () => {
    const cuesByTime = buildCuesByTime([{ startTime: 1000, endTime: 2000, text: 'a', top: false }]);
    assert.deepEqual(getPreview(cuesByTime, 10000000, 1000), []);
    assert.deepEqual(getPreview(cuesByTime, -10000000, 1000), []);
    assert.deepEqual(getPreview(cuesByTime, 1500, 1000), [{ startTime: 1000, endTime: 2000, text: 'a', isCurrent: true }]);
});
