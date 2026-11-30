---
title: Rewriting Wyzer Around SORM
date: 2026-11-30
tag: News
author: Atiksh Sharma
summary: We are rewriting Wyzer from the ground up around SORM. Here is what is changing and where to follow development.
---

Wyzer is currently undergoing a full rewrite centered on SORM

As part of this reset, we have retired the old documentation and legacy language examples while we rebuild the compiler and specification from first principles.


The research on the memory model is on going and we are actively looking for contributors as well!

## Why did we move on from Perceus?

It was because we encountered a problem with refcount overhead on Perceus , no doubt the model was very good for high level programming but when you did the same with low level stuff , it introduced that overhead which costed your program a lot.

## What is SORM?

Static Ownership Resolution Model (SORM) is the primary memory model of Wyzer, it is a region based memory management model in which every value is allocated in a region bound to exactly one owning object, the compiler statically infers which owner's region each value belongs to, if the owner is destroyed then the region is freed in one go. Placement is decided at compile time, and an annotation is required only where the compiler cannot prove it

The goal of the model is to be something as easy to use as a garbage collector or reference counting , without the overheads of them. 

Currently 2 main rules have been drafted for SORM which are namely Rule P (Placement) and Rule M (Marker)

Rule P says that a shared value goes in the region of the nearest owner that encloses all of its users and outlives every one of them.

Rule M says that a reference must be explicitly marked (`shared` or `~`) only when ownership can't be proved from the program's containment structure.

Further plans are to explore around VMs , how to make metaprogramming safer , solving syntactical problems of Rust , also challenging the design decisions of Rust


***


- **Devlogs & Updates**: All progress, design notes, and release announcements will be published here under **News & Blog**.
- **Open Collaboration**: Follow development on [GitHub](https://github.com/wyzer-lang/wyzer) or join the discussion on [Discord](https://discord.gg/RhpPhkTrVu).

We appreciate contributions to this little project! :D
