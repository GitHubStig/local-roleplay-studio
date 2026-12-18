# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = [
#   "mflux==0.24.0",
#   "pillow",
# ]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
The head finder's questions on mflux, with the picture put to Qwen3-VL at several sizes (mflux's own
is 512² pixels), the model loaded once as `python/heads/make.py` loads it:

    uv run sizes.py <jobs.json> <out.json> <size> [<size>…]

`jobs.json` is a list of {"image": a path, "ask": the questions}; anything else in a job is kept in
its row. Prints each size's seconds a picture and MLX's peak memory.
"""
import json
import sys
import time

import mlx.core as mx
from mflux.models.common.resolution.config_resolution import ConfigResolution
from mflux.models.qwen21.variants.edit.qwen_image_21_edit import QwenImage21Edit
from PIL import Image

jobs_at, out, *sizes = sys.argv[1:]
jobs = json.load(open(jobs_at))
MODEL = "mflux-community/qwen-image-2-1-mflux-bf16"  # the app's (server/images/mflux/models.ts)
config = ConfigResolution.resolve_restricted(
    None, "qwen-image-2.1", model_path=MODEL, extra_keys=("qwen-image-2.1-turbo",), base_model=None
)
model = QwenImage21Edit(quantize=8, model_path=MODEL, model_config=config)
feed = QwenImage21Edit._vision_feed
rows = []


def answer(job, size):
    QwenImage21Edit._vision_feed = staticmethod(lambda image: feed(image, size))
    model.__dict__.pop("_vision_cache", None)
    picture = Image.open(job["image"]).convert("RGBA")
    start = time.time()
    replies = [model._vision_reply(ask, [picture], 400) for ask in job["ask"]]
    return replies, time.time() - start


answer(jobs[0], 512)  # loads the weights, so no size is timed with it
for size in map(int, sizes):
    mx.reset_peak_memory()
    took = []
    for job in jobs:
        replies, seconds = answer(job, size)
        took.append(seconds)
        kept = {k: v for k, v in job.items() if k not in ("image", "ask")}
        rows.append({**kept, "size": size, "replies": replies, "seconds": round(seconds, 1)})
        json.dump(rows, open(out, "w"), indent=1)
    peak = mx.get_peak_memory() / 2**30
    print(size, f"{sum(took) / len(took):.1f} s a picture, peak {peak:.1f} GiB", flush=True)
