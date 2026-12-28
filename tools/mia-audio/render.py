"""Local Mia recording renderer. Only accepts short, preselected answers on fd 3."""
from pathlib import Path
import os
import re
import socket
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'lib'))
import lameenc
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro


def load():
    ort.disable_telemetry_events()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    options.log_severity_level = 3
    session = ort.InferenceSession(str(ROOT / 'model/kokoro-v1.0.onnx'),
                                   options, providers=['CPUExecutionProvider'])
    return Kokoro.from_session(session, str(ROOT / 'model/voices-v1.0.bin'))


def record(model, text):
    # Keep script punctuation out of the model's phoneme-override syntax.
    text = re.sub(r'[\[\]{}<>]', ' ', text).replace('·', '. ').replace('’', "'")
    text = re.sub(r'\$(\d[\d,]*)(?:\.(\d\d))?', money, text)
    text = re.sub(r'\b([AP])M\b', lambda m: m[1]+'.M.', text)
    samples, rate = model.create(text, voice='af_heart', speed=0.965, lang='en-us')
    if rate != 24000 or not np.isfinite(samples).all() or not .25 < len(samples)/rate < 29.7:
        raise ValueError('Duration')
    peak = np.max(np.abs(samples))
    if peak < 0.015:
        raise ValueError('Silent')
    signal = np.pad(samples * min(0.89 / peak, 3.0), (800,2450))
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_bit_rate(80)
    encoder.set_quality(2)
    return bytes(encoder.encode((signal*32767).astype('<i2').tobytes()) + encoder.flush())


def money(m):
    amount = m[1].replace(',', '')
    cents = int(m[2] or '0')
    return amount + (' dollar' if amount == '1' else ' dollars') + (
        f' and {cents} cent' + ('s' if cents != 1 else '') if cents else '')


def serve():
    listener = socket.socket(fileno=3)
    listener.settimeout(180)
    model = load()
    while True:
        try:
            connection, _ = listener.accept()
        except TimeoutError:
            return
        with connection:
            connection.settimeout(8)
            try:
                line = connection.makefile('rb').read(2401).decode('utf-8').strip()
                if 0 < len(line) <= 550 and '\0' not in line:
                    connection.sendall(record(model, line))
            except Exception:
                # Do not log client text, paths, model input or audio.
                print('Mia recording unavailable', flush=True)


if __name__ == '__main__':
    if os.environ.get('LISTEN_FDS') != '1' or os.environ.get('LISTEN_PID') != str(os.getpid()):
        raise RuntimeError('Start with socket activation')
    serve()
