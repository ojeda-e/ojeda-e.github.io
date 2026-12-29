---
title:  "The Attention Mechanism explained: What Q, K, and V actually do"

categories:
    - Blog
tags:
    - ML/AI
    - Transformers
layout: page
draft: true
permalink: /blog/attention-mechanism-explained/
description: "Attention step by step: queries, keys and values, scaling, softmax, multiple heads, word order, and how the weights are learned."
---

Attention is a fundamental part of the Transformer architecture. With it, each word finds the others that matter and takes information from them. But what do Q, K and V actually do?

---

In the [previous post](/blog/transformer-architectures/), we saw that Transformers come in three architectures, and that the difference between them is what each token is allowed to see. A token is a piece of text, often a word or a part of one, and the model represents it with a vector called an embedding. What we didn't see is how a token "looks at" another one. That's what the attention mechanism does.

Before attention, a recurrent neural network (RNN) read a sentence in order. Token A passes what it knows to B, B passes it to C, and C to D. By the time we reach D, whatever A had to say has gone through everyone else. With attention, the chain becomes a network, where any token can be connected directly to any other.

<figure class="photo-pair attention-comparison"><img src="/assets/images/2026-05-26/RNN-like.png" alt="Four tokens in a chain: A points to B, B to C, and C to D." width="478" height="128"><img src="/assets/images/2026-05-26/attn-like.png" alt="The same four tokens in a network, where every token is connected to all the others." width="328" height="318"><figcaption>In an RNN (left), information goes from one token to the next. With attention (right), any token can look directly at any other.</figcaption></figure>

Being connected is not enough, though. In "the tired dog sleeps", the word "sleeps" has more to do with "dog" than with "the". The model also has to know what to pay attention to, and those relationships are what it learns.

## Query, key and value

Let's say you're looking for a book in a library. You arrive with a question, compare it with the titles on the shelves, and read the book that matches best. Attention works in a similar way, and each part has a name:

| Vector | In the library | What it does |
|--------|----------------|--------------|
| Query (Q) | Your question | What this token is looking for |
| Key (K) | The title of each book | What each token offers to be matched |
| Value (V) | What the book says | What each token returns when it matches |

The difference is that in the library you leave with one book. With attention, you take a bit of every book, and more from the ones that match.

Where do these vectors come from? In self-attention, the kind we follow in this post, all three come from the same place: the vector that represents the token. In the first layer that vector is the embedding, and in the next ones it's the output of the layer before. If $X$ is the matrix with one of these vectors per row, we multiply it by three weight matrices:

{% math %}Q = X W_Q, \quad K = X W_K, \quad V = X W_V{% endmath %}

The matrices $W_Q$, $W_K$ and $W_V$ are learned during training. The result is that every token has three representations, one for each role.

## Attention in four steps

With Q, K and V in place, attention is only four operations. The widget below runs them on "the tired dog sleeps". Go through the steps in order, and select a row to follow a different token:

{% attention_lab %}I chose these queries, keys and values by hand to keep the numbers small. In a real model they are learned, and the vectors are much longer.{% endattention_lab %}

Now let's see what happens in each step, and why it's needed.

### 1. Compatibility scores

First, we need to know how well two tokens match. We take the query of token $i$ and the key of token $j$, and calculate their dot product:

{% math %}S_{ij} = q_i \cdot k_j{% endmath %}

The more the two vectors point in the same direction, the higher the score. We need one score for every pair, including each token with itself. Instead of going pair by pair, a single matrix multiplication gives us all of them:

{% math %}S = Q K^T{% endmath %}

Row $i$ of this matrix has the scores of token $i$ against the full sentence.

### 2. Scaling

The next step looks like a small detail. We divide all the scores by $\sqrt{d_k}$, where $d_k$ is the length of the key vectors:

{% math %}\frac{Q K^T}{\sqrt{d_k}}{% endmath %}

Why is it necessary? A dot product is a sum with one term per dimension. If the numbers in both vectors are independent, with a mean of 0 and a variance of 1, the variance of the sum is equal to the number of dimensions, and in a Transformer there are many of them. Longer vectors give larger scores, and that's a problem for the softmax that comes next.

Softmax is sensitive to large values. With only two tokens, it has the S shape you see below. In the middle, a small change in the scores changes the weights. At the ends the curve is flat, one token takes all the attention, and the gradient is almost zero. Without a gradient, the model can't learn. We say that the softmax is saturated.

Increase the dimension and watch where the points go, then turn the scaling on:

{% softmax_lab %}Each point compares one random query with two random keys, whose numbers have a variance of 1. The shaded areas are where the gradient falls below 0.01.{% endsoftmax_lab %}

Dividing by $\sqrt{d_k}$ brings the variance back to 1, whatever the dimension. The points stay in the part of the curve where there is something to learn, and that makes training reliable.

### 3. Softmax

The scaled scores can still be any number. Softmax turns each row into a probability distribution, with positive weights that add up to 1:

{% math %}A_{ij} = \frac{e^{Z_{ij}}}{\sum_{n} e^{Z_{in}}}{% endmath %}

Here $Z_{ij}$ is the scaled score of tokens $i$ and $j$. A high score becomes a high probability, and a low score becomes almost no attention. The results, $A_{ij}$, are the attention weights.

This is also the place where the three architectures of the previous post differ. An encoder uses all the scores. A decoder sets the scores of future tokens to $-\infty$, and softmax gives them a weight of zero. In cross-attention, the queries come from the decoder, while the keys and values come from the encoder. The formula is always the same.

### 4. Weighted sum

At this point we know how much each token matters, but we haven't used what each token says. That's what the values are for. We multiply the weights by the values, and with that we have the full formula:

{% math %}\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{Q K^T}{\sqrt{d_k}}\right) V{% endmath %}

The output has one vector per token, and each one is a mix of all the values. We started with an embedding for "sleeps" that knew nothing about the sentence. Now we have one that carries information about who is sleeping. This is what we call a context-aware representation.

## What do we gain, and what does it cost?

Every step above can be differentiated, and therefore the model can learn what to pay attention to from the data. The steps are also matrix multiplications that don't wait for the previous token, which is exactly what GPUs are good at.

The cost is in the size of the score matrix. A sentence with $N$ tokens needs $N \times N$ scores, and attention is $O(N^2)$ in the length of the sequence. If the text is twice as long, there are four times as many scores. For a sentence it doesn't matter, but for a long document it does.

## Multiple heads

A single set of weights gives us one way of relating the words. However, a sentence has many relationships at the same time. A word can be connected to one token by syntax and to another by meaning.

Multi-head attention runs several attention operations in parallel, each with its own $W_Q$, $W_K$ and $W_V$. Each one is a head, and usually works with shorter vectors to keep the total cost similar. At the end, the outputs of all the heads are concatenated and go through one more linear layer.

Nobody tells a head what to look for. The patterns emerge during training, and they are not always as easy to name as "syntax" or "meaning".

## What about the order of the words?

There is something missing in everything we have done so far. Go back to the four steps and look for the position of a word. It isn't there! In an encoder, "dog bites man" and "man bites dog" have the same tokens, hence the same scores, and each word ends up with exactly the same vector in both sentences.

The mask of a decoder gives some information about the order, because each token only sees the ones before it. However, the scores still ignore the positions, and we have to add them ourselves. The solution is to give each position its own vector and add it to the embedding of the token:

{% math %}x_i = e_i + p_i{% endmath %}

Here $e_i$ is the token embedding, $p_i$ is the positional encoding, and $x_i$ is the input that goes into the first attention layer, one row of the matrix $X$. The vector $p_i$ has to be different for every position, and it also has to stay small, or it would hide the meaning of the word.

The number of the position itself wouldn't work, since it keeps growing with the length of the text. The original Transformer uses sines and cosines instead. They always stay between −1 and 1, and each pair of dimensions has its own frequency. It may remind you of a Fourier series, but here each frequency is a fixed fraction of the previous one:

{% math %}p_{i,2m} = \sin\left(\frac{i}{10000^{2m/d}}\right), \quad p_{i,2m+1} = \cos\left(\frac{i}{10000^{2m/d}}\right){% endmath %}

In this formula, $d$ is the length of the embedding and $m$ counts the pairs of dimensions. The first ones oscillate fast and tell neighbours apart. The last ones change slowly and tell the beginning of a text from the end. Move the position to read its values on each wave:

{% position_lab %}Four of the sine dimensions of an encoding with d = 16. The values at the dots are part of the vector that is added to the token.{% endposition_lab %}

The other option is to learn the positions. Each one gets a vector that starts at random and is trained like any other weight, as BERT and GPT-2 do. It's flexible and simple to implement, but the model has no vector for positions beyond the ones it was trained with.

There are also relative methods, which encode the distance between two tokens instead of their absolute positions. It makes sense for language, where being two words apart usually matters more than being the 57th word. Rotary embeddings ([RoPE](https://arxiv.org/abs/2104.09864)), which Llama uses, follow this idea. They rotate the queries and the keys by an angle that depends on their position, and only the distance between the two tokens ends up in the score.

## How are the weights learned?

We have said "learned during training" several times by now: for the embeddings, for $W_Q$, $W_K$ and $W_V$, and for the positions when they are not sines and cosines. What does it mean?

All of them start at random, and they improve together in the same loop. We tokenize the text, embed it, and pass it through attention and a final linear layer to get a prediction. The loss measures how wrong the prediction is. Then backpropagation calculates how much each weight contributed to that error, the optimizer adjusts the weights, and we repeat.

Backpropagation is the chain rule, applied from the loss back to each parameter. A small example is enough to see the idea. Say that our loss depends on a single weight $w$:

{% math %}y = w^2 + 3w, \quad \frac{dy}{dw} = 2w + 3{% endmath %}

At $w = 2$, the gradient is $4 + 3 = 7$. It's positive, which means that the loss goes up if $w$ goes up, and the optimizer should move $w$ in the opposite direction. PyTorch does the same calculation for us:

```python
import torch

w = torch.tensor([2.0], requires_grad=True)
y = w**2 + 3 * w
y.backward()
print(w.grad)
```

This prints `tensor([7.])`, the same number we got by hand. A real model does it for millions or billions of weights at once. With one, we can see every step:

{% gradient_lab %}The line shows the slope at the current value of w. Each step moves w against the gradient, with a learning rate of 0.1.{% endgradient_lab %}

As you get closer to the minimum, the gradient shrinks and the steps get smaller. This is also why the scaling was so important. If the gradient is almost zero in the wrong place, the weights stop moving before they have learned anything.

### When should we stop?

Repeating the loop forever is not a good idea. One pass over all the training data is an epoch, and with enough of them a model starts to memorize the data instead of learning from it. The training loss keeps going down, but the loss on data it hasn't seen, the validation loss, starts to go up. That's overfitting.

The techniques to avoid it are known as regularization. Early stopping saves the model at the point where the validation loss was at its minimum. Dropout turns off random neurons at each training step, with a fixed probability, and the network can't rely too much on any of them. L1 and L2 penalize large weights. L1 pushes some of them to exactly zero, while L2, closely related to weight decay, keeps all of them small.

## Back to the library

What do Q, K and V actually do? The query asks, the key decides how well each token matches, and the value is what we take from it. Scaling and softmax turn the matches into weights that add up to 1, and the output is a mix of what every token had to say.

The rest of a Transformer repeats this block many times, with a small feed-forward network after each attention layer and a few connections that keep the training stable. To see all the pieces together, a good next step is [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) by Jay Alammar, and of course the original paper, [Attention Is All You Need](https://arxiv.org/abs/1706.03762).
