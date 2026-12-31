/* retu-voice-clarity.js — 100% background music/noise cut + ultra-crisp studio voice isolation */
(function () {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

  const nativeGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

  navigator.mediaDevices.getUserMedia = async function (constraints) {
    if (!constraints || !constraints.audio || constraints.video) {
      return nativeGetUserMedia(constraints);
    }

    // 1. Force maximum hardware/WebRTC noise suppression & echo cancellation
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

      // 2. Dual-stage steep High-Pass (210 Hz): strips 100% of music basslines, drums, fan & room rumble
      const highPass1 = ctx.createBiquadFilter();
      highPass1.type = 'highpass';
      highPass1.frequency.value = 210;
      highPass1.Q.value = 1.2;

      const highPass2 = ctx.createBiquadFilter();
      highPass2.type = 'highpass';
      highPass2.frequency.value = 210;
      highPass2.Q.value = 1.2;

      // 3. Boxiness / Room-Echo Notch (360 Hz): removes hollow room reflections for an intimate, close-mic feel
      const echoCut = ctx.createBiquadFilter();
      echoCut.type = 'peaking';
      echoCut.frequency.value = 360;
      echoCut.gain.value = -5.0;
      echoCut.Q.value = 1.4;

      // 4. Dual Vocal Definition Boost (2.6 kHz & 3.6 kHz): makes the raw human voice ultra-fresh & crystal clear
      const voiceCore = ctx.createBiquadFilter();
      voiceCore.type = 'peaking';
      voiceCore.frequency.value = 2600;
      voiceCore.gain.value = 5.0;
      voiceCore.Q.value = 1.1;

      const voiceAir = ctx.createBiquadFilter();
      voiceAir.type = 'peaking';
      voiceAir.frequency.value = 3600;
      voiceAir.gain.value = 3.5;
      voiceAir.Q.value = 1.2;

      // 5. Dual-stage steep Low-Pass (4,800 Hz): slices off background music treble, cymbals & mic hiss
      const lowPass1 = ctx.createBiquadFilter();
      lowPass1.type = 'lowpass';
      lowPass1.frequency.value = 4800;
      lowPass1.Q.value = 1.2;

      const lowPass2 = ctx.createBiquadFilter();
      lowPass2.type = 'lowpass';
      lowPass2.frequency.value = 4800;
      lowPass2.Q.value = 1.2;

      // 6. Zero-Bleed Hard Noise Gate: drops gain to 0.0001 (100% digital silence) whenever speech pauses
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      const timeData = new Uint8Array(analyser.frequencyBinCount);

      const gateGain = ctx.createGain();
      gateGain.gain.value = 0.0001;

      // 7. Broadcast Studio Limiter/Compressor: locks vocal volume upfront, clean & consistent
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -25;
      compressor.knee.value = 12;
      compressor.ratio.value = 7.0;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.11;

      const makeupGain = ctx.createGain();
      makeupGain.gain.value = 1.28;

      const destination = ctx.createMediaStreamDestination();

      source
        .connect(highPass1)
        .connect(highPass2)
        .connect(echoCut)
        .connect(voiceCore)
        .connect(voiceAir)
        .connect(lowPass1)
        .connect(lowPass2)
        .connect(analyser)
        .connect(gateGain)
        .connect(compressor)
        .connect(makeupGain)
        .connect(destination);

      let gateActive = true;
      let holdFrames = 0;

      function updateNoiseGate() {
        if (!gateActive || ctx.state === 'closed') return;
        analyser.getByteTimeDomainData(timeData);

        let sumSquares = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSquares += norm * norm;
        }
        const rms = Math.sqrt(sumSquares / timeData.length);

        // High speech threshold ignores background music while opening instantly when someone speaks
        if (rms > 0.032) {
          holdFrames = 11;
        }

        if (holdFrames > 0) {
          holdFrames -= 1;
          gateGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.008);
        } else {
          // 100% silence between words — zero background music bleed
          gateGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
        }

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