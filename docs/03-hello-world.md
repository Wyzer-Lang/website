# Hello World

> How long are you going to wait before you demand the best for yourself?
> -- Epictetus, Enchiridion

The very basics of any programming language is a hello world program which you can see below:
^note: By convention, every program begins execution in `main()`.

```wyzer
use std.io;

fn main() {
    io.println("hello world");
}
```

Let's break down what each line does:

- **`use std.io;`** imports the `io` module from Wyzer's standard library (`std`).
- **`fn main()`** defines the entry point where the program begins executing.
- **`io.println("hello world");`** calls `println` inside `main` to print `"hello world"` to the console followed by a newline.

If you prefer not to add a `use` statement for a single call, you can also pass in the full path directly:

```wyzer
fn main() {
    std.io.println("hello world");
}
```

And with that, we lift off. Let the learning begin!