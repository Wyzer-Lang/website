# Introduction

> How we spend our days is, of course, how we spend our lives. What we do with this hour, and that one, is what we are doing.
> -- Annie Dillard, The Writing Life

> [!NOTE]
> The documentation here covers Wyzer's core language, resource model, and choreographic programming semantics.

Wyzer is a statically typed, compiled, resource-oriented programming language with integrated distributed safety via choreographic programming and SORM (Wyzer's Memory Model). Wyzer let's you write faster and reliable softwares guranteeing general memory safety along with safety against distributed deadlocks , cross service correctness and protocol mismatch.It also let's you write programs without any learning curve while balancing readability and performance with less boilerplate code (i.e annotations) and more productivity.


## To Whom This May Concern To

Wyzer is a very good language for many reasons and aspects we'd cover below

### To the Developers

Whether you are professional software developer or do it for fun, Wyzer aims to be invisible but helpful. And you don't need to suffer through a borrow checker and/or its associated learning curve, nor accept gratuitous pauses at runtime or risky network interactions as a necessary evil.

^note: **SORM** infers resource ownership from your program's structure so annotations are only needed where ownership is genuinely ambiguous.

With Wyzer, comes memory safety and predictable native performance with explicit error handling in a minimal boilerplate syntax

### To Students and Learners

If you're interested in the internals of compilers, the memory model or distributed computing, Wyzer allows you to see these clearly, without a lot of additional syntactic sugar. Resource and network boundaries are made explicit and easy to read so you can learn these internals without extensive rote learning.

### To Organizations and Agencies

For a multi-node deployment of a software service, as you might do in releasing software to the real world, protocol mismatches and other memory related issues can result in significant cost in, well, reality. Wyzer's type system, combined with SORM and the choreographic programming model, ensures that such cross-service protocol issues, and resulting potential for deadlock etc., are detected at compile time.

### To Open-Source Developers

An important element of the ethos behind Wyzer is the long term sustainability of open source software, in particular the ease with which people unfamiliar with a given codebase can contribute. Accordingly, Wyzer uses a minimal boilerplate approach and will be released under the Apache 2.0 license.

### To Distributed Systems Engineers

Developing services that communicate between distinct machines invariably leads to distributing the implementation across multiple projects, serialising and deserialising messages manually and coordinating (just) two parties on the network. By integrating choreographic programming into the language, Wyzer allows you to describe the interaction between multiple nodes at one "location" in the codebase, and check (at compile time) that there are no deadlocks and other mismatches in the protocol.


### To People Who Value Certainty and Craft

Wyzer is designed with these considerations in mind, that you know what you're paying for in terms of resources, that you aren't introducing implicit control flow into your program, and that your distributed components won't deadlock or get out-of-sync in the wild.

## How to Read This Book

You should approach these chapters as a text book, reading them sequentially. You will need to absorb the rationale behind the design of the language before you need to remember the syntax.

If you read them looking for bits of language to absorb and then reuse you might find you learn the syntax without grasping the "machine" which it describes. When reading the introductory material I would recommend you read slowly. If a concept is unfamiliar to you, pause and consider what issue the authors are addressing.

You may be familiar with certain ideas in the preceding (e.g. SORM and so on, from the Wyzer memory model, and/or choreographic programming). You should therefore be sceptical, and verify these ideas with your own experiences. We do not seek to persuade you to accept all of the above. We merely want to provide you with a mental model in which to operate.

^note: A solid mental framework will allow you to thrive regardless of the specific syntax and (poly)morphous compiler which sits atop it.

## Navigating This Documentation

- **Left Sidebar**: Browse chapters grouped by topic (`Preface`, `Overview`, `Core Model`, `Project`) along with the current chapter's subsections.
- **Search (`/`)**: Press `/` anywhere to search across all chapters and headings.
- **Page Navigation**: Use the `‹` and `›` arrows or your `←` and `→` keyboard keys to move between chapters.
