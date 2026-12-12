---
title: Atiksh's Law of Language Design
date: 2026-12-02
tag: Design
author: Atiksh Sharma
summary: "Good design is as little design as possible. Less, but better—because it concentrates on the essential aspects." — Dieter Rams
---

> define design
> define what terrible design is
> define what good design is
> be clear, put punctuations


The design is the most important factor of a programming language. With a terrible design, a language is considered to be an esolang i.e malbolge or brainfuck , if too good then it becomes a mainstream programming language, people like it and use it.

For the newbies , the question is how much time should we spend on deciding certain things , how we should discuss them , how much we should discuss them. Now you don't simply add or remove stuff from a programming language just because it feels terrible to you, you must have a concrete reason to why you're not having something which other languages do. For example Rust has `mut` but we don't , we don't even have `let` and it's because `var` makes it easier to the human to know that it's a variable as `var` = "variable" . What you shouldn't do is "i don't like the word 'fn' because it's too short and we have a bunch of language extensions which autocomplete anyways" So the first rule we have here is
^note: There's wyzdom (wisdom) in making a language much readable , if you're a person who doesn't care about how much you type then it's fine to go for longer words like "function" or "export"

> Question your choices i.e "Why X is better than Y"

Now comes where you have to discuss stuff and where you should stress your time on , Time is a very important , learning how to manage time while designing the syntax is even more important 


There are 5 main areas to focus on while designing the language:

- Semantics
- Syntax
- Lexical Syntax
- Type System
- Memory model

Right now we'd discuss on how much time we spend on these

### - Semantics
This is where you spend 30% of your time on , everything depends on it , mistakes here mean a different language so you really question your changes and predict how the language would behave if you change the semantics

### - Syntax
You question your choices of why you have something different than other languages and it can be changed later if your perspective shifts so you spend 15% of the time here

### - Type System
You spend 25% of your time here because it matters , and its hard to retrofit , This right here can be known as the DX (developer experience) side of a language , it's the feel of the language and how you write in it , strongly typed and your language is super strict with its rules , weakly typed and it lets things pass like it doesn't care about you or your software at all.

### - Memory model
You spend 20% of your time here , remember to choose it wisely , if you change it , everything breaks since this literally tells the user about how memory is managed with your language

### - Lexical Syntax
Spend the rest of your 10% in here , because this has the smallest number of real decisions


Remember that you must always be aware of what you're implementing and why you are implementing it , questioning your choices makes you rethink in a much clear way. 

## Conclusion

Atiksh's Law states that

```
In any language design, spend time on a decision in proportion to the cost of reversing it, 
justify every choice with a reason, 
and stay aware of when you are doing neither.
```
