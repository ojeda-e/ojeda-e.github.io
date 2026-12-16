---
title: "Testing Cohere Transcribe\u00A02 in the Noise of NeurIPS"
year: 2026
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/speech-to-text-neurips/
portfolio_order: 3
card_title: "Speech-to-Text at NeurIPS"
cover: assets/images/covers/speech-to-text-neurips.jpg
huggingface-post: https://huggingface.co/blog/LeagueLabs/stress-testing-cohere-transcribe-2-neurips
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_stress-testing-cohere-transcribe-2-in-the-activity-7536889766412197888-3HZ9
description: "Testing Cohere Transcribe 2 and nine other speech-to-text systems on a demo recorded in a noisy expo hall."
---

In December 2026, I was in [Sydney for NeurIPS](https://www.linkedin.com/posts/estefania-ojeda_neurips2026-genai4health-aisafety-activity-7535675489722454016-JdrL) to present our paper [Blocking Silent Safety Regressions in Prompt Optimization for Health AI](https://arxiv.org/abs/2612.27693) at the GenAI4Health workshop. I record talks at conferences to keep my notes in order, and luckily for me, Cohere gave an early announcement of [Cohere Transcribe 2](https://huggingface.co/CohereLabs/cohere-transcribe-2.0), an open speech recognition model, on Expo Day. After the release, I thought a recording from the Expo Hall was a good way to test it, because the hall was loud and the talks were full of technical words.

I had a 22.5-minute demo recorded on my phone, and one question to answer: compared to the model card, how good was Cohere Transcribe 2 in a real use case?

### Tools and methods

- 8 open transcription models (Cohere, OpenAI, NVIDIA and Qwen)
- Hugging Face
- PyTorch

### What did I do?

- Transcribed the same recording with ten systems: Cohere Transcribe 2, seven other open models running locally, and two everyday tools, Slack and Apple Voice Memos.
- Created a reference transcript by correcting 15 of the 57 segments of the recording by hand, about 6 minutes and 947 words. To reduce bias, I built a review page that shuffled the transcripts and hid the model names.
- Compared the word error rate of each system against the reference, with bootstrap confidence intervals. I also measured how many technical terms, such as vLLM, GPU and SQLite, each one transcribed correctly.
- Measured the speed of each model on a laptop, and evaluated the accuracy of the word timestamps by listening to a random sample of 30 words.

### Results

<figure><img src="/assets/images/speech-to-text-neurips/word-error-rate.svg" alt="Bar chart of the word error rate of ten systems, with 95% intervals. Cohere Transcribe 2 has the lowest at 11.5%, followed by Whisper large-v3 at 14.9%, with overlapping intervals. Cohere Transcribe 2 Nano has 15.5%, Whisper large-v3 turbo 15.6%, Cohere Transcribe 03-2026 15.8%, Slack 17.0%, Qwen3-ASR 1.7B 19.3%, Parakeet TDT 0.6B v3 20.8%, Canary 1B v2 26.8% and Apple Voice Memos 34.7%." width="520" height="396"></figure>

Cohere Transcribe 2:

- Made the fewest mistakes, with a word error rate of 11.5%. Whisper large-v3 followed at 14.9%, too close to call a clear winner between the two.
- Got most of the technical jargon right: 53 of 61 terms, the most of any system!
- Didn't invent any sentences in the segments I corrected. On the noisy closing line, two other models wrote a fluent sentence that was never said.