---
title:  "Encoder, decoder, or both? Three ways Transformers handle sequences"

categories:
    - Blog
tags:
    - ML/AI
    - Transformers
layout: page
draft: true
permalink: /blog/transformer-architectures/
description: "From text to tokens, and from tokens to BERT, GPT and BART: how the three Transformer architectures differ in what each token is allowed to see."
---

BERT, GPT and BART are all Transformers, but each one was built for a different job. What separates them is which words they are allowed to look at.

---

A Transformer is a neural network architecture for sequences. Before it, most models for text read a sentence with recurrence, one word after another, or with convolutions, a few neighbouring words at a time. A Transformer uses self-attention instead, a mechanism that lets the words of a sentence look at each other directly. Most of the large language models we use today are built on it.

The [original paper](https://arxiv.org/abs/1706.03762) describes one architecture with two halves, an encoder and a decoder. Later models often kept only one of them. BERT is an encoder, GPT is a decoder, and BART uses both. To understand why anyone would throw away half of the design, we first need to know what goes into the model, and then what each half does with it.

## From text to tokens

A neural network works with numbers, and a sentence is a string. The first step is then to translate one into the other, and it happens in two stages:

1. Tokenization splits the text into pieces, called tokens, and maps each one to an integer from a lookup table. That integer is the token ID.
2. The embedding layer maps each ID to a vector, which is what the model works with.

The ID has no meaning by itself. If the vocabulary has 100 tokens, the valid IDs go from 0 to 99, and token 42 is not "more" than token 41. The meaning lives in the vectors. They start at random and improve during training, until tokens that are used in similar ways end up with similar vectors.

### Where do we cut?

A token doesn't have to be a word. In a molecule, for example, it can be a single atom. For text, there are three common places to cut, and each one has a cost:

| Tokenizer | What gets an ID | What to watch for |
|-----------|-----------------|-------------------|
| Word-based | Every word | The vocabulary gets too large, and a word that isn't in it has no ID of its own |
| Character-based | Every character | Small vocabulary, but a character says little by itself and the sequences get long |
| Subword-based | Frequent words, and pieces of the rare ones | The middle ground between the other two |

Most language models use subwords. A frequent word stays whole, and a rare one is split into pieces that can still carry some meaning, such as the start or the ending of a word. There are several methods to find those pieces. BERT uses WordPiece, while GPT-2 and RoBERTa use byte-pair encoding (BPE), which is the easiest to follow by hand.

[BPE](https://arxiv.org/abs/1508.07909) starts from single characters and counts which pairs appear together most often. The most common pair becomes a new token, and the count starts again. Let's try it with "warm", "warmer" and "warmest":

{% tokenizer_lab %}When two pairs are tied, this example merges the shortest one first. It stops when no pair appears more than once.{% endtokenizer_lab %}

After two merges we have "wa" and "rm", and after three, "warm" is a token of its own. The fourth merge gives "warme", which is not a very useful piece. That's what happens when a tokenizer only sees three words, and it's why real ones are trained on a lot more text.

### Same length for everyone

Sentences have different lengths, but GPUs process them in batches, and a batch needs every sequence to have the same shape. Therefore, short sequences are padded with a filler token. Models also have a maximum length, and the sequences above it are truncated.

The model shouldn't learn anything from the filler. That's the job of the attention mask, a second list that marks with 1 the tokens to attend to, and with 0 the ones to ignore. This is what BERT receives for "the dog sleeps", with one token of filler at the end:

```
tokens:          [CLS]   the   dog  sleeps  [SEP]  [PAD]
token IDs:         101  1996  3899   25126    102      0
attention mask:      1     1     1       1      1      0
```

BERT adds `[CLS]` at the start and `[SEP]` at the end of every sequence, and `[PAD]` is the filler.

There is one more thing missing. A Transformer reads all the tokens of its input in parallel, and nothing in the token embeddings says which one came first. That information is added with positional encodings, and I explain them in the [post about attention](/blog/attention-mechanism-explained/#what-about-the-order-of-the-words).

## What is a token allowed to see?

So far, we have a sequence of vectors, one per token. In every layer, attention updates each vector with information from the others. The word "bank", for example, can mean two different things, and only the words around it tell which one.

But does every token get to look at every other token? This is the question that separates the three architectures. Choose one below, and then select a token to see what it can look at:

{% visibility_lab %}The square marks the selected token. Arrows point to the tokens it can see, and ⊗ marks the ones that are hidden from it.{% endvisibility_lab %}

This rule, together with the way each model is trained, shapes what it's good at. Here is the summary, before going through them one by one:

| Architecture | Examples | Attention | Good for |
|--------------|----------|-----------|----------|
| Encoder–decoder | Original Transformer, BART | Bidirectional, causal and cross-attention | Transforming one sequence into another |
| Encoder-only | BERT, DeBERTa | Bidirectional | Understanding a sequence |
| Decoder-only | GPT, Llama | Causal (masked) | Generating a sequence |

## Encoder–decoder: transform a sequence

Let's start with the original. The Transformer was designed for translation, where the input is a sequence, the output is another one, and their lengths don't have to match. The work is done in two stages.

The encoder reads the whole input at once and turns it into vectors, one per token. The decoder then writes the output one token at a time, and each new token depends on the ones it has already written. This is called autoregressive decoding.

How does the decoder know what the input said? Through cross-attention. At every step, the decoder looks at its own previous tokens and also at all the vectors from the encoder. In a translation, that means that the full source sentence stays available until the last word is written.

This makes the encoder–decoder a good fit for machine translation and summarization. The input doesn't even need to be text. In image captioning, the encoder reads an image and the decoder writes the sentence.

[BART](https://arxiv.org/abs/1910.13461) keeps both halves too, but it was trained in a different way. It receives a damaged text, with some parts hidden or the sentences in the wrong order, and learns to write the original one. After that, it can be fine-tuned for tasks such as summarization.

## Encoder-only: understand a sequence

What if we don't need to write anything? To decide whether a review is positive or negative, reading is enough. [BERT](https://arxiv.org/abs/1810.04805) keeps only the encoder, and goes from a sequence to vectors: one per token, or a single one that represents the full sequence.

Its attention is bidirectional, which means that every token sees the ones before and the ones after. That also shapes how BERT learns. During training, some of the tokens are hidden, and the model has to guess them from everything that is still visible. In other words, the probability of the masked token is conditioned on both its past and its future.

The same freedom is what keeps it from writing. BERT learns to fill a gap in a text that already exists, and not to predict what comes next. It works well for classification, sentiment analysis and other tasks where we want to understand a sequence. However, it typically needs fine-tuning for each of them, with a small layer on top that turns the vectors into the probabilities of each label.

## Decoder-only: generate a sequence

GPT and Llama made the opposite choice and kept the decoder. There is no encoder to look at, which means no cross-attention either. With fewer parts, the architecture is simpler and easier to scale.

Its attention is causal. Each token sees itself and the ones before it, and the future is hidden.

In practice, each token gives a score to the others, and a function called softmax turns the scores into weights that add up to 1. The scores of the future tokens are set to $-\infty$ before that step, which leaves them with a weight of zero. This is the causal mask, and it's different from the one we used for the filler. One hides the future, and the other hides the padding.

Without the causal mask, the model could read the answer during training instead of learning to predict it. What it learns is the probability of the next token given the previous ones:

{% math %}P(x_t \mid x_{<t}){% endmath %}

It looks like a modest goal, but predicting the next token over and over is how these models complete text, chat, write code, and work through a problem step by step. They can classify too, if we ask in the prompt. For a fixed set of labels, though, an encoder is often smaller and more direct.

## A detour: the weather is also a sequence

Transformers are not only for text. Weather forecasting, for example, is also a sequence-to-sequence problem: given the past states of the atmosphere, predict the next ones.

The word "sequence" hides a lot here. Each step has many variables, the coordinates are on a sphere, and what happens in one place depends on what surrounds it. The encoder needs to be aware of that space, and two common options are Vision Transformers (ViT), which split the grid into patches, and graph neural networks (GNNs), which connect points on a mesh.

The names can be confusing here, because "encoder" and "decoder" mean something else. In a model like [GraphCast](https://arxiv.org/abs/2212.12794), the encoder takes the grid to an internal representation, and the decoder brings it back to the grid. There is no text written one token at a time. What changes from one model to another is the kind of forecast we need:

| Goal | What the model gives | Example |
|------|----------------------|---------|
| Deterministic forecast | A single future | GraphCast, with a GNN, and [Pangu-Weather](https://arxiv.org/abs/2211.02556), with a Transformer |
| Probabilistic forecast | Many plausible futures | [GenCast](https://arxiv.org/abs/2312.15796), with diffusion |
| Foundation model | A pre-trained model to fine-tune for each task | [ClimaX](https://arxiv.org/abs/2301.10343), with a Transformer |

Why isn't a single forecast enough? A model trained with the mean squared error learns the average of all the possible futures. If a storm can go north or south, the average is a blurry storm in the middle, which is the one thing that won't happen. One solution is a diffusion model, which learns to reverse a process that adds noise. Each time we run it, we get one plausible future, and many runs show how uncertain the forecast is. Diffusion is not the only option, though. [AIFS-CRPS](https://arxiv.org/abs/2412.15832), for example, gets there with a loss function that evaluates a group of forecasts instead of a single one.

## Which one do you need?

The three architectures differ in how they process and generate sequences, and each one is optimized for a different task. To choose, start from what you need at the end. If it's a label or a vector for an input you already have, an encoder is enough. If it's open-ended text or code, you need a decoder. And if you have one full sequence and want to turn it into a different one, the original encoder–decoder was made for that.

These are tendencies more than rules. Large decoder-only models also translate and summarize, for example. But knowing what each token can see, and how the model was trained, is a good place to start.

We have been saying that a token "looks at" others without explaining how. That's the next part of the story, and it's all about three vectors: [what Q, K, and V actually do](/blog/attention-mechanism-explained/).

To go deeper into each model, the original papers are a good next step: the [Transformer](https://arxiv.org/abs/1706.03762), [BERT](https://arxiv.org/abs/1810.04805) and [BART](https://arxiv.org/abs/1910.13461).
