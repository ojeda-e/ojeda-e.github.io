---
title:  "Amdahl’s law: Why Python is slow, and why that’s okay (sort of)"

categories:
    - Blog
tags:
    - Python
layout: page
permalink: /blog/amdahls-law-in-python/
description: "Notes from EuroPython 2025: why rewriting the hot parts in C or Rust hits a wall, why Python is slow, and what could change."
---

Rewriting the slow parts of Python in C or Rust only gets you so far. Why Python is slow, and what could change.

---

I attended [EuroPython 2025](https://ep2025.europython.eu/) in Prague ([my post about it](https://www.linkedin.com/posts/estefania-ojeda_python-europython2025-postgresql-activity-7351209082298527744-ISqo)), where one of the first talks was Antonio Cuni's [Myths and fairy tales around Python performance](https://ep2025.europython.eu/session/myths-and-fairy-tales-around-python-performance). Antonio is one of the core developers of [PyPy](https://pypy.org/), a faster implementation of Python, and he has worked on performance for many years. In his talk, he went through the answers we usually give when someone asks why Python is slow, and explained why most of them are only partly true.

The main ideas and most of the examples in this post are his. If you want to go to the source, he published [his slides](https://antocuni.eu/talk/2025/07/europython-myths-and-fairy-tales/), and LWN wrote [a detailed summary](https://lwn.net/Articles/1031707/) of the talk. The timings and the interactive example are not from the talk.

One of those answers is that the speed of Python doesn't matter much, because Python is just the glue between pieces written in faster languages. From there comes an unspoken rule in Python development, one that reveals itself once your project gets too big, too fast, or too scientific:

> If it's slow, rewrite it in C. Or C++. Or even better, Rust.

If you have worked with Python for long enough, you've probably seen this pattern before. The loop is slow, the profiler points fingers, and someone goes: "Well, of course. It's Python." The slow function is then rewritten in a faster language, and Python calls it as if nothing had happened.

Usually the trick works, until it doesn't. Amdahl's law says that the speedup of a program is limited by the part you didn't optimize. For example, say one function takes 80% of the time, and you make it 10 times faster. The whole program is only about 3.6 times faster. Even if that function took no time at all, you would never get past 5 times, because the other 20% is still there. You can try other values below.<sidenote role="note" style="--note-top: 50%">The speedup is {% math %}\frac{1}{(1 - p) + \frac{p}{s}}{% endmath %}where $p$ is the part you optimized and $s$ is how much faster it got.</sidenote>

{% amdahl_lab %}The dashed line is the limit, which is the speedup you would get if the optimized part took no time at all.{% endamdahl_lab %}

Rewriting the hot parts helps, but only up to a point. After that, what matters is the rest of the program, and the rest is still Python. Some would argue that it's slow because Python is an interpreted language. But is that really accurate? That is only a small part of it. Antonio's answer is that most of the cost comes from how dynamic the language is.

In this post, I walk through the slow, fast, and kinda-in-between paths of Python performance, and where things start to fall apart.

## The slow path

What does "dynamic" mean? In a dynamic language, many decisions are made while the program runs, instead of being settled before it starts. The best-known example is typing. A variable in Python doesn't have a fixed type, and the same name can hold a number now and a string later.

In Python, this goes well beyond types. While the program is running, we can add an attribute to an object, replace a method of a class, or change what a module contains. This freedom is a big part of what makes Python so nice to use. However, it also means that Python can't rely on what it saw before. Each time it runs a line, it has to check again what each thing is.

To see what "dynamic" costs, we can start with a very small example. Consider the last line of this innocent-looking code, based on one of Antonio's examples:

```python
class Point:
    def __init__(self, x):
        self.x = x

p = Point(3)
result = p.x * 2
```

It reads an attribute and multiplies it by two. Under the hood, there is much more going on. In Python, even a number is an object, with the raw value wrapped inside. Wrapping a value is called boxing, and taking it out is called unboxing. With that in mind, the general case looks something like this:

1. Load `p`
2. Find the type of `p`
3. Call `__getattribute__` to find `.x`
4. Find the types of `p.x` and `2`
5. Call `__mul__`
6. Unbox both values
7. Multiply
8. Box the result, which can mean allocating memory
9. Store it

Only one of those nine steps is the multiplication. Recent versions of CPython take shortcuts here. If `p.x` keeps being an integer, the interpreter switches to faster instructions made for integers. However, it still has to check, every time, that nothing has changed.<sidenote role="note" style="--note-top: 50%">CPython is the standard Python interpreter, the one you get from python.org.</sidenote>

This is almost the same code in Rust:

```rust
struct Point {
    x: i32,
}

fn main() {
    let p = Point { x: 3 };
    let result = p.x * 2;
    println!("{}", result);
}
```

Here the multiplication is load, multiply, store. Done. The difference is in what each compiler knows. In Rust, `x` is always a 32-bit integer, and that is decided before the program runs. This has a price, because an `i32` can overflow, while an integer in Python grows as much as it needs. In Python, the language can't assume anything. Which class does `p` belong to? Is it a proxy object? Is `__getattribute__` overridden to raise a `KeyboardInterrupt`? Nobody knows. The compiler certainly doesn't.

## Adding static types

If the problem is that Python doesn't know the types, the natural next step is to tell it. Python has type hints, and we can use them to say that this function adds two integers:

```python
def add(x: int, y: int) -> int:
    return x + y

add("hello ", "world")
```

It doesn't matter. Python doesn't enforce the types at runtime, and this returns `hello world`. The types are for humans and for tools such as linters and type checkers, not the interpreter.

For the same reason, adding a type such as `: float` won't make your function faster. Python's compiler doesn't use it, because it has no guarantee that the hint is true. In a quick test with Python 3.14, multiplying two floats in a function took about 16 ns with and without hints. Some tools do use them. For example, [mypyc](https://mypyc.readthedocs.io) compiles code with type hints to C extensions, but it has to check the types at runtime.

A static type system that actually influenced runtime decisions would need new rules for the language itself, probably with constraints, and maybe breaking compatibility.

## JIT is the fast path. Sometimes.

If we can't know the types before the program runs, why not wait and look at them while it runs? That is the idea behind JITs (Just-in-Time compilers). They watch your Python code, detect the "hot paths" that run again and again, and compile fast versions of them for the types they have seen.<sidenote role="note" style="--note-top: 50%">PyPy, for example, does this brilliantly. CPython got its own experimental JIT in version 3.13.</sidenote>

But there's a catch. You optimize the fast path, and everyone's happy. Then you touch something that looks unrelated and the JIT bails, because what it had assumed is no longer true. Suddenly your fast code is slow again. Antonio told the story of a program on PyPy that became 10 times slower because of one Unicode key in a dictionary of strings. Performance becomes a moving target, and the more Pythonic (read: dynamic) your code gets, the harder it is for the JIT to reason about it.

It's a dance of tradeoffs between speed, a dynamic language, and a simple implementation of that language. According to Antonio, you can only pick two. CPython has traditionally been dynamic and simple. PyPy is dynamic and fast, but its implementation is much more complex.

## Easy for humans, hard for compilers

Most of us don't write strange code, though. We rarely replace a method while the program is running. Shouldn't normal code be easy to optimize? Let's look at some very readable code from the talk:

```python
import numpy as np

N = 10
def calc(v: np.ndarray, k: float) -> float:
    return (v * k).sum() + N
```

For us, this multiplies an array by a number, adds everything up, and then adds 10. But a compiler reading it has questions:

- What's `np`? Is it really NumPy, or did something change the import?
- What's `N`? Is it still 10, or did someone change it?
- Is `v` really an `np.ndarray`? Nobody checks.
- What's `v * k`? Could be broadcasting, multiplication, or magic.
- What's `sum()` doing? Is it a method? Overridden?

The answers are almost always the boring ones, but the compiler can't count on that. The gap between what a human sees and what a compiler knows is huge. That's part of Python's charm, and also its curse.

## Abstractions are not free

So far, we have looked at single lines of code. Real programs are built from functions and classes, the abstractions that make code readable, maintainable, and reusable. In Python, each one has a cost.

For example, consider a `Point` with two coordinates, and passing it to a function instead of two floats. It's cleaner. However, now there are more objects to create, more attributes to look up, and more pointers to follow. It's the plain floats that are cheaper. In a quick test with Python 3.14, creating a `Point` and passing it to a function took 57 ns, against 16 ns for the two floats. With a `Point` that already existed, it took 18 ns. Most of the cost is in creating the object.<sidenote role="note" style="--note-top: 50%">A dataclass costs about the same as any other class here.</sidenote>

At some point, you want to speed things up by writing C extensions. But then, ironically, your speedup ends up deleting your previous abstraction. For example, the `Point` becomes two plain floats again. And C has its own price. The values have to be unboxed on the way in and boxed again on the way out, each time you cross between Python and C. NumPy avoids most of this cost because it crosses once for a whole array, instead of once for each number.

## Memory, not computation

All those objects have another cost, and it's easy to miss because it has nothing to do with the number of operations. Modern CPUs are fast. Like, really fast. What slows us down now is memory access. To avoid waiting, the CPU keeps the data it used recently, and the data next to it, in small and very fast memories called caches. L1, L2, and L3 caches are your best friends, if your language plays nice.

But Python doesn't. Memory in Python is fragmented. A list doesn't hold its objects one next to the other. It holds pointers to them, and those objects hold pointers to their values. If you're lucky, the data is in the cache. If not, hello, cache miss.

Try walking over a list of `Person` objects with `.name` and `.age`, and your CPU cache will cry. In a quick test, reading the `.age` of 2 million of them in random order took more than 4 times longer than in the order they were created. The operations are the same in both cases, and only the memory access changes. Python is inherently cache-unfriendly.<sidenote role="note" style="--note-top: 50%">Even <a href="https://pythontutor.com/">Python Tutor</a> will show you the chaos.</sidenote>

## Where do we go from here?

We're not giving up Python. We just need to be honest about what it is, and what it isn't. Antonio's conclusion is that Python can't be super-fast without breaking some compatibility, but we still want it to be usable, readable, and somewhat fast. If we accept that, what might a realistic path forward look like?

His proposal starts with the semantics, the rules of what the language allows. We could limit when things can change, knowing that some existing code will break, and keep the dynamic features where they are actually useful, such as metaclasses and decorators. With those limits in place, we could have types that the runtime actually cares about.

The next step is to make abstractions free. Today, we write the readable parts in Python and the fast parts in C. Instead, we could have one language with two levels, high and low. The more we can blur the line between Python and C, the better. All of this has to stay Pythonic, though. If performance kills expressiveness, we've lost the game.

One project is already exploring this: [SPy](https://github.com/spylang/spy), from Antonio Cuni himself. The name stands for Static Python. It doesn't try to make Python itself faster. Instead, it is a separate, more static variant of the language that still feels like Python, and that can be compiled to fast code. It's early, but worth following!

In the meantime, we are back to Amdahl's law. Rewriting the hot part will take us as far as the rest of the program allows.

And honestly, that's okay. Sort of. Look at the tooling around AI and large language models. Python is everywhere in that ecosystem, and almost none of the actual math runs in Python. It runs underneath, in CUDA kernels and C++ libraries. When the Python layer itself becomes the bottleneck, in high-throughput inference or in a custom data loader, Amdahl's law sets the ceiling. Past that, the only way forward is a rewrite in C++, Rust or CUDA. Still, without Python on top holding all of it together, most of those projects wouldn't have moved fast enough to exist in the first place.
