"""Bake the optional High-detail normal array with FSRCNN x2 (OpenCV contrib)."""

from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen

import cv2
import numpy as np


SCANS = Path(__file__).resolve().parents[1] / 'public' / 'scan'
WEIGHTS = ('https://raw.githubusercontent.com/Saafke/FSRCNN_Tensorflow/'
           '6a4812c4ef1c4f5947d79beafa32a05a6eb4a94d/models/FSRCNN_x2.pb')
DIGEST = '366b33f0084c7b3f2bf6724f0a2c77bca94fcec9d7b6d72389d330073b380d5c'


def bake(model, k):
    # These are signed vector components, not colours. Infer each independently
    # and pad with the opposite side of the tile to keep the seams continuous.
    src = cv2.imread(str(SCANS / f'n{k}.webp'))
    xy = []
    for channel in (2, 1):
        padded = np.pad(src[:, :, channel], 12, mode='wrap')
        xy.append(model.upsample(padded)[24:-24, 24:-24])
    slopes = (np.stack(xy).astype('float32') - 128) / 127
    slopes /= np.maximum(1, np.linalg.norm(slopes, axis=0) / .998)
    # Stack X above Y as monochrome data so WebP chroma subsampling never
    # blurs a tangent direction. The loader uploads just two bytes per texel.
    packed = np.rint(slopes * 127 + 128).astype('uint8').reshape(2048, 1024)
    path = SCANS / 'high' / f'n{k}.webp'
    if not cv2.imwrite(str(path), packed, [cv2.IMWRITE_WEBP_QUALITY, 90]):
        raise OSError(path)
    print(path.name, path.stat().st_size)


if __name__ == '__main__':
    with TemporaryDirectory() as tmp:
        model_path = Path(tmp) / 'FSRCNN_x2.pb'
        with urlopen(WEIGHTS, timeout=30) as response:
            weights = response.read()
        if sha256(weights).hexdigest() != DIGEST:
            raise ValueError('Unexpected FSRCNN weights')
        model_path.write_bytes(weights)
        net = cv2.dnn_superres.DnnSuperResImpl_create()
        net.readModel(str(model_path))
        net.setModel('fsrcnn', 2)
        (SCANS / 'high').mkdir(exist_ok=True)
        for layer in range(10):
            bake(net, layer)
