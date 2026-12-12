---
title: Theoretical Introduction to SORM
date: 2026-12-12
tag: Design
author: Atiksh Sharma
summary: here we go again
---

Every programming language has to decide when to dispose of values. Garbage collectors perform this check (sometimes interrupting your program), and reference counters track shares but leak when objects refer to each other. Rust requires programmers to specify for each item how long it lives for, and then determines whether programs are safe. Occasionally it incorrectly decides that a safe program is unsafe, for example if a tree structure has child nodes that refer back to their parent. 

I wanted to develop another approach: allowing the compiler to automatically determine when to dispose of values based on how programs are structured (without tracking individual values during execution). 
^note: Note that whilst there is a static checker for SORM, neither a runtime nor benchmarking facilities are currently available. I'll highlight both confirmed and unconfirmed aspects of SORM.

This is SORM, the Static Ownership Resolution Model, which underlies Wyzer. Here I explain SORM, two correct rules for it and one incorrect rule I originally devised. 


## Every owner has a box

Each value resides within a region. Each region is owned by exactly one object (either a struct or a function). When an object is disposed of, all of its region is disposed of in one go. There is no explicit 'free' operation, nor reference counting, and no garbage collection. Imagine checking out of a hotel: once per room, rather than once per tile.

```
struct App {
    logger: Logger;
    renderer: Renderer;
    data: ~SharedData;
}
```

App owns both Logger and Renderer. Both access data, and here's where things get interesting.

## Where should shared data be stored?

As data is accessed by two non-owning objects, if it was stored in the Logger's box then it would be disposed of whilst the Renderer still required it. To avoid this, programs annotate data with `~`. The compiler then uses a rule to decide where to store shared data: in the closest owner which includes all objects that access it, and which outlives them all. In this case that owner is App.

Wyzer recognises three different ways to access data. `T` indicates that you own data. `&T` implies that someone else owns the data, so you can just view it. And `~T` indicates that two or more parties access shared data, none of whom owns the others. The compiler alerts you if you use `&` instead of `~` (`needs-tilde`). Only `~` annotations are requested by the SORM model, and only where the compiler cannot determine who owns data. All annotations are visible in programs.

Cycles are handled automatically. For example, define a node type with an 'other' field of type `~Node`. Then create two local nodes which refer to each other. Neither node includes the other, so both are owned by (and disposed of along with) the containing function frame. Again, there is no reference counting, and so no leaks occur.

## My initial rule

Initially I specified that shared data should be stored in the box of the first object to access it. This appeared to be correct. But later I encountered a scenario where a Validator received a config value. Once processing was complete, the Validator was disposed of. Later a Logger was created which also required access to the config. However, if config was owned by the Validator then its box was disposed of before the Logger could access it, resulting in the Logger accessing a disposed (dangling) reference. Since the two objects never accessed the config at the same time, my initial rule (which checked for overlapping accesses) failed to recognise any problem.

Similarly, imagine a plumber leaving with a WiFi password in his vehicle just as an electrician arrives needing the password. The password must remain at the house. Using a fixed rule, the compiler checks all accesses to a value and finds an owner which outlives all of them, and stores shared data there. Exactly the same principle applies across function calls. For example, if `pick_first(&x, &y)` always returns the first of its arguments then the compiler recognises this. Consequently, only x needs to be kept alive (and y may be disposed of before x).

## What the compiler checks

Prior to executing programs, the compiler identifies and disallows references which outlive their region (`dangling-ref`), writes to shared (`~`) data (`shared-write`), two writers accessing the same data (`alias-conflict`), references which become invalid following a region move or removal (`stale-ref`), attempts to move data whilst it is still referenced (`move-while-borrowed`) and destructors accessing neighbours which have already been disposed of in cycles (`shared-drop-read`). Full details are given on the rules page.

For graph structures, note that Vecs manage data in a contiguous block, which is efficient, but may reposition data as they expand. Hence, references to data in Vecs become invalid following a push operation. By contrast, Stable data structures allocate space in chunks and never reposition data. Consequently they can safely be used to manage graphs (and trees) where nodes reference each other. Note that long lived owners retain data which is no longer used until they themselves are disposed of. Stables behave in the same way, and only reuse freed space where no part of a program ever takes a reference to that type. On GPUs, where both register and shared memory are limited, delaying disposal of data until the end of a scope is not sufficient. Rules for handling concurrent access have yet to be developed. Also, for now `~` data is read-only. And importantly, none of the above has yet been formally proved correct. Only once someone has attempted to find a way to subvert a system can it be considered safe.

## Background

SORM builds upon Nilay Byju's Object-Bound Regions approach (originally concerned with stack based regions) to provide a generalised solution for determining ownership. 

It is closely related to region inference techniques (by Tofte and Talpin), to Rust's approach to ownership and to Project Verona. 

Valen's approach to managing borrows handles that aspect of SORM which remains to be addressed: determining which references survive data updates. 

Both Proust's ASAP thesis and Corbyn's implementation influenced my thinking around when to dispose of data (at its final use).

## What would you require?

If you develop embedded, games or audio software, what would you want to see implemented in a model such as this before you accepted it as correct? And what do you think would be the first thing to go wrong? Rather than guess, I'd prefer that you tell me. In our [Discord Server](https://discord.gg/zJrRbsbA2V)
