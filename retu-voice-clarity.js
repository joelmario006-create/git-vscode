/* retu-voice-clarity.js — Aggressive background music/noise gate + higher vocal pitch & brightness */
(function () {
  const VOICE_PITCH_RATE = 1.18; // Raises voice pitch ~3 semitones higher & brighter (1.0 = normal, 1.18 = noticeably higher)

  // 1. Raise voice pitch cleanly during playback across drawer, pending capsule, and replies
  const NativeAudio = window.Audio;
  window.Audio = function (src) {
    const audio = new NativeAudio(src);
    if (src) {
      audio.preservesPitch = false;
      audio.mozPreservesPitch = false;
      audio.webkitPreservesPitch = false;
      audio.playbackRate = VOICE_PITCH_RATE;
    }
    return audio;
  };
  window.Audio.prototype = NativeAudio.prototype;

  // 2. Strip background music, bass beats & room hiss while recording
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  const nativeGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

  navigator.mediaDevices.getUserMedia = async function (constraints) {
    if (!constraints || !constraints.audio || constraints.video) {
      return nativeGetUserMedia(constraints);
    }

    const enhancedConstraints = {
      ...constraints,
      audio: {
        ...(typeof constraints.audio === 'object' ? constraints.audio : {}),
        echoCancellation: { ideal: true },
        noiseSuppression: { ideal: true },
        autoGainControl: { ideal: true },
        channelCount: { ideal: 1 },
        sampleRate: { ideal: 48000 }
      }
    };

    const rawStream = await nativeGetUserMedia(enhancedConstraints);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(rawStream);

      // Cut low-end music bass, beats & room rumble (< 180 Hz)
      const highPass = ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 180;
      highPass.Q.value = 0.85;

      // Brighten upper vocal harmonics for a lighter, higher-pitched tone (3.4 kHz)
      const highToneBoost = ctx.createBiquadFilter();
      highToneBoost.type = 'peaking';
      highToneBoost.frequency.value = 3400;
      highToneBoost.gain.value = 5.5;
      highToneBoost.Q.value = 1.0;

      // Cut high-frequency background music cymbals & static (> 5,200 Hz)
      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 5200;
      lowPass.Q.value = 0.85;

      // Real-time Noise Gate: mutes background music/noise between spoken words
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      const timeData = new Uint8Array(analyser.frequencyBinCount);

      const gateGain = ctx.createGain();
      gateGain.gain.value = 1.0;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -22;
      compressor.knee.value = 16;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.12;

      const destination = ctx.createMediaStreamDestination();

      source
        .connect(highPass)
        .connect(highToneBoost)
        .connect(lowPass)
        .connect(analyser)
        .connect(gateGain)
        .connect(compressor)
        .connect(destination);

      let gateActive = true;
      function updateNoiseGate() {
        if (!gateActive || ctx.state === 'closed') return;
        analyser.getByteTimeDomainData(timeData);

        let sumSquares = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSquares += norm * norm;
        }
        const rms = Math.sqrt(sumSquares / timeData.length);

        // If volume is below speaking threshold, smoothly duck background music/noise
        const targetGain = rms > 0.022 ? 1.0 : 0.06;
        gateGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
        requestAnimationFrame(updateNoiseGate);
      }
      updateNoiseGate();

      const cleanStream = destination.stream;
      cleanStream.getTracks().forEach((track) => {
        const origStop = track.stop.bind(track);
        track.stop = function () {
          gateActive = false;
          rawStream.getTracks().forEach((t) => t.stop());
          if (ctx.state !== 'closed') ctx.close().catch(() => {});
          origStop();
        };
      });

      return cleanStream;
    } catch (_) {
      return rawStream;
    }
  };
})();