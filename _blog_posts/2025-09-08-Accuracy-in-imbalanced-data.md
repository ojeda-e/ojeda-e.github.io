---
title:  "When accuracy lies: imbalanced data and counterfeit metrics"

categories:
    - Blog
tags:
    - ML/AI
layout: page
permalink: /blog/accuracy-in-imbalanced-data/
description: "Why a model with 86% accuracy can be useless when the class you care about is rare, and which metrics to read instead."
---

Reaching 86% accuracy for a model is not a synonym of a good or reliable. Accuracy breaks when data is imbalanced.

---

Not all metrics are created equal, especially when the data used to build the model is imbalanced. We have all seen models boast 90% or even 99% accuracy. But what if that number is only mirroring the distribution of the data?

I recently worked on a classifier for chemical property predictions, and the experience reminded me why accuracy alone can be dangerously misleading. Let me walk you through the metrics that actually matter, and most importantly *why*.

## The counterfeit comfort of accuracy

Imagine you're building a model for a common task in pharmaceutical research: predicting whether chemical compounds will bind to a specific protein target. Such a prediction helps identify promising drug candidates early in the development process.

In a typical drug discovery dataset, you'll find a striking imbalance. Out of 10,000 compounds tested against a protein target, only about 300 (3%) may show any binding activity at all. The remaining 9,700 show none. Which is, by the way, the harsh and sad reality of drug discovery: the vast majority of compounds simply don't work. :(

Here is where accuracy becomes a trap. Consider a model that lazily predicts every single compound as "non-binding". It reaches an impressive 97% accuracy, and it is completely useless in practice. It would never identify a single promising candidate, which defeats the entire purpose of the task!

When building models with skewed data like this, accuracy is as helpful as a broken compass.

## What are the options when working with imbalanced data?

Our options for evaluating models on imbalanced data go beyond accuracy. Each of the metrics below answers a different question about the rare class, in our case the compounds that bind.

### Precision

Precision measures how accurate your positive predictions are. In drug discovery, it answers: "Of all the compounds I flagged as promising, how many actually work?" High precision means fewer false leads, and therefore less time and fewer resources spent testing compounds that won't work.

### Recall

Recall measures how many of the true positives your model found. In drug discovery terms: "Out of all the active compounds that exist, how many did my model catch?" High recall reduces the risk of overlooking a promising candidate, which could mean missing the next breakthrough therapy.

### F1 score

Often you need a balance between the two. That's where the F1 score comes in! It is the harmonic mean of precision and recall, which gives you a single number to optimize when you can't afford to ignore either false positives or false negatives. In drug discovery, this is useful when you want to weigh the cost of false positives (wasted lab resources) against the risk of false negatives (missing good compounds).<sidenote role="note" style="--note-top: 50%">{% math %}F_1 = 2 \frac{\text{precision} \cdot \text{recall}}{\text{precision} + \text{recall}}{% endmath %}If one of them is zero, F1 is zero too.</sidenote>

### ROC-AUC

ROC-AUC (Receiver Operating Characteristic Area Under the Curve) evaluates how well a model separates the two classes across all thresholds. The ROC curve plots the true positive rate (recall) against the false positive rate, and the AUC summarizes that curve into a single number from 0 to 1, where 0.5 is random guessing and 1.0 is perfect separation. Below 0.5 the model is worse than chance. However, in highly imbalanced datasets ROC-AUC can look misleadingly high, because it treats both classes equally even when one of them is rare.

### PR-AUC

PR-AUC (Precision-Recall Area Under the Curve) looks only at the positive, minority class. The PR curve plots precision against recall at different thresholds, which captures the trade-off between finding more true positives and avoiding false positives. That makes PR-AUC especially informative when active compounds are rare, as in drug discovery. In those cases it gives a more realistic view of a model's usefulness than ROC-AUC.

## A practical example

To see these metrics in action, I put together a small example with synthetic data. The code lives in my [code-samples](https://github.com/ojeda-e/code-samples/tree/main/2025/2025-09-08) repository, split into data generation, model building, and evaluation and metrics, which is the part we care about here. Note that all the data here is generated for illustration!

To reproduce the results below:

```bash
pip install -r requirements.txt
python main.py
```

The code needs Python 3.12 or later.

This generates the imbalanced dataset, trains both models, prints the misleading accuracy, and creates the plots that reveal how the models really perform.

### Generating imbalanced data

Since the purpose of this post is to show what happens to models built with imbalanced data, I ended up writing `SynthBioData`, a package that generates synthetic yet realistic molecular descriptors and ADME properties. The [SynthBioData docs](https://ojeda-e.com/synthbiodata/) show how to generate data with a few lines of code. The package is still in its early stages, and I plan to keep adding features, but it already works well for this example! Installation is available with `pip install synthbiodata`, and if you're biased towards `uv` (like me), `uv pip install synthbiodata` works too.

Back to our example. We use 1,000 samples of molecular descriptors such as molecular weight, lipophilicity (LogP), polar surface area, and hydrogen bond donors and acceptors. The data also includes chemical fingerprints, which are binary features that represent important pharmacophoric patterns. Since we want to see what imbalance does to the metrics, we ask for a realistic one, with roughly 10% active compounds:

```python
from synthbiodata import create_config, generate_sample_data

imbalanced_sample = create_config(
    data_type="molecular-descriptors",
    n_samples=1000,
    positive_ratio=0.1,
    imbalanced=True,
    random_state=12345
)

df = generate_sample_data(config=imbalanced_sample)

print(f"Total samples: {len(df)}")
print(f"Positive ratio: {df['binds_target'].mean():.1%}")
```

With this seed, the generator returns 136 active compounds out of 1,000, that is 13.6%. That is milder than the 3% of the example above, and it is already enough to break accuracy. Each dot below is one compound, and the slider changes how many of them bind. Move it and watch what a lazy model gets for free:

{% imbalance_lab %}Every dot is one of the 1,000 compounds, and the dark ones are the active binders. The dataset in this post sits at 136.{% endimbalance_lab %}

### Building the models

Now that we have imbalanced data, we can build the models. I thought the example would work nicely with two of them: a logistic regression, which is a single linear layer with a sigmoid, and a neural network with three hidden layers and dropout.

Both are wrapped in PyTorch Lightning, which separates the model logic from the metrics and the evaluation. This separation matters here, because it lets us focus on what the model learns without getting tangled up in how we measure it. It also lets both models share the same training loop and the same evaluation. The full code is in [build_model.py](https://github.com/ojeda-e/code-samples/blob/main/2025/2025-09-08/build_model.py).

| Model               | Architecture                                                   |
|---------------------|----------------------------------------------------------------|
| Neural network      | Three hidden layers of 128, 64 and 32 units, ReLU and dropout  |
| Logistic regression | A single linear layer with a sigmoid                           |

In short, an abstract base class gives both models a common interface for training and evaluation. The preprocessing handles categorical encoding and converts everything to PyTorch tensors, while the training part takes care of the data splits, early stopping and checkpointing. The data is split into 640 compounds for training, 160 for validation and 200 for testing, and every number below comes from that test set. Both models are then read at the standard threshold of 0.5, where anything above 0.5 counts as a predicted binder.

The key here is that the models focus purely on learning patterns in the (imbalanced) data. Neither of them gets class weights or resampling, and the features are not scaled. That is the naive setup this post is about.

### Evaluation and metrics

This is where the magic happens! ✨ The evaluation module uses `TorchMetrics`, a library that works very nicely with PyTorch Lightning, to compute all the metrics above. There is also a [visualization.py](https://github.com/ojeda-e/code-samples/blob/main/2025/2025-09-08/visualization.py) module that draws the class distribution, the confusion matrices, the ROC and precision-recall curves, and a comparison of the metrics.

As mentioned [earlier](#what-are-the-options-when-working-with-imbalanced-data), with imbalanced data we should pay special attention to precision, recall and F1. We will start with accuracy anyway, since it is the metric everyone reads first.

#### Accuracy, the deceptive metric

Our test set has 200 compounds, and 27 of them are active. A model that predicts "inactive" for all of them is right 173 times out of 200, which is 86.5% accuracy. Keep that number in mind.

The logistic regression gives us this:

```json
Confusion Matrix for Logistic Regression:
True Negatives: 146, False Positives: 27
False Negatives: 25, True Positives: 2

Logistic Regression Metrics:
Accuracy: 0.7400
ROC-AUC: 0.5667
PR-AUC: 0.1508
Precision: 0.0690
Recall: 0.0741
F1 Score: 0.0714
```

It identified 146 inactive compounds correctly, and only 2 of the 27 active ones. An accuracy of 74% sounds reasonable, until you read the recall of 7.4% next to it.

Before moving on to the next model, it's worth sitting with this result. Despite a decent accuracy, the model is not useful for finding the minority class, which is the whole point. This is common with imbalanced datasets, where models drift towards the majority class. In drug discovery, that is not only an academic problem:

- False negatives: missing a promising compound can cost millions in lost revenue.
- False positives: testing inactive compounds wastes lab resources and delays real discoveries.
- False confidence: a high accuracy can send a useless model into production.

Now, the neural network:

```json
Confusion Matrix for Neural Network:
True Negatives: 173, False Positives: 0
False Negatives: 27, True Positives: 0

Neural Network Metrics:
Accuracy: 0.8650
ROC-AUC: 0.5778
PR-AUC: 0.1661
Precision: 0.0000
Recall: 0.0000
F1 Score: 0.0000
```

There it is: 86.5%, the exact accuracy of a model that answers "inactive" to everything. And that is what the network does. It labelled all 173 inactive compounds correctly and found none of the 27 active ones, which is why its precision and recall are zero.

Switch between the three below. The accuracy barely moves, and everything else does:

{% confusion_lab %}The counts come from the 200 compounds of the test set, 27 of them active. "Always inactive" is the model that never flags anything.{% endconfusion_lab %}

#### Comparing the two models

| Metric     | Logistic regression | Neural Network |
|------------|:-------------------:|:--------------:|
| Accuracy   |    0.7400     |    0.8650      |
| ROC-AUC    |    0.5667     |    0.5778      |
| PR-AUC     |    0.1508     |    0.1661      |
| Precision  |    0.0690     |    0.0000      |
| Recall     |    0.0741     |    0.0000      |
| F1 Score   |    0.0714     |    0.0000      |

Read down the accuracy row and the neural network wins. Read any other row and both models fall apart. The logistic regression is slightly ahead on precision and recall, which only means it found two compounds instead of none.

The precision of both models is low, which means that when they do flag a compound as active, they are usually wrong. The F1 score, which balances precision and recall, is low for the same reason. And the ROC-AUC values sit close to 0.5, the value you would get by guessing at random.

Part of that is the data itself. The generator builds the binding probability from small increments, such as 0.01 as a base and 0.02 more for a molecular weight between 300 and 500. There is not much signal to find. Imbalance and a weak signal arrive together here, and accuracy hides both.

#### ROC-AUC against PR-AUC

ROC-AUC floats around in machine learning talks, and here is the catch: when positive cases are rare, it can make a mediocre model look respectable. It measures how well the model ranks compounds across all thresholds, and the vast majority of those compounds are inactive.

The curves make the difference visible:

<figure><img src="/assets/images/2025-09-08/roc_pr_curves_lr.png" alt="ROC curve of the logistic regression, close to the diagonal of a random classifier, and precision-recall curve, near a precision of 0.15." width="600" height="238"><figcaption>Figure 1: ROC and precision-recall curves for the logistic regression. The ROC curve (AUC 0.567) looks more optimistic than the precision-recall curve (PR-AUC 0.151).</figcaption></figure>

<figure><img src="/assets/images/2025-09-08/roc_pr_curves_nn.png" alt="The same two plots for the neural network, with a ROC curve close to the diagonal and a flat precision-recall curve." width="600" height="238"><figcaption>Figure 2: The neural network shows the same pattern.</figcaption></figure>

Both ROC curves hug the diagonal dashed line of a random classifier. The precision-recall curves tell the more honest story, because they show what happens precisely when we go looking for the rare cases. Whatever recall we ask for, precision stays near 0.15.<sidenote role="note" style="--note-top: 50%">A random classifier has a PR-AUC close to the share of positives. Here&nbsp;that's {% math %}\frac{27}{200} = 0.135{% endmath %}</sidenote>

That is why PR-AUC takes the stage here. It focuses on the trade-off between precision and recall, which is exactly what matters when active compounds are few and far between.

## Next steps

So, what can you do to avoid the accuracy trap?

Start by looking at the class distribution, before any metric. Once you know how rare the positive class is, you also know how high accuracy can climb without the model learning anything. From there, read precision, recall and F1 together, since each of them tells you something different about the class you care about, and reach for PR-AUC rather than ROC-AUC when positives are rare.

These metrics belong in the evaluation pipeline itself, with TorchMetrics or scikit-learn, and not in a notebook that someone runs once. It is equally important to share them with your team, to make sure everyone reads the same numbers and knows what accuracy hides. Finally, the threshold is yours to choose. Moving it below 0.5 often recovers recall at an acceptable cost in precision, and it costs nothing to try.<sidenote role="note" style="--note-top: 75%">Choose the threshold on the validation set, and keep the test set for the final numbers.</sidenote>

The accuracy trap is one of the most common mistakes in machine learning, and it hurts most in domains like healthcare, fraud detection and drug discovery, where the rare events are the whole point. When your data is imbalanced, accuracy is not only misleading. It is dangerous, because it gives you confidence in a model that cannot do the job.

The next time you see a model with 95% accuracy, ask yourself what it is actually learning. The answer might surprise you.
