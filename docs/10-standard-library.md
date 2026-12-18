# Standard Library

> Everything should be made as simple as possible, but not simpler.
> -- Albert Einstein

Wyzer's standard library (`std`) provides core modules for everyday programs, starting with `std.io` for console input and output.

## Standard I/O (`std.io`)

Programs regularly need to separate normal output from error messages so that logs or diagnostics do not corrupt data when output is piped to another tool. For that reason, `std.io` provides separate functions for standard output (`stdout`) and standard error (`stderr`).

When printing a complete line, `std.io.println(...)` writes space-separated values to `stdout` followed by a newline, while `std.io.eprintln(...)` does the same on `stderr`.

When you want to keep the cursor on the same line, such as when displaying an interactive prompt, `std.io.print(...)` writes to `stdout` without a newline and flushes the buffer immediately. Its counterpart `std.io.eprint(...)` flushes to `stderr` without a newline.
^note: Flushing right away ensures your prompt actually appears on screen before the program pauses to wait for user input.

To read text back from the user, `std.io.readln(...)` and `std.io.input(...)` optionally print a prompt, read one line from `stdin`, strip any trailing `\r` or `\n`, and return the result as a `Str`.

### Example

```wyzer
use std.io;

fn main() {
    io.print("Enter your name: ");
    const name: Str = io.readln();

    if name == "" {
        io.eprintln("Error: name cannot be empty");
    } else {
        io.println("Hello,", name);
    }
}
```

You can also pass a prompt directly to `io.input(...)` instead of calling `io.print` first:

```wyzer
use std.io;

fn main() {
    const name: Str = io.input("Your name: ");
    io.println("Hello,", name);
}
```
