---
title:  "Dependency Management Hell in Python"
categories:
    - Blog
tags:
    - Python
    - ML/AI
layout: page
permalink: /blog/dependency-managment-hell-in-python/
---

Why managing dependencies with `pip` is a headache in ML repos. And what other options we have.

---

When working on ML packages, dependency management tends to get very complex over time. There is the classic Python headache of version conflicts, where one package needs `requests>=2.0`, another needs `requests<2.0`, and no set of versions makes both happy. On top of that, ML and AI work with the `torch` ecosystem as core packages, which turns something that should be simple, managing dependencies, into a problem of its own.

The real problem starts when the same project has to run in more than one place. Think of a typical setup: we develop on a Mac, the tests run on a machine with no GPU, and production runs on Linux with CUDA. The right `torch` wheel is different for each of these machines. 

For years, the main tool to install packages in Python has been `pip`. However, ML and AI packages have reached the limit of what `pip` can offer. Other tools, such as [Poetry](https://python-poetry.org), had part of the answer, but there was no clear solution on the horizon. That changed in February 2024, when `uv`, developed by [Astral](https://astral.sh), came to life. After years of working with Python, it's the package manager I would start with in an ML repo.

<figure><img src="/assets/images/uv-vs-pip-vs-poetry/pip-poetry-uv.svg" alt="Logos for pip, Poetry, and uv by Astral, with the PyPI cubes for pip." width="1120" height="300"></figure>

## What makes ML packages different?

The first thing is size. The `torch` 2.4.0 wheel for Linux on x86 is about 797 MB. The one for Apple silicon is about 62 MB, and the one for Windows about 198 MB. These are the wheels alone, before the CUDA libraries that come with them on Linux.<sidenote role="note" style="--note-top: 50%">On Linux, the CUDA libraries are separate packages that <code>pip</code> downloads too.</sidenote>

The second thing, and the one that causes the real trouble, is that there is no single wheel to install. Which one you need depends on the operating system, the Python version and, on Linux and Windows, the CUDA version. The builds for CUDA 11 and CUDA 12 are different, and there is another one for machines with no GPU. The CUDA build also runs without a GPU, but it's a very large download for something you won't use. These builds don't all live on PyPI either. The CPU and CUDA variants are published on indexes that PyTorch hosts itself, such as `https://download.pytorch.org/whl/cpu`.

So the question is not only "which version of `torch` do I want?", but "which version, from which index, for which machine?".

## The classic one: pip

`pip` is the tool everyone starts with. It reads a list of requirements, resolves them against an index, which is PyPI unless you say otherwise, and installs what it finds. It comes with Python, every tool understands it, and for most projects it is all you need.

A plain `pip install torch` works, but it takes the default build for each platform. To install a specific combination of Python, CUDA and OS, `pip` offers the `--find-links` flag, where you can point at the URL of a specific wheel. When the default is not the build we need, we end up with a custom `pip install --find-links <wheel_url>` just to get things to install cleanly.

That approach works for a _local_ installation in a _local_ environment. However, a flag typed in a terminal doesn't travel. What happens when we need to generate the `main.txt` and `dev.txt` requirements, or any other set defined in the `pyproject.toml`? What happens when we distribute a wheel and want the package to be pip-installable on macOS and on Linux, and to pick the right build for a CPU-only or a GPU machine? The first case is often taken for granted because it is invisible to the user. The reality is that supporting ML and AI packages across operating systems, CUDA versions and Python versions is not as straightforward as it looks at first sight.

A big part of the difficulty is not `pip` itself. It is trying to be a good citizen of the Python world while doing all of this: keeping the configuration in `pyproject.toml`, as [PEP 518](https://peps.python.org/pep-0518/) and [PEP 621](https://peps.python.org/pep-0621/) describe, and writing each dependency in the standard form of [PEP 508](https://peps.python.org/pep-0508/).

### What you can and can't say in pyproject.toml

[PEP 508](https://peps.python.org/pep-0508/) lets a dependency carry a direct URL and a marker, which is a condition on the machine doing the install. With that, you can write something like this:

```toml
[project]
name = "admet-models"
requires-python = ">=3.11"
dependencies = [
    "torch @ https://download.pytorch.org/whl/cu124/torch-2.6.0%2Bcu124-cp311-cp311-linux_x86_64.whl ; sys_platform == 'linux'",
    "torch==2.6.0 ; sys_platform == 'darwin'",
]
```

This is valid, and `pip` does the right thing with it. On a Mac it skips the first line and takes `torch` from PyPI. On Linux it downloads that exact file.<sidenote role="note" style="--note-top: 50%">PyPI rejects packages with a direct URL in their dependencies.</sidenote>

Now look at what it costs. The Linux line names one file, which means one version of `torch`, one Python version and one CUDA version, written by hand. A new Python version in the test matrix is a new URL. A move from CUDA 12.4 to 12.6 is a new URL. What we want to say is "take `torch` from this index", and [PEP 508](https://peps.python.org/pep-0508/) has no way to say it. The closest `pip` gets is `--index-url` and `--extra-index-url`, which apply to the whole install and not to one package, and which live on the command line or in a `pip.conf` file that sits outside the project.

Once you add the requirements that `tox` needs to run unit and integration tests in their own environments, the same URLs get copied into more places. And `pip` still leaves two things to you: creating the environment, with `venv` or `virtualenv`, and reproducibility, because a plain `requirements.txt` with loose versions can resolve differently tomorrow.

Yes, `pip install --find-links <wheel_url>` exists. No, it doesn't solve the real problem.

## Which options do we have?

### uv (my favourite): the right torch on every machine

`uv` is a package and project manager for Python. Like Poetry, which we will see next, it takes care of the environment and the lock file. However, what makes the difference in ML is how it deals with `torch`.

Remember the question from the beginning: which version, from which index, for which machine? With `uv`, the answer lives in the `pyproject.toml`. We declare one index for the CPU build and another one for the CUDA build, and we give each of them a name that we can ask for, known as an extra:

```toml
[project]
name = "admet-models"
version = "0.1.0"
requires-python = ">=3.11,<3.14"

[project.optional-dependencies]
cpu = ["torch==2.6.0"]
cu124 = ["torch==2.6.0"]

[tool.uv]
conflicts = [[{ extra = "cpu" }, { extra = "cu124" }]]

[tool.uv.sources]
torch = [
    { index = "pytorch-cpu", extra = "cpu" },
    { index = "pytorch-cu124", extra = "cu124" },
]

[[tool.uv.index]]
name = "pytorch-cpu"
url = "https://download.pytorch.org/whl/cpu"
explicit = true

[[tool.uv.index]]
name = "pytorch-cu124"
url = "https://download.pytorch.org/whl/cu124"
explicit = true
```

The versions stay in `[project.optional-dependencies]`, where any other tool can read them, and `[tool.uv.sources]` says which index each build comes from. With `explicit = true`, an index is used only for the packages that ask for it. The `conflicts` line tells `uv` that nobody will install both builds at the same time.

On a laptop or a machine with no GPU, we ask for the CPU build:

```bash
uv sync --extra cpu
```

In production, we ask for the CUDA one:

```bash
uv sync --extra cu124
```

One word changes between development and production, and `uv` finds the wheel that matches the Python version and the platform. Behind those two commands there is a single `uv.lock` file. For this small example, it holds 21 different `torch` wheels, covering CPU and CUDA 12.4, Python 3.11 to 3.13, and Linux, macOS and Windows. With `pip`, each of those combinations is a URL that we would have to write by hand. Choose a machine, and then switch between `pip` and `uv`:

{% wheels_lab %}The <code>pip</code> command uses the direct URL of each wheel. The CUDA libraries for Linux are not included in the size.{% endwheels_lab %}

Note that `torch` is pinned to an exact version. With `torch>=2.5`, each index resolves to the newest version it has, and the CPU and CUDA builds can end up on different versions. That means testing one version of `torch` and deploying another one, which is easy to miss.

There is one thing `uv sync` doesn't do, and that is to look at the machine and choose the CUDA version for you. You have to ask for the extra. For a quick environment outside a project, `uv pip install torch --torch-backend=auto` does detect it, but that choice is not recorded anywhere.

#### It is also fast

`uv` is written in Rust and built around a global cache. Instead of copying the files into each environment, it clones or hard-links them, depending on the system. Its own benchmarks report installs 10 to 100 times faster than `pip` with a warm cache. On a small project with `torch`, re-resolving the lock file took about 0.01 to 0.08 seconds with `uv` and about 1.3 seconds with Poetry on my laptop. That is one project on one machine and not a benchmark, but in ML repos, where wheels are this large, you notice the difference.

### Poetry

Poetry adds the parts `pip` leaves out. It creates and manages the virtual environment, it writes a lock file, and it keeps everything in `pyproject.toml`.

It can also send `torch` to a different index on each platform. You declare each index as a source with `priority = "explicit"`, which means Poetry uses it only for the packages that ask for it, and then you point `torch` at one source or another with a marker:

```toml
[[tool.poetry.dependencies.torch]]
version = "2.6.0"
source = "pytorch-cpu"
markers = "sys_platform == 'darwin'"

[[tool.poetry.dependencies.torch]]
version = "2.6.0"
source = "pytorch-cu124"
markers = "sys_platform == 'linux'"

[[tool.poetry.source]]
name = "pytorch-cpu"
url = "https://download.pytorch.org/whl/cpu/"
priority = "explicit"

[[tool.poetry.source]]
name = "pytorch-cu124"
url = "https://download.pytorch.org/whl/cu124/"
priority = "explicit"
```

`poetry lock` resolves this and writes one lock file that covers both machines. No wheel file names anywhere.

What you give up is flexibility of a different kind. Poetry is opinionated: it wants its own project layout, its own build and publish commands, and its own lock step in your workflow. For a library that only needs a wheel or an editable install, that is more process than the job requires.

## Installing from a private registry

The same mechanism covers a private registry, which is where many ML teams keep their internal packages. You declare it as one more index and send only your own packages to it:

```toml
[[tool.uv.index]]
name = "internal"
url = "https://pypi.example.com/simple"
explicit = true

[tool.uv.sources]
our-models = { index = "internal" }
```

With `pip`, the equivalent is an `--extra-index-url` that applies to every package in the install. That is worth avoiding: if a name in your private registry also exists on PyPI, `pip` can take either one.<sidenote role="note" style="--note-top: 50%">This is called dependency confusion. In December 2022, it affected the <a href="https://pytorch.org/blog/compromised-nightly-dependency/">nightly build of PyTorch</a>.</sidenote>

## Take home message

Most of this pain is not about `pip` being a bad tool. It is about `pip` having no way to say "this package comes from that index", which is exactly what the `torch` ecosystem needs. In ML, the same project has to work on a laptop, on a test machine and on a GPU in production, and the right `torch` wheel is different for each of them.

Poetry and `uv` can both express this, and the question between them is how much of your workflow you want the tool to own. For ML repos I would start with `uv`. Declare the CPU and CUDA builds in `pyproject.toml`, pin `torch`, commit the lock file, and leave the wheel URLs out of the project for good.
