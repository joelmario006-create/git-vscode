/* retu-voice-clarity.js — Natural raw human voice with aggressive 95% background noise suppression */
(function () {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

  const nativeGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

  navigator.mediaDevices.getUserMedia = async function (constraints) {
    if (!constraints || !constraints.audio || constraints.video) {
      return nativeGetUserMedia(constraints);
    }

    // 1. Enable browser/hardware WebRTC noise suppression & echo cancellation at full strength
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

      // 2. Steep High-Pass Filter (140 Hz): wipes out fan hum, AC rumble, traffic & wind noise
      const highPass = ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 140;
      highPass.Q.value = 1.1;

      // 3. Mud Cut (320 Hz): removes boxy room echo so the voice sounds close & direct
      const mudCut = ctx.createBiquadFilter();
      mudCut.type = 'peaking';
      mudCut.frequency.value = 320;
      mudCut.gain.value = -3.5;
      mudCut.Q.value = 1.2;

      // 4. Vocal Clarity Boost (2.9 kHz): makes consonants & human speech cut through clearly
      const vocalClarity = ctx.createBiquadFilter();
      vocalClarity.type = 'peaking';
      vocalClarity.frequency.value = 2900;
      vocalClarity.gain.value = 4.5;
      vocalClarity.Q.value = 1.0;

      // 5. Steep Low-Pass Filter (6,200 Hz): cuts static, white noise & high-pitched mic hiss
      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 6200;
      lowPass.Q.value = 1.1;

      // 6. Tight Noise Gate: drops background noise by ~95% whenever the person pauses speaking
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      const timeData = new Uint8Array(analyser.frequencyBinCount);

      const gateGain = ctx.createGain();
      gateGain.gain.value = 0.04;

      // 7. Broadcast Vocal Compressor: brings the raw human voice forward evenly
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -24;
      compressor.knee.value = 14;
      compressor.ratio.value = 5.5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.14;

      const destination = ctx.createMediaStreamDestination();

      source
        .connect(highPass)
        .connect(mudCut)
        .connect(vocalClarity)
        .connect(lowPass)
        .connect(analyser)
        .connect(gateGain)
        .connect(compressor)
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

        if (rms > 0.024) {
          holdFrames = 14; // Keeps gate smoothly open between syllables so words never chop
        }

        if (holdFrames > 0) {
          holdFrames -= 1;
          gateGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.012);
        } else {
          // Drops background noise to near-silent (~95% reduction) during pauses
          gateGain.gain.setTargetAtTime(0.03, ctx.currentTime, 0.035);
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