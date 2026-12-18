# Foreword

Not because the world needed yet another programming language did I begin work on Wyzer. Rather, I began because I continually encountered situations where either fast languages required me to constantly battle with a compiler (something which got very tiring), or easy to use languages silently absorbed all costs associated with your code until a program had to talk to another machine (typically across a network). At this point, all assurances about safe code were lost at the interface. 
Again and again I felt I was paying some unwanted tax. Either I had to spend considerable amounts of time persuading a type-checker that two pointers would not out-live each other or I handed over total control to a runtime system which stopped and started whenever it wanted. 
And then, as soon as a second machine was introduced into the mix, all the previously assured local safety disappeared and replaced by raw, untyped interfaces and manually re-defined communication protocols. 
Cross fingers that both machines understood the same thing to send next! Eventually (and this is the mark of real grit. heh) you decide that rather than wait for somebody else to address issues which annoy you, you will create your own solutions. 
Interestingly, once you do this, your perspective on all subsequent tools changes. The path to developing Wyzer was not smooth. Along the way we experimented with various approaches to managing memory. On a number of occasions we were forced to discard good quality code and start again, re-defining key aspects of our approach. 

Although initially annoying, this was in fact the ideal way to learn. Seeing concepts fail in practice provides you with far greater understanding than merely reading about them in papers which assert they work (in theory).


## A Note on Craft

Good software, like a good life, comes from paying attention to what actually matters and ignoring the noise around it. It is easy to get swept up in what everyone else is hyping this week, or to hesitate because you are worried about what other people might think of your work. Most of that noise fades faster than you expect.

What stays is the discipline you build along the way: the willingness to sit with a hard problem until you truly understand it, the honesty to admit when your first approach was wrong, and the patience to keep refining your craft even when nobody is watching. You don't need permission to try an unconventional idea, and you don't need to build for anyone's approval. Build things that are honest, fast, and simple and let the work speak for itself. Always remember what Albert Einstein once said, *"The only thing that interferes with my learning is my education."*

Good luck to your future endeavours and the journey ahead!

~ Atiksh Sharma
