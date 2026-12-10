"""Technical Smoke Test Suite: Duration guardrails and synthetic-tone forward-pass latency."""

import io
import time
from typing import Any, Dict, List
import numpy as np
import soundfile as sf

from wav2vec_engine import (
    Wav2VecPhoneticEngine,
    MIN_PHONETIC_SAMPLE_SECONDS,
    MAX_PHONETIC_SAMPLE_SECONDS,
)


def generate_test_wav(duration_seconds: float, sample_rate: int = 16000, frequency: float = 440.0) -> bytes:
    """Generate a clean synthetic mono PCM WAV buffer in RAM without touching disk."""
    total_samples = int(duration_seconds * sample_rate)
    t = np.linspace(0, duration_seconds, total_samples, endpoint=False, dtype=np.float32)
    # Generate multi-harmonic synthetic non-speech tone
    audio = 0.4 * np.sin(2 * np.pi * frequency * t) + 0.2 * np.sin(2 * np.pi * (frequency * 2) * t)
    buffer = io.BytesIO()
    sf.write(buffer, audio.astype(np.float32), sample_rate, format="WAV", subtype="PCM_16")
    return buffer.getvalue()


class AcousticBenchmark:
    """Runs duration boundary and synthetic-tone forward-pass smoke checks on Wav2Vec 2.0."""

    SYNTHETIC_TONE_FREQUENCIES_HZ = [300.0, 440.0, 580.0]

    def __init__(self, engine: Wav2VecPhoneticEngine | None = None):
        self.engine = engine or Wav2VecPhoneticEngine()
        if not self.engine._is_ready:
            self.engine.initialize()

    def run(self) -> Dict[str, Any]:
        results: Dict[str, Any] = {
            "name": "Synthetic Tone Technical Smoke Test (Wav2Vec 2.0)",
            "scope": "technical_smoke_test_synthetic_non_speech_tones",
            "speech_quality_validated": False,
            "clinical_validation_performed": False,
            "passed": True,
            "metrics": {},
            "tests": [],
        }

        # 1. Test Duration Guard: Reject samples < 2.0s
        short_wav = generate_test_wav(1.5)
        try:
            self.engine.inferir_fonetica(short_wav, "carro", "/rr/")
            results["tests"].append({
                "test": "reject_too_short_audio (< 2.0s)",
                "passed": False,
                "detail": "Failed: Engine accepted 1.5s audio when minimum is 2.0s.",
            })
            results["passed"] = False
        except ValueError as err:
            results["tests"].append({
                "test": "reject_too_short_audio (< 2.0s)",
                "passed": True,
                "detail": f"Correctly rejected short sample: {err}",
            })

        # 2. Test Duration Guard: Reject samples > 3.0s
        long_wav = generate_test_wav(3.5)
        try:
            self.engine.inferir_fonetica(long_wav, "carro", "/rr/")
            results["tests"].append({
                "test": "reject_too_long_audio (> 3.0s)",
                "passed": False,
                "detail": "Failed: Engine accepted 3.5s audio when maximum is 3.0s.",
            })
            results["passed"] = False
        except ValueError as err:
            results["tests"].append({
                "test": "reject_too_long_audio (> 3.0s)",
                "passed": True,
                "detail": f"Correctly rejected long sample: {err}",
            })

        # 3. Latency & Forward-Pass Smoke Check on Synthetic Non-Speech Tones
        latencies: List[float] = []

        for idx, freq_hz in enumerate(self.SYNTHETIC_TONE_FREQUENCIES_HZ, start=1):
            wav_bytes = generate_test_wav(2.2, frequency=freq_hz)
            start_time = time.perf_counter()
            try:
                # Forward pass on synthetic non-speech tone (verifies execution, not speech/recognition quality)
                res = self.engine.inferir_audio(wav_bytes)
                elapsed_ms = (time.perf_counter() - start_time) * 1000
                latencies.append(elapsed_ms)
                results["tests"].append({
                    "test": f"synthetic_tone_forward_pass_{idx}_{int(freq_hz)}hz",
                    "passed": True,
                    "forward_pass_ok": True,
                    "latency_ms": round(elapsed_ms, 2),
                    "neural_active": res.get("motor_red_neuronal_activa", False),
                    "detail": "Model forward pass executed on synthetic non-speech tone; transcript/recognition quality not evaluated.",
                })
            except Exception as exc:
                results["tests"].append({
                    "test": f"synthetic_tone_forward_pass_{idx}_{int(freq_hz)}hz",
                    "passed": False,
                    "forward_pass_ok": False,
                    "detail": str(exc),
                })
                results["passed"] = False

        if latencies:
            latencies_sorted = sorted(latencies)
            p50 = np.percentile(latencies_sorted, 50)
            p95 = np.percentile(latencies_sorted, 95)
            max_lat = max(latencies_sorted)

            latency_ok = bool(p95 < 1500.0)
            results["metrics"] = {
                "measurement_basis": "synthetic_non_speech_tones",
                "synthetic_tones_evaluated": len(latencies),
                "p50_latency_ms": round(float(p50), 2),
                "p95_latency_ms": round(float(p95), 2),
                "max_latency_ms": round(float(max_lat), 2),
                "latency_target_met": latency_ok,
            }

            results["tests"].append({
                "test": "synthetic_tone_latency_under_1500ms_p95",
                "passed": latency_ok,
                "detail": f"P95 on synthetic tones: {round(float(p95), 2)}ms (technical SLA: < 1500ms; not clinical validation)",
            })
            if not latency_ok:
                results["passed"] = False

        return results
