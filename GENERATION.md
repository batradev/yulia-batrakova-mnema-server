# Card generation

Run with Node 24. Provide OPENAI_API_KEY to the server at runtime. The project must allow gpt-6-luna through Responses and gpt-image-2.6-flare through Images. The client sends words or card IDs only. Never put the key in React environment variables, the image, logs, or a tracked file.

Text uses a strict schema. Each source term must appear once in the same order. Illustrations use low quality and low visual complexity at 816 × 816, the smallest square that meets the pixel floor and 16-pixel step. WebP compression reduces storage and download size. Select up to five cards at once. Saved images are reused even after a partial failure.

Run the offline tests with `node --test test/*.test.js`. Rebuild the API image after changes and recreate the API container after a runtime key change. A public health check does not test either provider endpoint. Check one synthetic card end to end before releasing a new model.
